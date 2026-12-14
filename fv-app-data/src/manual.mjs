#!/usr/bin/env node
/**
 * Builds a translation chunk from lines translated by hand.
 *
 * The text lives in i18n/_manual/<chunk>.txt, one Italian line per English
 * sentence of the base witness, in reading order, with no numbers: the ids and
 * the apparatus ranges come from the source, so they cannot drift out of step.
 *
 *   node fv-app-data/src/manual.mjs --lang it --chunk C28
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
const ONLY = arg('--chunk', null);
const SOURCE = path.resolve(ROOT, 'i18n/_source');
const MANUAL = path.resolve(ROOT, 'i18n/_manual');
const TARGET = path.resolve(ROOT, 'i18n', LANG, 'chunks');
const BASE = JSON.parse(fs.readFileSync(path.resolve(ROOT, 'i18n', LANG, 'manifest.json'), 'utf8')).base ?? '1831';

const files = fs
  .readdirSync(MANUAL)
  .filter((f) => f.endsWith('.txt'))
  .filter((f) => !ONLY || f === `${ONLY}.txt`)
  .sort();
if (!files.length) {
  console.error(`Nessun file da tradurre in ${path.relative(ROOT, MANUAL)}`);
  process.exit(1);
}

let written = 0;
let problems = 0;

for (const file of files) {
  const chunk = path.parse(file).name;
  const source = JSON.parse(fs.readFileSync(path.join(SOURCE, `${chunk}.json`), 'utf8')).witnesses?.[BASE] ?? [];
  const lines = fs
    .readFileSync(path.join(MANUAL, file), 'utf8')
    .split('\n')
    .map((line) => line.trim())
    // a line starting with # is a note for the reader of the file, not a sentence
    .filter((line) => line && !line.startsWith('#'));
  if (lines.length !== source.length) {
    console.error(`${chunk}: ${lines.length} righe italiane contro ${source.length} frasi inglesi, non scrivo`);
    problems += 1;
    continue;
  }
  const blocks = source.map((sentence, i) => ({
    id: sentence.id,
    unit: sentence.unit,
    from: sentence.from,
    to: sentence.to,
    text: lines[i],
  }));
  fs.mkdirSync(TARGET, { recursive: true });
  fs.writeFileSync(
    path.join(TARGET, `${chunk}.json`),
    JSON.stringify({ model: 'manual', translatedBy: 'Buffy', witnesses: { [BASE]: blocks } }),
  );
  console.log(`${chunk}: ${blocks.length} frasi scritte`);
  written += 1;
}

console.log(`\ncapitoli scritti: ${written}, problemi: ${problems}`);
if (problems) process.exitCode = 1;
