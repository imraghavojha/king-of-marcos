// Whoever may shoot from a saddle or a seat has the gun in his hands and on its mark all the way round, and the vehicle does not turn for it.
// Mission 15 on 31 December: the rider shot (nine rounds, then eight) with two raised, empty hands. The passengers had theirs as soon as they looked 40 degrees aside: the gun
// went on round them, up to a metre away.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { newMotion } from '../../../shared/movement.ts';
import type { PlayerState, WeaponId } from '../../../shared/types.ts';
import { SPECS, type Seat } from '../../vehicles/specs.ts';
import { Database } from '../mover/database.ts';
import { Animator, SEATED, type Shown } from './animator.ts';
import { HORSE } from './boarding.ts';
import { grips, type Clip, type Motion } from './data.ts';
import { rotate, wrap } from './maths.ts';
import { Rig } from './skeleton.ts';

const root = 'assets/built/characters/players/', skip = !existsSync(root + 'motion.json') && 'No built players';
const SEATS = { horse: HORSE[0], cart: SPECS.golfCart.seats[0], beside: SPECS.golfCart.seats[1], sedan: SPECS.sedan.seats[1] };

function sits(name: keyof typeof SEATS, weapon: WeaponId) {
  const file = readFileSync(new URL('../mover/poses.bin', import.meta.url)), m = JSON.parse(readFileSync(root + 'motion.json', 'utf8')), bin = readFileSync(root + 'motion.bin');
  const motion: Motion = { parent: m.parents, rest: Float32Array.from(m.rest.flat()), tips: m.tips, frames: new Int16Array(bin.buffer, bin.byteOffset, bin.length / 2),
    clean: new Database(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)), clips: Object.fromEntries(m.clips.map((c: Clip) => [c.name, c])) };
  const rig = new Rig(motion, grips(JSON.parse(readFileSync(root + 'grips.json', 'utf8')))), a = new Animator(rig), seat: Seat = SEATS[name], drives = seat.name === 'driver';
  const near = (p: readonly number[]) => p.map((x, k) => x - seat.hip[k] + SEATED[k]) as [number, number, number];
  const state = { id: 0, position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0, pitch: 0, health: 100, stance: 'driving', vehicle: 1, aiming: true, weapon, ammo: 5, reserve: 20, motion: newMotion() } as unknown as PlayerState;
  const s: Shown = { state, position: [0, 0, 0], yaw: 0, pitch: 0, zoom: 1, shoulder: 1, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false,
    seat: { hands: [near(seat.hands[0]), near(seat.hands[1])], feet: [near(seat.feet[0]), near(seat.feet[1])], pose: seat.pose, drives, gunner: true, window: 0, recline: seat.lean } };
  const v = new Float32Array(3), p = a.pose.p, g = rig.grips[weapon]!;
  /** Metres from a hand to where it belongs on the gun, the nearer of the two places. */
  const off = (S: 'L' | 'R', part: 'main' | 'support') => { const at = g[part]?.[S].p; if (!at) return 0; const b = S === 'L' ? 9 : 16; rotate(v, 0, a.mountQuaternion, 0, at[0], at[1], at[2]); return Math.hypot(...[0, 1, 2].map((k) => p[b * 3 + k] - a.mountPosition[k] - v[k])); };
  const ahead = (q: ArrayLike<number>, i: number) => { rotate(v, 0, q as Float32Array, i, 0, 0, -1); return [Math.atan2(-v[0], -v[2]), Math.asin(v[1])]; };
  return { a, s, off, ahead, step: (n: number) => { for (let i = 0; i < n; i++) a.update(1 / 30, s, null, null); }, rein: (n: 0 | 1) => Math.hypot(...[0, 1, 2].map((k) => p[(n ? 16 : 9) * 3 + k] - s.seat!.hands[n][k])) };
}

for (const name of Object.keys(SEATS) as (keyof typeof SEATS)[]) for (const weapon of ['pistol', 'leverAction', 'pumpShotgun', 'beltFed'] as WeaponId[])
  test(`${name}, ${weapon}: aimed all the way round, up and down, the gun is on its mark and in his hands`, { skip }, () => {
    const { a, s, off, ahead, step, rein } = sits(name, weapon), small = weapon === 'pistol';
    for (const [yaw, pitch] of [[0, 0], [0.7, 0.3], [1.4, -0.3], [2.1, 0], [2.95, 0.2], [0, 0], [-0.7, -0.3], [-1.4, 0.2], [-2.1, 0], [-2.95, 0]]) {
      s.yaw = yaw; s.pitch = pitch; step(45);
      const [to, up] = ahead(a.mountQuaternion, 0), [hips] = ahead(a.pose.q, 0), [chest] = ahead(a.pose.q, 12), S = off('R', 'main') < off('L', 'main') ? 'R' : 'L', O = S === 'R' ? 'L' : 'R', where = `aim ${yaw}/${pitch}`;
      assert.ok(Math.abs(wrap(to - yaw)) < 0.03 && Math.abs(up - pitch) < 0.05, `${where}: the gun points to ${to.toFixed(2)}/${up.toFixed(2)}`);
      assert.ok(off(S, 'main') < 0.01, `${where}: the hand that shoots is ${(off(S, 'main') * 100).toFixed(1)} cm beside the grip`);
      if (small && s.seat!.drives) assert.ok(rein(O === 'R' ? 1 : 0) < 0.25, `${where}: his other hand has left the reins, ${rein(O === 'R' ? 1 : 0).toFixed(2)} m`);
      else if (!small) assert.ok(off(O, 'support') < 0.035, `${where}: the hand under the barrel is ${(off(O, 'support') * 100).toFixed(1)} cm beside it`);
      assert.ok(Math.abs(hips) < 0.65 && Math.abs(chest - hips) < 1.15, `${where}: hips ${hips.toFixed(2)}, chest ${chest.toFixed(2)}`);
    }
  });

test('past straight behind him the gun comes round before him and does not jump', { skip }, () => {
  const { a, s, step } = sits('horse', 'leverAction'); s.yaw = 2.6; step(45); let last = [...a.mountPosition], most = 0;
  for (let i = 0; i < 75; i++) { s.yaw = wrap(2.6 + Math.min(1.6, i * 0.05)); step(1); most = Math.max(most, Math.hypot(...last.map((v, k) => a.mountPosition[k] - v))); last = [...a.mountPosition]; }
  assert.ok(most < 0.24, `${most.toFixed(2)} m between two steps`);
  const v = new Float32Array(3); rotate(v, 0, a.mountQuaternion, 0, 0, 0, -1); assert.ok(Math.abs(wrap(Math.atan2(-v[0], -v[2]) - s.yaw)) < 0.03);
});

test('at ease his hands are on the reins; he loads with both and takes them up again; at the wheel of a car he never leaves it', { skip }, () => {
  const { a, s, off, step, rein } = sits('horse', 'pistol'); s.state.aiming = false; s.zoom = 0; step(60);
  assert.ok(rein(0) < 0.2 && rein(1) < 0.2, `at ease ${rein(0).toFixed(2)} ${rein(1).toFixed(2)}`); assert.ok(!a.armed);
  let near = 9; s.state.reloading = true; for (let i = 0; i < 40; i++) { step(1); if (i > 8) near = Math.min(near, off('L', 'support')); if (i === 12) assert.ok(a.armed && rein(1) > 0.2, 'the gun is out while he loads it'); }
  assert.ok(near < 0.1, `the other hand works on it, ${near.toFixed(2)} m`);
  s.state.reloading = false; step(90); assert.ok(!a.armed && rein(0) < 0.2 && rein(1) < 0.2, 'then he has the reins again');
  s.state.weapon = 'leverAction'; step(12); assert.ok(a.armed, 'he shows what he has taken'); step(90); assert.ok(!a.armed);
  s.seat!.gunner = false; s.state.aiming = s.state.reloading = true; step(60); assert.ok(!a.armed && rein(0) < 0.2 && rein(1) < 0.2, 'who has to steer with both hands steers');
});
