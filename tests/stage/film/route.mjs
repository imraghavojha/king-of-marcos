// node --experimental-strip-types tests/stage/film/route.mjs wake: slides a body along the recorder's route in the real level, so that a recording is never wasted on a sofa.
import { walks } from './walks.mjs';
import { level } from '../../missions/m1/level.ts';
import { World } from '../../../src/sim/world.ts';
import mission from '../../../content/missions/01-quiet-hours/index.ts';
const l = level(mission), world = new World(l.buildings, l.ground, []); let at = [3517.84, -25.36, -294.47];
for (const [n, s] of walks[process.argv[2] ?? 'wake'].entries()) {
  if (!s.to) continue; let left = 0;
  for (let i = 0; i < 400; i++) { const dx = s.to[0] - at[0], dz = s.to[1] - at[2]; left = Math.hypot(dx, dz); if (left < 0.3) break; const x = at[0] + dx / left * 0.03, z = at[2] + dz / left * 0.03; if (!world.blocked(x, at[1] + 0.05, at[2], 0.33, 1.75)) at[0] = x; if (!world.blocked(at[0], at[1] + 0.05, z, 0.33, 1.75)) at[2] = z; }
  console.log(n, s.to, left < 0.3 ? 'ok' : `STUCK ${left.toFixed(2)} m short at ${at.map((v) => v.toFixed(2))}`);
}
