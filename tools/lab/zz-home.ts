// Scratch of mission 11: is there room for a car on a street of places.ts, everywhere and in both lanes. zz-home.ts [road]
import { levelFor } from './level.ts'; import { Game } from '../../src/sim/index.ts'; import { track } from '../../content/missions/11-last-mile/wheel.ts'; import { roads, type RoadId } from '../../content/missions/11-last-mile/places.ts';
const g: any = new Game({ mission: '11-last-mile', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] } as any, (await levelFor('11-last-mile'))() as any), w = g.world, t = track(roads[(process.argv[2] ?? 'home') as RoadId]);
let y = 10, last = ''; console.log('length', t.length);
for (let i = 1; i < t.x.length - 1; i++) { const dx = t.x[i + 1] - t.x[i], dz = t.z[i + 1] - t.z[i], d = Math.hypot(dx, dz) || 1, h = w.groundHeight(t.x[i], t.z[i], y + 1.5), s = (h - y) / 2; y = h;
  const said = [-4, -2, 0, 2, 4].filter((lane) => w.blocked(t.x[i] + dx / d * 1.6 - dz / d * lane, h, t.z[i] + dz / d * 1.6 + dx / d * lane, 1.05, 1.5, true)).join(' ') + (i > 1 && Math.abs(s) > 0.3 ? ' steep ' + s.toFixed(2) : '');
  if (said && said !== last) console.log(i, t.x[i].toFixed(0), t.z[i].toFixed(0), 'y', h.toFixed(1), 'lanes', said); last = said; if (i % 100 === 0) console.log('  ', i, t.x[i].toFixed(0), t.z[i].toFixed(0), 'y', h.toFixed(2)); }
