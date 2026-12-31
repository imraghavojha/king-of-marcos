// No part of him leaps: head, chest and hips over the whole course and through a fight, thirty pictures a second, one limit for everything he does.
// The same ruler laid on films (his neck, traced by hand and by the pose reader): RDR2 sprinting at worst 3.4 g, GTA V 4.5 g. Ours before: 32 g on the course, where he
// dropped 35 cm in one picture after the stop from a sprint, and 47 g and a half turn in one picture in the fight. See tools/characters/locomotion/leaps.ts.
import assert from 'node:assert/strict';
import test from 'node:test';
import { CRITIC } from '../../../../tools/characters/locomotion/course.ts';
import { FIGHT, leaps, shots, turns, type Shot } from '../../../../tools/characters/locomotion/leaps.ts';
import { body } from '../../../../tools/characters/locomotion/recorded.ts';
import { SOCKETS } from '../../combat/sockets.ts';
import { B } from '../players/data.ts';
import { clipsHere } from './bench/today.ts';
import { Peril } from './peril.ts';

const clips = { skip: clipsHere() ? false : 'the built clips of the players are not on this machine' };
/** In g between one picture and the next, and degrees a chest or hips turn in one picture. */
const MOST = 6, TURN = 25;
const holds = (all: Shot[]) => { const l = leaps(all)[0], t = turns(all)[0]; assert.ok(l.g <= MOST, `${l.t.toFixed(2)} s, ${l.leg}: ${l.what} ${l.g.toFixed(1)} g, ${(l.off * 100).toFixed(1)} cm further than its speed takes it`); assert.ok(t.by <= TURN, `${t.t.toFixed(2)} s, ${t.leg}: ${t.what} turns ${t.by.toFixed(0)} degrees in a picture`); };
test('the whole course: nothing of him goes further in a picture than its speed and his legs allow', clips, () => holds(shots(CRITIC, {})));
test('a fight: the same, and a half turn takes a quarter of a second or more, on feet that go along', clips, () => {
  const feet: { t: number; leg: string; off: number; foot: number[] }[] = [], wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)) * 180 / Math.PI;
  const all = shots(FIGHT, undefined, (a, t, leg) => { const yaw = (b: number) => { const [x, y, z, w] = a.pose.q.subarray(b * 4, b * 4 + 4), r = [1 - 2 * (y * y + z * z), 2 * (x * z - w * y)]; return Math.atan2(-r[1], r[0]); }, h = yaw(B.pelvis), f = [yaw(B.footL), yaw(B.footR)]; feet.push({ t, leg, off: Math.max(...f.map((y) => Math.abs(wrap(y - h)))), foot: f.map((y) => (y + a.yaw) * 180 / Math.PI) }); });
  holds(all);
  const r = all.filter((s) => s.leg === 'throws at a stand'), first = r[0].yaw.hips; let way = 0; const gone = r.map((s, i) => (way += i ? ((s.yaw.hips - r[i - 1].yaw.hips + 540) % 360 + 360) % 360 - 180 : 0)), end = gone.at(-1)!; assert.ok(Math.abs(end) > 140, `he turns ${end} from ${first}`);
  const at = (k: number) => r[gone.findIndex((g) => Math.abs(g) > Math.abs(end) * k)].t; assert.ok(at(0.95) - at(0.05) >= 0.25, `the half turn takes ${(at(0.95) - at(0.05)).toFixed(2)} s`);
  const f = feet.filter((x) => x.leg === 'throws at a stand'), off = Math.max(...f.map((x) => x.off)); assert.ok(off < 95, `a foot stays ${off.toFixed(0)} degrees behind the hips`); for (const n of [0, 1]) assert.ok(Math.abs(wrap((f.at(-1)!.foot[n] - f[0].foot[n]) * Math.PI / 180)) > 110, `foot ${n} goes along`);
});
test('a duck takes at least 0.15 s from top to bottom', () => { const p = new Peril(() => 0.4), d = { heat: 0, heatAt: 0, chased: false, chaseAt: 0, chaseUp: 0, quake: 0, runs: true, free: true }; p.blast(5, 6, 1, true); let t = 0, deep = 0, at = 0; for (; t < 1; t += 1 / 60) { p.step(1 / 60, d); if (p.drop > deep + 1e-4) { deep = p.drop; at = t + 1 / 60; } } assert.ok(at >= 0.15 && at <= 0.21, `${at} s`); });
test('no palm is held up to nothing: in a sharp bend the free hand stays low, and it takes a quarter of a second to a wall', clips, () => {
  // Of the older gait, the only one with a free hand on a wall. The drawn body holds the gun in both; that he puts no palm to a wall is in docs/audit/movement-animation.md.
  const drawn = body.drawn; body.drawn = false; try {
  let most = -9, when = 0, goes = 0; const long: number[] = [];
  shots(CRITIC, {}, (a, t, leg) => { const w = (a as unknown as { wall: { state: string; k: number } }).wall, bend = (a as unknown as { inBend: number }).inBend, p = a.pose.p; if (w.state === 'free' && bend > 0.85 && /block|stairs|round/.test(leg)) { const up = p[B.handL * 3 + 1] - p[B.pelvis * 3 + 1]; if (up > most) { most = up; when = t; } } if (w.state === 'goes') goes += 1 / 60; else { if (goes && w.state === 'slides') long.push(goes); goes = 0; } });
  assert.ok(most < 0.32, `${(most * 100).toFixed(0)} cm over his hips at ${when.toFixed(2)} s; 39 in walk-10`); assert.ok(long.length > 0 && long.every((s) => s > 0.19 && s < 0.29), long.map((s) => s.toFixed(2)).join(' '));
  } finally { body.drawn = drawn; }
});
test('somebody stands nearer than the barrel is long: it is nowhere in him, and points at him for the shot', clips, () => {
  // It used to have to go up past him. The drawn body lowers it before a man as it does before a wall and a friend; what one sees is whether the barrel is in him.
  const long = -SOCKETS.carbine.muzzle[2], held = (near: number, shoots = false) => {
    let deep = 0; const pitch: number[] = [];
    shots([{ name: 'stand', time: 2, ...(shoots ? { shots: 0.1 } : {}) }], { stand: [{ at: 0.6, threat: [near, 0] }] }, (a, t) => {
      if (t < 1.1 || t > 1.9) return; const [x, y, z, w] = a.mountQuaternion, d = [-2 * (x * z + w * y), -2 * (y * z - w * x), -(1 - 2 * (x * x + y * y))], at = a.mountPosition; pitch.push(Math.asin(d[1]) * 180 / Math.PI);
      for (let k = 0.16; k <= long; k += 0.02) if (at[1] + d[1] * k < 1.8) deep = Math.max(deep, 0.17 - Math.hypot(at[0] + d[0] * k, at[2] + d[2] * k + near));
    }); return { deep, pitch };
  };
  for (const near of [0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2]) { const { deep } = held(near); assert.ok(deep < 0.02, `${near} m: ${(deep * 100).toFixed(0)} cm of the barrel in him`); }
  assert.ok(Math.max(...held(4).pitch) < 0, 'at four metres it hangs as ever'); assert.ok(Math.max(...held(1, true).pitch.map(Math.abs)) < 12, 'who shoots points at his man');
});
test('turning, ducking and reversing in a fight he stays over his feet: the neck never hangs further than 65 cm from the middle between them', clips, () => {
  // Weight must not become a trunk that is left behind. First draft of walk-11: 72 cm after the blast; walk-10: 76 when he backs away.
  let most = 0, when = ''; shots(FIGHT, undefined, (a, t, leg) => { const p = a.pose.p, off = [0, 2].map((k) => p[B.neck * 3 + k] - (p[B.footL * 3 + k] + p[B.footR * 3 + k]) / 2), far = Math.hypot(off[0], off[1]); if (far > most) { most = far; when = `${t.toFixed(2)} s, ${leg}`; } }); assert.ok(most < 0.65, `${(most * 100).toFixed(0)} cm at ${when}`);
});
