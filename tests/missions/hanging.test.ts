import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import * as THREE from 'three/webgpu';
import { worldQuery } from '../../src/client/core/level.ts';
import { CourseBed } from '../../src/client/world/buildings/carry.ts';
import type { PanelSpec } from '../../src/client/world/buildings/chunks.ts';
import { Debris } from '../../src/client/world/buildings/debris.ts';
import { toWorld } from '../../src/shared/course.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import type { World } from '../../src/sim/world.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { arena, config } from '../sim/arenas.ts';
import { COURSES } from './courses.ts';

// No loose piece hangs in the open air. Rubble is laid on everything that moves, everything moves, and whatever has nothing under it any more has to fall as fast
// as gravity makes it. In the film of mission 9 of 25 December the rubble of a whole wing stood in the sky for two and a half seconds after the wing had gone.
// HANGING=09 node --test --experimental-strip-types tests/missions/hanging.test.ts   only one mission, or several: 09,16

const built = existsSync('assets/built/city'), STRIDE = 26, G = 9.81;
/** So long it may take until something notices that its floor has gone. */
const NOTICE = 0.2;
/** Lies so close above something that the eye takes it for touching. */
const TOUCHES = 0.3;
interface Loose { id: number; at: Vec3; low: number; long: number; speed: number }
function pieces(debris: Debris): Loose[] {
  const { state, used } = debris as unknown as { state: Float32Array[]; used: number[] }, out: Loose[] = [];
  state.forEach((a, k) => { for (let i = 0; i < used[k]; i++) {
    const o = i * STRIDE, [x, y, z, w, sx, sy, sz] = [6, 7, 8, 9, 13, 14, 15].map((n) => a[o + n]), long = Math.max(sx, sy, sz);
    if (!(long > 0.13)) continue;
    const tall = 0.5 * (Math.abs(2 * (x * y + z * w)) * sx + Math.abs(1 - 2 * (x * x + z * z)) * sy + Math.abs(2 * (y * z - x * w)) * sz);
    out.push({ id: k * 65536 + i, at: [a[o], a[o + 1], a[o + 2]], low: a[o + 1] - tall, long, speed: 0 });
  } });
  return out;
}
const slab = (center: Vec3): PanelSpec => ({ build: 'slab', kind: 'floor', center, half: [0.9, 0.12, 0.9], yaw: 0.4, pitch: 0, mass: 700, outline: null, opening: null, outer: { layer: 1, tint: [0.4, 0.4, 0.4] }, inner: { layer: 1, tint: [0.4, 0.4, 0.4] }, slabs: [] });

/** Lays rubble on every piece, starts them all, and gives back what stood in the air. `rate`: pictures a second. */
function run(world: World, rate: number, rides = true) {
  const course = world.course!, defs = course.def.pieces!, bed = new CourseBed(course), debris = new Debris(new THREE.Object3D(), new THREE.MeshStandardMaterial(), 'high', () => worldQuery(world), () => false, rides ? bed : null);
  const step = 30 / rate, spots: Vec3[] = [];
  course.now = 10; bed.clock = 10;
  defs.forEach((p, i) => {
    if (!p.keys.length && !p.then?.keys.length) return;
    // Up to three places on it, on its widest blocks.
    const wide = [...p.blocks].sort((a, b) => b.half[0] * b.half[2] - a.half[0] * a.half[2]).slice(0, 3), pose = course.pose(i, 10);
    for (const b of wide) if (b.half[0] * b.half[2] > 0.5) spots.push(toWorld(pose, [b.at[0], b.at[1] + b.half[1] + 0.5, b.at[2]]));
  });
  const every = Math.max(1, Math.ceil(spots.length / 90)), laid = spots.filter((_, n) => n % every === 0);
  debris.spawn(laid.map(slab), 7, [0, -1, 0], null, false);
  for (let t = 0; t < 7; t += 1 / rate) debris.update(1 / rate);
  const last = (keys?: { t: number }[]) => keys?.at(-1)?.t ?? 0, first = Math.max(...defs.map((p) => last(p.keys))), second = Math.max(0, ...defs.map((p) => last(p.then?.keys)));
  course.state.starts = defs.map(() => 12);
  const then = 12 + Math.ceil((first + 1) * 30);
  course.state.thens = defs.map((p) => (p.then ? then : 0));
  // What breaks at a cue is gone from that tick on.
  const ends = defs.map((p) => Math.min(...(p.cues ?? []).filter((c) => c.what === 'break').map((c) => 12 + c.t * 30), ...(p.then?.cues ?? []).filter((c) => c.what === 'break').map((c) => then + c.t * 30)));
  const before = new Map<number, Loose>(), speeds = new Map<number, number>(), air = new Map<number, { since: number; speed: number }>(), bad = new Map<number, string>();
  let slowest = 0, most = 0;
  for (let clock = 10; clock < then + (second + 4) * 30; clock += step) {
    course.now = Math.ceil(clock); bed.clock = clock;
    course.state.gone = bed.gone = ends.flatMap((e, i) => (e <= clock ? [i] : []));
    const from = performance.now(); debris.update(1 / rate); slowest = Math.max(slowest, performance.now() - from);
    const all = pieces(debris).sort((a, b) => a.low - b.low), held = new Map<string, Loose[]>();
    for (const p of all) {
      const old = before.get(p.id);
      p.speed = old && Math.hypot(...p.at.map((v, n) => v - old.at[n])) < 5 ? (p.at[1] - old.at[1]) * rate : 0;
      // From below upwards: the ground, a floor, a moving piece, or another that is held.
      const reach = p.long / 2;
      let ok = [[0, 0], [reach, 0], [-reach, 0], [0, reach], [0, -reach]].some(([x, z]) => world.groundHeight(p.at[0] + x, p.at[2] + z, p.at[1] + 0.3) > p.low - TOUCHES);
      const cx = Math.floor(p.at[0]), cz = Math.floor(p.at[2]);
      for (let x = cx - 1; x <= cx + 1 && !ok; x++) for (let z = cz - 1; z <= cz + 1 && !ok; z++) ok = !!held.get(x + ',' + z)?.some((o) => Math.hypot(o.at[0] - p.at[0], o.at[2] - p.at[2]) < (o.long + p.long) / 2 && o.low < p.at[1] && 2 * o.at[1] - o.low > p.low - TOUCHES);
      if (ok) { air.delete(p.id); const key = cx + ',' + cz, l = held.get(key); if (l) l.push(p); else held.set(key, [p]); continue; }
      const hung = air.get(p.id);
      // Thrown up again by something it struck, it begins anew. What stops in the air is still found after that.
      if (!hung || p.speed > (speeds.get(p.id) ?? 0) + 3) { air.set(p.id, { since: clock, speed: p.speed }); continue; }
      const seconds = (clock - hung.since) / 30;
      // A tenth is left for the air, and one picture for the counting.
      if (seconds > NOTICE && p.speed > Math.max(0, hung.speed) - 0.9 * G * (seconds - NOTICE - 1 / rate) + 0.3 && !bad.has(p.id)) bad.set(p.id, `${p.long.toFixed(2)} m at ${p.at.map((v) => v.toFixed(1)).join(' ')}, second ${((clock - 12) / 30).toFixed(1)}: ${seconds.toFixed(2)} s in the air and falls at ${(-p.speed).toFixed(1)} m/s`);
    }
    most = Math.max(most, air.size);
    before.clear(); speeds.clear(); for (const p of all) { before.set(p.id, p); speeds.set(p.id, p.speed); }
  }
  return { bad: [...bad.values()], count: before.size, laid: laid.length, slowest, most };
}

const wing = () => new Game(config(), { mission: arena({ start: [40, 0, 40], course: { pieces: [
  // Three storeys that lean, hang and go, as in mission 9. A floor that is pulled away in one picture, and one that is simply gone.
  { id: 'wing', at: [0, 9, 0], blocks: [0, 3, 6].map((y) => ({ at: [-6, y, 0] as Vec3, half: [6, 0.15, 5] as Vec3 })), keys: [{ t: 3, turn: [0, 0, 0.45] }, { t: 6, turn: [0, 0, 0.45] }, { t: 7.5, turn: [0, 0.03, 0.95], move: [-8, -3, 0], ease: 'fall' }, { t: 9.6, turn: [0.05, 0.05, 1.45], move: [-22, -27, 0], ease: 'linear' }] },
  { id: 'pulled', at: [12, 8, 0], blocks: [{ at: [0, 0, 0], half: [3, 0.15, 3] }], keys: [{ t: 1 }, { t: 1.2, move: [30, 0, 0], ease: 'linear' }] },
  { id: 'gone', at: [12, 8, 12], blocks: [{ at: [0, 0, 0], half: [3, 0.15, 3] }], keys: [{ t: 2, move: [0, 0.2, 0] }], cues: [{ t: 2, what: 'break' }] },
  { id: 'lift', at: [12, 1, 24], blocks: [{ at: [0, 0, 0], half: [2, 0.15, 2] }], keys: [{ t: 3, move: [0, 6, 0] }, { t: 5, move: [0, 0.5, 0] }] },
] } }) }).world;

for (const rate of [60, 19]) test(`rubble goes down with what it lies on, at ${rate} pictures a second`, () => {
  const { bad, count, slowest, most } = run(wing(), rate);
  console.log(`${count} pieces, up to ${most} in the air at once, slowest step ${slowest.toFixed(1)} ms`);
  assert.ok(count > 60 && most > 20, `${count}, ${most}`);
  assert.deepEqual(bad.slice(0, 8), [], `${bad.length} of ${count} hang`);
});
test('it finds what hangs: rubble that does not know what it lies on', () => {
  const { bad, count } = run(wing(), 30, false);
  assert.ok(bad.length > 10, `${bad.length} of ${count}`);
});

const only = process.env.HANGING;
for (const mission of COURSES.filter((m) => !only || only.split(',').some((o) => m.startsWith(o))))
  test(`${mission}: nothing loose hangs in the air`, { skip: built ? false : 'the city is not built here: tools/cloud/setup.sh' }, async () => {
    const level = await levelFor(mission), { world } = new Game({ seed: 3, mission, players: [{ id: 0, name: '', character: 'raghav' }] }, level());
    if (!world.course?.def.pieces?.length) return;
    const { bad, count, laid, slowest } = run(world, 20);
    console.log(`${mission}: ${count} pieces from ${laid} places, ${bad.length} hang, slowest step ${slowest.toFixed(1)} ms`);
    if (only) console.log(bad.join('\n'));
    assert.deepEqual(bad.slice(0, 8), [], `${bad.length} of ${count} hang`);
  });
