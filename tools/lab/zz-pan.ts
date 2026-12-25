import { levelFor } from './level.ts';
import { Game } from '../../src/sim/index.ts';
const g = new Game({ seed: 1, mission: '11-last-mile', players: [{ id: 0, name: '', character: 'raghav' }] } as any, (await levelFor('11-last-mile'))() as any), w = g.world as any;
const loc = (p: number[]) => { const dx = p[0] + 614.23, dz = p[2] + 25.24; return [-0.7037 * dx - 0.7105 * dz, 0.7105 * dx - 0.7037 * dz, p[1]]; };
let one = 0; const out: string[] = [];
for (const b of w.boxes) { if (b.b !== 51) continue; if (!one++) console.log(JSON.stringify(b).slice(0, 700)); const [u, v, y] = loc(b.panel.center); if (u > 60 && y > 19) out.push(`${b.panel.kind} u${u.toFixed(1)} v${v.toFixed(1)} y${y.toFixed(2)} size ${JSON.stringify(b.panel.size ?? b.panel.half ?? '')}`); }
console.log(out.sort().join('\n'));
