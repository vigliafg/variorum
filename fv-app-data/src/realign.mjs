#!/usr/bin/env node
/**
 * Puts the Italian sentences back on the English ones, paragraph by paragraph.
 *
 * The translator answered with the right number of lines but sometimes drifted:
 * the first Italian line was the translation of the third English sentence.
 * A line that does not fit the length of its English sentence is dropped, not
 * left in the wrong place. Moving lines was tried and rejected: the drift is not
 * a constant shift, so every attempt made the alignment worse.
 *
 * The paragraph grouping is rebuilt from the built chunk, which keeps the ids.
 *
 *   node fv-app-data/src/realign.mjs --lang it [--apply] [--chunk C08]
 */
import fs from 'node:fs';
import path from 'node:path';
import { paragraphsFor } from './sentences.mjs';

const ROOT = process.cwd();
const argv = process.argv.slice(2);
const arg = (name, def) => {
  const i = argv.indexOf(name);
  return i > -1 ? argv[i + 1] : def;
};
const LANG = arg('--lang', 'it');
const ONLY = arg('--chunk', null);
const APPLY = argv.includes('--apply');
const DATA = path.resolve(ROOT, arg('--data', 'fv-app/public/data'));
const TARGET = path.resolve(ROOT, 'i18n', LANG, 'chunks');
const MANIFEST = path.resolve(ROOT, 'i18n', LANG, 'manifest.json');
const BASE = JSON.parse(fs.readFileSync(MANIFEST, 'utf8')).base ?? '1831';

const LOW = 0.55;
const HIGH = 1.8;

const fits = (italian, english) => {
  const ratio = italian.length / Math.max(english.length, 1);
  return ratio >= LOW && ratio <= HIGH;
};

let kept = 0;
let dropped = 0;
const rows = [];

for (const file of fs.readdirSync(TARGET).filter((f) => f.endsWith('.json')).sort()) {
  const chunk = path.parse(file).name;
  if (ONLY && chunk !== ONLY) continue;
  const source = JSON.parse(fs.readFileSync(path.join(DATA, 'chunks', `${chunk}.json`), 'utf8'));
  const translation = JSON.parse(fs.readFileSync(path.join(TARGET, file), 'utf8'));
  const italian = new Map((translation.witnesses?.[BASE] ?? []).map((b) => [b.id, b]));
  if (!italian.size) continue;

  // rebuild the paragraphs and their ids, exactly as the extractor numbered them
  let index = 0;
  const blocks = [];
  for (const paragraph of paragraphsFor(source, BASE)) {
    const ids = paragraph.sentences.map(() => `s${++index}`);
    const en = paragraph.sentences.map((sentence, i) => ({ id: ids[i], text: sentence.text }));
    // keep the position of every line: a missing sentence must not shift the rest
    const lines = en
      .map((sentence, at) => ({ at, line: italian.get(sentence.id) }))
      .filter((pair) => pair.line);
    if (!lines.length) continue;

    const used = new Set();
    for (const { at, line } of lines) {
      const target = en[at];
      if (!target || used.has(target.id) || !fits(line.text, target.text)) {
        dropped += 1;
        continue;
      }
      used.add(target.id);
      kept += 1;
      blocks.push({ ...line, id: target.id, unit: paragraph.unit, from: null, to: null });
    }
  }

  // keep the ranges of the sentences that survived
  const sourceBlocks = new Map(
    paragraphsFor(source, BASE)
      .flatMap((p) => p.sentences)
      .map((s, i) => [`s${i + 1}`, s]),
  );
  for (const block of blocks) {
    const sourceBlock = sourceBlocks.get(block.id);
    block.from = sourceBlock?.from ?? null;
    block.to = sourceBlock?.to ?? null;
  }
  blocks.sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)));

  const before = italian.size;
  rows.push(`${chunk}: ${blocks.length} frasi (prima ${before})`);
  translation.witnesses = { ...translation.witnesses, [BASE]: blocks };
  if (APPLY) fs.writeFileSync(path.join(TARGET, file), JSON.stringify(translation));
}

console.log(rows.join('\n'));
console.log(`\nrestano ${kept} · scartate ${dropped}`);
if (!APPLY) console.log('prova a vuoto: aggiungi --apply per scrivere i file');
