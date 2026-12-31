import assert from 'node:assert/strict';
import { test } from 'node:test';
import { OVER, OVERJOG, OVERSTILL, VAULTS } from '../../../../tools/characters/locomotion/course.ts';
import { shots } from '../../../../tools/characters/locomotion/leaps.ts';
import { SOCKETS } from '../../combat/sockets.ts';
import { B } from './data.ts';
import { rotate } from './maths.ts';

// Over a rail, a wall and a crate with one hand on the edge, the other one has the rifle: it hung open beside it for half a second, and the barrel went into the wall.
for (const [name, legs] of [['at a run', OVER], ['at a jog', OVERJOG], ['from standing', OVERSTILL]] as const)
  test(`over an edge with one hand, ${name}: the other keeps the grip, the barrel stays out of what he goes over, and the stock out of his face`, () => {
    const v = new Float32Array(3), off: Record<string, number> = {}, deep: Record<string, number> = {}, face: Record<string, number> = {}, whole: Record<string, number> = {}; let tail = 0, since = 0;
    shots(legs, {}, (a, _t, leg, s) => {
      tail = a.vaults.on && !a.vaults.climbs ? 18 : tail - 1; since = tail === 18 ? since + 1 : 0; if (tail <= 0) return;
      const { mountPosition: m, mountQuaternion: q, pose: { p } } = a, grip = (a as unknown as { rig: { grips: Record<string, { main: { R: { p: ArrayLike<number> } } }> } }).rig.grips[s.state.weapon].main.R.p, c = Math.cos(a.yaw), n = Math.sin(a.yaw), h = B.handR * 3;
      rotate(v, 0, q, 0, grip[0], grip[1], grip[2]);
      off[leg] = Math.max(off[leg] ?? 0, Math.hypot(s.position[0] + p[h] * c + p[h + 2] * n - m[0] - v[0], s.position[1] + p[h + 1] - m[1] - v[1], s.position[2] - p[h] * n + p[h + 2] * c - m[2] - v[2]));
      const bore = SOCKETS[s.state.weapon].muzzle; deep[leg] ??= 0;
      // The stock behind the grip against the head, from the neck to the crown. While the other hand has the edge: in the first 0.2 s the gun is still coming
      // out of the ordinary carry and afterwards it goes back into it, and there the stock lies at his shoulder, 17 to 20 cm from the middle of his head.
      const J = (b: number) => [s.position[0] + p[b * 3] * c + p[b * 3 + 2] * n, s.position[1] + p[b * 3 + 1], s.position[2] - p[b * 3] * n + p[b * 3 + 2] * c], H = J(B.head), N = J(B.neck), l = Math.hypot(H[0] - N[0], H[1] - N[1], H[2] - N[2]);
      let near = 9;
      for (let k = 0; k >= -0.46; k -= 0.05) for (let u = -1; u <= 1; u += 0.25) { rotate(v, 0, q, 0, bore[0] * k, bore[1] * k, bore[2] * k); near = Math.min(near, Math.hypot(...[0, 1, 2].map((i) => m[i] + v[i] - H[i] - (H[i] - N[i]) * (u > 0 ? u * 0.14 / l : u)))); }
      whole[leg] = Math.min(whole[leg] ?? 9, near); if (since > 12) face[leg] = Math.min(face[leg] ?? 9, near);
      for (const k of [1, 0.6]) {
        rotate(v, 0, q, 0, bore[0] * k, bore[1] * k, bore[2] * k); const x = m[0] + v[0], y = m[1] + v[1], d = -(m[2] + v[2]);
        for (const b of VAULTS) if (x > b[0] && x < b[1] && d > b[2] && d < b[3] && y < b[5]) deep[leg] = Math.max(deep[leg], Math.min(b[5] - y, d - b[2], b[3] - d));
      }
    });
    assert.ok(Object.keys(off).filter((l) => l.startsWith('over')).length >= 5, `he went over ${Object.keys(off)}`);
    for (const [leg, m] of Object.entries(off)) assert.ok(m < 0.01, `${leg}: the hand is ${(m * 100).toFixed(1)} cm off the grip`);
    for (const [leg, m] of Object.entries(deep)) assert.ok(m < 0.01, `${leg}: the barrel is ${(m * 100).toFixed(1)} cm in the edge`);
    for (const [leg, m] of Object.entries(face)) if (leg.startsWith('over')) assert.ok(m > 0.25, `${leg}: the stock is ${(m * 100).toFixed(1)} cm from the middle of his head`);
    for (const [leg, m] of Object.entries(whole)) if (leg.startsWith('over')) assert.ok(m > 0.16, `${leg}, the whole way: the stock is ${(m * 100).toFixed(1)} cm from the middle of his head`);
  });
