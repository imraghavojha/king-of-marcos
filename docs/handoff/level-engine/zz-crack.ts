// zz-crack.ts: the ground of mission 6 round the crack at (615.4058, -35.51, 109.0849), in steps of 1 mm along x and z, as walk() in population.ts asks for it.
import { levelFor } from '../lab/level.ts';
import { Game } from '../../src/sim/index.ts';
const mission = '06-home-court', g: any = new Game({ seed: 1, mission, players: [{ id: 0, name: '', character: 'raghav' }] } as any, (await levelFor(mission))()), w = g.world, [X, Y, Z] = [615.4058, -35.51, 109.0849];
let low = Infinity, holes = 0, n = 0; const at: string[] = [];
for (let i = -150; i <= 150; i++) for (let j = -150; j <= 150; j++) { const x = X + i / 1000, z = Z + j / 1000, y = w.groundHeight(x, z, Y + 0.6); n++; low = Math.min(low, y); if (Y - y > 1.5) { holes++; if (at.length < 5) at.push(`${x.toFixed(4)},${z.toFixed(4)}: ${y.toFixed(2)}`); } }
console.log('at the point', w.groundHeight(X, Z, Y + 0.6).toFixed(3), '| points', n, 'holes', holes, 'lowest', low.toFixed(2), at.join(' | '));
