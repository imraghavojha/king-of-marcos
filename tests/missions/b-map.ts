// node --experimental-strip-types tests/missions/b-map.ts <mission> x y z [radius] [step]
// Draws the standing room around a point: height above y in tenths, # where a body does not fit, ~ where there is no floor near.
import { city, ground } from './b-places.ts';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
import { Game } from '../../src/sim/index.ts';
const [n, x, y, z, r = 12, step = 0.5] = process.argv.slice(2).map(Number), m = await loadMission(CAMPAIGN[n - 1]);
const g = new Game({ mission: m.id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: { ...m, objectives: [], props: [] }, buildings: city([[x, y, z]], r + 8), ground: ground(), capacity: 3000 }), w = g.world;
console.log('x from', x - r, 'to', x + r, 'left to right; z down');
for (let Z = z - r; Z <= z + r; Z += step) {
  let row = '';
  for (let X = x - r; X <= x + r; X += step) {
    const f = w.groundHeight(X, Z, y + 0.6), d = f - y;
    row += w.blocked(X, f, Z, 0.32, 1.75) ? '#' : d < -1.5 ? '~' : Math.abs(d) < 0.05 ? '.' : d > 0 ? String.fromCharCode(97 + Math.min(25, Math.round(d * 10))) : String.fromCharCode(65 + Math.min(25, Math.round(-d * 10)));
  }
  console.log(Z.toFixed(1).padStart(7), row);
}
