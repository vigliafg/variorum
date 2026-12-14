#!/usr/bin/env node
/**
 * Finds letters outside the Latin script in the hand-written chunks and
 * replaces the common accented lookalikes. Cyrillic "а" inside "aborrivа"
 * looks identical on screen and breaks the text silently.
 *
 *   node fv-app-data/src/checkchars.mjs            (report only)
 *   node fv-app-data/src/checkchars.mjs --fix      (repair)
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DIR = path.resolve(ROOT, 'i18n/_manual');
const FIX = process.argv.includes('--fix');
const RANGES = /[\u0370-\u03FF\u0400-\u04FF]/;

const MAP = {
  'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'у': 'y', 'х': 'x',
  'і': 'i', 'ј': 'j', 'ѕ': 's', 'ԁ': 'd', 'ԛ': 'q', 'ԝ': 'w',
  'А': 'A', 'В': 'B', 'Е': 'E', 'К': 'K', 'М': 'M', 'Н': 'H', 'О': 'O',
  'Р': 'P', 'С': 'C', 'Т': 'T', 'Х': 'X',
  'α': 'a', 'ο': 'o', 'ν': 'v', 'ρ': 'p', 'ι': 'i', 'κ': 'k',
};

let bad = 0;
for (const file of fs.readdirSync(DIR).filter((f) => f.endsWith('.txt')).sort()) {
  const p = path.join(DIR, file);
  const text = fs.readFileSync(p, 'utf8');
  const lines = text.split('\n');
  const hits = [];
  lines.forEach((line, i) => {
    if (RANGES.test(line)) hits.push(`${i + 1}: ${[...line].filter((c) => RANGES.test(c)).join(' ')}`);
  });
  if (!hits.length) continue;
  bad += hits.length;
  console.log(`${file}: ${hits.length} righe`);
  for (const h of hits) console.log(`  ${h}`);
  if (FIX) {
    const fixed = text.replace(/[\u0370-\u03FF\u0400-\u04FF]/g, (c) => MAP[c] ?? c);
    if (RANGES.test(fixed)) console.log(`  ${file}: restano caratteri non latini, non scrivo`);
    else {
      fs.writeFileSync(p, fixed);
      console.log(`  ${file}: corretto`);
    }
  }
}
console.log(bad ? `\nrighe da correggere: ${bad}` : '\nnessun carattere non latino');
