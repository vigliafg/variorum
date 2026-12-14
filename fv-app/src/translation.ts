/**
 * Translation data. Loaded on demand by plugin.ts only.
 */
export type TrBlock = {
  id: string;
  unit: string;
  from: string | null;
  to: string | null;
  text: string;
  status?: string;
  /** true when the sentence comes from the base witness, not from this witness */
  inherited?: boolean;
  /** the text diverges here: no sentence, only a sign */
  diverges?: boolean;
};

export type TrGloss = { app: string; rg: string; text: string };

export type TrChunk = { witnesses: Record<string, TrBlock[]>; glosses?: TrGloss[] };

const cache = new Map<string, TrChunk | null>();

export async function loadTrChunk(folder: string, chunk: string): Promise<TrChunk | null> {
  const key = `${folder}/${chunk}`;
  if (cache.has(key)) return cache.get(key) ?? null;
  try {
    const res = await fetch(
      new URL(`data/i18n/${folder}/chunks/${chunk}.json`, document.baseURI).href,
      { cache: 'no-cache' },
    );
    if (!res.ok) {
      cache.set(key, null);
      return null;
    }
    const json = (await res.json()) as TrChunk;
    cache.set(key, json);
    return json;
  } catch {
    cache.set(key, null);
    return null;
  }
}

/** key: "<app>|<rg>" */
export function glossMap(chunk: TrChunk | null): Record<string, string> {
  const out: Record<string, string> = {};
  for (const gloss of chunk?.glosses ?? []) out[`${gloss.app}|${gloss.rg}`] = gloss.text;
  return out;
}
