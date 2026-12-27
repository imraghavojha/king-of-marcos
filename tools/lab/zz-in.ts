// Scratch of mission 11: is there room for the truck on the thieves' way over the grass, and how steep is it. zz-in.ts
import { levelFor } from './level.ts'; import { Game } from '../../src/sim/index.ts';
import { track, nearest } from '../../content/missions/11-last-mile/wheel.ts'; import { IN } from '../../content/missions/11-last-mile/into.ts'; import { roads } from '../../content/missions/11-last-mile/places.ts';
const g: any = new Game({ mission: '11-last-mile', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] } as any, (await levelFor('11-last-mile'))() as any), w = g.world, t = track(IN), n = t.x.length - 1;
let y = w.groundHeight(t.x[900], t.z[900], -20), bad = 0, up = 0; console.log('length', t.length, 'grass begins', nearest(t, ...(roads.grass[1] as [number, number])));
for (let i = 901; i < n; i++) { const dx = t.x[i + 1] - t.x[i], dz = t.z[i + 1] - t.z[i], d = Math.hypot(dx, dz) || 1, h = w.groundHeight(t.x[i], t.z[i], y + 1.5), s = (h - y) / 2; up = Math.max(up, Math.abs(s)); y = h; const said: string[] = [];
  // As the car itself asks: with its bumper, from the height its wheels are at.
  for (const lane of [-2, -1, 0, 1, 2]) if (w.blocked(t.x[i] + dx / d * 1.6 - dz / d * lane, h, t.z[i] + dz / d * 1.6 + dx / d * lane, 1.05, 1.5, true)) { const b = w.boxes[w.stopped]; said.push(String(lane) + (lane ? '' : b ? ` ${b.b} ${b.panel.kind} ${b.panel.center.map((q: number) => q.toFixed(1))} half ${b.panel.half.map((q: number) => q.toFixed(1))}` : ' ?')); } for (const turn of [-0.3, -0.15, 0.15, 0.3]) { const a = Math.atan2(-dx, -dz) + turn; if (w.blocked(t.x[i] - Math.sin(a) * 1.6, h, t.z[i] - Math.cos(a) * 1.6, 1.05, 1.5, true)) said.push('turned ' + turn); }
  for (const lane of [-4.5, 4.5]) if (w.blocked(t.x[i] - dz / d * lane, h + 0.5, t.z[i] + dx / d * lane, 0.4, 1.8)) said.push('horse ' + lane);
  if (said.length || Math.abs(s) > 0.45) { bad++; console.log(i, t.x[i].toFixed(0), t.z[i].toFixed(0), 'y', h.toFixed(1), 'slope', s.toFixed(2), 'blocked at', said.join(' ')); } }
console.log('bad', bad, 'steepest', up.toFixed(2));
