import assert from 'node:assert/strict';
import { test } from 'node:test';
import { breathOf, depthAt, installUnder, stillUnder, type Waters, type Pocket } from '../../src/shared/under.ts';
import { newMotion, stepMovement } from '../../src/shared/movement.ts';
import { Button as B, type InputFrame, type PlayerState, type Vec3 } from '../../src/shared/types.ts';
import { ChaseCamera } from '../../src/client/core/camera.ts';
import { hurt } from '../../src/sim/combat.ts';
import { Game } from '../../src/sim/index.ts';
import type { Mission } from '../../src/sim/mission.ts';
import { World } from '../../src/sim/world.ts';
import { led } from '../../src/lab/adapter.ts';
import { quantizeInput, SnapshotDecoder, SnapshotEncoder, WorldFrame } from '../../src/shared/codec.ts';
import { person } from '../../tools/lab/person.ts';
import { route } from '../../tools/lab/route.ts';
import { arena, building, config, wall } from './arenas.ts';
import type { Panel } from '../../src/shared/city.ts';

// A lake 10 m deep over the flat ground of the arena: one large box of water. A course of blocks and walls stands in it.
const LEVEL = 10;
const lake: Pocket = { id: 'lake', at: [0, 7, 0], half: [60, 9, 60], level: LEVEL };
const all = { center: [0, 5, 0] as Vec3, radius: 50 };
const water = (more: Waters = {}): Waters => ({ under: [all], ...more, pockets: [lake, ...(more.pockets ?? [])] });
const world = (more: Waters = {}, ...panels: Panel[]) => { const w = new World(panels.length ? [building(...panels)] : []); installUnder(w, water(more)); return w; };
const under = (position: Vec3, more: Partial<PlayerState> = {}): PlayerState => ({
  id: 0, character: 'raghav', position, velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'pistol', ammo: 15, reserve: 30,
  reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion(), ...more,
});
const keys = (more: Partial<InputFrame> = {}): InputFrame => ({ seq: 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0, ...more });
const swim = (p: PlayerState, w: World, ticks: number, more: Partial<InputFrame> = {}, each?: (p: PlayerState) => void) => { for (let t = 0; t < ticks; t++) { p = stepMovement(p, keys(more), w); each?.(p); } return p; };
const speed = (p: PlayerState) => Math.hypot(...p.velocity);

test('crouch takes a swimmer down, jump brings him up, and letting go lets him rise slowly', () => {
  const w = world();
  let p = swim(under([0, LEVEL - 1.24, 0]), w, 5);
  assert.ok(p.swimming && !p.under);
  p = swim(p, w, 60, { buttons: B.crouch });
  assert.ok(p.under && p.swimming, JSON.stringify(p));
  assert.ok(p.position[1] < LEVEL - 4.5 && p.position[1] > LEVEL - 7, String(p.position));
  const [, y] = p.position;
  p = swim(p, w, 60);
  assert.ok(p.under && Math.abs(p.velocity[1] - 0.5) < 0.02 && p.position[1] > y, String(p.velocity));
  p = swim(p, w, 90, { buttons: B.jump });
  assert.ok(!p.under && p.swimming && Math.abs(p.position[1] - (LEVEL - 1.24)) < 0.05, JSON.stringify(p));
});

test('forward is where he looks, in all three directions, at 2.4 and 3.4 metres a second', () => {
  const w = world(), start = () => under([0, 5, 0], { under: true, swimming: true });
  for (const [buttons, wanted] of [[0, 2.4], [B.sprint, 3.4]]) for (const pitch of [0, 0.6, -0.6]) for (const yaw of [0, 1, 4]) {
    const p = swim(start(), w, 30, { moveY: 1, pitch, yaw, buttons });
    assert.ok(Math.abs(speed(p) - wanted) < 0.02, `${speed(p)} not ${wanted}`);
    const look = [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
    assert.ok(look.every((v, i) => Math.abs(p.velocity[i] / speed(p) - v) < 0.01), String(p.velocity));
  }
  // Two keys at once are no faster than one.
  assert.ok(speed(swim(start(), w, 20, { moveY: 1, moveX: 1, buttons: B.jump })) < 2.41);
});

test('nobody goes under outside the area, and whoever leaves it below comes up', () => {
  const w = world({ under: [{ center: [0, 5, 0], radius: 10 }] });
  let p = swim(under([20, LEVEL - 1.24, 0]), w, 60, { buttons: B.crouch });
  assert.ok(!p.under && p.position[1] > LEVEL - 1.3);
  p = swim(under([0, 4, 0], { under: true }), w, 400, { moveY: 1 });
  assert.ok(!p.under && p.position[1] > LEVEL - 1.3 && p.position[2] < -10, String(p.position));
});

test('never through the ground, a wall, a ceiling or a block, from any side', () => {
  // A room of brick from 3 to 6 m, open to nobody. And he is at sea outside it and inside it.
  const shell = (x: number, z: number, half: Vec3) => wall([x, 4.5, z], half);
  const w = world({}, shell(0, -3, [3, 1.5, 0.15]), shell(0, 3, [3, 1.5, 0.15]), shell(-3, 0, [0.15, 1.5, 3]), shell(3, 0, [0.15, 1.5, 3]),
    wall([0, 6.1, 0], [3.2, 0.15, 3.2], { kind: 'slab' as never }), wall([0, 2.9, 0], [3.2, 0.15, 3.2], { kind: 'slab' as never }));
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 40; k++) {
    let p = under([0, 4.2, 0], { under: true });
    for (let leg = 0; leg < 12; leg++) p = swim(p, w, 20, { moveY: rnd() * 2 - 0.6, moveX: rnd() * 2 - 1, yaw: rnd() * 7, pitch: rnd() * 2.6 - 1.3, buttons: [0, B.jump, B.crouch, B.sprint][Math.floor(rnd() * 4)] },
      (q) => assert.ok(Math.abs(q.position[0]) < 2.6 && Math.abs(q.position[2]) < 2.6 && q.position[1] > 2.95 && q.position[1] < 5.2, `out of the room: ${q.position}`));
    p = under([Math.cos(k) * 7, 5, Math.sin(k) * 7], { under: true });
    // Straight at it from outside, from above and from below.
    swim(p, w, 200, { moveY: 1, buttons: B.sprint, yaw: Math.atan2(p.position[0], p.position[2]) + rnd() * 0.4, pitch: rnd() * 0.8 - 0.4 },
      (q) => { assert.ok(!(Math.abs(q.position[0]) < 2.8 && Math.abs(q.position[2]) < 2.8 && q.position[1] > 2.9 && q.position[1] < 5.9), `in the room: ${q.position}`); assert.ok(q.position[1] >= 0); });
  }
  // The bed.
  assert.ok(Math.abs(swim(under([20, 3, 0], { under: true }), w, 120, { buttons: B.crouch }).position[1]) < 1e-3);
});

test('a jetty is climbed from the water', () => {
  const w = world({}, wall([0, LEVEL - 0.2, -4], [3, 0.5, 2], { kind: 'slab' as never }));
  let p = swim(under([0, LEVEL - 1.24, -1.4]), w, 5), press = 0;
  for (let t = 0; t < 40 && p.position[2] > -2.6; t++) p = stepMovement(p, keys({ moveY: 1, buttons: press++ % 10 === 0 ? B.jump : 0 }), w);
  assert.ok(!p.swimming && p.position[1] > LEVEL + 0.25, JSON.stringify(p.position));
});

const lakeside = (m: Partial<Mission> = {}, n = 1) => {
  const g = new Game(config(5, n), { mission: arena({ start: [0, LEVEL - 1.24, 0], ...water(m as Waters), ...m, pockets: water(m as Waters).pockets }) });
  let seq = 0;
  const go = (ticks: number, more: Partial<InputFrame> = {}, who = 0) => { for (let t = 0; t < ticks; t++) { g.input(who, keys({ ...more, seq: ++seq })); g.tick(); } return g.s.players[who]; };
  return { g, go };
};

test('air lasts 14 seconds, comes back in one and a half, and without it he loses ten a second', () => {
  const { g, go } = lakeside();
  let p = go(30, { buttons: B.crouch }), ticks = 0;
  assert.ok(p.under);
  while (g.s.players[0].health === 100 && ticks < 900) { go(1, { buttons: B.crouch }); ticks++; }
  assert.ok(Math.abs(ticks - (14 * 30 - 25)) < 30, `${ticks} ticks until it hurts`);
  const at = g.s.players[0].health;
  p = go(60, { buttons: B.crouch });
  assert.ok(Math.abs(at - p.health - 20) <= 5, `${at - p.health} in two seconds`);
  for (ticks = 0; g.s.players[0].under && ticks < 300; ticks++) go(1, { buttons: B.jump });
  const low = breathOf(g.s.players[0]);
  assert.ok(low < 0.05, String(low));
  p = go(44);
  assert.ok(breathOf(p) > 0.9, String(breathOf(p)));
  p = go(5);
  assert.equal(p.air, undefined);
  const { health } = p;
  assert.equal(go(30).health >= health, true);
});

test('a mission gives him more air or less', () => {
  const { go } = lakeside({ breath: 5 });
  let ticks = 0, p = go(1, { buttons: B.crouch });
  while (p.health === 100 && ticks < 900) { p = go(1, { buttons: B.crouch }); ticks++; }
  assert.ok(ticks > 4.5 * 30 && ticks < 6.2 * 30, String(ticks));
});

test('a bell of air: he comes up in it, breathes, and goes down again', () => {
  // A pocket whose water stands at 4 m, under a roof, in a lake 10 m deep. He can come from below.
  const bell: Pocket = { id: 'bell', at: [0, 4.75, 0], half: [2, 2.25, 2], level: 4 };
  const w = world({ pockets: [bell] }, wall([0, 7.15, 0], [2.4, 0.15, 2.4], { kind: 'slab' as never }));
  let p = swim(under([0, 1, 0], { under: true, air: 60 }), w, 60, { buttons: B.jump });
  assert.ok(!p.under && Math.abs(p.position[1] - 2.76) < 0.05, JSON.stringify(p));
  p = swim(p, w, 60);
  assert.equal(p.air, undefined);
  assert.ok(depthAt(w, 0, p.position[1] + 1.6, 0) < 0);
  p = swim(p, w, 40, { buttons: B.crouch });
  assert.ok(p.under && p.position[1] < 1.5, String(p.position));
  // Beside the bell the lake is as deep as ever.
  assert.ok(Math.abs(depthAt(w, 5, 5, 0) - 5) < 1e-9);
});

/** Walls round a floor at 2 m, a hatch in its middle. The water stands at the floor. */
function dryRoom() {
  const slab = (x: number, z: number, half: Vec3, y = 1.85) => wall([x, y, z], half, { kind: 'slab' as never });
  const room: Pocket = { id: 'room', at: [0, 2.65, 0], half: [4, 2.15, 4], level: 1.9 };
  const w = world({ pockets: [room] }, slab(-2.75, 0, [1.5, 0.15, 4.2]), slab(2.75, 0, [1.5, 0.15, 4.2]), slab(0, -2.75, [1.25, 0.15, 1.5]), slab(0, 2.75, [1.25, 0.15, 1.5]),
    slab(0, 0, [4.2, 0.15, 4.2], 5), wall([0, 3.5, -4.1], [4.2, 1.5, 0.12]), wall([0, 3.5, 4.1], [4.2, 1.5, 0.12]), wall([-4.1, 3.5, 0], [0.12, 1.5, 4.2]), wall([4.1, 3.5, 0], [0.12, 1.5, 4.2]));
  return w;
}
test('a dry room on the bed of the lake: he walks in it', () => {
  const w = dryRoom();
  let p = swim(under([2.5, 2, 0]), w, 30);
  assert.ok(!p.swimming && !p.under && Math.abs(p.position[1] - 2) < 0.02, JSON.stringify(p));
  p = swim(p, w, 20, { moveX: 1 });
  assert.ok(!p.swimming && p.position[0] > 3, String(p.position));
  assert.equal(p.air, undefined);
});

test('two machines that begin alike stay alike', () => {
  const w = world({}, wall([0, 4, -4], [3, 4, 0.2])), run = () => { let p = under([0, 9, 0]); for (let t = 0; t < 400; t++) p = stepMovement(p, keys({ moveY: Math.sin(t / 9), moveX: Math.cos(t / 17), yaw: t / 40, pitch: Math.sin(t / 23), buttons: t % 90 < 40 ? B.crouch : t % 90 < 60 ? B.jump : B.sprint }), w); return JSON.stringify(p); };
  assert.equal(run(), run());
});

test('out of the dry room through its hatch, under the lake and up to the surface', () => {
  const w = dryRoom();
  let p = swim(under([2.5, 2, 0]), w, 10, { moveX: -1 }), t = 0;
  for (; t < 60 && !p.swimming; t++) p = stepMovement(p, keys({ moveX: -1 }), w);
  assert.ok(p.swimming, `he does not fall into the hatch: ${p.position}`);
  p = swim(p, w, 25, { buttons: B.crouch });
  assert.ok(p.under && p.position[1] < 0.7, String(p.position));
  p = swim(p, w, 90, { moveY: 1, buttons: B.sprint });
  p = swim(p, w, 200, { buttons: B.jump });
  assert.ok(p.swimming && !p.under && p.position[1] > LEVEL - 1.3, JSON.stringify(p.position));
});

const post = (at: Vec3, more: object = {}) => ({ spawn: { unit: 'levy' as const, at, count: 4, group: 'post', ...more } });
/** An island for them to stand on: a slab a hand above the water. */
const island = [building(wall([0, LEVEL - 0.2, -14], [12, 0.5, 6], { kind: 'slab' as never }))];
function shore(below: boolean, ticks: number) {
  const g = new Game(config(5), { mission: arena({ start: [0, LEVEL - 1.24, -4], ...water(), breath: 90, setup: [post([0, LEVEL + 0.3, -13])] }), buildings: island });
  let near = Infinity, blows = 0;
  for (let t = 1; t < ticks; t++) {
    g.input(0, keys({ seq: t, buttons: below ? B.crouch : 0 }));
    blows += g.tick().events.filter((e) => e.type === 'playerHurt').length;
    const b = g.s.army.view;
    if (t > 60) for (let i = 0; i < b.count; i++) near = Math.min(near, Math.hypot(b.x[i], b.z[i] + 4));
  }
  return { g, near, blows };
}
test('soldiers come for a swimmer, and not for one who is under', () => {
  const seen = shore(false, 400), gone = shore(true, 400);
  assert.ok(gone.g.s.players[0].under);
  assert.equal(gone.g.s.players[0].health, 100, 'nobody without health is left behind by the trick');
  assert.ok(seen.near < gone.near - 1, `they come as near as ${seen.near.toFixed(1)} m to a swimmer, ${gone.near.toFixed(1)} m to one who is under`);
});

test('a bolt finds a swimmer and one just below, and nobody deeper than a metre', () => {
  const shot = (y: number) => {
    const g = new Game(config(5), { mission: arena({ start: [0, y, 0], ...water() }), buildings: island });
    for (let t = 1; t < 4; t++) { g.input(0, keys({ seq: t, buttons: y < 8 ? B.crouch : 0 })); g.tick(); }
    const p = g.s.players[0], from: Vec3 = [0, p.position[1] + 0.5, 4];
    g.s.missiles.push({ id: 1, kind: 'bolt', position: [...from], from, velocity: [0, 0, -40], fuse: 60, damage: 20, enemy: true, blast: null, radius: 0, pierced: -1, gravity: 0 } as never);
    for (let t = 4; t < 16; t++) { g.input(0, keys({ seq: t })); g.tick(); }
    return p.health;
  };
  assert.ok(shot(LEVEL - 1.24) < 100);
  assert.equal(shot(4), 100);
});

test('no shot, no aim and no throw under water', () => {
  const { g, go } = lakeside();
  go(40, { buttons: B.crouch });
  const p = g.s.players[0], ammo = p.ammo, slow = speed(p);
  go(30, { buttons: B.crouch | B.fire | B.aim | B.throwItem });
  assert.ok(p.under && p.ammo === ammo && !p.aiming && !g.s.missiles.length && slow > 0);
});

test('hands are free for things: a lever at the bottom of the lake is pulled', () => {
  const g = new Game(config(5), { mission: arena({ start: [0, 1, 0], ...water(), props: [{ id: 'lever', at: [0, 1, -1], via: 'use', actions: [{ signal: 'pulled' }] }] }) });
  for (let t = 1; t < 12; t++) { g.input(0, keys({ seq: t, buttons: B.crouch })); g.tick(); }
  assert.ok(g.s.players[0].under);
  for (let t = 12; t < 40; t++) { g.input(0, keys({ seq: t, buttons: B.crouch | (t % 4 < 2 ? B.use : 0) })); g.tick(); }
  assert.ok(g.runtime.used('lever'), JSON.stringify(g.s.props));
});

test('missions can read the air, and the number for the picture knows the pocket', () => {
  const { g, go } = lakeside();
  assert.equal(g.runtime.breath(0), 1);
  go(240, { buttons: B.crouch });
  assert.ok(g.runtime.breath(0) < 0.55 && g.runtime.breath(0) > 0.4, String(g.runtime.breath(0)));
  const w = dryRoom();
  assert.ok(depthAt(w, 2.5, 3.6, 0) < 0 && depthAt(w, 8, 3.6, 0) > 6);
});

test('the lens goes under with him, and comes out with him', () => {
  const w = world(), look = (y: number, pitch: number, ticks = 40) => {
    const c = new ChaseCamera(), lens = { position: { fromArray() {} }, rotation: { set() {} }, updateProjectionMatrix() {}, updateMatrixWorld() {} } as never, p = under([0, y, 0], y < LEVEL - 1.3 ? { under: true, swimming: true, stance: 'dive' } : { swimming: true });
    c.pitch = pitch;
    for (let t = 0; t < ticks; t++) c.update(1 / 30, p, p.position, w, lens);
    return depthAt(w, ...c.position);
  };
  for (const pitch of [-1.2, -0.6, 0, 0.6, 1.2]) {
    assert.ok(look(LEVEL - 1.7, pitch) > 0.1, `${look(LEVEL - 1.7, pitch)} just below, looking ${pitch}`);
    assert.ok(look(LEVEL - 5, pitch) > 0.5, String(pitch));
    assert.ok(look(LEVEL - 1.24, pitch) < 0, `${look(LEVEL - 1.24, pitch)} at the surface, looking ${pitch}`);
  }
});

/** Two shores with a wall between them that stands on the bed and ends above the water. There is a gap at its foot. */
function divided(breath?: number, bells: Pocket[] = []) {
  const bank = (z: number) => wall([0, LEVEL - 0.2, z], [12, 0.5, 5], { kind: 'slab' as never });
  const panels = [bank(-30), bank(30), wall([-11, 6.5, 0], [10, 6.5, 0.2]), wall([11, 6.5, 0], [10, 6.5, 0.2]), wall([0, 7.6, 0], [1, 5.4, 0.2]),
    wall([-20.5, 6.5, 0], [0.5, 6.5, 62]), wall([20.5, 6.5, 0], [0.5, 6.5, 62])];
  const goal: Vec3 = [0, LEVEL + 0.3, -29];
  const g = new Game(config(5), { mission: arena({ start: [0, LEVEL + 0.3, 29], ...water({ breath, pockets: bells }), areas: { goal: { center: goal, radius: 2 } }, objectives: [{ id: 'over', kind: 'reach', area: 'goal' }] }), buildings: [building(...panels)] });
  return { g, goal };
}
test('the lab finds the way through under water, comes up in time, and says so when nobody has the breath for it', () => {
  const { g, goal } = divided(), r = route(g.world, g.s.players[0].position, goal, 1.5, 200_000, 4);
  assert.ok(r.reached, `${r.size} places`);
  assert.ok(r.points.some((p) => p[1] < 1.4 && Math.abs(p[2]) < 0.6), 'not through the gap');
  const short = divided(3);
  assert.ok(!route(short.g.world, short.g.s.players[0].position, goal, 1.5, 200_000, 4).reached);
  const bot = person(g, 3, 0);
  let s = g.tick().snapshot, low = 1, under = 0, t = 0;
  for (; t < 90 * 30 && Math.hypot(s.players[0].position[0] - goal[0], s.players[0].position[2] - goal[2]) > 3; t++) {
    g.input(0, quantizeInput({ ...bot.play(led(g, s)), seq: t + 1 }));
    s = g.tick().snapshot;
    low = Math.min(low, g.runtime.breath(0));
    if (s.players[0].under) under++;
  }
  if (process.env.SHOW) console.log({ seconds: t / 30, low, under, at: s.players[0].position, route: r.points.length, size: r.size });
  assert.ok(t < 90 * 30, `he is at ${s.players[0].position}`);
  assert.ok(under > 60 && low > 0.15 && s.players[0].health === 100, `${under} ticks under, ${low} of his air left`);
});

test('falling in from high up takes him under, from a jetty it does not', () => {
  const w = world(), drop = (metres: number) => { let went = false; const p = swim(under([0, LEVEL + metres, 0]), w, 90, {}, (q) => { went ||= !!q.under; }); return { went, p }; };
  assert.ok(drop(4).went && !drop(0.8).went, `${drop(4).went} ${drop(0.8).went}`);
  assert.ok(!drop(4).p.under || drop(4).p.velocity[1] > 0, 'and he comes up again');
});

test('whoever is beaten under water floats up and does not drown on the way', () => {
  const { g, go } = lakeside();
  go(75, { buttons: B.crouch });
  const p = g.s.players[0];
  assert.ok(p.under && p.position[1] < 6);
  g.s.players[0].air = 3;
  hurt(g, p, 200, [0, 0, 0]);
  assert.equal(p.stance, 'downed');
  let hurts = 0;
  for (let t = 0; t < 230; t++) { g.input(0, keys({ seq: 900 + t })); hurts += g.tick().events.filter((e) => e.type === 'playerHurt').length; }
  assert.equal(hurts, 0);
  assert.ok(p.position[1] > LEVEL - 1.4, `${p.position} ${p.stance}`);
});

test('a boat above him is a roof, and with a friend across the shoulders nobody goes down', () => {
  const boat = { id: 0, kind: 'glassBoat', position: [0, LEVEL, 0] as Vec3, rotation: [0, 0, 0, 1], velocity: [0, 0, 0], health: 300, occupants: [] };
  const w = world();
  (w as unknown as { boats: unknown[] }).boats = [boat];
  // He used to wait under it with his head and chest in its hull until he swam to the side himself. Now he glides there, and is never in it (tests/sim/driving/boat-over.test.ts).
  const p = swim(under([0, 5, 0], { under: true }), w, 120, { buttons: B.jump }, (q) => assert.ok(Math.abs(q.position[0]) > 1.7 || (q.under && q.position[1] < LEVEL - 2.1), String(q.position)));
  const side = swim(p, w, 120, { buttons: B.jump });
  assert.ok(!side.under, `he comes up beside it: ${side.position}`);
  // And still where he swims to himself.
  const own = swim(under([0, 5, 0], { under: true }), w, 240, { moveX: 1, buttons: B.jump });
  assert.ok(!own.under && own.position[0] > 1.7, `he comes up where he swims to: ${own.position}`);
  assert.ok(!swim(under([20, LEVEL - 1.24, 0], { carrying: 'mo' }), w, 60, { buttons: B.crouch }).under);
});

test('a flooded house on dry land: the water stands inside it and nowhere else', () => {
  const w = new World([building(wall([0, 3, -3], [3, 3, 0.15]), wall([0, 3, 3], [3, 3, 0.15]), wall([-3, 3, 0], [0.15, 3, 3]), wall([3, 3, 0], [0.15, 3, 3]))]);
  installUnder(w, { under: [{ center: [0, 3, 0], radius: 5 }], pockets: [{ id: 'house', at: [0, 3, 0], half: [3, 3.5, 3], level: 5 }] });
  const p = swim(under([0, 3.76, 0]), w, 40, { buttons: B.crouch });
  assert.ok(p.under && p.position[1] < 1.5, JSON.stringify(p.position));
  assert.ok(!swim(under([8, 0, 0]), w, 10).swimming);
});

test('a wave leaves the word that somebody is under, for whoever draws him, as long as there is water above him', () => {
  const course = { lines: [{ id: 'flood', kind: 'sweep' as const, points: [[0, 5, 0], [0, 5, -20]] as Vec3[], speed: 6 }] };
  const g = new Game(config(5), { mission: arena({ start: [0, 5, 0], ...water(), course: course as never }) });
  for (let t = 1; t < 10; t++) { g.input(0, keys({ seq: t, buttons: B.crouch })); g.tick(); }
  g.runtime.act({ sweep: 'flood' } as never);
  let both = 0;
  for (let t = 10; t < 60; t++) { g.input(0, keys({ seq: t })); g.tick(); if (g.s.players[0].stunt?.kind === 'swept' && g.s.players[0].under) both++; }
  assert.ok(both > 10, `${both} ${JSON.stringify(g.s.players[0].stunt)}`);
});

test('whom something holds does not swim, and only a wave leaves him under water', () => {
  const w = world(), held = (kind: string, y: number) => { const p = under([0, y, 0], { under: true, stunt: { kind, on: 0, u: 0, t: 0, n: 0, face: 0 } as never }); stillUnder(p, w); return p.under; };
  assert.equal(held('swept', 5), true);
  assert.equal(held('swept', LEVEL), undefined);
  for (const kind of ['hang', 'held', 'lift', 'carried', 'climb']) assert.equal(held(kind, 5), undefined, kind);
});

test('breath goes by the steps of his own machine: three in one tick or none at all', () => {
  const g = new Game(config(5), { mission: arena({ start: [0, 5, 0], ...water() }) }), f = (seq: number) => keys({ seq, buttons: B.crouch });
  for (let t = 1; t < 10; t++) { g.input(0, f(t)); g.tick(); }
  const p = g.s.players[0], air = p.air!;
  assert.ok(p.under);
  g.input(0, f(12), [f(10), f(11), f(12)]); g.tick();
  assert.equal(p.air, air - 3);
  g.input(0, f(12), []); g.tick();
  assert.equal(p.air, air - 3);
});

test('breath and being under travel as they are, and are gone when they end', () => {
  const g = new Game(config(5), { mission: arena({ start: [0, 5, 0], ...water() }) }), enc = new SnapshotEncoder(1), dec = new SnapshotDecoder(1), frame = new WorldFrame();
  let went = 0, over = 0;
  for (let t = 1; t < 260; t++) {
    g.input(0, keys({ seq: t, buttons: t < 60 ? B.crouch : B.jump }));
    const { snapshot } = g.tick(), p = g.s.players[0];
    frame.update(snapshot);
    const got = dec.decode(enc.encode(frame, { tolerance: new Float32Array(snapshot.soldiers.count), budget: 1e5, events: [], ref: [0, 0, 0], stamp: 1, echo: null }))!.players[0];
    enc.acknowledge(dec.ack!);
    assert.deepEqual([got.under, got.air], [p.under, p.air]);
    if (p.under) went++; else if (went && p.air === undefined) over++;
  }
  assert.ok(went > 60 && over > 20, `${went} ${over}`);
});
