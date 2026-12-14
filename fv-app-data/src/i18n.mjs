/**
 * Reads i18n/<lang>/manifest.json and the translation chunks, validates them,
 * writes data/plugins.json and copies the translation files into the bundle.
 * A missing i18n/ folder is normal: the app runs with no plugin at all.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/** stable name of a sentence: the text, not the position, which moves */
const keyOf = (chunk, text, seen) => {
  const hash = crypto.createHash('sha1').update(text).digest('hex').slice(0, 12);
  const seenKey = `${chunk}:${hash}`;
  const count = (seen.get(seenKey) ?? 0) + 1;
  seen.set(seenKey, count);
  return `${seenKey}:${count}`;
};

const chunkIds = (dir) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => path.parse(f).name).sort()
    : [];

const blocksOf = (dir, id, base) => {
  const file = path.join(dir, `${id}.json`);
  return fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, 'utf8')).witnesses?.[base] ?? []) : [];
};

export function buildPlugins(root, outDir) {
  const source = path.join(root, 'i18n');
  const plugins = [];
  // never leave a previous translation in the bundle
  fs.rmSync(path.join(outDir, 'i18n'), { recursive: true, force: true });
  if (!fs.existsSync(source)) {
    fs.writeFileSync(path.join(outDir, 'plugins.json'), JSON.stringify({ plugins: [] }, null, 2));
    return plugins;
  }

  for (const folder of fs.readdirSync(source)) {
    if (folder.startsWith('_')) continue;
    const manifestPath = path.join(source, folder, 'manifest.json');
    if (!fs.existsSync(manifestPath)) continue;
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    const chunkDir = path.join(source, folder, 'chunks');
    const sourceDir = path.join(source, '_source');
    const chunks = chunkIds(chunkDir);
    if (!chunks.length) continue;
    const base = manifest.base ?? '1831';

    const out = path.join(outDir, 'i18n', folder, 'chunks');
    fs.mkdirSync(out, { recursive: true });
    for (const id of chunks) {
      const file = JSON.parse(fs.readFileSync(path.join(chunkDir, `${id}.json`), 'utf8'));
      // validate: every block needs text, and a range inside the chunk
      for (const [witness, blocks] of Object.entries(file.witnesses ?? {})) {
        for (const block of blocks) {
          if (!block.text || !block.id) throw new Error(`${folder}/${id}/${witness}: blocco senza id o testo`);
          if (block.from && !/^C\d+_app\d+$/.test(block.from)) throw new Error(`${folder}/${id}: intervallo non valido`);
        }
      }
      fs.writeFileSync(path.join(out, `${id}.json`), JSON.stringify(file));
    }

    // coverage: every chapter of the source, so a missing one is visible as work to do
    const sourceChunks = chunkIds(sourceDir);
    const coverage = { total: 0, translated: 0, chunks: {}, units: {} };
    const unit = (id) => (coverage.units[id] ??= { total: 0, translated: 0 });
    for (const id of sourceChunks.length ? sourceChunks : chunks) {
      const sourceBlocks = blocksOf(sourceDir, id, base);
      const total = Math.max(sourceBlocks.length, blocksOf(chunkDir, id, base).length);
      const translatedBlocks = chunks.includes(id) ? blocksOf(chunkDir, id, base) : [];
      coverage.chunks[id] = { total, translated: translatedBlocks.length };
      coverage.total += total;
      coverage.translated += translatedBlocks.length;
      // a chapter can be cut across chunks, and a chunk can hold two chapters:
      // the count a reader needs is per unit, not per file
      for (const block of sourceBlocks) unit(block.unit).total += 1;
      for (const block of translatedBlocks) unit(block.unit).translated += 1;
    }

    // review sheet: flagged sentences with both texts, ready for a human pass
    const lintPath = path.join(source, folder, 'lint.json');
    if (fs.existsSync(lintPath)) {
      const lint = JSON.parse(fs.readFileSync(lintPath, 'utf8'));
      const items = [];
      const seen = new Map();
      for (const [chunkId, report] of Object.entries(lint.chunks ?? {})) {
        if (!report.issues?.length) continue;
        const english = new Map(blocksOf(sourceDir, chunkId, base).map((b) => [b.id, b]));
        const italian = new Map(blocksOf(chunkDir, chunkId, base).map((b) => [b.id, b]));
        for (const issue of report.issues) {
          const translated = italian.get(issue.id);
          const englishText = english.get(issue.id)?.text ?? '';
          items.push({
            key: keyOf(chunkId, englishText, seen),
            chunk: chunkId,
            id: issue.id,
            unit: english.get(issue.id)?.unit ?? translated?.unit ?? '',
            from: issue.from ?? null,
            problems: issue.problems,
            en: englishText,
            it: translated?.text ?? '',
          });
        }
      }
      fs.writeFileSync(
        path.join(outDir, 'i18n', folder, 'review.json'),
        JSON.stringify({ lang: manifest.lang ?? folder, base, total: lint.totals?.translated ?? 0, items }),
      );
    }

    plugins.push({
      id: manifest.id ?? folder,
      kind: 'translation',
      lang: manifest.lang ?? folder,
      label: manifest.label ?? folder,
      folder,
      // witness whose text the translation follows, when a language has one base
      base: manifest.base ?? null,
      chunks,
      method: manifest.method ?? null,
      reviewedBy: manifest.reviewedBy ?? null,
      translator: manifest.translator ?? null,
      licence: manifest.licence ?? null,
      revision: manifest.revision ?? null,
      note: manifest.note ?? null,
      coverage,
    });
  }

  fs.writeFileSync(path.join(outDir, 'plugins.json'), JSON.stringify({ plugins }, null, 2));
  return plugins;
}
