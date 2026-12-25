// Where can somebody stand unseen near a point: squares of the land on that floor, metres, and how many of the points round it see him.
//   node … tools/lab/zz-spots.ts <mission> <act> <x,y,z> <from m> <to m> [seconds to run first]
import { Session } from '../../src/lab/session.ts';
import { levelFor } from './level.ts';
const [m, act, at, lo, hi, run = '2'] = process.argv.slice(2), [X, Y, Z] = at.split(',').map(Number);
const s = new Session({ mission: m, seed: 1, act: act === '-' ? undefined : act, players: [{ id: 0, character: 'raghav', name: '' }] } as any, (await levelFor(m))() as any), g = s.game as any;
const still = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 } as any;
for (let k = 0; k < +run * 30; k++) s.step([{ ...still, seq: k + 1 }], [0, 0]);
const { land, world: w } = g, out: any[] = [];
const eyes = [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].map(([a, b]) => [X + a, Y + 1.5, Z + b]);
const home = land.near([X, Y, Z], 3);
for (let i = 0; i < land.x.length; i++) {
  const d = Math.hypot(land.x[i] - X, land.z[i] - Z);
  if (d < +lo || d > +hi || Math.abs(land.y[i] - Y) > 1.2) continue;
  const p = land.point(i), sees = eyes.filter((e) => !w.covered(e[0], e[1], e[2], p[0], p[1] + 1.4, p[2])).length;
  out.push([p.map((x: number) => +x.toFixed(1)), +d.toFixed(1), Math.round((Math.atan2(p[0] - X, p[2] - Z) * 180) / Math.PI), sees, home >= 0 && land.part[i] === land.part[home] ? 'same' : 'other', w.groundHeight(p[0], p[2], 99) > p[1] + 1 ? 'roof' : 'sky']);
}
out.sort((a, b) => a[2] - b[2]);
const seen = new Set<string>();
for (const o of out) { const k = [Math.round(o[2] / 15), Math.round(o[1] / 2.5), o[3] > 0].join(); if (seen.has(k)) continue; seen.add(k); console.log(o[0].join(','), 'd', o[1], 'angle', o[2], 'seen by', o[3], o[4], o[5]); }
