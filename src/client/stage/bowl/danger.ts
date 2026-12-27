import { Course, toWorld } from '../../../shared/course.ts';
import { BEAT, course as def, MAST } from '../../../../content/missions/04-new-year/moment.ts';
import { local } from '../../../../content/missions/04-new-year/places.ts';

// Where the mast and the tower come down on the seats, and when, so that whoever sits there is gone a moment earlier.
// Seconds count from the moment the mast begins to fall.

/** Metres of a row, all rows 0.8 apart, that something will lie on, and the second it gets there. */
interface Band { from: number; to: number; at: number }
const ROWS = 40, bands: Partial<Record<'mast' | 'tower', (Band | null)[]>> = {};
function measure(which: 'mast' | 'tower') {
  const run = new Course(def), i = run.piece(which), list: (Band | null)[] = new Array(ROWS).fill(null), slam = BEAT.slam - BEAT.mast;
  run.state.starts[i] = 30;
  // The mast from its first blow on, the tower only when its head comes down.
  const [first, last, later] = which === 'mast' ? [slam - 0.25, BEAT.struck - BEAT.mast + 0.7, 0] : [BEAT.over - BEAT.slam - 0.35, BEAT.over - BEAT.slam + 0.5, slam];
  for (let age = first; age <= last; age += 1 / 15) {
    const pose = run.poseAt(i, 30 + age * 30);
    // Its top floor goes on up the rows by itself, five metres further than it is tall.
    for (let u = 1; u < (which === 'mast' ? MAST.long : 21); u += 0.4) for (const side of which === 'mast' ? [0] : [-2.9, 0, 2.6]) {
      const [x, y, z] = local(toWorld(pose, [0, u, side])), row = Math.round((-40.8 - x) / 0.8);
      if (row < -1 || row >= ROWS || y > 0.56 + row * 0.38 + 4) continue;
      for (const r of [row - 1, row, row + 1]) {
        if (r < 0 || r >= ROWS) continue;
        const b = (list[r] ??= { from: z, to: z, at: age + later }); b.from = Math.min(b.from, z); b.to = Math.max(b.to, z);
      }
    }
  }
  return list;
}
/** What is going to land on this seat: when, and how many metres along the row, to the nearer side, he is safe. */
export function danger(x: number, z: number): { at: number; aside: number; by: 'mast' | 'tower' } | null {
  let worst: { at: number; aside: number; by: 'mast' | 'tower' } | null = null;
  for (const which of ['mast', 'tower'] as const) {
    const b = (bands[which] ??= measure(which))[Math.round((-40.8 - x) / 0.8)];
    if (!b || z < b.from - 1.4 || z > b.to + 1.4) continue;
    const left = b.from - 1.4 - z, right = b.to + 1.4 - z;
    if (!worst || b.at < worst.at) worst = { at: b.at, aside: -left < right ? left : right, by: which };
  }
  return worst;
}
