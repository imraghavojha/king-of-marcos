// node --experimental-strip-types tests/missions/b-clear.ts x y z [radius]: nearest standing room around a point.
import { city, ground } from './b-places.ts';
import { World } from '../../src/sim/world.ts';
const [x, y, z, r = 5] = process.argv.slice(2).map(Number);
const w = new World(city([[x, y, z]], 60), ground()), out: [number, string][] = [];
for (let a = -r; a <= r; a += 0.5) for (let b = -r; b <= r; b += 0.5) {
  const f = w.groundHeight(x + a, z + b, y + 0.4);
  if (Math.abs(f - y) < 0.3 && !w.blocked(x + a, f, z + b, 0.6, 1.8)) out.push([Math.hypot(a, b), [x + a, f, z + b].map((n) => n.toFixed(2)).join(', ')]);
}
console.log(out.sort((p, q) => p[0] - q[0]).slice(0, 6).map((o) => o[0].toFixed(1) + ' m: ' + o[1]).join('\n') || 'none');
