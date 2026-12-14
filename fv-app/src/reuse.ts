/**
 * Reuse of the base translation, passage by passage.
 *
 * A collation variant exists only where the witnesses differ. So a sentence of
 * the base can be reused in another witness when no variant inside its range
 * shows a different reading for that witness.
 */
import type { Chunk } from './data.js';

const cache = new WeakMap<Chunk, Map<string, number[]>>();

function appNumber(app: string | null | undefined): number | null {
  const m = app?.match(/^(C\d+)_app(\d+)$/);
  return m ? Number(m[2]) : null;
}

/** apparatus numbers where this witness does not read the same text as the base */
export function divergentPassages(chunk: Chunk, witness: string, base: string): number[] {
  let byWitness = cache.get(chunk);
  if (!byWitness) {
    byWitness = new Map();
    cache.set(chunk, byWitness);
  }
  const key = `${base}|${witness}`;
  const hit = byWitness.get(key);
  if (hit) return hit;

  const apps: number[] = [];
  for (const variant of chunk.apparatus) {
    const differs = variant.groups.some(
      (group) => group.readings[base]?.text !== group.readings[witness]?.text,
    );
    const number = differs ? appNumber(variant.id) : null;
    if (number !== null) apps.push(number);
  }
  byWitness.set(key, apps);
  return apps;
}

/** does any divergent passage fall inside this sentence range? */
export function divergesInside(apps: number[], from: string | null, to: string | null): boolean {
  const start = appNumber(from);
  const end = appNumber(to);
  if (start === null || end === null) return false;
  return apps.some((number) => number >= start && number <= end);
}
