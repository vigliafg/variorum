#!/usr/bin/env node
/**
 * Reads the OpenRouter key from the keyboard without showing it, and saves it
 * to ~/openr.txt with permissions 0600. It never prints the key.
 *
 *   node fv-app-data/src/save-key.mjs
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';

const target = path.join(os.homedir(), 'openr.txt');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: true,
});

// hide what is typed: the terminal never shows the key
rl._writeToOutput = () => {};

process.stdout.write(
  `Incolla la chiave OpenRouter e premi Invio.\n` +
    `Non appare a schermo. Va in ${target}, leggibile solo da te.\n> `,
);

rl.on('SIGINT', () => {
  process.stdout.write('\nAnnullato.\n');
  process.exit(1);
});

rl.on('line', (line) => {
  const key = line.trim();
  process.stdout.write('\n');
  if (!key) {
    console.error('Chiave vuota: non salvo niente.');
    process.exit(1);
  }
  if (/\s/.test(key)) {
    console.error('La chiave contiene spazi o a capo: non salvo niente.');
    process.exit(1);
  }
  if (key.length < 20) {
    console.error(`Chiave troppo corta (${key.length} caratteri): non salvo niente.`);
    process.exit(1);
  }
  fs.writeFileSync(target, `${key}\n`, { mode: 0o600 });
  fs.chmodSync(target, 0o600);
  const looksRight = key.startsWith('sk-or-');
  console.log(
    `Salvata in ${target} · ${key.length} caratteri · inizia con sk-or-: ${looksRight ? 'sì' : 'no'}`,
  );
  rl.close();
  process.exit(0);
});
