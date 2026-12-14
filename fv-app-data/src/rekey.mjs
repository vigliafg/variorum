#!/usr/bin/env node
/**
 * Re-keys the translations after the sentence splitter changed.
 * An Italian sentence stays only when its English sentence is still there, whole.
 *
 *   node fv-app-data/src/rekey.mjs --lang it            # dry run: counts only
 *   node fv-app-data/src/rekey.mjs --lang it --apply    # rewrites the chunk files
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const argv = process.argv.slice(2);
const arg = (name, def) => {
  const i = argv.indexOf(name);
  return i > -1 ? argv[i + 1] : def;
};
const LANG = arg('--lang', 'it');
const APPLY = argv.includes('--apply');
const OLD = path.resolve(ROOT, 'i18n/_source');
const NEW = path.resolve(ROOT, 'i18n/_source_new');
const TARGET = path.resolve(ROOT, 'i18n', LANG, 'chunks');
const BASE = JSON.parse(fs.readFileSync(path.resolve(ROOT, 'i18n', LANG, 'manifest.json'), 'utf8')).base ?? '1831';

const blocksOf = (dir, chunk) => {
  const file = path.join(dir, `${chunk}.json`);
  return fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, 'utf8')).witnesses?.[BASE] ?? []) : [];
};

let kept = 0;
let merged = 0;
let lost = 0;

for (const file of fs.readdirSync(TARGET).filter((f) => f.endsWith('.json'))) {
  const chunk = path.parse(file).name;
  const full = path.join(TARGET, file);
  const translation = JSON.parse(fs.readFileSync(full, 'utf8'));
  const before = translation.witnesses?.[BASE] ?? [];
  if (!before.length) continue;

  const oldBlocks = new Map(blocksOf(OLD, chunk).map((b) => [b.id, b]));
  const newBlocks = blocksOf(NEW, chunk);
  if (!newBlocks.length) {
    console.log(`${chunk}: nessuna nuova estrazione, salto`);
    continue;
  }

  const blocks = [];
  const used = new Set();
  for (const block of before) {
    const source = oldBlocks.get(block.id);
    // two identical sentences map to the same block: keep the first one
    const same = source && newBlocks.find((b) => b.text === source.text && !used.has(b.id));
    if (same) {
      used.add(same.id);
      blocks.push({ ...block, id: same.id, unit: same.unit, from: same.from, to: same.to });
      kept += 1;
      continue;
    }
    // the English sentence is now part of a longer one: the Italian covers half of it
    if (source && newBlocks.some((b) => b.text.startsWith(source.text))) merged += 1;
    else lost += 1;
  }
  blocks.sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)));
  translation.witnesses = { ...translation.witnesses, [BASE]: blocks };
  console.log(`${chunk}: ${blocks.length} frasi, prima ${before.length}`);
  if (APPLY) fs.writeFileSync(full, JSON.stringify(translation));
}

console.log(`\nrecuperate ${kept} · dentro una frase più lunga ${merged} · perse ${lost}`);
if (!APPLY) console.log('prova a vuoto: aggiungi --apply per scrivere i file');
