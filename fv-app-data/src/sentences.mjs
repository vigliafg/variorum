/**
 * Turns the HTML of one witness (already built in chunks/Cxx.json) into
 * paragraphs and sentences. Each sentence keeps the apparatus ids it touches,
 * so the translation can be checked against the variation it belongs to.
 */
const MARK = '\u0001';
const WV = /<span class="wv" data-n="(C\d+_app\d+)"[^>]*>/g;
const MARKER = /\u0001(C\d+_app\d+)\u0001/g;
const PARA = /<p[^>]*>([\s\S]*?)<\/p>/gi;
const ENTITY = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };

/** app segments become \u0001C07_app3\u0001 so a sentence keeps its ids */
function htmlToText(html) {
  return html
    .replace(WV, (_m, app) => ` ${MARK}${app}${MARK} `)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_m, name) => ENTITY[name])
    .replace(/\s+/g, ' ')
    .trim();
}

const SPLIT = /(?<=[.!?…][”»"']?)\s+(?=[A-ZÀ-Ý0-9«“"—\u0001])/;

/** «M. Krepe» is Monsieur, not the end of a sentence: the dot becomes a placeholder */
const ABBREV = /\b(M|Mme|Mlle|Mrs|Mr|Dr|St|Prof|Rev|Capt|Col|Gen|Sr|Jr|Hon|Mt|Fr|vol)\.(?=\s|$)/g;
const HIDDEN_DOT = /\u0002/g;

function splitSentences(text) {
  return text
    .replace(ABBREV, '$1\u0002')
    .split(SPLIT)
    .map((s) => s.replace(HIDDEN_DOT, '.').trim())
    .filter(Boolean);
}

function appNumber(app) {
  return Number((app.match(/_app(\d+)$/) ?? [])[1] ?? 0);
}

function sentencesOf(paragraphHtml) {
  const out = [];
  for (const sentence of splitSentences(htmlToText(paragraphHtml))) {
    const apps = [...sentence.matchAll(MARKER)].map((m) => m[1]);
    const text = sentence.replace(MARKER, '').replace(/\s+/g, ' ').trim();
    if (!text) continue;
    const sorted = [...apps].sort((a, b) => appNumber(a) - appNumber(b));
    out.push({ text, apps: sorted, from: sorted[0] ?? null, to: sorted[sorted.length - 1] ?? null });
  }
  return out;
}

/**
 * Paragraphs of one witness inside a chunk. The paragraph is the unit of work
 * for the translator, so sentence splitting must stop at </p>.
 * @returns {{ unit:string, sentences:{text:string,apps:string[],from:string|null,to:string|null}[] }[]}
 */
export function paragraphsFor(chunk, witness) {
  const out = [];
  for (const piece of chunk.texts?.[witness] ?? []) {
    const parts = [...piece.html.matchAll(PARA)].map((m) => m[1]);
    for (const html of parts.length ? parts : [piece.html]) {
      const sentences = sentencesOf(html);
      if (sentences.length) out.push({ unit: piece.unit, sentences });
    }
  }
  return out;
}

/**
 * @returns {{ id:string, unit:string, from:string|null, to:string|null, apps:string[], text:string }[]}
 */
export function blocksFor(chunk, witness) {
  const blocks = [];
  for (const paragraph of paragraphsFor(chunk, witness)) {
    for (const sentence of paragraph.sentences) {
      blocks.push({
        id: `s${blocks.length + 1}`,
        unit: paragraph.unit,
        from: sentence.from,
        to: sentence.to,
        apps: sentence.apps,
        text: sentence.text,
      });
    }
  }
  return blocks;
}
