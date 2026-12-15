#!/usr/bin/env node
/**
 * Builds a translation chunk from lines translated by hand.
 *
 * The text lives in i18n/_manual/<chunk>.txt, one Italian line per English
 * sentence of the base witness, in reading order, with no numbers: the ids and
 * the apparatus ranges come from the source, so they cannot drift out of step.
 *
 * An optional file i18n/_manual/<chunk>.gloss.txt holds the Italian glosses of
 * the apparatus readings, one line per group: <group id> = <Italian text>.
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
const BUILT = path.resolve(ROOT, 'fv-app/public/data/chunks');
const BASE = JSON.parse(fs.readFileSync(path.resolve(ROOT, 'i18n', LANG, 'manifest.json'), 'utf8')).base ?? '1831';

/** groups of the built chunk whose reading differs from the base: the ones that need a gloss */
function variantGroups(chunk) {
  const file = path.join(BUILT, `${chunk}.json`);
  if (!fs.existsSync(file)) return null;
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const out = new Map();
  for (const entry of data.apparatus ?? []) {
    for (const group of entry.groups ?? []) {
      const base = group.readings?.[BASE];
      const baseText = base && !base.absent ? base.text : '';
      const differs = Object.entries(group.readings ?? {}).some(
        ([witness, reading]) => witness !== BASE && !reading.absent && reading.text && reading.text !== baseText,
      );
      if (differs) out.set(`${entry.id}|${group.rg}`, true);
    }
  }
  return out;
}

/** reads <chunk>.gloss.txt: one line per group, C01_app2_rg2 = <Italian text> */
function readGlosses(file, chunk, known) {
  if (!fs.existsSync(file)) return { glosses: [], problems: [] };
  const glosses = [];
  const problems = [];
  const seen = new Set();
  const lines = fs
    .readFileSync(file, 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));
  for (const [at, line] of lines.entries()) {
    const cut = line.indexOf('=');
    const key = cut > -1 ? line.slice(0, cut).trim() : '';
    const text = cut > -1 ? line.slice(cut + 1).trim() : '';
    // the key is the group id, C01_app2_rg2: the entry id is the part before _rg
    const m = /^(C\d+_app\d+)_rg\w+$/.exec(key);
    if (!m || m[1].split('_app')[0] !== chunk) {
      problems.push(`riga ${at + 1}: chiave non valida «${key}»`);
      continue;
    }
    if (!text) {
      problems.push(`riga ${at + 1}: manca il testo italiano per ${key}`);
      continue;
    }
    if (seen.has(key)) {
      problems.push(`riga ${at + 1}: chiave ripetuta ${key}`);
      continue;
    }
    const app = m[1];
    if (known && !known.has(`${app}|${key}`)) {
      problems.push(`riga ${at + 1}: ${key} non è un gruppo con variante rispetto al ${BASE}`);
      continue;
    }
    seen.add(key);
    glosses.push({ app, rg: key, text });
  }
  return { glosses, problems };
}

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
  const known = variantGroups(chunk);
  const glossFile = path.join(MANUAL, `${chunk}.gloss.txt`);
  const { glosses, problems: glossProblems } = readGlosses(glossFile, chunk, known);
  if (glossProblems.length) {
    console.error(`${chunk} glossi: ${glossProblems.join('; ')}`);
    problems += glossProblems.length;
    continue;
  }
  const out = { model: 'manual', translatedBy: 'Buffy', witnesses: { [BASE]: blocks } };
  if (glosses.length) out.glosses = glosses;
  fs.mkdirSync(TARGET, { recursive: true });
  fs.writeFileSync(path.join(TARGET, `${chunk}.json`), JSON.stringify(out));
  console.log(`${chunk}: ${blocks.length} frasi scritte`);
  if (known) {
    const done = [...known.keys()].filter((key) => glosses.some((g) => `${g.app}|${g.rg}` === key)).length;
    console.log(`${chunk}: varianti glossate ${done}/${known.size}, restano ${known.size - done}`);
  }
  written += 1;
}

console.log(`\ncapitoli scritti: ${written}, problemi: ${problems}`);
if (problems) process.exitCode = 1;
