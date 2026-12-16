/**
 * Offline pack.
 * The service worker keeps responses in Cache Storage; this module only
 * registers it, reports how much is stored, and asks for a full download.
 */
const CACHE = 'fv-data-v3';

export type PackState = 'unsupported' | 'none' | 'partial' | 'complete';

export function swSupported(): boolean {
  return 'serviceWorker' in navigator && 'caches' in window;
}

export function registerSW(): void {
  if (!swSupported()) return;
  navigator.serviceWorker
    .register(new URL('sw.js', document.baseURI).href, { scope: './' })
    .catch(() => null);
}

export type PackPlugin = {
  folder: string;
  chunks: string[];
};

export function dataUrls(chunkIds: string[], plugins: PackPlugin[] = []): string[] {
  const urls = [
    new URL('data/index.json', document.baseURI).href,
    new URL('data/search.json', document.baseURI).href,
    new URL('data/plugins.json', document.baseURI).href,
    ...chunkIds.map((id) => new URL(`data/chunks/${id}.json`, document.baseURI).href),
  ];
  for (const plugin of plugins) {
    urls.push(new URL(`data/i18n/${plugin.folder}/review.json`, document.baseURI).href);
    for (const id of plugin.chunks) {
      urls.push(new URL(`data/i18n/${plugin.folder}/chunks/${id}.json`, document.baseURI).href);
    }
  }
  return [...new Set(urls)];
}

/**
 * URLs of the app shell already loaded by the page: document, scripts, styles
 * and the translation module once `translation()` has resolved. The page
 * caches them itself because on the first visit the worker is not yet in
 * control of the requests.
 */
export function shellUrls(): string[] {
  const urls = new Set<string>();
  urls.add(new URL('./', document.baseURI).href);
  for (const el of Array.from(document.querySelectorAll<HTMLScriptElement>('script[src]'))) {
    urls.add(new URL(el.src, document.baseURI).href);
  }
  for (const el of Array.from(document.querySelectorAll<HTMLLinkElement>('link[href]'))) {
    urls.add(new URL(el.href, document.baseURI).href);
  }
  for (const entry of performance.getEntriesByType('resource') as PerformanceResourceTiming[]) {
    try {
      const parsed = new URL(entry.name);
      if ((parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.origin === location.origin && !parsed.pathname.includes('/data/')) {
        urls.add(parsed.href);
      }
    } catch {
      // ignore non-URL resource names
    }
  }
  return [...urls];
}

async function cacheShell(): Promise<void> {
  if (!('caches' in window)) return;
  // In development Vite serves a CSS file as a JS module if the request does
  // not ask for CSS. Without this header the stylesheet in cache would be
  // JavaScript and the page would lose its styles offline.
  const stylesheets = new Set(
    Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel~="stylesheet"][href]')).map((el) =>
      new URL(el.href, document.baseURI).href,
    ),
  );
  try {
    const cache = await caches.open(CACHE);
    for (const url of shellUrls()) {
      try {
        const res = await fetch(url, {
          cache: 'no-cache',
          headers: stylesheets.has(url) ? { Accept: 'text/css,*/*;q=0.1' } : undefined,
        });
        const isCss = !stylesheets.has(url) || /text\/css/i.test(res.headers.get('content-type') ?? '');
        if (res.ok && isCss) await cache.put(url, res.clone());
      } catch {
        // optional resource: the pack can still work without it
      }
    }
    const manifestLink = document.querySelector<HTMLLinkElement>('link[rel="manifest"][href]');
    if (manifestLink) {
      try {
        const manifestUrl = new URL(manifestLink.href, document.baseURI).href;
        const manifestRes = await cache.match(manifestUrl, { ignoreVary: true });
        if (manifestRes) {
          const manifest = (await manifestRes.json()) as { icons?: Array<{ src?: string }> };
          for (const icon of manifest.icons ?? []) {
            if (!icon.src) continue;
            const iconUrl = new URL(icon.src, manifestUrl);
            if (iconUrl.origin !== location.origin) continue;
            // HTML-linked icons are already cached by the loop above.
            if (await cache.match(iconUrl.href)) continue;
            const res = await fetch(iconUrl.href, { cache: 'no-cache' });
            if (res.ok) await cache.put(iconUrl.href, res.clone());
          }
        }
      } catch {
        // optional manifest icons: the pack can still work without them
      }
    }
  } catch {
    // Cache Storage unavailable: the data pack still works when online
  }
}

export async function packState(chunkIds: string[], plugins: PackPlugin[] = []): Promise<PackState> {
  if (!swSupported()) return 'unsupported';
  const urls = dataUrls(chunkIds, plugins);
  let hit = 0;
  for (const url of urls) {
    if (await caches.match(url)) hit++;
  }
  if (hit === 0) return 'none';
  return hit === urls.length ? 'complete' : 'partial';
}

export function downloadPack(
  chunkIds: string[],
  plugins: PackPlugin[],
  onProgress: (done: number, total: number) => void,
): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    if (!swSupported()) return resolve(false);
    const urls = dataUrls(chunkIds, plugins);
    void navigator.serviceWorker.ready.then(async (registration) => {
      const worker = registration.active ?? navigator.serviceWorker.controller;
      if (!worker) return resolve(false);
      let settled = false;
      let listener: ((event: MessageEvent) => void) | null = null;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        if (listener) navigator.serviceWorker.removeEventListener('message', listener);
        resolve(ok);
      };
      try {
        if (!navigator.serviceWorker.controller) {
          await new Promise<void>((resolveClaim) => {
            let done = false;
            const claimed = () => {
              if (done) return;
              done = true;
              clearTimeout(timer);
              navigator.serviceWorker.removeEventListener('controllerchange', claimed);
              resolveClaim();
            };
            const timer = setTimeout(claimed, 1500);
            navigator.serviceWorker.addEventListener('controllerchange', claimed);
            worker.postMessage({ type: 'fv-claim' });
          });
        }
        await cacheShell();
        const onMessage = (event: MessageEvent) => {
          const data = event.data as { type?: string; done?: number; total?: number; failed?: number };
          if (data?.type === 'fv-pack-progress') onProgress(data.done ?? 0, data.total ?? urls.length);
          if (data?.type === 'fv-pack-done') finish((data.failed ?? 0) === 0);
        };
        listener = onMessage;
        navigator.serviceWorker.addEventListener('message', onMessage);
        worker.postMessage({ type: 'fv-pack', urls });
        setTimeout(() => finish(false), 180_000);
      } catch {
        finish(false);
      }
    });
  });
}

export { CACHE };
