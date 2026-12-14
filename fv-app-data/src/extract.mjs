#!/usr/bin/env node
/**
 * Extracts the sentence blocks of one collation unit for every witness.
 * No network, no model: it only prepares the text the translator will see.
 *
 *   node fv-app-data/src/extract.mjs --chunk C07
 */
import fs from 'node:fs';
import path from 'node:path';
import { blocksFor } from './sentences.mjs';

const argv = process.argv.slice(2);
const arg = (name, def) => {
  const i = argv.indexOf(name);
  return i > -1 ? argv[i + 1] : def;
};
const ROOT = process.cwd();
const DATA = path.resolve(ROOT, arg('--data', 'fv-app/public/data'));
const OUT = path.resolve(ROOT, arg('--out', 'i18n/_source'));
const ONLY = arg('--chunk', null);

const index = JSON.parse(fs.readFileSync(path.join(DATA, 'index.json'), 'utf8'));
const ids = ONLY ? [ONLY] : index.chunks.map((c) => c.id);

fs.mkdirSync(OUT, { recursive: true });
let total = 0;
const perWitness = {};

for (const id of ids) {
  const chunk = JSON.parse(fs.readFileSync(path.join(DATA, 'chunks', `${id}.json`), 'utf8'));
  const witnesses = {};
  for (const edition of index.editions) {
    const blocks = blocksFor(chunk, edition.id);
    if (!blocks.length) continue;
    witnesses[edition.id] = blocks;
    total += blocks.length;
    perWitness[edition.id] = (perWitness[edition.id] ?? 0) + blocks.length;
  }
  fs.writeFileSync(path.join(OUT, `${id}.json`), JSON.stringify({ chunk: id, witnesses }, null, 1));
}

console.log(`chunks   ${ids.length}`);
console.log(`sentences ${total}`);
for (const [witness, n] of Object.entries(perWitness)) console.log(`  ${witness}  ${n}`);
