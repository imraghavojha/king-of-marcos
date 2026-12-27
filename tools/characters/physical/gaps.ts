// Nobody comes apart: how far each bone of dying soldiers is from where it is joined, measured the way the test lab does it (src/client/lab/anatomy.ts).
import { limbs } from '../../../src/client/lab/anatomy.ts';
import { many } from './soldiers.ts';
const MEN = Array.from({ length: 28 }, (_, i) => i);
/** `n` men die within `over` seconds. Pictures in which something is torn, by bone, and the longest distance in metres beyond rest. */
export async function gaps(n = 36, over = 1.2, seconds = 6) {
  const torn = new Map<string, number>(); let pictures = 0, most = 0, where = '', chest = 0, wrapped = false; const p = new Float32Array(84);
  await many(n, over, seconds, (_f, men, _bodies, crowd) => {
    if (wrapped) return; wrapped = true; const set = crowd.setBones.bind(crowd), { parents, rest } = crowd.data.skeletons[0];
    crowd.setBones = (slot: number, rows: Float32Array, ...more: unknown[]) => {
      (set as (...a: unknown[]) => void)(slot, rows, ...more); pictures++; const h = men[slot - 1].outfit.look.height;
      for (let b = 0; b < 28; b++) for (let r = 0; r < 3; r++) { const o = b * 12 + r * 4; p[b * 3 + r] = rows[o] * rest[b * 3] + rows[o + 1] * rest[b * 3 + 1] + rows[o + 2] * rest[b * 3 + 2] + rows[o + 3]; }
      for (const what of limbs({ parents, rest }, p, MEN, 1.25)) { const key = what.replace(/ is .*/, ''); torn.set(key, (torn.get(key) ?? 0) + 1); }
      for (const b of MEN) { const a = parents[b]; if (a < 0) continue; const d = Math.hypot(p[b * 3] - p[a * 3], p[b * 3 + 1] - p[a * 3 + 1], p[b * 3 + 2] - p[a * 3 + 2]) - h * Math.hypot(rest[b * 3] - rest[a * 3], rest[b * 3 + 1] - rest[a * 3 + 1], rest[b * 3 + 2] - rest[a * 3 + 2]); if (Math.abs(d) > most) { most = Math.abs(d); where = `bone ${b} of ${slot}`; } if (b === 3) chest = Math.max(chest, Math.abs(d)); }
    };
  });
  return { pictures, torn: Object.fromEntries(torn), most, where, chest };
}
