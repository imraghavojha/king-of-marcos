import type { Game } from './index.ts';
import type { UnitId } from '../shared/types.ts';
import { hidden } from './director.ts';
import { away } from './population.ts';

// The army has a fixed number of slots. An endless game would use them up within two
// hours, so once a quarter is taken, men who fell long ago and far away make room.

/** Duels, birds and smoke find their man by number minus one. These always get a fresh slot. */
const FRESH = new Set<UnitId>(['duelist', 'falconer', 'censer']);

/** Finds room for a group whose slots must lie side by side. Its first slot, or -1. Call close() after spawning. */
export function open(g: Game, units: readonly UnitId[]) {
  const a = g.s.army,
    v = a.view,
    n = units.length,
    fits = v.count + n <= v.id.length;
  a.run = null;
  if (v.count > v.id.length / 4 && !units.some((u) => FRESH.has(u))) {
    const taken = new Uint8Array(v.count);
    for (const q of g.s.acts.squads) taken.fill(1, q.first, q.first + q.count);
    // Whether anybody can see a man takes dozens of lines of sight. So that is asked last, only where enough of them lie side by side,
    // and from the last one on: if he is in view, no group can lie across him.
    const free = (i: number) => !taken[i] && a.hp[i] <= 0 && v.phase[i] >= 1 && away(g, v.x[i], v.z[i]) > 45;
    // From `from` on all of them are free, and nobody sees those before `known`.
    for (let i = 0, from = 0, known = 0; i < v.count; i++) {
      if (!free(i)) from = i + 1;
      if (i - from + 1 < n) continue;
      const least = Math.max(from, known);
      let j = i;
      while (j >= least && hidden(g, v.x[j], v.y[j], v.z[j])) j--;
      if (j >= least) {
        from = j + 1;
        known = i + 1;
        continue;
      }
      a.run = [i - n + 1, i + 1];
      return i - n + 1;
    }
  }
  return fits ? v.count : -1;
}
export function close(g: Game) {
  g.s.army.run = null;
}
/** The slot for the next man, empty. Called by spawn() for each. */
export function slot(g: Game) {
  const a = g.s.army,
    v = a.view;
  if (!a.run || a.run[0] >= a.run[1]) {
    const i = v.count++;
    v.id[i] = i + 1;
    return i;
  }
  const i = a.run[0]++;
  for (const list of [a, v])
    for (const field of Object.values(list)) if (ArrayBuffer.isView(field) && (field as Uint8Array).length === v.id.length) (field as Uint8Array)[i] = 0;
  a.ally[i] = -1;
  a.paths.delete(i);
  // A number nobody has had before. The dead man keeps his, wherever it is still remembered.
  v.id[i] = ++a.serial;
  return i;
}
