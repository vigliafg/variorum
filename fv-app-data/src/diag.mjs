#!/usr/bin/env node
/**
 * Diagnosis only, no file is written.
 *
 * For each paragraph it asks a single question: does the Italian line fit the
 * English line at the same place, or the one above or below? A shift between
 * sentences keeps the numbers and the quotes in the wrong place, so a match
 * count over those two signals shows where the block belongs.
 *
 *   node fv-app-data/src/diag.mjs --lang it --chunk C06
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
const DATA = path.resolve(ROOT, 'fv-app/public/data');
const TARGET = path.resolve(ROOT, 'i18n', LANG, 'chunks');
const BASE = JSON.parse(fs.readFileSync(path.resolve(ROOT, 'i18n', LANG, 'manifest.json'), 'utf8')).base ?? '1831';

const numbers = (text) => (text.match(/\d+/g) ?? []).sort().join(',');
const quoted = (text) => /[“«"»”‘]|(?<!\p{L})’|’(?!\p{L})/u.test(text);
const fits = (en, it) => numbers(en) === numbers(it) && quoted(en) === quoted(it);

for (const file of fs.readdirSync(TARGET).filter((f) => f.endsWith('.json')).sort()) {
  const chunk = path.parse(file).name;
  if (ONLY && chunk !== ONLY) continue;
  const source = JSON.parse(fs.readFileSync(path.join(DATA, 'chunks', `${chunk}.json`), 'utf8'));
  const translation = JSON.parse(fs.readFileSync(path.join(TARGET, file), 'utf8'));
  const italian = new Map((translation.witnesses?.[BASE] ?? []).map((b) => [b.id, b.text]));
  if (!italian.size) continue;

  let index = 0;
  let paragraphNumber = 0;
  console.log(`== ${chunk}`);
  for (const paragraph of paragraphsFor(source, BASE)) {
    paragraphNumber += 1;
    const ids = paragraph.sentences.map(() => `s${++index}`);
    const en = paragraph.sentences.map((s) => s.text);
    const it = ids.map((id) => italian.get(id) ?? null);
    const pairs = en.map((_, j) => j).filter((j) => it[j] !== null);
    if (!pairs.length) continue;

    const score = (k) =>
      pairs.filter((j) => j + k >= 0 && j + k < en.length && fits(en[j + k], it[j])).length;
    const best = [-2, -1, 0, 1, 2]
      .map((k) => ({ k, s: score(k) }))
      .sort((a, b) => b.s - a.s)[0];
    const zero = score(0);
    const off = best.k !== 0 && best.s > zero;
    const bad = pairs.filter((j) => !fits(en[j], it[j]));
    if (!bad.length) continue;

    console.log(
      `  paragrafo ${paragraphNumber}: ${bad.length} fuori posto, ${pairs.length} frasi; ` +
        (off ? `blocco spostato di ${best.k} (${best.s} su ${pairs.length} combaciano)` : 'nessuno spostamento di blocco'),
    );
    for (const j of bad) {
      const near = [j - 1, j + 1].filter((x) => x >= 0 && x < en.length && fits(en[x], it[j]));
      console.log(`    s${j + 1 + (index - ids.length)} (posizione ${j + 1})` + (near.length ? `: combacia con la frase inglese ${near.map((x) => x + 1).join(', ')}` : ': non combacia con i vicini'));
    }
  }
}
