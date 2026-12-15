#!/usr/bin/env node
/**
 * Deterministic checks on a translation file. Five checks only:
 * coverage, numbers, names, quotes, leftover English, length ratio.
 *
 *   node fv-app-data/src/lint.mjs --lang it --chunk C07
 */
import fs from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2);
const arg = (name, def) => {
  const i = argv.indexOf(name);
  return i > -1 ? argv[i + 1] : def;
};
const ROOT = process.cwd();
const LANG = arg('--lang', 'it');
const ONLY = arg('--chunk', null);
const SOURCE = path.resolve(ROOT, 'i18n/_source');
const TARGET = path.resolve(ROOT, 'i18n', LANG, 'chunks');
const MANIFEST = path.resolve(ROOT, 'i18n', LANG, 'manifest.json');
// a translation covers one witness only: the base
const BASE = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')).base : '1831';

const GLOSSARY = (() => {
  try {
    const file = fs.readFileSync(path.resolve(ROOT, 'i18n', LANG, 'glossary.json'), 'utf8');
    return JSON.parse(file).terms ?? {};
  } catch {
    return {};
  }
})();

const NAMES = ['Frankenstein', 'Clerval', 'Walton', 'Justine', 'Safie', 'De Lacey', 'Elizabeth', 'Henry', 'William', 'Geneva', 'Ingolstadt', 'Mont Blanc', 'Paradise Lost'];
// a letter boundary, not a word boundary: \b reads «and» inside «andò»
const ENGLISH = /(?<!\p{L})(the|and|of|with|which|from|that|this|she|his|her|they)(?!\p{L})/giu;
const NUMBERS = /\d+/g;
// quotation marks: “ « ‘ open, ” » ’ close. An apostrophe between two letters
// (father’s, l’anima) is not a quotation mark.
const OPENS = /[“«‘]/g;
const CLOSES = /[”»]|(?<!\p{L})’|’(?!\p{L})/gu;

/**
 * How many quotes a sentence opens minus how many it closes.
 * The editions mix curly quotes with plain " ", so a plain mark counts as
 * opening after a space and as closing before a space or a punctuation sign.
 */
function quoteDelta(text) {
  let delta = (text.match(OPENS) ?? []).length - (text.match(CLOSES) ?? []).length;
  for (const mark of text.matchAll(/"/g)) {
    const before = text[mark.index - 1] ?? ' ';
    const after = text[mark.index + 1] ?? ' ';
    if (/\s/.test(before) || mark.index === 0) delta += 1;
    else if (/\s|[.,;:!?]/.test(after)) delta -= 1;
  }
  return delta;
}

function numbers(text) {
  return (text.match(NUMBERS) ?? []).sort().join(',');
}

function lintBlock(source, translated) {
  const problems = [];
  if (!translated || !translated.trim()) {
    problems.push('testo vuoto');
    return problems;
  }
  if (numbers(source) !== numbers(translated)) problems.push('numeri diversi');
  // a speech sentence can open a quote and let the next sentence close it:
  // compare only sentences that open and close on their own
  const deltaSource = quoteDelta(source);
  const deltaTarget = quoteDelta(translated);
  if (deltaSource === 0 && deltaTarget !== 0) {
    problems.push(deltaTarget > 0 ? 'virgolette non chiuse' : 'virgolette chiuse senza apertura');
  }
  const leftover = [...new Set((translated.match(ENGLISH) ?? []).map((w) => w.toLowerCase()))];
  if (leftover.length) problems.push(`inglese residuo: ${leftover.join(', ')}`);
  // the ratio is meaningless on a very short sentence: one Italian word can be
  // much longer than the English one (Despair! → Disperazione!)
  const ratio = translated.length / Math.max(source.length, 1);
  if (source.length >= 12 && (ratio < 0.6 || ratio > 1.6)) {
    problems.push(`lunghezza anomala (${ratio.toFixed(2)}×)`);
  }
  const mentioned = NAMES.filter((name) => source.includes(name));
  for (const name of mentioned) {
    if (translated.includes(name)) continue;
    // a place name takes its Italian form: Geneva → Ginevra
    const local = GLOSSARY[name];
    if (local && translated.toLowerCase().includes(local.toLowerCase())) continue;
    problems.push(`nome mancante: ${name}`);
  }
  return problems;
}

const files = fs
  .readdirSync(SOURCE)
  .filter((f) => f.endsWith('.json'))
  .filter((f) => !ONLY || f === `${ONLY}.json`);

const report = { lang: LANG, chunks: {}, totals: { blocks: 0, translated: 0, flagged: 0 } };

for (const file of files) {
  const chunk = path.parse(file).name;
  const source = JSON.parse(fs.readFileSync(path.join(SOURCE, file), 'utf8'));
  const targetPath = path.join(TARGET, file);
  const target = fs.existsSync(targetPath) ? JSON.parse(fs.readFileSync(targetPath, 'utf8')) : { witnesses: {}, glosses: [] };

  const issues = [];
  let blocks = 0;
  let translated = 0;
  const sourceBlocks = source.witnesses?.[BASE] ?? [];
  const byId = new Map((target.witnesses?.[BASE] ?? []).map((b) => [b.id, b]));
  for (const block of sourceBlocks) {
    blocks += 1;
    const hit = byId.get(block.id);
    if (!hit) continue;
    translated += 1;
    const problems = lintBlock(block.text, hit.text);
    if (problems.length) issues.push({ witness: BASE, id: block.id, from: block.from, problems });
  }
  report.chunks[chunk] = { blocks, translated, issues };
  report.totals.blocks += blocks;
  report.totals.translated += translated;
  report.totals.flagged += issues.length;
}

fs.writeFileSync(path.resolve(ROOT, 'i18n', LANG, 'lint.json'), JSON.stringify(report, null, 2));
const coverage = ((report.totals.translated / Math.max(report.totals.blocks, 1)) * 100).toFixed(1);
console.log(`lang ${LANG}: ${report.totals.translated}/${report.totals.blocks} frasi (${coverage}%), ${report.totals.flagged} segnalate`);
for (const [chunk, data] of Object.entries(report.chunks)) {
  console.log(`  ${chunk}: ${data.translated}/${data.blocks}, ${data.issues.length} segnalate`);
}
