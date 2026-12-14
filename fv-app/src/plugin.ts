/**
 * Optional translation plugin.
 * The translation module is imported only when the reader turns the plugin on,
 * so an app without translations loads no extra code and makes no extra call.
 */
export type Plugin = {
  id: string;
  kind: string;
  lang: string;
  label: string;
  folder: string;
  chunks: string[];
  /** witness the translation follows; other witnesses reuse it */
  base: string | null;
  method: string | null;
  reviewedBy: string | null;
  translator: string | null;
  licence: string | null;
  revision: string | null;
  note: string | null;
  /** sentences translated per chapter, written by the data build */
  coverage: {
    total: number;
    translated: number;
    chunks: Record<string, { total: number; translated: number }>;
    /** the same count per collation unit: a chapter can span several chunks */
    units?: Record<string, { total: number; translated: number }>;
  } | null;
};

const STORE = 'fv-plugin-lang';

let cache: Plugin[] | null = null;

export async function loadPlugins(): Promise<Plugin[]> {
  if (cache) return cache;
  try {
    const res = await fetch(new URL('data/plugins.json', document.baseURI).href, { cache: 'no-cache' });
    if (!res.ok) {
      cache = [];
      return cache;
    }
    const json = (await res.json()) as { plugins?: Plugin[] };
    cache = json.plugins ?? [];
  } catch {
    cache = [];
  }
  return cache;
}

export function enabledLang(): string | null {
  try {
    return localStorage.getItem(STORE);
  } catch {
    return null;
  }
}

export function setEnabledLang(lang: string | null): void {
  try {
    if (lang) localStorage.setItem(STORE, lang);
    else localStorage.removeItem(STORE);
  } catch {
    // private mode: the plugin still works for this session
  }
}

let module: typeof import('./translation.js') | null = null;

/** lazy: the translation code is fetched only on first use */
export async function translation(): Promise<typeof import('./translation.js')> {
  if (!module) module = await import('./translation.js');
  return module;
}
