import type { Game } from './index.ts';
import type { UnitId } from '../shared/types.ts';
import { clearance, enters, outside, DEPARTURE } from './continuity.ts';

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
    const distance = new Float64Array(v.count), bodies: number[] = [], taken = new Uint8Array(v.count);
    let best = -1, score = 0;
    for (let i = 0; i < v.count; i++) {
      distance[i] = clearance(g, v.x[i], v.z[i]);
      if (a.fallen[i] && a.hp[i] <= 0 && v.phase[i] >= 1) bodies.push(i);
    }
    bodies.sort((i, j) => distance[i] - distance[j]);
    // Only when not a single slot is left, in a small town where nothing is as far away as that, those make room who fell more than a minute ago and
    // lie where nobody can look or could have looked in the last ten seconds. Else no enemy ever came again.
    for (const last of fits ? [false] : [false, true]) {
      const near = last ? 32 : DEPARTURE, gone = last ? (x: number, y: number, z: number) => enters(g, x, y, z) : (x: number, y: number, z: number) => outside(g, x, y, z, DEPARTURE);
      taken.fill(0);
      for (const q of g.s.acts.squads) taken.fill(1, q.first, q.first + q.count);
      for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 || v.phase[i] < 1 || (a.fallen[i] && g.s.time + 1 - a.fallen[i] < (last ? 60 : 180) * 30)) taken[i] = 1;
      // Keep the nearest sixty actual casualties even in a very long fight.
      for (let k = 0; k < Math.min(last ? 30 : 60, bodies.length); k++) taken[bodies[k]] = 1;
      for (let i = 0, run = 0; i < v.count; i++) {
        if (taken[i] || distance[i] <= near ** 2) { run = 0; continue; }
        if (++run < n) continue;
        const first = i - n + 1;
        let d = Infinity;
        for (let j = first; j <= i; j++) d = Math.min(d, distance[j]);
        if (d <= score) continue;
        let j = i;
        while (j >= first && gone(v.x[j], v.y[j], v.z[j])) j--;
        if (j < first) { score = d; best = first; }
        else run = i - j;
      }
      if (best >= 0) break;
    }
    if (best >= 0) {
      a.run = [best, best + n];
      return best;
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
