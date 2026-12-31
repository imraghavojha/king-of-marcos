// Does the driver who leans to his wheel stay clear of it, of the roof and of his own knees? And does the palm stay on the rim at few pictures a second?
//   node --experimental-strip-types --no-warnings tools/reuse/animation/room.ts
import { SPECS, type SpecId } from '../../../src/client/vehicles/specs.ts';
import { B } from '../../../src/client/characters/players/data.ts';
import { SEATED } from '../../../src/client/characters/players/animator.ts';
import { rotate } from '../../../src/client/characters/players/maths.ts';
import { limbs, type Way } from '../../../src/client/characters/reuse/limbs.ts';
import { player } from './rig.ts';
import { KINDS, seated, seatsOf } from './seat.ts';
const palm = new Float32Array(3), pt = (p: Float32Array, j: number) => [p[j * 3], p[j * 3 + 1], p[j * 3 + 2]], line = (a: number[], b: number[], x: number[]) => { const d = b.map((v, i) => v - a[i]), l = d.reduce((n, v) => n + v * v, 0), k = Math.max(0, Math.min(1, d.reduce((n, v, i) => n + v * (x[i] - a[i]), 0) / l)); return Math.hypot(...x.map((v, i) => v - a[i] - d[i] * k)); };
console.log('seat         way    | trunk to rim cm | head under the roof cm | elbow to thigh cm | head forward cm | palm off, most, at 60 / 30 / 20 / 15 / uneven');
for (const kind of KINDS) { if (kind === 'horse' || !SPECS[kind as SpecId].seats) continue; for (const way of ['ours', 'lean', 'chain'] as ('ours' | Way)[]) {
  const spec = SPECS[kind as SpecId], hip = seatsOf(kind)[0].hip, c = spec.steering.center.map((v, i) => v - hip[i] + SEATED[i]), tilt = spec.steering.tilt; let rim = 9, roof = 9, thigh = 9, ahead = 0; const off: string[] = [];
  for (const beat of [[1 / 60], [1 / 30], [1 / 20], [1 / 15], [1 / 60, 1 / 25, 1 / 60, 1 / 14]]) { const { a, s, rig } = player(); if (way !== 'ours') a.trial = limbs(way, rig); s.state.vehicle = 1; s.state.unarmed = true; let t = 0, worst = 0;
    for (let i = 0; t < 6; i++) { const dt = beat[i % beat.length]; t += dt; s.seat = seated(kind, 0, t < 1 ? 0 : Math.sin((t - 1) * 1.8)); s.yaw = t < 3 ? 0 : 0.8 * Math.sin((t - 3) * 2); a.update(dt, s, null, null); if (t < 1) continue; const { p, q } = a.pose;
      for (const n of [0, 1]) { const h = n ? B.handR : B.handL, g = rig.grip[n ? 'R' : 'L'], w = s.seat.hands[n]; rotate(palm, 0, q, h * 4, g[0], g[1], g[2]); worst = Math.max(worst, Math.hypot(p[h * 3] + palm[0] - w[0], p[h * 3 + 1] + palm[1] - w[1], p[h * 3 + 2] + palm[2] - w[2])); }
      if (beat.length > 1 || beat[0] !== 1 / 60) continue; const head = pt(p, B.head), r = Math.hypot(s.seat.hands[0][0] - c[0], s.seat.hands[0][1] - c[1], s.seat.hands[0][2] - c[2]); ahead = Math.max(ahead, -head[2]);
      if (spec.steering.kind !== 'bars') for (let k = 0; k < 24; k++) { const u = k / 24 * Math.PI * 2, x = [c[0] + r * Math.cos(u), c[1] + r * Math.sin(u) * Math.cos(tilt), c[2] - r * Math.sin(u) * Math.sin(tilt)]; rim = Math.min(rim, line(pt(p, B.spine1), pt(p, B.chest), x) - 0.13 - 0.015, line(pt(p, B.chest), head, x) - 0.09 - 0.015); }
      if (s.seat.room) { const up = [0, 0, 0]; const v = new Float32Array(3); rotate(v, 0, q, B.head * 4, 0, 0.2, 0); up[1] = head[1] + v[1]; roof = Math.min(roof, s.seat.room + SEATED[1] - up[1]); }
      for (const [E, T, K] of [[B.forearmL, B.thighL, B.calfL], [B.forearmR, B.thighR, B.calfR]]) thigh = Math.min(thigh, line(pt(p, T), pt(p, K), pt(p, E)) - 0.045 - 0.075); }
    off.push((worst * 100).toFixed(1)); }
  const cm = (v: number) => (v > 8 ? '-' : (v * 100).toFixed(1)).padStart(6); console.log(`${kind.padEnd(12)} ${way.padEnd(6)} | ${cm(rim)} | ${cm(roof)} | ${cm(thigh)} | ${cm(ahead)} | ${off.join(' / ')}`); } }
