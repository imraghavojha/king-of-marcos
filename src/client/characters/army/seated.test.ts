// Everybody who sat had his feet 8 cm in the floor, and one height for every seat.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { COMMAND_WORDS } from './compute.ts';
import { Man, pose } from './march.ts';
import { Rig } from './rig.ts';
import { Seated } from './seated.ts';
import { backup } from './standin.ts';
import { dressUp } from './outfit.ts';
import { lookOf } from '../../../shared/look.ts';
import type { Clip } from './data.ts';
import type { ClientContext } from '../../core/context.ts';

// The stand-in has other legs than the men of the pack.
const dir = new URL('../../../../assets/built/characters/army/', import.meta.url), skip = !existsSync(new URL('motion.json', dir));
const data = backup();
if (!skip) {
  const motion = JSON.parse(readFileSync(new URL('motion.json', dir), 'utf8')), f = readFileSync(new URL('motion.bin', dir));
  data.frames = new Uint32Array(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength));
  data.skeletons = motion.skeletons.map((s: { parents: number[]; rest: number[][] }) => ({ parents: s.parents, rest: Float32Array.from(s.rest.flat()) }));
  data.clips = motion.clips; data.clip = new Map(data.clips.map((c: Clip) => [c.name, c]));
}
const commands = new Uint32Array(COMMAND_WORDS), rig = new Rig(data);
/** A seat of this height under him, a floor before it that is higher or lower than the ground he is counted on. */
function sit(high: number, foot: number, yaw: number, tall = 1, roof = 0, seat = 1, box?: number) {
  const m = new Man(data, dressUp(data, lookOf('levy', 33)), 1, 0, 33); m.outfit.look.height = tall;
  m.slot = 1; m.alive = true; m.anim = 0; m.distance = 4; m.position = [7, 2, -3]; m.yaw = yaw; m.staging = seat; m.box = box === undefined ? undefined : 2 + box;
  const floorBelow = (x: number, z: number, most: number) => {
    const ahead = -(x - 7) * Math.sin(yaw) - (z + 3) * Math.cos(yaw), y = 2 + (ahead < .2 && high ? high : ahead < .2 ? 0 : foot);
    return y <= most ? y : -9;
  };
  pose({ data, commands }, m, 0, { world: { floorBelow, groundHeight: () => 2 + roof } } as unknown as ClientContext, 1 / 60, 0, true, true, seat);
  rig.sample(m, 0);
  return rig.p.map((p) => p.y - 2);
}

test('he sits on his seat and has his feet on the floor, whatever the height of both', { skip }, () => {
  for (const tall of [.92, 1, 1.08]) for (const yaw of [0, 1.1, 3]) for (const high of [.28, .4, .5, .62]) for (const foot of [-.12, 0, .1]) {
    const y = sit(high, foot, yaw, tall), which = `${tall} m, seat ${high}, floor ${foot}, yaw ${yaw}: `;
    for (const hip of [20, 24]) assert.ok(Math.abs(y[hip] - high - .085 * tall) < .02, `${which}hip ${(y[hip] - high).toFixed(3)} over the seat`);
    // A high seat over a low floor: then his feet hang.
    const hangs = high / tall + .085 - foot / tall - .072 - .4425 > .97 * .425;
    for (const f of [22, 26]) assert.ok(y[f] - foot > .05 && (hangs || y[f] - foot < .095), `${which}ankle ${(y[f] - foot).toFixed(3)} over the floor`);
  }
});

test('where the world knows of no seat he still has both feet on the floor', { skip }, () => {
  for (const foot of [-.2, 0, .2]) { const y = sit(0, foot, .4, 1, 3); for (const f of [22, 26]) assert.ok(y[f] - foot > .045 && y[f] - foot < .11, `ankle ${(y[f] - foot).toFixed(3)} over the floor`); }
});

test('in the open, where there is nothing to sit on, he sits on the ground and not on air', { skip }, () => {
  for (const tall of [.92, 1, 1.08]) for (const seat of [1, 2]) for (const foot of [-.05, 0, .05]) {
    const y = sit(0, foot, .4, tall, 0, seat), which = `${tall} m, ${foot}: `;
    assert.ok(y[0] < .3, `${which}hips ${y[0].toFixed(3)} over the ground`);
    for (let i = 0; i < 28; i++) assert.ok(y[i] > Math.min(0, foot), `${which}joint ${i} ${y[i].toFixed(3)}`);
    for (const f of [22, 26]) assert.ok(y[f] - foot > .045 && y[f] - foot < .11, `${which}ankle ${(y[f] - foot).toFixed(3)} over the floor`);
  }
  // A spectator has a chair, also if the world does not know of it, and so has everybody under a roof.
  assert.ok(sit(0, 0, .4, 1, 0, 6)[0] > .4 && sit(0, 0, .4, 1, 3, 1)[0] > .4);
});

test('whoever has a box of his own sits on its lid and not in it, and on the ground again when it has gone', { skip }, () => {
  for (const tall of [.92, 1, 1.08]) for (const seat of [1, 2, 6]) for (const roof of [0, 3]) {
    const y = sit(0, 0, .4, tall, roof, seat, .379), which = `${tall} m, pose ${seat}, roof ${roof}: `;
    for (const hip of [20, 24]) assert.ok(Math.abs(y[hip] - .379 - .085 * tall) < .02, `${which}hip ${(y[hip] - .379).toFixed(3)} over the lid`);
    // His knees are no lower than the lid either, or the thigh goes through its front edge.
    for (const knee of [21, 25]) assert.ok(y[knee] > .379 + .05, `${which}knee ${(y[knee] - .379).toFixed(3)} over the lid`);
    for (const f of [22, 26]) assert.ok(y[f] > .045 && y[f] < .11, `${which}ankle ${y[f].toFixed(3)} over the floor`);
  }
  const at = new Seated(), m = { position: [7, 2, -3], yaw: 0, outfit: { look: { height: 1 } } }, world = { floorBelow: () => 2, groundHeight: () => 2 };
  at.fit(world, m, true); const ground = at.seat; at.fit(world, m, true, 2.38); assert.ok(at.seat > ground + .2, 'the box came'); at.fit(world, m, true); assert.equal(at.seat, ground, 'the box went');
});
