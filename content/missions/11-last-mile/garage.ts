import type { CourseDef, Key } from '../../../src/shared/course.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

// The car park at the student centre, four storeys. On each of them the ramp goes up the middle, and beside it one comes back to the foot of the
// next. The thieves know it, and they do not know that it only leads up. All of it is in metres of the world; the building is `lbj-garage`.
export const STOREYS = [14.05, 17.67, 21.29, 24.91];
const FOOT = [-614.23, -25.24] as const, CREST = [-640.97, -52.24] as const;
/** From the crest round to the foot again. Worked out against the building: a metre and a half free on every side. */
const BACK: [number, number][] = [[-644, -55], [-645.4, -53], [-644.2, -50], [-642, -46.6], [-640, -42.5], [-637, -38.4], [-634, -35], [-630, -31], [-626, -27], [-622.5, -23.6], [-618, -21.7], [-614, -21.6], [-611.5, -22.5]];
/** The way of the truck: a point about every two metres, with its height. `turns` storeys up. */
export function wayUp(turns = 3): Vec3[] {
  const raw: Vec3[] = [];
  for (let k = 0; k < turns; k++) {
    const y = STOREYS[k], up = STOREYS[k + 1];
    raw.push([FOOT[0], y, FOOT[1]], [CREST[0], up, CREST[1]]);
    if (k < turns - 1) for (const [x, z] of BACK) raw.push([x, up, z]);
  }
  // Corners cut twice: a truck has no hinges.
  let line = raw;
  for (let n = 0; n < 2; n++) line = [line[0], ...line.flatMap((p, i): Vec3[] => { const q = line[i + 1]; return q ? [[0.75 * p[0] + 0.25 * q[0], 0.75 * p[1] + 0.25 * q[1], 0.75 * p[2] + 0.25 * q[2]], [0.25 * p[0] + 0.75 * q[0], 0.25 * p[1] + 0.75 * q[1], 0.25 * p[2] + 0.75 * q[2]]] : [p]; })];
  const out: Vec3[] = [line[0]];
  let left = 2;
  for (let i = 1; i < line.length; i++) {
    let from = line[i - 1];
    for (;;) {
      const d = Math.hypot(...line[i].map((v, j) => v - from[j]));
      if (d < left) { left -= d; break; }
      from = from.map((v, j) => v + ((line[i][j] - v) * left) / d) as Vec3;
      out.push(from);
      left = 2;
    }
  }
  return out;
}
/** Metres a second on the ramp and round the pillars. */
export const PACE = 9.5;
export function drive(way: readonly Vec3[]): Key[] {
  const [x, y, z] = way[0];
  let yaw = 0, t = 0;
  return way.map((p, i) => {
    const a = way[Math.max(0, i - 1)], b = way[Math.min(way.length - 1, i + 1)], flat = Math.hypot(b[0] - a[0], b[2] - a[2]), to = Math.atan2(a[0] - b[0], a[2] - b[2]);
    // Never the long way round.
    const turn = i ? Math.atan2(Math.sin(to - yaw), Math.cos(to - yaw)) : 0;
    yaw = i ? yaw + turn : to;
    if (i) t += Math.hypot(...p.map((v, j) => v - way[i - 1][j])) / (PACE * (1 - Math.min(0.45, Math.abs(turn) * 1.4)));
    return { t: +t.toFixed(3), move: [p[0] - x, p[1] - y, p[2] - z], turn: [yaw, Math.atan2(b[1] - a[1], flat || 1), -Math.max(-0.05, Math.min(0.05, turn * 0.25))], ease: 'linear' };
  });
}
const WAY = wayUp();
export const garage: CourseDef = {
  pit: 6,
  pieces: [
    { id: 'truck', vehicle: 'truck', aboard: 'seats', at: WAY[0], blocks: [], keys: drive(WAY) },
    {
      // The bed one stands on. The truck itself is no floor once a piece has it.
      id: 'bed', on: 'truck', at: [0, 0, 0], keys: [],
      blocks: [
        { at: [0, 0.62, 1.75], half: [0.86, 0.1, 1.12], look: 'none', surface: 'metal' },
        // Higher than one sees them: over boards of half a metre everybody climbs without wanting to. One shoots over these at whoever rides beside it.
        // And as thick as a step in one tick is long, with closed corners: in the first bend somebody went through the thin ones.
        ...[-1.13, 1.13].map((x) => ({ at: [x, 1.2, 1.75] as Vec3, half: [0.27, 0.5, 1.65] as Vec3, look: 'none' as const, surface: 'metal' as const })),
        { at: [0, 1.2, 3.14], half: [1.4, 0.5, 0.27], look: 'none', surface: 'metal' },
        { at: [0, 1.1, 0.4], half: [1.4, 0.6, 0.24], look: 'none', surface: 'metal' },
      ],
    },
  ],
  lines: [{ id: 'seats', kind: 'climb', on: 'truck', out: [0, 1], points: [[-0.4, 0.3, 0], [0.4, 0.3, 0], [0.4, 0.9, 1.2], [0, 0.9, 2.2]], speed: 1 }],
};
