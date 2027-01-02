import test from 'node:test';
import assert from 'node:assert/strict';
import { clipsHere, animator } from './bench/today.ts';
import type { Shown } from '../players/animator.ts';
import { B } from '../players/data.ts';
import { rotate } from '../players/maths.ts';
import { newMotion } from '../../../shared/movement.ts';
import { Button, type PlayerState, type Snapshot, type Vec3 } from '../../../shared/types.ts';
import { placed, reachable, Uses, uses as shared, type Handled, type Pose } from '../../core/uses.ts';
import { Takes } from '../../stage/takes.ts';
import type { Frame, Note } from '../../stage/score.ts';
import { Body } from './player.ts';
import { on } from './switch.ts';

// A thing and the hands that move it, as the game draws both: the real animator with the recorded clips, sixty pictures a second.
const clips = { skip: clipsHere() ? false : 'the built clips of the players are not on this machine' }, dt = 1 / 60, BEGINS = 0.5;
const BAR: Omit<Handled, 'done'> = { use: 'it', hold: [[-1.6, -0.075, 0], [1.9, -0.075, 0]], rail: true, round: [1, 0, 0], under: true, part: 0.36, seconds: 1, pose: (k) => ({ position: [-1.95 * (1 - Math.cos(0.98 * k)), 1 + 1.95 * Math.sin(0.98 * k), 0], roll: 0.98 * k }) };
const DOOR: Omit<Handled, 'done'> = { use: 'it', hold: [[0.314, 0.455, -0.035]], round: [0, 1, 0], part: 0.08, seconds: 0.55, pose: (k) => ({ position: [-0.178, 0, -0.227], yaw: Math.PI + 1.9 * k }) };
interface Picture { k: number; at: readonly Vec3[] | null; palms: Record<'L' | 'R', Vec3>; phases: string; /** Where the stage, which draws after the bodies, draws it. */ drawn: Pose }
/** He stands `far` from it, holds the key for `holds` seconds, and the simulation is through after `work`. */
async function film(spec: Omit<Handled, 'done'>, far: number, work: number, holds = Infinity, seconds = 5, press = false): Promise<Picture[]> {
  const { make } = await animator(), a = make(), body = (a as unknown as { own: Body | null }).own ?? new Body(a), uses = new Uses(), was = on.hands; (a as unknown as { own: Body }).own = body; on.hands = true;
  const state = { id: 0, character: 'raghav', position: [0, 0, far], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', ammo: 30, reserve: 90, reloading: false, aiming: false, vehicle: null, ackSeq: 0, on: ['prop', 0], motion: newMotion() } as unknown as PlayerState;
  const shown = { state, position: [0, 0, far], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: true, cold: false, friend: null, watched: false } as unknown as Shown, snapshot = { players: [state], props: [{ id: 'it' }] } as unknown as Snapshot, out: Picture[] = [], v = new Float32Array(3);
  try {
    for (let f = 0, done = false; f < seconds / dt; f++) {
      const t = f * dt - BEGINS, held = t > 0 && t < holds && !done; state.motion!.buttons = held ? Button.use : 0; state.done = held && !press ? Math.min(1, t / work) : 0; if (held && t >= work) { done = true; delete state.on; }
      const { k } = (uses.tell('it', { ...spec, done }), uses.step(dt, snapshot), (uses as unknown as { things: Map<string, { k: number }> }).things.get('it')!), u = uses.of(0);
      // What players/index.ts makes of it: with both hands on it the gun is on his back, and to what is low he kneels.
      shown.uses = u; shown.lowered = (u?.at.length ?? 0) > 1; shown.helping = !!u && u.at[0][1] < 0.72; a.update(dt, shown, null, null);
      const { p, q } = a.pose, c = Math.cos(a.yaw), n = Math.sin(a.yaw), palm = (S: 'L' | 'R'): Vec3 => { const w = B[`hand${S}`], [x, y, z] = (a as unknown as { rig: { grip: Record<string, number[]> } }).rig.grip[S]; rotate(v, 0, q, w * 4, x, y, z); const X = p[w * 3] + v[0], Z = p[w * 3 + 2] + v[2]; return [X * c + Z * n, p[w * 3 + 1] + v[1], far - X * n + Z * c]; };
      body.palm(shown, uses.palms);
      out.push({ drawn: uses.tell('it', { ...spec, done }), k, at: u && u.at, palms: { L: palm('L'), R: palm('R') }, phases: `${body.hand.phase} ${body.right.phase}` });
    }
  } finally { on.hands = was; }
  return out;
}
const gap = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), nearest = (p: Vec3, at: readonly Vec3[]) => Math.min(...at.map((q) => gap(p, q)));
/** Centimetres in one picture, from the grip at the gun to where they let go. How the gun comes back into his hands afterwards is mover/arms.ts. */
const leap = (all: Picture[]) => Math.max(...all.slice(20).map((p, i) => (i && p.phases !== 'free free' ? Math.max(gap(p.palms.L, all[i + 19].palms.L), gap(p.palms.R, all[i + 19].palms.R)) : 0)));

test('a bar is lifted: it waits for both hands, goes up in them, and they come back without a jump', clips, async () => {
  for (const far of [0.55, 0.65]) {
    const all = await film(BAR, far, 1.6), goes = all.findIndex((p) => p.k > 0.005), up = all.filter((p) => p.at && p.k > 0.005 && p.k < 0.33);
    assert.ok(goes > 0 && all[goes].at && ['L', 'R'].every((S) => nearest(all[goes].palms[S as 'L'], all[goes].at!) < 0.03), `${far}: it moves before his hands are there`);
    assert.ok(up.length > 40, `${far}: ${up.length} pictures of it going up`);
    const worst = Math.max(...up.map((p) => Math.max(nearest(p.palms.L, p.at!), nearest(p.palms.R, p.at!)))); assert.ok(worst < 0.03, `${far}: a hand is ${(worst * 100).toFixed(1)} cm off it`);
    assert.equal(all.at(-1)!.k, 1); assert.equal(all.at(-1)!.phases, 'free free', 'he keeps nothing in his hands'); assert.ok(leap(all) < 0.13, `a hand jumps ${(leap(all) * 100).toFixed(1)} cm in one picture`);
  }
});
test('a locker is opened by its handle: one hand, and the door goes with it', clips, async () => {
  const all = await film(DOOR, 0.7, 0.6), opens = all.filter((p) => p.at && p.k > 0.1 && p.k < 0.98); assert.ok(opens.length > 15, `${opens.length}`);
  const worst = Math.max(...opens.map((p) => nearest(p.palms.L, p.at!))); assert.ok(worst < 0.03, `the hand is ${(worst * 100).toFixed(1)} cm from the handle`); assert.ok(opens.every((p) => p.phases.endsWith('free')), 'the other hand stays where it was'); assert.equal(all.at(-1)!.k, 1);
});
const GUN: Omit<Handled, 'done'> = { use: '', by: 0, hold: [[0.04, 0.03, 0]], round: [1, 0, 0], seconds: 0.5, pose: (k) => ({ position: [0, 0.24, 0], roll: 1.1 * k }) };
test('a gun is taken with one press: his free hand goes down to it, and from there it hangs on the hand until he has it', clips, async () => {
  const all = await film(GUN, 0.62, 0, Infinity, 3, true), grip = (p: Picture) => placed(p.drawn, GUN.hold[0]), goes = all.findIndex((p) => gap(grip(p), grip(all[0])) > 0.005), has = all.findIndex((p) => p.k >= 1);
  assert.ok(goes > 0 && has - goes > 20 && has - goes < 40, `${has - goes} pictures in his hand`); assert.ok(nearest(all[goes - 1].palms.L, [grip(all[0])]) < 0.03, 'it goes before his hand is there');
  const off = Math.max(...all.slice(goes, has - 1).map((p) => gap(p.palms.L, grip(p)))), jump = Math.max(...all.slice(1, has).map((p, i) => gap(grip(p), grip(all[i])))); assert.ok(off < 0.01, `${(off * 100).toFixed(1)} cm from his palm`); assert.ok(jump < 0.13, `it jumps ${(jump * 100).toFixed(1)} cm`);
  const end = grip(all[has - 1]); assert.ok(end[1] > 0.95, `he has it ${end[1].toFixed(2)} m up`); assert.equal(all.at(-1)!.phases, 'free free'); assert.ok(leap(all) < 0.13, `a hand jumps ${(leap(all) * 100).toFixed(1)} cm`);
});
test('one press, and no thing that moves: his free hand goes there and comes back, and stops at the outside of it, also on the ground', clips, async () => { for (const [high, short] of [[1.1, 0.2], [0.12, 0.08]] as const) {
  const { make } = await animator(), a = make(), body = (a as unknown as { own: Body | null }).own ?? new Body(a), uses = new Uses(), was = on.hands; (a as unknown as { own: Body }).own = body; on.hands = true;
  const state = { id: 0, character: 'raghav', position: [0, 0, 0.7], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', ammo: 30, reserve: 90, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion() } as unknown as PlayerState;
  const shown = { state, position: [0, 0, 0.7], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: true, cold: false, friend: null, watched: false } as unknown as Shown, snapshot = { players: [state], props: [] } as unknown as Snapshot;
  const near: number[] = [], phases: string[] = []; let at: Vec3 | undefined, last: Vec3 | undefined, jump = 0;
  try {
    for (let f = 0; f < 150; f++) {
      if (f === 30) uses.touch(0, [0, high, 0]); uses.step(dt, snapshot, undefined, (from, to) => Math.hypot(...from.map((v, i) => to[i] - v)) - short);
      const u = uses.of(0); at ??= u?.at[0]; shown.uses = u; shown.helping = !!u && u.at[0][1] < 0.72; a.update(dt, shown, null, null); body.palm(shown, uses.palms); const palm = [...uses.palms.get(0)!] as Vec3; if (at) near.push(gap(palm, at)); if (last && f > 30) jump = Math.max(jump, gap(palm, last)); last = palm; phases.push(body.hand.phase);
    }
  } finally { on.hands = was; }
  assert.ok(at && gap(at, [0, high, 0]) > short - 0.01, 'into the middle of it'); assert.ok(Math.min(...near) < 0.03, `${high} m up: ${(Math.min(...near) * 100).toFixed(1)} cm short of it`); assert.equal(phases.at(-1), 'free'); assert.ok(jump < 0.13, `a leap of ${(jump * 100).toFixed(1)} cm`);
} });
test('the hand stops at a wall, and at the ground over what lies under it', () => {
  const world = (floor: number, hit = -1) => ({ ray: () => (hit < 0 ? -1 : 0), distance: hit, groundHeight: () => floor }), from: Vec3 = [0, 1.35, 0], to: Vec3 = [0, -0.25, -0.6], far = gap(from, to);
  const k = reachable(world(0), from, to) / far; assert.ok(Math.abs(from[1] + (to[1] - from[1]) * k - 0.1) < 1e-9, 'his fingers go into the ground'); assert.ok(Math.abs(reachable(world(-1), from, to) - far) < 1e-9); assert.equal(reachable(world(-1, 0.4), from, to), 0.4); assert.equal(reachable(undefined, from, to), far);
});
test('out of reach no hand goes and no arm grows, and the thing still does what the simulation says', clips, async () => {
  for (const [spec, work] of [[BAR, 1.6], [DOOR, 0.6]] as const) { const all = await film(spec, 1.5, work); assert.ok(all.every((p) => p.phases === 'free free'), 'a hand went'); assert.equal(all.at(-1)!.k, 1); }
});
test('let go too early it comes back down, without a leap', clips, async () => {
  const all = await film(BAR, 0.6, 1.6, 0.9); assert.ok(Math.max(...all.map((p) => p.k)) > 0.08); assert.ok(all.at(-1)!.k < 0.001); assert.ok(all.every((p, i) => !i || Math.abs(p.k - all[i - 1].k) < 0.03)); assert.equal(all.at(-1)!.phases, 'free free');
});
test('whoever comes later finds it done, and nothing moves for him', () => { const u = new Uses(), p = u.tell('it', { ...BAR, done: true }); assert.deepEqual(p, BAR.pose(1)); u.step(dt, { players: [], props: [] } as unknown as Snapshot); assert.deepEqual(u.tell('it', { ...BAR, done: true }), BAR.pose(1)); });
test('a point of a thing is where the stage draws it: turned about y, then x, then z', () => { const [x, y, z] = placed({ position: [1, 2, 3], yaw: Math.PI / 2 }, [1, 0, 0]); assert.ok(gap([x, y, z], [1, 2, 2]) < 1e-9); assert.ok(gap(placed({ position: [0, 0, 0], roll: Math.PI / 2 }, [1, 0, 0]), [0, 1, 0]) < 1e-9); });

/** What a mission says of a thing that is taken: there, and in the next picture not there. `held`: seconds of the key, or one press. */
async function takes(held: number, high: number, says = 'Take the bread') {
  const { make } = await animator(), a = make(), body = (a as unknown as { own: Body | null }).own ?? new Body(a), was = on.hands, stage = new Takes(); (a as unknown as { own: Body }).own = body; on.hands = true; shared.reset();
  const state = { id: 0, character: 'raghav', position: [0, 0, 0.66], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', ammo: 30, reserve: 90, reloading: false, aiming: false, vehicle: null, ackSeq: 0, on: ['prop', 0], motion: newMotion() } as unknown as PlayerState, prop = { id: 'bread', position: [0, high, 0] as Vec3, active: true };
  const shown = { state, position: [0, 0, 0.66], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: true, cold: false, friend: null, watched: false } as unknown as Shown, snapshot = { players: [state], props: [prop] } as unknown as Snapshot, out: { t: number; bread?: Vec3; twice: boolean; heap: number; other: boolean; palm: Vec3; hand: boolean }[] = [];
  try {
    for (let f = 0; f < 240; f++) {
      const t = f * dt - BEGINS, works = t > 0 && t < held, gone = t >= held && t > 0; state.motion!.buttons = works ? Button.use : 0; state.done = works ? t / held : 0; if (gone && prop.active) { prop.active = false; if (!held) shared.touch(0, prop.position, 'bread'); }
      // Another mission says it is on his back from the same moment on, and far away something goes by itself.
      const notes = [...(gone ? [{ key: 'carried', model: 'plank', position: [0, 1, 1], yaw: 0, carrier: 0 }] : [{ key: 'bread', model: 'plank', position: [0.1, high, 0.05], yaw: 0 }, { key: 'heap', model: 'plank', position: [-0.4, high, 0], yaw: 0 }, { key: 'far', model: 'sack', position: [2, high, 0], yaw: 0 }])] as unknown as Note[], frame = { notes, m: { props: [{ id: 'bread', says }] } } as unknown as Frame;
      stage.apply(frame, dt, (n) => ({ long: 0.3, middle: n.position })); if (gone) assert.equal(shared.holding.has(0), notes.some((n) => n.key === 'bread'), 'he wears it while it is still in his hand'); shared.step(dt, snapshot); const u = shared.of(0); shown.uses = u; shown.helping = !!u && u.at[0][1] < 0.72; a.update(dt, shown, null, null); body.palm(shown, shared.palms);
      const bread = notes.find((n) => n.key === 'bread'); out.push({ t, bread: bread?.position as Vec3 | undefined, twice: !!bread && notes.some((n) => n.key === 'carried'), heap: notes.filter((n) => n.key === 'heap').length, other: notes.some((n) => n.key === 'far'), palm: [...shared.palms.get(0)!] as Vec3, hand: !!u });
    }
  } finally { on.hands = was; shared.reset(); }
  return out;
}
test('what somebody takes waits for his hand, goes with it and is gone when he puts it away, also from the ground, after one press and after a while with the key held', clips, async () => { for (const [held, high] of [[0, 1], [0, 0.1], [1.2, 1], [1.2, 0.1], [0.3, 1]] as const) {
  const name = `${held} s, ${high} m up`, all = await takes(held, high), first = all[0].bread!, moves = all.findIndex((p) => p.bread && gap(p.bread, first) > 0.01), end = all.findIndex((p) => p.t > held && !p.bread), before = all[moves - 1];
  assert.ok(moves > 0 && end > moves, `${name}: it is gone without his hand`); assert.ok(gap(before.palm, first) < 0.3, `${name}: it goes before his hand is there, ${gap(before.palm, first).toFixed(2)} m`);
  const carried = all.slice(moves, end), jump = Math.max(...all.slice(1, end).map((p, i) => gap(p.bread!, all[i].bread!))); assert.ok(carried.length >= 12 && carried.length < 32, `${name}: ${carried.length} pictures in his hand`); assert.ok(jump < 0.13, `${name}: it jumps ${(jump * 100).toFixed(0)} cm`);
  assert.ok(all[end].t - held < 1.05, `${name}: ${(all[end].t - held).toFixed(2)} s after the key`); assert.ok(all.every((p) => !p.twice), `${name}: twice`); const heap = all.findIndex((p) => !p.heap); assert.ok(all.every((p) => p.heap < 2) && heap > moves - 0.3 / dt && heap <= moves + 1, `${name}: the rest of the heap is gone ${((moves - heap) * dt).toFixed(2)} s before it goes with his hand`); assert.ok(all.slice(end).every((p) => !p.bread)); assert.ok(all.every((p) => p.other === p.t <= Math.max(held, 0) || Math.abs(p.t - held) < 2 * dt), `${name}: what was far away waits as well`);
  if (held > 1) assert.ok(all.filter((p) => p.t > 0.05 && p.t < held - 0.05).every((p) => p.hand), `${name}: his hand is not on it while he holds the key`);
} });
test('what is wiped off, shot or cut vanishes as before, and not into his hand', clips, async () => { for (const says of ['Wipe the chalk off', 'Shoot the ball']) { const all = await takes(0.5, 1, says); assert.ok(all.every((p) => !p.bread || p.t < 0.5 + 2 * dt), says); } });
test('out of a box: what he gets is in his hand when that is there, what hangs on his back comes after it, and nothing of it is seen before', clips, async () => {
  const { make } = await animator(), a = make(), body = (a as unknown as { own: Body | null }).own ?? new Body(a), was = on.hands; (a as unknown as { own: Body }).own = body; on.hands = true;
  try { for (const gives of [true, false]) {
    shared.reset(); const stage = new Takes(), at: Vec3 = [0, 1, 0], state = { id: 0, character: 'raghav', position: [0, 0, 0.66], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', ammo: 30, reserve: 90, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion() } as unknown as PlayerState;
    const shown = { state, position: [0, 0, 0.66], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: true, cold: false, friend: null, watched: false } as unknown as Shown, snapshot = { players: [state], props: [{ id: 'box', position: at, active: true }] } as unknown as Snapshot; let first = -1, last = -1, back = -1;
    for (let f = 0; f < 90; f++) {
      if (f === 30) { shared.touch(0, at, 'box'); if (gives) stage.events([{ type: 'supply', player: 0, reward: 'ammo', amount: 15 }]); }
      const notes = (f >= 30 ? [{ key: 'back', model: 'sack', position: [0, 0, 0.66], yaw: 0, carrier: 0 }] : []) as unknown as Note[];
      stage.apply({ notes, m: { props: [{ id: 'box', says: 'Take the cartridges' }] } } as unknown as Frame, dt, () => undefined); shared.step(dt, snapshot); shown.uses = shared.of(0); a.update(dt, shown, null, null); body.palm(shown, shared.palms);
      const held = notes.find((n) => n.model === 'ammo'); if (held) { assert.ok(gap(held.position as Vec3, at) < 0.45, `${gap(held.position as Vec3, at).toFixed(2)} m from the box`); if (first < 0) first = f; last = f; } if (back < 0 && notes.some((n) => n.key === 'back')) back = f;
    }
    assert.ok(back >= 30 + 0.3 / dt, `on his back after ${((back - 30) * dt).toFixed(2)} s`);
    if (gives) { assert.ok(first > 30 + 0.25 / dt && (last - first) * dt > 0.4 && (last - first) * dt < 0.6, `in his hand from ${first} to ${last}`); assert.ok(Math.abs(back - last) < 4, `in his hand from ${first} to ${last}, on his back at ${back}`); } else assert.equal(first, -1);
  } } finally { on.hands = was; shared.reset(); }
});

test('a horn comes round him to his mouth while he holds the key, sounds on for a moment after it, and goes back without a jump; whoever aims drops it at once', clips, async () => {
  const { make } = await animator(), was = on.hands, HORN = { by: 0, grip: [0.09, -0.385, 0] as Vec3, tip: [0.212, -0.193, -0.008] as Vec3 }; on.hands = true;
  try { for (const aims of [false, true]) {
    const a = make(), body = (a as unknown as { own: Body | null }).own ?? new Body(a), uses = new Uses(), prop = { id: 'blow', position: [0, 1.1, 0] as Vec3, active: true }; (a as unknown as { own: Body }).own = body;
    const state = { id: 0, character: 'raghav', position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0.7, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', ammo: 30, reserve: 90, reloading: false, aiming: false, vehicle: null, ackSeq: 0, on: ['prop', 0], motion: newMotion() } as unknown as PlayerState;
    const shown = { state, position: [0, 0, 0], yaw: 0.7, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: true, cold: false, friend: null, watched: false } as unknown as Shown, snapshot = { players: [state], props: [prop] } as unknown as Snapshot, ks: number[] = [], off: number[] = [], at: Vec3[] = [], pointed: number[] = []; let jump = 0, last: Vec3 | undefined;
    for (let f = 0; f < 330; f++) {
      const t = (f - 30) * dt, held = t > 0 && t < 1.5; prop.active = t < 1.5; state.motion!.buttons = held ? Button.use : 0; state.done = held ? t / 1.5 : 0; if (!prop.active) delete state.on; state.aiming = aims && t > 1; if (aims && t > 1) state.motion!.buttons = 0;
      const r = uses.raised('blow', HORN); uses.step(dt, snapshot); shown.uses = uses.of(0); a.update(dt, shown, null, null); body.palm(shown, uses.palms, uses.mouths); ks.push(r.k);
      const now = uses.raised('blow', HORN); if (now.hand && r.k >= 1) { const m = uses.mouths.get(0)!.at, tip = placed(now.hand, HORN.tip); off.push(gap(tip, m)); const bell = placed(now.hand, [-0.2, -0.29, 0]); pointed.push(bell[1] - m[1]); assert.ok(-Math.sin(0.7) * (bell[0] - m[0]) - Math.cos(0.7) * (bell[2] - m[2]) > 0.2, 'it points backwards'); }
      const palm = [...uses.palms.get(0)!] as Vec3; at.push(palm); if (last && f > 30 && !aims) jump = Math.max(jump, gap(palm, last)); last = palm;
    }
    const up = ks.findIndex((k) => k >= 1), down = ks.findIndex((k, i) => i > up && k < 1); assert.ok(up > 30 && up < 30 + 0.4 / dt, `up at ${up}`); assert.equal(ks.at(-1), 0);
    if (aims) assert.ok(down < 30 + 1.1 / dt, `it stays ${down}`); else { assert.ok(down > 30 + 2.9 / dt && down < 30 + 3.3 / dt, `down at ${down}`); off.sort((x, y) => x - y); assert.ok(off[off.length >> 1] < 0.03 && off.at(-1)! < 0.08, `${(off[off.length >> 1] * 100).toFixed(1)} cm from his lips, at most ${(off.at(-1)! * 100).toFixed(1)}`); assert.ok(Math.min(...pointed) > 0.1); assert.ok(jump < 0.13, `his hand jumps ${(jump * 100).toFixed(1)} cm`); }
  } } finally { on.hands = was; }
});
