#!/usr/bin/env node
/**
 * fv-data (TEI)  ->  JSON pack for fv-app
 *
 * Reads:  <fv-data>/2023-variorum-chapters/*.xml   (one file per witness + unit)
 *         <fv-data>/2023-standoff_Spine/spine_C*.xml (33 collation units)
 * Writes: <out>/index.json
 *         <out>/chunks/Cxx.json
 *         <out>/report.json
 *
 * No dependencies: a small tokenizer builds a tree, then we render plain HTML
 * with <span class="wv" data-n="C07_app8"> for every apparatus segment.
 */
import fs from 'node:fs';
import path from 'node:path';
import { buildPlugins } from './i18n.mjs';

// ---------------------------------------------------------------- witnesses
const WITNESSES = [
  { id: 'MS', code: 'fMS', label: 'MS', sub: 'Manoscritto, 1816–17', color: '#111827' },
  { id: '1818', code: 'f1818', label: '1818', sub: 'Prima edizione', color: '#1d4ed8' },
  { id: 'Thomas', code: 'fThomas', label: 'Thomas', sub: 'Copia Thomas', color: '#b45309' },
  { id: '1823', code: 'f1823', label: '1823', sub: 'Edizione Godwin', color: '#047857' },
  { id: '1831', code: 'f1831', label: '1831', sub: 'Edizione rivista', color: '#7c3aed' },
];
const CODE_TO_ID = Object.fromEntries(WITNESSES.map((w) => [w.code, w.id]));

// ---------------------------------------------------------------- arguments
const argv = process.argv.slice(2);
const arg = (name, def) => {
  const i = argv.indexOf(name);
  return i > -1 ? argv[i + 1] : def;
};
const ROOT = process.cwd();
const SRC = path.resolve(ROOT, arg('--src', '.cache/fv-data'));
const OUT = path.resolve(ROOT, arg('--out', 'fv-app/public/data'));
const ONLY_CHUNK = arg('--chunk', null);
const CHAP_DIR = path.join(SRC, '2023-variorum-chapters');
const SPINE_DIR = path.join(SRC, '2023-standoff_Spine');

// ---------------------------------------------------------------- xml tools
const NOISE = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>/g;
const TAG = /<(\/?)([A-Za-z][\w:.-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>/g;

function parseAttrs(s) {
  const out = {};
  const re = /([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let m;
  while ((m = re.exec(s))) out[m[1]] = m[2] ?? m[3] ?? '';
  return out;
}

function tokenize(src) {
  const clean = src.replace(NOISE, '');
  const out = [];
  let last = 0;
  let m;
  TAG.lastIndex = 0;
  while ((m = TAG.exec(clean))) {
    if (m.index > last) out.push({ kind: 'text', text: clean.slice(last, m.index) });
    out.push({
      kind: m[4] ? 'self' : m[1] ? 'close' : 'open',
      name: m[2],
      attrs: parseAttrs(m[3]),
    });
    last = TAG.lastIndex;
  }
  if (last < clean.length) out.push({ kind: 'text', text: clean.slice(last) });
  return out;
}

function buildTree(tokens) {
  const root = { name: '#root', attrs: {}, children: [] };
  const stack = [root];
  for (const t of tokens) {
    const top = stack[stack.length - 1];
    if (t.kind === 'text') {
      if (t.text.trim()) top.children.push({ name: '#text', text: t.text });
    } else if (t.kind === 'self') {
      top.children.push({ name: t.name, attrs: t.attrs, children: [] });
    } else if (t.kind === 'open') {
      const node = { name: t.name, attrs: t.attrs, children: [] };
      top.children.push(node);
      stack.push(node);
    } else {
      for (let i = stack.length - 1; i > 0; i--) {
        if (stack[i].name === t.name) {
          stack.length = i;
          break;
        }
      }
    }
  }
  return root.children;
}

function find(node, name) {
  if (node.name === name) return node;
  for (const c of node.children ?? []) {
    const hit = find(c, name);
    if (hit) return hit;
  }
  return null;
}

/** all collate anchors inside a node, in document order */
function collateAnchors(node, acc = []) {
  if (node.name === 'anchor' && node.attrs.type === 'collate' && node.attrs['xml:id']) {
    acc.push(node.attrs['xml:id']);
  }
  for (const c of node.children ?? []) collateAnchors(c, acc);
  return acc;
}

// ------------------------------------------------------- chapter rendering
const APP_ID = /^(C\d+_app\d+)/;
const DROP = new Set(['pb', 'milestone', 'anchor', 'ptr', 'w', 'gap', 'delSpan', 'addSpan', 'listPrefixDef', 'prefixDef']);
const BLOCK = new Set(['lg', 'quote', 'cit', 'ab']);

function esc(s) {
  return String(s).replace(/&(?!\w+;|#\d+;|#x[\da-f]+;)/gi, '&amp;').replace(/"/g, '&quot;');
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decodeEntities(s) {
  return String(s).replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (whole, code) => {
    if (code[0] === '#') {
      const hex = code[1] === 'x' || code[1] === 'X';
      const n = parseInt(code.slice(hex ? 2 : 1), hex ? 16 : 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : whole;
    }
    return ENTITIES[code.toLowerCase()] ?? whole;
  });
}

/**
 * The apparatus shows plain text: strip the rendering tags and decode entities.
 * Never leave <span class="tei-add"> in a reading, it would print as literal markup.
 */
function plain(html) {
  // a tag becomes a space: </p><p> must not glue two blocks together
  const cut = String(html).replace(/<[^>]*>/g, ' ');
  return decodeEntities(cut).replace(/\s+/g, ' ').trim();
}

function renderChildren(children, segs) {
  return children.map((c) => renderNode(c, segs)).join('');
}

function renderNode(node, segs) {
  if (node.name === '#text') return node.text;
  const { name, attrs, children } = node;

  if (name === 'lb') return '<br>';
  if (DROP.has(name)) return '';
  if (name === 'head') return `<p class="head">${renderChildren(children, segs)}</p>`;
  if (name === 'p') return `<p>${renderChildren(children, segs)}</p>`;
  if (name === 'l') return `<span class="line">${renderChildren(children, segs)}</span><br>`;
  if (name === 'seg') {
    const id = attrs['xml:id'] || '';
    const app = (id.match(APP_ID) || [])[1];
    const inner = renderChildren(children, segs);
    if (id) segs.set(id, inner);
    const part = attrs.part ? ` data-part="${esc(attrs.part)}"` : '';
    const n = app ? ` data-n="${app}"` : '';
    const anc = id ? ` id="${esc(id)}"` : '';
    return `<span class="wv"${n}${part}${anc}>${inner}</span>`;
  }
  if (BLOCK.has(name)) return `<blockquote>${renderChildren(children, segs)}</blockquote>`;
  const cls = ` class="tei-${name}"`;
  return `<span${cls}>${renderChildren(children, segs)}</span>`;
}

/** split a chapter body into collation units, keyed by chunk id */
function splitChunks(bodyChildren) {
  const buckets = new Map();
  let cur = null;
  const add = (chunk, node) => {
    if (!buckets.has(chunk)) buckets.set(chunk, []);
    buckets.get(chunk).push(node);
  };
  for (const node of bodyChildren) {
    const own = node.name === 'seg' ? (node.attrs['xml:id'] || '').match(APP_ID)?.[1]?.split('_')[0] : null;
    const anchors = collateAnchors(node);
    if (own) {
      add(own, node);
      cur = own;
    } else if (anchors.length) {
      add(anchors[0], node);
      cur = anchors[0];
    } else if (cur) {
      add(cur, node);
    }
  }
  return buckets;
}

// --------------------------------------------------------------- unit names
const ROMAN = { i: 1, v: 5, x: 10, l: 50, c: 100 };
function romanToInt(s) {
  if (!s) return 0;
  const t = s.toLowerCase();
  let total = 0;
  for (let i = 0; i < t.length; i++) {
    const v = ROMAN[t[i]] || 0;
    const next = ROMAN[t[i + 1]] || 0;
    total += v < next ? -v : v;
  }
  return total;
}
function toRoman(n) {
  const map = [
    [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'],
    [5, 'v'], [4, 'iv'], [1, 'i'],
  ];
  let out = '';
  for (const [v, s] of map) while (n >= v) { out += s; n -= v; }
  return out.toUpperCase();
}

function unitLabel(id) {
  const vol = id.match(/^vol_(\d+)_(.+)$/);
  const rest = vol ? vol[2] : id;
  const prefix = vol ? `Vol. ${toRoman(Number(vol[1]))} — ` : '';
  if (/^introduction_preface$|^preface$/.test(rest)) return `${prefix}Prefazione`;
  const letter = rest.match(/^letter_([ivxlcd]+)$/);
  if (letter) return `${prefix}Lettera ${letter[1].toUpperCase()}`;
  const chapter = rest.match(/^chapter_([ivxlcd]+)$/);
  if (chapter) return `${prefix}Capitolo ${toRoman(romanToInt(chapter[1]))}`;
  const ms = rest.match(/^box_c(\d+)_(.+)$/);
  if (ms) {
    const inner = ms[2]
      .replace(/^from_chapter_(\d+)$/, 'da cap. $1')
      .replace(/^chapt_(\d+)$/, 'cap. $1')
      .replace(/^chapter_(\d+)$/, 'cap. $1')
      .replace(/^chap_(\d+)$/, 'cap. $1')
      .replace(/^vol_ii_chap_i$/, 'vol. II cap. I')
      .replace(/^walton_in_continuation$/, 'Walton, continuazione')
      .replace(/^ch_v(\d+)$/, 'cap. V–$1');
    return `Box C${ms[1]} — ${inner}`;
  }
  return id;
}

function unitKey(id) {
  const vol = id.match(/^vol_(\d+)_(.+)$/);
  const body = vol ? vol[2] : id;
  const v = vol ? Number(vol[1]) : 1;
  if (/preface/.test(body)) return [v, 0, 0];
  const letter = body.match(/^letter_([ivxlcd]+)$/);
  if (letter) return [v, 1, romanToInt(letter[1])];
  const chapter = body.match(/^chapter_([ivxlcd]+)$/);
  if (chapter) return [v, 2, romanToInt(chapter[1])];
  const ms = body.match(/^box_c(\d+)_(.*)$/);
  if (ms) {
    const n = Number((ms[2].match(/(\d+)$/) || [])[1] || 0);
    return [900 + Number(ms[1]), 3, n];
  }
  return [9999, 9, 0];
}
function cmpUnits(a, b) {
  const ka = unitKey(a);
  const kb = unitKey(b);
  for (let i = 0; i < 3; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i];
  return a.localeCompare(b);
}

// ------------------------------------------------------------- build: pages
function readChapters() {
  const files = fs.readdirSync(CHAP_DIR).filter((f) => f.endsWith('.xml'));
  /** witnessId -> unitId -> { file, chunks:Set, segs:Map } */
  const pages = {};
  const unitChunks = {};
  for (const w of WITNESSES) pages[w.id] = {};
  for (const file of files) {
    const wit = (file.match(/^f([A-Za-z0-9]+)_/) || [])[1];
    const witnessId = CODE_TO_ID[`f${wit}`];
    if (!witnessId) {
      console.warn('skip: unknown witness prefix', file);
      continue;
    }
    const unit = file.replace(/^f[A-Za-z0-9]+_/, '').replace(/\.xml$/, '');
    const xml = fs.readFileSync(path.join(CHAP_DIR, file), 'utf8');
    const tree = buildTree(tokenize(xml));
    const body = find({ name: '#root', children: tree }, 'body');
    if (!body) {
      console.warn('skip: no body', file);
      continue;
    }
    const buckets = splitChunks(body.children);
    const page = { file, unit, chunks: [], segs: {}, html: {} };
    for (const [chunk, nodes] of buckets) {
      const segs = new Map();
      const html = nodes.map((n) => renderNode(n, segs)).join('');
      page.chunks.push(chunk);
      page.html[chunk] = html;
      for (const [k, v] of segs) page.segs[k] = v;
    }
    pages[witnessId][unit] = page;
    for (const chunk of page.chunks) {
      (unitChunks[chunk] ??= []).push({ witness: witnessId, unit });
    }
  }
  return { pages, unitChunks };
}

// ------------------------------------------------------------ build: spine
function tokenCount(n) {
  if (!n) return 0;
  const m = n.match(/'[^']*'/g);
  return m ? m.length : 0;
}

function targetToRef(target) {
  const hash = target.indexOf('#');
  if (hash < 0) return null;
  const url = target.slice(0, hash);
  const id = target.slice(hash + 1);
  const file = url.split('/').pop();
  return { file, id };
}

function readSpine(pages) {
  const chunks = {};
  const files = fs
    .readdirSync(SPINE_DIR)
    .filter((f) => /^spine_C\d+\.xml$/.test(f))
    .sort();
  const missing = [];
  const external = [];
  for (const file of files) {
    const chunkId = file.replace(/^spine_|\.xml$/g, '');
    if (ONLY_CHUNK && chunkId !== ONLY_CHUNK) continue;
    const xml = fs.readFileSync(path.join(SPINE_DIR, file), 'utf8');
    const tree = buildTree(tokenize(xml));
    const apps = [];
    const walk = (node) => {
      if (node.name === 'app') {
        const app = { id: node.attrs['xml:id'] || '', groups: [] };
        for (const g of node.children) {
          if (g.name !== 'rdgGrp') continue;
          const group = { rg: g.attrs['xml:id'] || '', tokens: tokenCount(g.attrs.n), readings: {} };
          for (const r of g.children) {
            if (r.name !== 'rdg') continue;
            const wit = CODE_TO_ID[(r.attrs.wit || '').replace('#', '')];
            const targets = r.children.filter((c) => c.name === 'ptr').map((c) => c.attrs.target);
            if (!wit) continue;
            if (!targets.length) {
              // <rdg wit="#fMS"/> with no pointer: this witness leaves the passage out
              group.readings[wit] = { text: '', target: null, absent: true };
              continue;
            }
            const pieces = [];
            let link = null;
            for (const t of targets) {
              const ref = targetToRef(t);
              if (!ref) {
                external.push({ chunkId, app: app.id, target: t });
                continue;
              }
              const witnessPages = pages[wit];
              const unit = Object.keys(witnessPages).find((u) => witnessPages[u].file === ref.file);
              if (!unit) {
                missing.push({ chunkId, app: app.id, wit, ref: ref.file });
                continue;
              }
              const text = witnessPages[unit].segs[ref.id];
              if (text === undefined) {
                missing.push({ chunkId, app: app.id, wit, ref: `${ref.file}#${ref.id}` });
                continue;
              }
              pieces.push(text);
              link ??= `${unit}#${ref.id}`;
            }
            if (pieces.length) group.readings[wit] = { text: plain(pieces.join(' ')), target: link };
            // the spine points at a segment the chapter file does not contain:
            // keep the reading, mark it, never pretend the witness omits it
            else group.readings[wit] = { text: '', target: link, unresolved: true };
          }
          app.groups.push(group);
        }
        apps.push(app);
        return; // do not descend further
      }
      for (const c of node.children ?? []) walk(c);
    };
    walk({ name: '#root', children: tree });
    chunks[chunkId] = apps;
  }
  return { chunks, missing, external };
}

// ------------------------------------------------------------------- level
/** proxy for the site's edit-distance scale (0-4 shades) */
function levelOf(app) {
  const groups = app.groups.filter((g) => Object.keys(g.readings).length > 0);
  if (!groups.length) return 1;
  const counts = groups.map((g) => g.tokens).filter((n) => n > 0);
  const spread = counts.length ? Math.max(...counts) - Math.min(...counts) : 0;
  let level = Math.min(4, Math.max(1, groups.length));
  if (spread >= 5) level = Math.min(4, level + 1);
  if (spread >= 12) level = 4;
  return level;
}

// -------------------------------------------------------------------- main
function main() {
  if (!fs.existsSync(CHAP_DIR)) {
    console.error(`Missing ${CHAP_DIR}. Run: git clone --depth 1 --filter=blob:none --sparse https://github.com/FrankensteinVariorum/fv-data.git .cache/fv-data`);
    process.exit(1);
  }
  const { pages, unitChunks } = readChapters();
  const { chunks, missing, external } = readSpine(pages);

  fs.mkdirSync(path.join(OUT, 'chunks'), { recursive: true });
  const chunkIds = Object.keys(chunks).sort();

  // index.json
  const units = {};
  for (const w of WITNESSES) {
    units[w.id] = Object.keys(pages[w.id])
      .sort(cmpUnits)
      .map((unit) => ({
        id: unit,
        label: unitLabel(unit),
        chunks: [...new Set(pages[w.id][unit].chunks)].sort(),
      }));
  }
  const index = {
    built: new Date().toISOString(),
    editions: WITNESSES.map(({ id, label, sub, color }) => ({ id, label, sub, color })),
    units,
    chunks: chunkIds.map((id) => ({ id, apps: chunks[id].length })),
  };
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index));

  // optional translation plugin: a missing i18n/ folder is a normal state
  const plugins = buildPlugins(ROOT, OUT);

  // chunks
  const sizes = {};
  const appCount = {};
  for (const [chunkId, apps] of Object.entries(chunks)) {
    const texts = {};
    for (const w of WITNESSES) {
      texts[w.id] = [];
      for (const { witness, unit } of unitChunks[chunkId] ?? []) {
        if (witness !== w.id) continue;
        texts[w.id].push({ unit, html: pages[w.id][unit].html[chunkId] });
      }
      texts[w.id].sort((a, b) => cmpUnits(a.unit, b.unit));
    }
    const apparatus = apps.map((app) => ({
      id: app.id,
      level: levelOf(app),
      groups: app.groups,
    }));
    const json = JSON.stringify({ id: chunkId, texts, apparatus });
    fs.writeFileSync(path.join(OUT, 'chunks', `${chunkId}.json`), json);
    sizes[chunkId] = json.length;
    appCount[chunkId] = apparatus.length;
  }

  // search index: flat app list + postings per word
  const STOP = new Set(
    ('the and of to a in that it is was his her i you my me with for on as he she but not at be this had have ' +
      'which from him they all by an are were so we their what when your who will one would there if no them been ' +
      'being do did does can could shall should may might must upon into than then thus yet nor or was not').split(/\s+/),
  );
  const appIds = [];
  const appChunk = [];
  const snippets = [];
  const postings = new Map();
  chunkIds.forEach((cid, ci) => {
    for (const app of chunks[cid]) {
      const code = appIds.length;
      appIds.push(app.id);
      appChunk.push(ci);
      // one short excerpt per passage: every distinct reading, so the searched
      // word is inside it whichever witness carries it (max four per passage)
      const seen = new Set();
      const parts = [];
      for (const group of app.groups) {
        for (const reading of Object.values(group.readings)) {
          if (!reading.text || seen.has(reading.text)) continue;
          seen.add(reading.text);
          parts.push(reading.text);
        }
      }
      // full text: readings are short fragments (0.47 MB in all, 242 above 220 chars),
      // and the app cuts the window around the searched word
      snippets.push(parts.join(' · '));
      const found = new Set();
      for (const group of app.groups) {
        for (const reading of Object.values(group.readings)) {
          if (!reading.text) continue;
          for (const word of reading.text.toLowerCase().match(/[a-zà-ÿ']{3,}/g) ?? []) {
            if (!STOP.has(word)) found.add(word);
          }
        }
      }
      for (const word of found) {
        if (!postings.has(word)) postings.set(word, []);
        postings.get(word).push(code);
      }
    }
  });
  const words = {};
  for (const word of [...postings.keys()].sort()) words[word] = postings.get(word);
  const searchJson = JSON.stringify({ chunks: chunkIds, appIds, appChunk, snippets, words });
  fs.writeFileSync(path.join(OUT, 'search.json'), searchJson);

  const report = {
    built: index.built,
    searchBytes: searchJson.length,
    searchWords: Object.keys(words).length,
    chunks: chunkIds.length,
    apps: Object.values(appCount).reduce((a, b) => a + b, 0),
    appsPerChunk: appCount,
    bytesPerChunk: sizes,
    totalBytes: Object.values(sizes).reduce((a, b) => a + b, 0),
    unresolvedReadings: missing,
    externalTargets: external,
  };
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));

  console.log(`index.json      ${(fs.statSync(path.join(OUT, 'index.json')).size / 1024).toFixed(1)} KB`);
  console.log(`chunks          ${report.chunks}`);
  console.log(`apparatus units ${report.apps}`);
  console.log(`chunk total     ${(report.totalBytes / 1024 / 1024).toFixed(2)} MB`);
  console.log(`unresolved      ${missing.length} (spine pointer without a segment in the chapter file)`);
  console.log(`external ptrs   ${external.length}`);
  console.log(`plugins         ${plugins.length ? plugins.map((p) => `${p.lang} (${p.chunks.length} chunk)`).join(', ') : 'nessuno'}`);
  for (const [id, size] of Object.entries(sizes).sort()) {
    console.log(`  ${id}  ${(size / 1024).toFixed(0)} KB  (${appCount[id]} app)`);
  }
}

main();
