// A real screen does not draw at even times. In the film of 26 December, mission 1, second 52, somebody landed from a jump, began to walk on one of its uneven pictures, and his
// clothes were gone for good; sixteen missions of counting at even times had never seen it. So the bodies are drawn here at the times of that film, and at thrown ones.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three/webgpu';
import { broken, sound } from '../../src/client/characters/broken.ts';
import { clipsHere } from '../../src/client/characters/motion/bench/today.ts';
import { Moves } from '../../src/client/characters/motion/moves.ts';
import { solidRay } from '../../src/client/core/aim.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import { newMotion } from '../../src/shared/movement.ts';

const built = { skip: clipsHere() ? false : 'the built clips of the players are not on this machine' };
type Row = [tick: number, dt: number, at: number[], aim: number[], zoom: number, shoulder: number];
const flat = { waterHeight: () => -1e9, groundHeight: () => 0, floorBelow: () => 0, raycast: () => null, blocked: () => false }, IDLE = ANIMS.indexOf('idle');
/** Somebody stands near, so nobody is at ease. */
const snap = (p: any) => ({ players: [p], vehicles: [], soldiers: { count: 1, id: [1], anim: [IDLE], x: [p.position[0] + 6], y: [p.position[1]], z: [p.position[2]] } });
const about = (world: any) => ({ renderer: { backend: {} }, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(56, 16 / 9, 0.05, 900), tier: 'high', environment: { weather: 'clear', hour: 12, day: 363, wetness: 0, snow: 0, wind: [1.5, 0, 0.6] }, assets: {}, transport: { playerId: 0 }, params: new URLSearchParams(''), alpha: 1, snapshot: null, previous: null, level: { world, mission: {} }, world, local: { state: null, position: [0, 0, 0], yaw: 0, pitch: 0, aim: [0, 0, 0], zoom: 0, shoulder: 1, depth: -Infinity, seen: [0, 0, 0], shake() {} } }) as any;
/** `drawn`: the body of the game. Else the older gait, which the game shows only while the recordings have not loaded. */
async function crew(drawn = true) { const { Crew, rig } = await import('../../tools/characters/contact/crew.ts'), { recorded } = await import('../../tools/characters/locomotion/recorded.ts'); rig.motion.clean = drawn ? recorded() : undefined; return new Crew(); }
function draw(all: any, ctx: any, state: any, [tick, dt, at, aim, zoom, shoulder]: Row) {
  const p = structuredClone(state); p.position = [...at]; Object.assign(ctx.local, { state: p, position: at, aim, zoom, shoulder, seen: at }); const now = snap(p); ctx.previous = ctx.snapshot ?? now; ctx.snapshot = now; all.update(dt, ctx, now);
  const b = all.bodies.get(0), { pose } = b.animator; assert.ok(sound(pose.local, pose.q, pose.p, pose.root), `step ${tick}: his pose has lost its numbers`); assert.ok(Number.isFinite(b.hang.pull), `step ${tick}: his clothes have lost their numbers`); assert.deepEqual(broken.slice(caught).map((x) => `step ${tick}: ${x.who}, ${x.what}`), [], 'caught by the net');
}
let caught = 0;

// 31 December: the counter drew the older gait here until then. The body of that film has to stay whole as the game draws him now; what broke him sat in the search of the older one, so that one is replayed too.
for (const drawn of [true, false]) test(`at the picture times of the film of mission 1 his body stays whole, ${drawn ? 'as he is drawn' : 'with the older gait'}`, built, async () => {
  const { rows, states, events } = JSON.parse(gunzipSync(readFileSync(new URL('./uneven.json.gz', import.meta.url))).toString()) as { rows: Row[]; states: Record<string, any>; events: Record<string, any[]> };
  const { levelFor } = await import('../../tools/lab/level.ts'), { Game } = await import('../../src/sim/index.ts'), { world } = new Game({ mission: '01-quiet-hours', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor('01-quiet-hours'))()), ray = (o: any, d: any, l: number) => { const t = solidRay(world, o, d, l); return t < l ? { distance: t, point: [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t], normal: [0, 1, 0] } : null; };
  const all = await crew(drawn), ctx = about(world); ctx.world = { groundHeight: (x: number, z: number) => world.groundHeight(x, z), floorBelow: (x: number, z: number, y: number) => world.groundHeight(x, z, y), raycast: ray }; let last = 0, met = 0; caught = broken.length;
  // What broke him: he begins to walk (stay -9) and one of the first three pictures of the recordings fits best.
  const { find } = Moves.prototype; Moves.prototype.find = function (...a) { const r = find.apply(this, a); if (a[1] === -9 && r.at >= 0 && r.at < 6) met++; return r; };
  try { for (const row of rows) { if (row[0] !== last) for (const e of events[(last = row[0])] ?? []) all.event(e); draw(all, ctx, states[row[0]], row); } } finally { Moves.prototype.find = find; }
  if (!drawn) assert.ok(met > 0, 'the fault of that film cannot happen in this replay any more, so it proves nothing: the ground of mission 1 or the recorded walk has changed. Record it anew');
});

test('whoever stands, walks, runs, turns, crouches and jumps at thrown picture times stays whole', built, async () => {
  for (let seed = 1; seed <= 6; seed++) {
    let n = seed * 7919; const die = () => (n = (n * 16807) % 2147483647) / 2147483647, all = await crew(), ctx = about(flat), at = [0, 0, 0], v = [0, 0, 0]; let yaw = 0, kind = 0, left = 0, turn = 0, tick = 0, up = 0; caught = broken.length;
    const p: any = { id: 0, character: 'raghav', position: at, velocity: v, yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', aiming: false, reloading: false, vehicle: null, floored: 0, motion: { ...newMotion(), wish: [0, 0] } };
    for (let i = 0; i < 900; i++) {
      const r = die(), dt = r < 0.05 ? 0.001 : r < 0.12 ? 0.1 : r < 0.3 ? 0.034 + 0.03 * die() : 0.006 + 0.022 * die(); tick++;
      if ((left -= dt) <= 0) { kind = (die() * 4) | 0; left = 0.1 + 0.7 * die(); turn = (die() - 0.5) * 6; p.stance = die() < 0.15 ? 'crouch' : 'stand'; if (up === 0 && die() < 0.2) { v[1] = 4.4; up = 1; } }
      yaw += turn * dt * (kind ? 1 : 0.3); const speed = [0, 1.6, 4.4, 6.6][kind] * (p.stance === 'crouch' ? 0.4 : 1), s = 1 - Math.exp(-14 * dt); v[0] += (-Math.sin(yaw) * speed - v[0]) * s; v[2] += (-Math.cos(yaw) * speed - v[2]) * s; if (up) { v[1] -= 13 * dt; if (at[1] + v[1] * dt <= 0) { v[1] = up = 0; at[1] = 0; } }
      for (let k = 0; k < 3; k++) at[k] += v[k] * dt; p.yaw = yaw; p.motion.wish = [-Math.sin(yaw) * speed, -Math.cos(yaw) * speed];
      draw(all, ctx, p, [tick, dt, [...at], [at[0] - Math.sin(yaw) * 20, at[1] + 1.45, at[2] - Math.cos(yaw) * 20], 0, 1]);
    }
  }
});
