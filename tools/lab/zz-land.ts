// Scratch of mission 11: the ground where the truck comes down, in the metres of the garage. # wall, T tree, o low thing, digits: height above 10 m
import { levelFor } from './level.ts';
import { Game } from '../../src/sim/index.ts';
import { at, uv, RIDE } from '../../content/missions/11-last-mile/garage.ts';
const g = new Game({ seed: 1, mission: '11-last-mile', players: [{ id: 0, name: '', character: 'raghav' }] } as any, (await levelFor('11-last-mile'))() as any), w = g.world as any;
console.log(Object.fromEntries(Object.entries(at).map(([k, v]) => [k, +(v as number).toFixed(1)])), RIDE.keys.length);
console.log('world keys', Object.keys(w).join(' '));
for (let v = 34; v >= -24; v -= 1.5) { let s = String(v).padStart(6) + ' '; for (let u = 40; u <= 150; u += 1.5) { const [x, , z] = uv(u, v, 0), y = w.groundHeight(x, z, 12.4); s += w.blocked(x, y + 0.5, z, 0.3, 1.4) ? '#' : w.blocked(x, y + 0.2, z, 0.3, 0.3) ? 'o' : w.blocked(x, y + 2, z, 0.5, 4) ? '^' : String(Math.max(0, Math.min(9, Math.round((y - 9) * 2)))); } console.log(s); }
