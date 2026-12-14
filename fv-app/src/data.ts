export type Edition = { id: string; label: string; sub: string; color: string };

export type Unit = { id: string; label: string; chunks: string[] };

export type Index = {
  built: string;
  editions: Edition[];
  units: Record<string, Unit[]>;
  chunks: { id: string; apps: number }[];
};

export type SearchIndex = {
  chunks: string[];
  appIds: string[];
  appChunk: number[];
  /** short excerpt of each passage, same order as appIds */
  snippets?: string[];
  words: Record<string, number[]>;
};

export type Reading = { text: string; target: string | null; absent?: boolean; unresolved?: boolean };

export type Group = { rg: string; tokens: number; readings: Record<string, Reading> };

export type Variant = { id: string; level: number; groups: Group[] };

export type TextPiece = { unit: string; html: string };

export type Chunk = {
  id: string;
  texts: Record<string, TextPiece[]>;
  apparatus: Variant[];
};

const cache = new Map<string, unknown>();

function url(file: string): string {
  // relative to the page, not to the hash: works from a web root,
  // a Capacitor asset folder or a desktop shell.
  return new URL(`data/${file}`, document.baseURI).href;
}

async function getJson<T>(file: string): Promise<T> {
  const hit = cache.get(file);
  if (hit) return hit as T;
  const res = await fetch(url(file), { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Impossibile caricare ${file} (${res.status})`);
  const data = (await res.json()) as T;
  cache.set(file, data);
  return data;
}

export function loadIndex(): Promise<Index> {
  return getJson<Index>('index.json');
}

export function loadChunk(id: string): Promise<Chunk> {
  return getJson<Chunk>(`chunks/${id}.json`);
}

/**
 * Loads every chunk that holds a unit and joins them into one chunk for that
 * unit. A chapter can be cut across two or three chunks; reading only the
 * first one would show a part of the chapter.
 */
export async function loadUnitChunks(ids: string[], unit: string): Promise<Chunk> {
  const parts = await Promise.all(ids.map(loadChunk));
  const texts: Record<string, TextPiece[]> = {};
  for (const part of parts) {
    for (const [witness, pieces] of Object.entries(part.texts)) {
      const kept = pieces.filter((piece) => piece.unit === unit);
      if (!kept.length) continue;
      (texts[witness] ??= []).push(...kept);
    }
  }
  return { id: ids.join('+'), texts, apparatus: parts.flatMap((part) => part.apparatus) };
}

export function variantsById(chunk: Chunk | null): Map<string, Variant> {
  const map = new Map<string, Variant>();
  for (const v of chunk?.apparatus ?? []) map.set(v.id, v);
  return map;
}

export function levelMap(chunk: Chunk | null): Record<string, number> {
  const out: Record<string, number> = {};
  for (const v of chunk?.apparatus ?? []) out[v.id] = v.level;
  return out;
}

export function editionOf(index: Index | null, id: string): Edition | undefined {
  return index?.editions.find((e) => e.id === id);
}

export function loadSearch(): Promise<SearchIndex> {
  return getJson<SearchIndex>('search.json');
}

export type SearchHit = { chunk: string; app: string; snippet: string };

/** prefix search over the variant passages */
export function searchWords(index: SearchIndex, query: string, limit = 60): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const words = Object.keys(index.words);
  let lo = 0;
  let hi = words.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (words[mid] < q) lo = mid + 1;
    else hi = mid;
  }
  const hits: SearchHit[] = [];
  const seen = new Set<number>();
  for (let i = lo; i < words.length && hits.length < limit; i++) {
    const word = words[i];
    if (!word.startsWith(q)) break;
    for (const code of index.words[word]) {
      if (seen.has(code)) continue;
      const app = index.appIds[code] ?? '';
      const chunk = index.chunks[index.appChunk[code]] ?? '';
      if (!app || !chunk) continue;
      seen.add(code);
      hits.push({ chunk, app, snippet: index.snippets?.[code] ?? '' });
      if (hits.length >= limit) break;
    }
  }
  return hits;
}

/** unit to open for a chunk, choosing the first witness that covers it */
export function unitForChunk(index: Index | null, chunk: string): { witness: string; unit: string } | null {
  if (!index) return null;
  for (const edition of index.editions) {
    const unit = (index.units[edition.id] ?? []).find((u) => u.chunks.includes(chunk));
    if (unit) return { witness: edition.id, unit: unit.id };
  }
  return null;
}
