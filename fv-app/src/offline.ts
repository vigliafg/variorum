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

export function dataUrls(chunkIds: string[]): string[] {
  return [
    new URL('data/index.json', document.baseURI).href,
    new URL('data/search.json', document.baseURI).href,
    ...chunkIds.map((id) => new URL(`data/chunks/${id}.json`, document.baseURI).href),
  ];
}

export async function packState(chunkIds: string[]): Promise<PackState> {
  if (!swSupported()) return 'unsupported';
  const urls = dataUrls(chunkIds);
  let hit = 0;
  for (const url of urls) {
    if (await caches.match(url)) hit++;
  }
  if (hit === 0) return 'none';
  return hit === urls.length ? 'complete' : 'partial';
}

export function downloadPack(
  chunkIds: string[],
  onProgress: (done: number, total: number) => void,
): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    if (!swSupported()) return resolve(false);
    const urls = dataUrls(chunkIds);
    void navigator.serviceWorker.ready.then((registration) => {
      const worker = registration.active ?? navigator.serviceWorker.controller;
      if (!worker) return resolve(false);
      let settled = false;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        navigator.serviceWorker.removeEventListener('message', listener);
        resolve(ok);
      };
      const listener = (event: MessageEvent) => {
        const data = event.data as { type?: string; done?: number; total?: number; failed?: number };
        if (data?.type === 'fv-pack-progress') onProgress(data.done ?? 0, data.total ?? urls.length);
        if (data?.type === 'fv-pack-done') finish((data.failed ?? 0) === 0);
      };
      navigator.serviceWorker.addEventListener('message', listener);
      worker.postMessage({ type: 'fv-pack', urls });
      setTimeout(() => finish(false), 180_000);
    });
  });
}

export { CACHE };
