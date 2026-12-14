#!/usr/bin/env node
/**
 * One draft pass for the translation, from the base witness.
 *
 *   node fv-app-data/src/translate.mjs --chunk C07 [--limit 2] [--dry-run]
 *   node fv-app-data/src/translate.mjs --all --model anthropic/claude-opus-5.5
 *
 * The default model is cheap, for testing. The final text needs a strong model.
 *
 * Rules:
 *  - one call per paragraph, paragraph as context, one line out per sentence
 *  - glossary of names, limited to the entries that appear in the paragraph
 *  - every paragraph cached by hash: the same text is never paid twice
 *  - the API key is read from OPENROUTER_API_KEY or ~/openr.txt and never printed
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { paragraphsFor } from './sentences.mjs';

const argv = process.argv.slice(2);
const has = (name) => argv.includes(name);
const arg = (name, def) => {
  const i = argv.indexOf(name);
  return i > -1 ? argv[i + 1] : def;
};

const ROOT = process.cwd();
const LANG = arg('--lang', 'it');
const MODEL = arg('--model', 'qwen/qwen3.7-flash');
const ONLY = arg('--chunk', null);
const ALL = has('--all');
const LIMIT = Number(arg('--limit', '0')) || 0;
const DRY = has('--dry-run');
const FORCE = has('--force');
// money guard: no call to a paid API unless the caller asks for it
const SPEND = has('--spend');
const DATA = path.resolve(ROOT, arg('--data', 'fv-app/public/data'));
const I18N = path.resolve(ROOT, 'i18n');
const CACHE_FILE = path.join(I18N, '_cache', `translate-${LANG}.json`);
const GLOSSARY_FILE = path.join(I18N, LANG, 'glossary.json');
const ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
const MODELS = 'https://openrouter.ai/api/v1/models';

// ------------------------------------------------------------------- key
function apiKey() {
  const fromEnv = (process.env.OPENROUTER_API_KEY ?? '').trim();
  if (fromEnv) return fromEnv;
  const wanted = path.join(os.homedir(), 'openr.txt');
  const file = [wanted, path.join(os.homedir(), 'openru.txt')].find((f) => fs.existsSync(f));
  if (!file) {
    console.error(
      `Manca la chiave: mettila in ${wanted} oppure nella variabile OPENROUTER_API_KEY.\n` +
        'Non serve altro: lo script non stampa mai la chiave.',
    );
    process.exit(1);
  }
  const raw = fs.readFileSync(file, 'utf8').trim();
  if (!raw) {
    console.error(`Il file ${file} è vuoto.`);
    process.exit(1);
  }
  return raw;
}

// --------------------------------------------------------------- pricing
async function pricing() {
  try {
    const res = await fetch(MODELS);
    const model = ((await res.json()).data ?? []).find((m) => m.id === MODEL);
    if (!model) return null;
    return {
      name: model.name,
      prompt: Number(model.pricing.prompt),
      completion: Number(model.pricing.completion),
      ctx: model.context_length,
    };
  } catch {
    return null;
  }
}

const usd = (n, digits = 4) => `$${n.toFixed(digits)}`;
const perMillion = (n) => usd(n * 1e6, 2);

// --------------------------------------------------------------- glossary
function glossary() {
  if (!fs.existsSync(GLOSSARY_FILE)) return [];
  return Object.entries(JSON.parse(fs.readFileSync(GLOSSARY_FILE, 'utf8')).terms ?? {});
}

function glossaryBlock(terms) {
  if (!terms.length) return '';
  return `Glossario (usalo quando la parola compare, non altrimenti):\n${terms
    .map(([from, to]) => `- ${from} → ${to}`)
    .join('\n')}\n\n`;
}

/** only the entries present in this paragraph: the whole list on every call costs more than the text */
function localTerms(terms, body) {
  return terms.filter(([from]) =>
    new RegExp(`(^|[^\\p{L}])${from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\p{L}]|$)`, 'iu').test(
      body,
    ),
  );
}

// ----------------------------------------------------------------- prompt
function systemPrompt() {
  return (
    'Sei un traduttore letterario italiano. Traduci dall’inglese il romanzo Frankenstein di Mary Shelley, ' +
    'testo dell’edizione 1831.\n' +
    'Regole:\n' +
    '1. Una riga di traduzione per ogni frase numerata: non unire, non spezzare, non omettere, non riordinare.\n' +
    '2. Conserva il ritmo, la sintassi lunga e il registro del primo Ottocento. Non modernizzare, non spiegare.\n' +
    '3. Traduci i nomi di luogo con la forma italiana corrente; lascia i nomi di persona come sono.\n' +
    '4. Se la frase è un titolo in maiuscoletto, traducila come titolo.\n' +
    '5. Niente note, niente introduzioni, niente virgolette intorno alla traduzione.\n' +
    'Rispondi solo con un oggetto JSON: {"lines": ["prima frase", "seconda frase"]}.'
  );
}

function userPrompt(paragraph, previous, terms) {
  const sentences = paragraph.sentences;
  const lines = sentences.map((s, i) => `${i + 1}. ${s.text}`).join('\n');
  const context = previous
    ? `Contesto, i paragrafi precedenti dello stesso capitolo. Non tradurli, servono solo a capire lessico e tono:\n"""${previous}"""\n\n`
    : '';
  return (
    glossaryBlock(localTerms(terms, sentences.map((s) => s.text).join(' '))) +
    context +
    `Frasi da tradurre (${sentences.length}):\n${lines}\n\n` +
    `Restituisci ${sentences.length} righe, nello stesso ordine.`
  );
}

// ------------------------------------------------------------------- call
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** a thinking model burns the budget on reasoning and returns empty content */
let reasoningOff = true;

async function callModel(key, system, user) {
  let lastError = '';
  for (let attempt = 0; attempt < 3; attempt++) {
    const body = {
      model: MODEL,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      temperature: 0.2,
      max_tokens: 6000,
      ...(reasoningOff ? { reasoning: { enabled: false } } : {}),
    };
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://variorum.app',
        'X-Title': 'Frankenstein Variorum',
      },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      const json = await res.json();
      const text = json.choices?.[0]?.message?.content ?? '';
      if (!text.trim()) {
        throw new Error(`risposta vuota (finish_reason ${json.choices?.[0]?.finish_reason ?? '?'})`);
      }
      return { text, usage: json.usage ?? {}, model: json.model ?? MODEL };
    }
    const detail = await res.text().catch(() => '');
    if (reasoningOff && res.status === 400 && /reasoning is mandatory/i.test(detail)) {
      // some models think by requirement: send the request again without the switch
      reasoningOff = false;
      attempt -= 1;
      continue;
    }
    lastError = `HTTP ${res.status} ${detail.slice(0, 200)}`;
    if (res.status !== 429 && res.status < 500) break;
    await sleep(1200 * (attempt + 1));
  }
  throw new Error(lastError);
}

/** the model answers with {"lines": [...]}; a numbered list is the fallback */
function parseLines(raw, expected) {
  const cleaned = raw.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  let lines = null;
  try {
    const json = JSON.parse(cleaned);
    lines = Array.isArray(json) ? json : Array.isArray(json?.lines) ? json.lines : null;
  } catch {
    // plain text: strip the numbering below
  }
  if (!lines) {
    lines = cleaned.split('\n').map((line) => line.replace(/^\s*\d+[.)]\s*/, ''));
  }
  lines = lines.map((line) => String(line).replace(/\s+/g, ' ').trim()).filter(Boolean);
  if (lines.length !== expected) {
    throw new Error(
      `attese ${expected} righe, ricevute ${lines.length} · uscita: ${
        cleaned.slice(0, 140).replace(/\s+/g, ' ') || '(vuota)'
      }`,
    );
  }
  return lines;
}

// ------------------------------------------------------------------- main
async function main() {
  const index = JSON.parse(fs.readFileSync(path.join(DATA, 'index.json'), 'utf8'));
  const manifestPath = path.join(I18N, LANG, 'manifest.json');
  const manifest = fs.existsSync(manifestPath)
    ? JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
    : {};
  const base = manifest.base ?? '1831';
  const chunkIds = ONLY ? [ONLY] : ALL ? index.chunks.map((c) => c.id) : [];
  if (!chunkIds.length) {
    console.error('Indica il capitolo: --chunk C07, oppure --all per tutti.');
    process.exit(1);
  }

  const terms = glossary();
  const price = await pricing();
  console.log(
    price
      ? `modello ${MODEL} (${price.name}) · ${perMillion(price.prompt)} per milione in · ${perMillion(
          price.completion,
        )} per milione out · contesto ${price.ctx}`
      : `modello ${MODEL} · prezzi non disponibili`,
  );
  console.log(`glossario ${terms.length} voci · testimone di base ${base}`);

  const cache = fs.existsSync(CACHE_FILE) ? JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8')) : {};
  const hash = (value) => crypto.createHash('sha256').update(value).digest('hex');
  // save after every paragraph: a kill must not throw away paid work
  const saveCache = () => {
    fs.mkdirSync(path.dirname(CACHE_FILE), { recursive: true });
    fs.writeFileSync(CACHE_FILE, JSON.stringify(cache));
  };
  const system = systemPrompt();
  if (!DRY && !SPEND) {
    console.error(
      'Spesa bloccata: nessuna chiamata parte.\n' +
        'Per autorizzarla aggiungi --spend.\n' +
        'Con --dry-run vedi la stima senza spendere.',
    );
    process.exit(1);
  }
  const key = DRY ? null : apiKey();

  let drafts = 0;
  let cached = 0;
  let failures = 0;
  let tokensIn = 0;
  let tokensOut = 0;

  for (const chunkId of chunkIds) {
    const chunkPath = path.join(DATA, 'chunks', `${chunkId}.json`);
    if (!fs.existsSync(chunkPath)) {
      console.error(`${chunkId}: file del capitolo mancante (esegui npm run data)`);
      continue;
    }
    const paragraphs = paragraphsFor(JSON.parse(fs.readFileSync(chunkPath, 'utf8')), base);
    const todo = LIMIT ? paragraphs.slice(0, LIMIT) : paragraphs;
    if (!todo.length) {
      console.log(`${chunkId}: nessun paragrafo per ${base}`);
      continue;
    }

    const outPath = path.resolve(
      ROOT,
      arg('--out', path.join('i18n', LANG, 'chunks', `${chunkId}.json`)),
    );
    const existing = fs.existsSync(outPath) ? JSON.parse(fs.readFileSync(outPath, 'utf8')) : {};
    const blocks = [];
    let previous = '';

    for (const [i, paragraph] of todo.entries()) {
      const user = userPrompt(paragraph, previous, terms);
      const id = hash(`${MODEL}\n${system}\n${user}`);
      const hit = !DRY && !FORCE && cache[id];
      let lines = null;

      if (hit) {
        lines = hit.lines;
        cached += 1;
        console.log(`  ${chunkId} ${i + 1}/${todo.length} cache`);
      } else if (DRY) {
        const tokens = Math.round((system.length + user.length) / 4);
        tokensIn += tokens;
        console.log(`  ${chunkId} ${i + 1}/${todo.length} ${paragraph.sentences.length} frasi · ~${tokens} token in`);
      } else {
        try {
          const res = await callModel(key, system, user);
          lines = parseLines(res.text, paragraph.sentences.length);
          tokensIn += res.usage.prompt_tokens ?? 0;
          tokensOut += res.usage.completion_tokens ?? 0;
          cache[id] = { model: res.model, at: new Date().toISOString(), lines };
          saveCache();
          drafts += 1;
          console.log(`  ${chunkId} ${i + 1}/${todo.length} ${paragraph.sentences.length} frasi · ok`);
        } catch (error) {
          failures += 1;
          console.log(`  ${chunkId} ${i + 1}/${todo.length} errore: ${error.message}`);
        }
      }

      if (lines) {
        paragraph.sentences.forEach((sentence, n) => {
          blocks.push({
            id: `s${blocks.length + 1}`,
            unit: paragraph.unit,
            from: sentence.from,
            to: sentence.to,
            text: lines[n],
            status: 'draft',
            model: MODEL,
          });
        });
      }
      previous = paragraph.sentences.map((s) => s.text).join(' ');
    }

    if (DRY) continue;
    if (!blocks.length) continue;

    const before = existing.witnesses?.[base]?.length ?? 0;
    if (blocks.length < before && !FORCE) {
      console.log(
        `${chunkId}: ${blocks.length} frasi, meno delle ${before} già presenti: file non toccato (usa --force per sostituire)`,
      );
      continue;
    }

    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(
      outPath,
      JSON.stringify(
        {
          ...existing,
          model: MODEL,
          translatedAt: new Date().toISOString(),
          witnesses: { ...(existing.witnesses ?? {}), [base]: blocks },
          glosses: existing.glosses ?? [],
        },
        null,
        1,
      ),
    );
    console.log(`${chunkId}: ${blocks.length} frasi scritte in ${path.relative(ROOT, outPath)}`);
  }

  if (DRY) {
    const estimate = price ? tokensIn * price.prompt + tokensIn * price.completion : 0;
    console.log(
      `\n~${tokensIn} token in ingresso, uscita stimata uguale · ${price ? usd(estimate) : 'prezzo ignoto'}`,
    );
    return;
  }

  saveCache();
  const cost = price ? tokensIn * price.prompt + tokensOut * price.completion : 0;
  console.log(
    `\nparagrafi: ${drafts} nuovi, ${cached} da cache, ${failures} falliti\n` +
      `token: ${tokensIn} in, ${tokensOut} out${price ? ` · costo ${usd(cost)}` : ''}`,
  );
  if (failures) process.exitCode = 1;
}

main().catch((error) => {
  console.error('errore:', error.message);
  process.exit(1);
});
