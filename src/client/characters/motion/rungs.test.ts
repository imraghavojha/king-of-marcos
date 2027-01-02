import test from 'node:test';
import assert from 'node:assert/strict';
import { clipsHere, animator } from './bench/today.ts';
import type { Shown } from '../players/animator.ts';
import { B, RUNGS } from '../players/data.ts';
import { rotate } from '../players/maths.ts';
import { newMotion } from '../../../shared/movement.ts';
import { Body } from './player.ts';
import { on } from './switch.ts';

// Up a ladder as the game draws it, at the speed the game climbs with (3.3 m/s), on ladders that stand at any height: what holds on does so at a rung, and stays there while he goes up.
const clips = { skip: clipsHere() ? false : 'the built clips of the players are not on this machine' }, dt = 1 / 60;
/** How far from the nearest rung, upwards and in centimetres. */
const off = (h: number) => { const n = (h - RUNGS.first) / RUNGS.each; return (n - Math.round(n)) * RUNGS.each * 100; };
for (const [name, foot, far] of [['7', -43.5, 0.27], ['7, the other', -43.55, 0.27], ['9, the roof', 8.15, 0.24], ['9, inside', 3.59, undefined]] as const) test(`hands and shoes on the rungs: ${name}`, clips, async () => {
  const { make } = await animator(), a = make(), was = on.hands; on.hands = true;
  const inner = a as unknown as { own: Body | null; rig: { grip: Record<string, number[]> } }; inner.own ??= new Body(a);
  const motion = newMotion(); motion.action = 'ladder';
  const state = { id: 0, character: 'raghav', position: [0, foot, 0], velocity: [0, 3.3, 0], yaw: 0, pitch: 0, stance: 'mantle', health: 100, weapon: 'carbine', ammo: 30, reserve: 90, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion };
  const shown = { state, position: [0, foot, 0], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: true, cold: false, friend: null, watched: false } as unknown as Shown;
  const world = { ladderAt: () => ({ foot: [0, foot, 0], height: 12, face: 0, off: far }), groundHeight: () => foot, covered: () => false, blocked: () => false }, rows: Record<string, number[][]> = { handL: [], handR: [], toeL: [], toeR: [] }, v = new Float32Array(4);
  try {
    for (let f = 0; f < 150; f++) {
      const y = foot + 0.3 + f * dt * 3.3; state.position = [0, y, 0]; (shown as { position: number[] }).position = [0, y, 0]; a.update(dt, shown, world as never, null);
      for (const k of Object.keys(rows)) { const i = B[k as 'handL'], [x, h, z] = k.startsWith('hand') ? inner.rig.grip[k.slice(4)] : [0, 0, 0]; rotate(v, 0, a.pose.q, i * 4, x, h, z); rows[k].push([y - foot + a.pose.p[i * 3 + 1] + v[1], a.pose.p[i * 3 + 2] + v[2]]); }
    }
  } finally { on.hands = was; }
  const wrong: string[] = [];
  for (const [k, way] of Object.entries(rows)) {
    // His palm closes round the middle of the rung, and the ball of his foot is four centimetres over that: half the rung, the sole and the foot.
    const over = k.startsWith('hand') ? 0 : 4, held = way.slice(41, -1).map(([h, z], i) => ({ h, z, v: (way[i + 42][0] - way[i + 40][0]) / (2 * dt) })).filter((p) => Math.abs(p.v) < 0.6), share = held.length / (way.length - 42), beside = held.map((p) => off(p.h) - over), worst = Math.max(...beside.map(Math.abs));
    if (process.env.RUNGS) console.log(name, k, 'held', share.toFixed(2), 'off', beside.filter((_, i) => i % 5 === 0).map((n) => n.toFixed(0)).join(' '), 'deep', Math.min(...held.map((p) => p.z)).toFixed(2), Math.max(...held.map((p) => p.z)).toFixed(2));
    if (share < 0.3) wrong.push(`${k} holds on in ${(share * 100).toFixed(0)} of 100 pictures`);
    if (worst > 4) wrong.push(`${k} holds ${worst.toFixed(0)} cm beside a rung`);
  }
  assert.deepEqual(wrong, []);
});
