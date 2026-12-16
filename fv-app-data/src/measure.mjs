#!/usr/bin/env node
/**
 * Measurement only: no file is written.
 *
 * Counts the Italian sentences that look attached to the wrong English sentence.
 * The signals are the ones that passed a check on C07, a chapter read by hand
 * and found correct:
 *   1. a number in one text and not in the other
 *   2. a quote open in one text and not in the other
 *   3. a paragraph whose Italian lengths do not follow the English ones
 *
 * A shift between two sentences of similar length escapes all three: the number
 * here is a floor, not a ceiling.
 *
 *   node fv-app-data/src/measure.mjs --lang it [--json]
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
const JSON_OUT = argv.includes('--json');
// --detail prints every suspect sentence with the reason, the English text and
// the Italian text, so a reader can tell a long period from a line scambiata
const DETAIL = argv.includes('--detail');
const ONLY = arg('--chunk', null);
const details = [];
const DATA = path.resolve(ROOT, arg('--data', 'fv-app/public/data'));
const TARGET = path.resolve(ROOT, 'i18n', LANG, 'chunks');
const BASE = JSON.parse(fs.readFileSync(path.resolve(ROOT, 'i18n', LANG, 'manifest.json'), 'utf8')).base ?? '1831';

const numbers = (text) => (text.match(/\d+/g) ?? []).sort().join(',');
// a quote is a double mark, an open single mark, or a close single mark that is
// not an apostrophe between two letters (father’s, l’anima) and not a plural
// possessive before a lowercase word (parents’ house, days’ journey)
// a closing mark at the start or end of a sentence can come from a quote that
// the source split across two sentences; it is not an opening mark
const quoted = (text) => /[“«"»”‘]|(?<!\p{L})’|’(?!\p{L})(?!\s+\p{Ll})/u.test(text.replace(/^\s*[»”]/, '').replace(/[»”]\s*$/, ''));

function correlation(xs, ys) {
  if (xs.length < 3) return 1;
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  let sx = 0;
  let sy = 0;
  let sxy = 0;
  for (let i = 0; i < xs.length; i++) {
    sx += (xs[i] - mx) ** 2;
    sy += (ys[i] - my) ** 2;
    sxy += (xs[i] - mx) * (ys[i] - my);
  }
  if (sx === 0 || sy === 0) return 1;
  return sxy / Math.sqrt(sx * sy);
}

const rows = [];
let allSentences = 0;
let allSuspect = 0;

for (const file of fs.readdirSync(TARGET).filter((f) => f.endsWith('.json')).sort()) {
  const chunk = path.parse(file).name;
  if (ONLY && chunk !== ONLY) continue;
  const source = JSON.parse(fs.readFileSync(path.join(DATA, 'chunks', `${chunk}.json`), 'utf8'));
  const translation = JSON.parse(fs.readFileSync(path.join(TARGET, file), 'utf8'));
  const italian = new Map((translation.witnesses?.[BASE] ?? []).map((b) => [b.id, b]));
  if (!italian.size) continue;

  let index = 0;
  let sentences = 0;
  let suspect = 0;
  let offParagraphs = 0;

  let paragraphNumber = 0;
  for (const paragraph of paragraphsFor(source, BASE)) {
    paragraphNumber += 1;
    const ids = paragraph.sentences.map(() => `s${++index}`);
    const pairs = [];
    paragraph.sentences.forEach((sentence, at) => {
      const line = italian.get(ids[at]);
      if (line) pairs.push({ english: sentence.text, italian: line.text });
    });
    if (!pairs.length) continue;
    sentences += pairs.length;

    const corr = correlation(
      pairs.map((pair) => Math.log(Math.max(pair.english.length, 1))),
      pairs.map((pair) => Math.log(Math.max(pair.italian.length, 1))),
    );
    const wholeParagraphOff = pairs.length >= 4 && corr < 0.35;
    if (wholeParagraphOff) offParagraphs += 1;

    for (const pair of pairs) {
      const reasons = [];
      if (wholeParagraphOff) reasons.push(`paragrafo sfasato (correlazione ${corr.toFixed(2)})`);
      if (numbers(pair.english) !== numbers(pair.italian)) {
        reasons.push(`numeri: inglese ${numbers(pair.english) || 'nessuno'} / italiano ${numbers(pair.italian) || 'nessuno'}`);
      }
      if (quoted(pair.english) !== quoted(pair.italian)) {
        reasons.push(`virgolette: inglese ${quoted(pair.english) ? 'sì' : 'no'} / italiano ${quoted(pair.italian) ? 'sì' : 'no'}`);
      }
      if (reasons.length) {
        suspect += 1;
        if (DETAIL) {
          details.push({ chunk, paragraph: paragraphNumber, id: ids[pairs.indexOf(pair)], reasons, english: pair.english, italian: pair.italian });
        }
      }
    }
  }

  allSentences += sentences;
  allSuspect += suspect;
  rows.push({ chunk, sentences, suspect, offParagraphs, share: sentences ? suspect / sentences : 0 });
}

if (DETAIL) {
  for (const item of details) {
    console.log(`\n${item.chunk} paragrafo ${item.paragraph} (${item.id})`);
    console.log(`  perche: ${item.reasons.join('; ')}`);
    console.log(`  EN: ${item.english}`);
    console.log(`  IT: ${item.italian}`);
  }
  console.log(`\n${details.length} frasi sospette elencate`);
} else if (JSON_OUT) {
  console.log(JSON.stringify({ rows, allSentences, allSuspect }, null, 2));
} else {
  console.log('cap | frasi | sospette | % | paragrafi sfasati');
  for (const row of rows) {
    console.log(
      `${row.chunk} | ${String(row.sentences).padStart(4)} | ${String(row.suspect).padStart(4)} | ${(row.share * 100)
        .toFixed(0)
        .padStart(3)}% | ${row.offParagraphs}`,
    );
  }
  console.log(`\ntotale: ${allSuspect} sospette su ${allSentences} (${((allSuspect / allSentences) * 100).toFixed(0)}%)`);
}
