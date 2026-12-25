import { levelFor } from './level.ts';
import { Game } from '../../src/sim/index.ts';
import { uv } from '../../content/missions/11-last-mile/garage.ts';
const g = new Game({ seed: 1, mission: '11-last-mile', players: [{ id: 0, name: '', character: 'raghav' }] } as any, (await levelFor('11-last-mile'))() as any), w = g.world as any;
const D = 18*2.055;
for (const q of [-1.5, 0, 1.5]) console.log(q, Array.from({ length: 10 }, (_, i) => { const d = D + i * 2; const [x,,z] = uv(67+.825*d+.565*q, -4.5-.565*d+.825*q, 0); return w.groundHeight(x, z, 11.5).toFixed(2); }).join(' '));
for (const [u, v] of [[88,-23],[88,-15],[92,-26],[85,-12]]) { const [x,,z]=uv(u,v,0); console.log(u,v,w.groundHeight(x,z,12).toFixed(2)); }
