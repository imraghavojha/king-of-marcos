// The film of 26 December, mission 16, the breach: he hung from an edge, and in one picture the mission put him two metres further along the same edge. His hands stayed where they had been,
// so he was drawn 1.6 m beside himself, until the net caught it. Whoever is put somewhere has his hands there at once; whoever pulls himself along keeps his holds.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three/webgpu';
import { broken } from '../../src/client/characters/broken.ts';
import { clipsHere } from '../../src/client/characters/motion/bench/today.ts';
import { newMotion } from '../../src/shared/movement.ts';
import { HANG } from '../../src/shared/stunts.ts';

const built = { skip: clipsHere() ? false : 'the built clips of the players are not on this machine' };
const edge = { a: [0, 6, 0], tx: 1, ty: 0, tz: 0, ox: 0, oz: 1, length: 12 };
const world = { waterHeight: () => -1e9, groundHeight: () => 0, floorBelow: () => 0, raycast: () => null, blocked: () => false, course: { edge: () => edge, line: () => ({ points: [] }), def: {}, state: {} } };
async function hangs() {
  const { Crew } = await import('../../tools/characters/contact/crew.ts'), all: any = new Crew();
  const ctx: any = { renderer: { backend: {} }, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(56, 16 / 9, 0.05, 900), tier: 'high', environment: { weather: 'clear', hour: 12, day: 363, wetness: 0, snow: 0, wind: [0, 0, 0] }, assets: {}, transport: { playerId: 0 }, params: new URLSearchParams(''), alpha: 1, snapshot: null, previous: null, level: { world, mission: {} }, world, local: {} };
  let u = 3;
  const p: any = { id: 0, character: 'raghav', position: [u, 6 - HANG, 0.3], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', aiming: false, reloading: false, vehicle: null, floored: 0, motion: { ...newMotion(), wish: [0, 0] }, stunt: { kind: 'hang', on: 0, u, t: 0, n: 0, face: 0 } };
  return (dt: number, to: number) => {
    u = to; const at = [u, 6 - HANG, 0.3], s = structuredClone(p); s.position = [...at]; s.stunt.u = u; s.stunt.t = ++p.stunt.t;
    Object.assign(ctx.local, { state: s, position: at, aim: [u, 6, -20], zoom: 0, shoulder: 1, seen: at }); const now = { players: [s], vehicles: [], soldiers: { count: 0, id: [], anim: [], x: [], y: [], z: [] } }; ctx.previous = ctx.snapshot ?? now; ctx.snapshot = now; all.update(dt, ctx, now);
    return all.bodies.get(0).animator;
  };
}

test('put further along the edge he hangs from, he is there at once, and the net has nothing to catch', built, async () => {
  for (const [dt, far] of [[1 / 60, 2.2], [0.1, 2.2], [1 / 30, -2.2], [1 / 60, 1.1], [0.05, 6]]) {
    const show = await hangs(), before = broken.length; for (let i = 0; i < 60; i++) show(1 / 60, 3);
    let most = 0; for (let i = 0; i < 45; i++) most = Math.max(most, Math.abs(show(i ? 1 / 60 : dt, 3 + far).pose.root[0]));
    assert.deepEqual(broken.slice(before).map((x) => x.what), [], `${far} m in ${dt.toFixed(3)} s`); assert.ok(most < 0.35, `${far} m in ${dt.toFixed(3)} s: his hips are ${most.toFixed(2)} m beside him`);
  }
});

test('who pulls himself along keeps his holds: his body lags behind his hands and they go one after the other', built, async () => {
  const show = await hangs(); for (let i = 0; i < 60; i++) show(1 / 60, 3);
  let least = 9, most = -9, x = 3; for (let i = 0; i < 150; i++) { const r = show(1 / 60, (x += 0.9 / 60)).pose.root[0]; least = Math.min(least, r); most = Math.max(most, r); }
  assert.ok(most - least > 0.03, `his hips move only ${(most - least).toFixed(3)} m against him: the holds do not hold any more`); assert.ok(Math.max(-least, most) < 0.35);
  // On a slow machine one picture is a tenth of a second.
  for (let i = 0; i < 20; i++) assert.ok(Math.abs(show(0.1, (x += 0.09)).pose.root[0]) < 0.35);
});

// The uneven game of 26 December, mission 6: four slide to one place on the rim of the scoreboard and each goes to his own (ownPlace in src/shared/stunts.ts, up to 5 m/s). That is faster than hands go
// and too slow to count as put: his hands stayed behind, and he hung 1.5 m beside himself for as long as he hung.
test('taken along the edge faster than hands go, he is never further beside them than an arm reaches', built, async () => {
  for (const [name, steps] of [['even', [1 / 60]], ['thirty', [1 / 30]], ['uneven', [1 / 150, 1 / 40, 1 / 30, 1 / 15]]] as const) for (const way of [1, -1]) {
    const show = await hangs(), before = broken.length; for (let i = 0; i < 60; i++) show(1 / 60, 3);
    let most = 0, gone = 0;
    for (let i = 0; i < 200; i++) { const dt = steps[i % steps.length], far = 3.6 - gone; gone += Math.min(far, Math.min(5, 0.3 + 3.8 * far) * dt); most = Math.max(most, Math.abs(show(dt, 3 + way * gone).pose.root[0])); }
    assert.deepEqual(broken.slice(before).map((x) => x.what), [], `${name} ${way}`); assert.ok(most < 0.35, `${name} ${way}: his hips are ${most.toFixed(2)} m beside him`);
  }
});
