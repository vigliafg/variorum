/** App id helpers. Always loaded: no data, no fetch. */

export type Range = { from: string | null; to: string | null };

function key(app: string): { chunk: string; n: number } | null {
  const m = app.match(/^(C\d+)_app(\d+)$/);
  return m ? { chunk: m[1], n: Number(m[2]) } : null;
}

/** does the range [from..to] cover the apparatus id? */
export function covers(range: Range, app: string | null | undefined): boolean {
  if (!app || !range.from || !range.to) return false;
  const a = key(app);
  const from = key(range.from);
  const to = key(range.to);
  if (!a || !from || !to) return false;
  return a.chunk === from.chunk && a.chunk === to.chunk && a.n >= from.n && a.n <= to.n;
}
