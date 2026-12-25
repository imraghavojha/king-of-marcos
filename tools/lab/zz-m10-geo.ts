import { levelFor } from './level.ts';
import { Game } from '../../src/sim/index.ts';
const g = new Game({ seed: 3, mission: '10-epiphany', players: [{ id: 0, name: '', character: 'raghav' }] } as any, (await levelFor('10-epiphany'))()); const w: any = g.world;
const b = (w as any).boxes as any; const rows: string[] = [];
for (const q of b) { const [x, y, z] = q.panel.center; if (Math.abs(x + 180) < 7 && z > 655 && z < 735 && y > -19 && y < 2) rows.push([z.toFixed(1), x.toFixed(1), y.toFixed(1), q.panel.kind, q.panel.surface, q.panel.half.map((v: number) => v.toFixed(1)).join('/'), q.panel.pitch?.toFixed(2), 'b' + q.b].join(' ')); }
rows.sort((a, c) => parseFloat(a) - parseFloat(c)); console.log(rows.length); console.log(rows.join('\n'));
for (let z = 660; z < 726; z += 3) console.log(z, [-184, -180.3, -177].map((x) => w.groundHeight(x, z, 0).toFixed(1)).join(' '));
process.stdout.write('', () => process.exit(0));
