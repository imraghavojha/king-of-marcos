import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { onRoomClock } from '../../server/room-clock.ts';
import { Room } from '../../server/room.ts';
import type { HostedSim } from '../../server/sim-contract.ts';
import { Playout } from '../../src/client/core/net-playout.ts';
import { PROTOCOL, encodeInput, type StatePacket } from '../../src/shared/codec.ts';
import { flatWorld, newMotion, stepMovement } from '../../src/shared/movement.ts';
import { Button } from '../../src/shared/types.ts';
import type { InputFrame, PlayerState, Snapshot, SoldierView, Vec3 } from '../../src/shared/types.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { Mirror } from '../../src/client/core/mirror.ts';
import { connect, lastRoom } from '../../src/client/core/transport.ts';
import { stepVehicle } from '../../src/shared/vehicle.ts';
import { Game } from '../../src/sim/index.ts';
import { hurt } from '../../src/sim/combat.ts';
import { arena, building, config, wall } from '../sim/arenas.ts';
import { Evening, LINES } from './friends.ts';

// Four real clients and the real room, over a line that loses packets. What broke here before has a test.
const skip = existsSync('assets/built/city') ? false : 'the city is not built here: tools/cloud/setup.sh';
const frame = (seq: number, more: Partial<InputFrame> = {}): InputFrame => ({ seq, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0, ...more });
const player = (id: number, position: Vec3, more: Partial<PlayerState> = {}): PlayerState => ({
  id, character: 'raghav', position, velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'pistol', ammo: 15, reserve: 30,
  reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion(), ...more,
});

test('two who stand in the same place make room, the second one gives way, and nobody who walks is pushed', () => {
  const crew = [player(0, [0, 0, 0]), player(1, [0.1, 0, 0])], world = { ...flatWorld, crew };
  for (let t = 1; t < 60; t++) crew.forEach((p, i) => stepMovement(p, frame(t), world, crew[i]));
  assert.deepEqual(crew[0].position, [0, 0, 0]);
  assert.ok(crew[1].position[0] > 0.55 && crew[1].position[0] < 0.65, String(crew[1].position));
  // Straight through a friend, as if he were not there.
  const alone = player(1, [0, 0, 3]), past = player(1, [0, 0, 3]);
  for (let t = 1; t < 40; t++) { stepMovement(alone, frame(t, { moveY: 1 }), flatWorld, alone); stepMovement(past, frame(t, { moveY: 1 }), world, past); }
  assert.deepEqual(past.position, alone.position);
});

test('a place that was rounded into a wall on the wire costs nobody his speed', () => {
  // A wall one millimetre too near. He is in the middle of a jump along it.
  const world = { ...flatWorld, blocked: (x: number, _y: number, _z: number, r: number) => x + r > 1 }, p = player(0, [0.6909, 1, 0], { velocity: [0, 3, -4], stance: 'air' });
  const next = stepMovement(p, frame(1, { moveY: 1 }), world);
  assert.ok(next.velocity[1] > 2 && next.velocity[2] < -3, String(next.velocity));
  assert.ok(next.position[0] <= 0.69);
});

test('whoever is put elsewhere in the middle of a climb does not fly to the old edge', () => {
  const p = player(0, [100, 5, 0], { stance: 'mantle', motion: { ...newMotion(), action: 'climb', ticks: 6, x: 0, y: 5, z: 0 } }), next = stepMovement(p, frame(1), flatWorld);
  assert.ok(Math.abs(next.position[0] - 100) < 0.5, String(next.position));
});

test('the game says by itself that somebody was put elsewhere, once, and not when he only changes seats', () => {
  const g = new Game(config(3, 2), { mission: arena({ setup: [{ vehicle: 'pickup', at: [6, 0, 0], yaw: 0 }] as never }) }), moved = () => g.tick().events.filter((e) => e.type === 'moved');
  for (let t = 0; t < 20; t++) assert.deepEqual(moved(), []);
  const pop = Object.getOwnPropertyDescriptor(g.s, 'tanks')!;
  // As a mission does it: in the middle of a tick.
  Object.defineProperty(g.s, 'tanks', { configurable: true, get() { g.s.players[1].position = [40, 0, 0]; return pop.value; } });
  assert.deepEqual(moved(), [{ type: 'moved', player: 1 }]);
  assert.deepEqual(moved(), []);
});

test('whoever joins while the others drive sits with them', () => {
  const g = new Game(config(), { mission: arena({ setup: [{ vehicle: 'pickup', at: [1.5, 0, 0], yaw: 0 }] as never }) }), use = { ...frame(1), buttons: 128 };
  for (let t = 0; t < 90 && g.s.players[0].vehicle === null; t++) { g.input(0, t % 10 < 3 ? use : frame(1)); g.tick(); }
  assert.equal(g.s.players[0].vehicle, 0, 'the first one drives');
  assert.ok(g.join({ id: 1, character: 'aadin', name: '' }));
  g.tick();
  assert.deepEqual([g.s.players[1].vehicle, g.s.vehicles[0].occupants], [0, [0, 1]]);
});

test('walls that a mission changes by hand are told, once, and a checkpoint begins anew', () => {
  const g = new Game(config(), { mission: arena(), buildings: [building(wall([0, 1.5, -20]), wall([8, 1.5, -20]))] }), told = () => { const out = []; for (let t = 0; t < 10; t++) out.push(...g.tick().events.filter((e) => e.type === 'walls').map((e) => structuredClone(e))); return out; };
  assert.deepEqual(told(), []);
  const saved = g.save(), was = g.world.hp[1];
  g.world.hp[1] = 0;
  assert.deepEqual(told(), [{ type: 'walls', building: 6, gone: [1], back: [] }]);
  assert.deepEqual(told(), []);
  g.world.hp[1] = was;
  assert.deepEqual(told(), [{ type: 'walls', building: 6, gone: [], back: [1] }]);
  g.world.hp[0] = 0;
  told();
  g.restore(saved);
  assert.deepEqual(told(), []);
});

/** A room with a game that only writes down what it is told. */
function deaf() {
  const inputs: { frame: InputFrame; moves: readonly InputFrame[] }[] = [], sent: (string | Uint8Array)[] = [], p = player(0, [0, 0, 0], { velocity: [6, 0, 0] });
  let now = 0, tick = 0;
  const view = { count: 0, id: new Uint16Array(1), unit: new Uint8Array(1), anim: new Uint8Array(1), phase: new Float32Array(1), x: new Float32Array(1), y: new Float32Array(1), z: new Float32Array(1), yaw: new Float32Array(1), look: new Uint16Array(1), flags: new Uint8Array(1) } as SoldierView;
  const sim = { join: () => true, leave() {}, input: (_: number, frame: InputFrame, moves: readonly InputFrame[]) => { inputs.push({ frame, moves }); }, tick: () => ({ snapshot: { tick: ++tick, players: [p], vehicles: [], soldiers: view, objective: null } as Snapshot, events: [] }) } as unknown as HostedSim;
  const room = new Room({ code: 'ABCDE', mission: '01-quiet-hours', createSim: async () => sim, now: () => now, out: { send: (_, data) => sent.push(data), close() {} } });
  let seq = 0;
  return {
    room, inputs, sent, open: () => room.join(1, { t: 'hello', protocol: PROTOCOL, action: 'create' }),
    send(n: number, buttons = 0) { const frames = Array.from({ length: n }, () => ({ ...frame(++seq, { buttons }), view: 0 })); for (let i = 0; i < n; i += 8) room.message(1, encodeInput({ epoch: room['epoch'], ack: null, stamp: 0, echo: null, frames: frames.slice(i, i + 8) })); },
    step() { now += 1000 / 30; room.step(); return inputs.at(-1)!; },
  };
}

test('while his line is stuck a player waits, and then takes every step he has taken at home', async () => {
  const r = deaf();
  await r.open();
  for (let i = 0; i < 10; i++) { r.send(1); assert.equal(r.step().moves.length, 1); }
  for (let i = 1; i <= 7; i++) { assert.equal(r.step().moves.length, 0); assert.equal(r.room['latest']!.players[0].behind, i, 'his friends know how far he is behind'); }
  r.send(8);
  const { moves } = r.step();
  assert.deepEqual(moves.map((m) => m.seq), [11, 12, 13, 14, 15, 16, 17], 'in order, and one is kept back for the next delay');
  assert.equal(r.room['latest']!.players[0].behind, undefined);
  let last = 17;
  for (let i = 0; i < 100; i++) { r.send(1); for (const m of r.step().moves) assert.equal(m.seq, ++last, 'none is left out'); }
  assert.equal(r.room.uneven.dropped, 0);
});

test('he is behind for his friends until his missing steps are there, not only until the first one is', async () => {
  const r = deaf(), told = () => r.room['latest']!.players[0].behind;
  await r.open();
  for (let i = 0; i < 10; i++) { r.send(1); r.step(); }
  for (let i = 0; i < 5; i++) r.step();
  r.send(1); r.step();
  assert.equal(told(), 5, 'one of six has come');
  r.send(6);
  assert.equal(r.step().moves.length, 5, 'the others, and one is kept back');
  assert.equal(told(), undefined);
  // His machine stood still and there is nothing more to come: his friends must not see him ahead of himself for ever.
  for (let i = 0; i < 4; i++) r.step();
  const seen = Array.from({ length: 6 }, () => { r.send(1); r.step(); return told() ?? 0; });
  assert.deepEqual(seen.slice(3), [0, 0, 0], seen.join());
});

test('a shot in a late input is fired, and nobody runs faster by sending more', async () => {
  const r = deaf();
  await r.open();
  r.send(1); r.step();
  for (let i = 0; i < 4; i++) r.step();
  r.send(1, 1); r.send(4);
  assert.equal(r.step().frame.buttons & 1, 1);
  const from = r.inputs.length;
  for (let i = 0; i < 300; i++) { r.send(2); r.step(); }
  const steps = r.inputs.slice(from).reduce((n, x) => n + x.moves.length, 0);
  assert.ok(steps < 300 * 1.1 || r.room.uneven.dropped > 200, `${steps} steps in 300 ticks`);
});

test('a server that stands still for half a second throws nobody back, and a page that hangs loses no input', async () => {
  const e = new Evening(LINES[150], 1, { mission: arena() }), rig = e as unknown as { frozen: number };
  await e.arrive('arena');
  await e.arrive();
  for (const f of e.friends) f.hand = (t) => ({ moveY: 1, yaw: t / 30, buttons: 8 });
  await e.run(3);
  for (const f of e.friends) f.pulls.length = 0;
  for (let i = 0; i < 4; i++) { rig.frozen = e.time.now + 500; await e.run(2.5); e.friends[0].frozen = e.time.now + 250; await e.run(1); }
  e.time.restore();
  assert.deepEqual([e.room.uneven.dropped, e.room.uneven.lost], [0, 0]);
  assert.deepEqual(e.friends.flatMap((f) => f.pulls).filter((p) => p.metres > 0.1).map((p) => p.metres), []);
});

test('friends of somebody whose line is stuck see him go on, and the picture moves evenly', () => {
  const playout = new Playout(0), shown: number[] = [];
  const packet = (tick: number): StatePacket => {
    // He runs at 6 m/s. From tick 40 to 50 nothing arrives from him.
    const behind = tick > 40 && tick <= 50 ? tick - 40 : 0;
    return { epoch: 0, seq: tick, tick, stamp: 0, echo: null, players: [player(0, [0, 0, 0]), player(1, [(tick - behind) * 0.2, 0, 0], { velocity: [6, 0, 0], ...(behind && { behind }) })], vehicles: [], objective: null, world: {}, events: [], ids: [], rows: new Int32Array(0), channels: [] };
  };
  let previous: Snapshot | null = null, last: Snapshot | null = null, sent = 0;
  for (let ms = 0; ms < 4000; ms += 1000 / 60) {
    // Packets come up to 20 ms early or late.
    while (sent * (1000 / 30) + (sent % 3) * 10 <= ms) playout.push(packet(++sent), ms);
    for (const { snapshot } of playout.advance(ms)) { previous = last ?? snapshot; last = snapshot; }
    if (last) { const a = previous!.players[1].position[0], b = last.players[1].position[0]; shown.push(a + (b - a) * playout.blend(ms)); }
  }
  const steps = shown.slice(40).map((x, i, all) => (i ? x - all[i - 1] : 0.1)).slice(1);
  assert.ok(Math.min(...steps) > 0.07 && Math.max(...steps) < 0.13, `6 m/s are 0.1 m a frame, here ${Math.min(...steps).toFixed(3)} to ${Math.max(...steps).toFixed(3)}`);
});

test('a late take-off and missing packets on descent still show one jump, down to the floor', () => {
  const him = player(1, [0, 0, 0]), path = [structuredClone(him)], net = new Playout(0), shown: number[] = [];
  net.floor = () => 0;
  for (let t = 1; t <= 70; t++) {
    stepMovement(him, frame(t, { buttons: t === 15 ? Button.jump : 0 }), flatWorld, him);
    path.push(structuredClone(him));
    // The host waits for his input, then the observer loses the end of the arc.
    if (t < 31 || t > 37) {
      const behind = t >= 15 && t < 21 ? t - 14 : 0;
      net.push({ epoch: 0, seq: t, tick: t, stamp: 0, echo: null, players: [{ ...structuredClone(path[t - behind]), behind }],
        vehicles: [], objective: null, world: {}, events: [], ids: [], rows: new Int32Array(0), channels: [] }, t * 1000 / 30);
    }
    for (const { snapshot } of net.advance(t * 1000 / 30)) shown.push(snapshot.players[0].position[1]);
  }
  const summit = Math.max(...shown);
  assert.ok(summit > 0.8 && summit < 1);
  for (let i = 1; i < shown.length; i++) {
    const dy = shown[i] - shown[i - 1];
    assert.ok(shown[i] >= 0 && Math.abs(dy) < 0.21, `step ${i} at ${shown[i]}, delta ${dy}`);
    if (i > shown.indexOf(summit)) assert.ok(dy <= 0, 'no second take-off');
  }
  assert.equal(shown.at(-1), 0);
});

test('the correction for a missed reversal continues across take-off and landing', () => {
  const net = new Playout(0), shown: number[] = [];
  net.floor = () => 0;
  const him = player(1, [0, 0, 0]);
  for (let t = 1; t <= 100; t++) {
    stepMovement(him, frame(t, { buttons: t === 24 ? Button.jump : 0 }), flatWorld, him);
    // The observer saw him run on during a gap. He had turned instead.
    const p = structuredClone(him);
    p.velocity[0] = t < 24 ? 3 : -3;
    p.position[0] = t < 24 ? t / 10 : 3.2 - t / 10;
    net.push({ epoch: 0, seq: t, tick: t, stamp: 0, echo: null, players: [p],
      vehicles: [], objective: null, world: {}, events: [], ids: [], rows: new Int32Array(0), channels: [] }, t * 1000 / 30);
    for (const { snapshot } of net.advance(t * 1000 / 30)) shown.push(snapshot.players[0].position[0]);
  }
  for (let i = 1; i < shown.length; i++) assert.ok(Math.abs(shown[i] - shown[i - 1]) < .22, `step ${i}`);
  assert.ok(Math.abs(shown.at(-1)! - (3.2 - net.tick / 10)) < .01);
});

test('a friend whose line is stuck in the middle of a fall does not hang in the air and then drop', () => {
  // He runs off a roof four metres up. In the real game his own steps wait while nothing arrives from him, and are made up in one go.
  const world = { ...flatWorld, groundHeight: (x: number, _z: number, limit: number) => (x < 6 && limit > 3.9 ? 4 : 0) };
  for (const [from, length] of [[63, 6], [66, 7], [71, 7]]) {
    const him = player(1, [0, 4, 0], { yaw: -Math.PI / 2 }), path: PlayerState[] = [structuredClone(him)];
    for (let t = 1; t < 90; t++) { stepMovement(him, frame(t, { moveY: 1, yaw: -Math.PI / 2 }), world, him); path.push(structuredClone(him)); }
    const playout = new Playout(0), high: number[] = [];
    if (!process.env.OLD_FALL) playout.floor = (x, y, z) => world.groundHeight(x, z, y + 0.39);
    let sent = 0;
    for (let ms = 0; sent < 85; ms += 1000 / 60) {
      while (sent * (1000 / 30) <= ms) {
        const tick = ++sent, behind = tick > from && tick <= from + length ? tick - from : 0, p = structuredClone(path[tick - behind]);
        playout.push({ epoch: 0, seq: tick, tick, stamp: 0, echo: null, players: [player(0, [0, 0, 0]), { ...p, ...(behind && { behind }) }], vehicles: [], objective: null, world: {}, events: [], ids: [], rows: new Int32Array(0), channels: [] }, ms);
      }
      for (const { snapshot } of playout.advance(ms)) if (snapshot.tick > 5) high.push(Math.abs(snapshot.players[1].position[1] - path[snapshot.tick].position[1]));
    }
    assert.ok(path.some((q) => q.stance === 'air') && path[89].position[1] === 0, 'he falls to the ground');
    assert.ok(Math.max(...high) < 0.3, `stuck at ${from} for ${length} steps: ${Math.max(...high).toFixed(2)} m too high or too low`);
  }
});

test('everything that names a tick is on the clock of the room', () => {
  const s = { tick: 100, players: [player(0, [0, 0, 0], { clock: 100, hookedAt: 90 })], vehicles: [{ id: 0, runaway: 400, clock: 100 }], objective: { id: 'a', target: null, progress: 0, startTick: 50 }, told: [{ id: 'x', at: 20 }], phones: [{ id: 1, position: [0, 0, 0], until: 130 }], course: { starts: [90, 0], thens: [0, 0], ends: [[1, 112]], sweeps: [{ on: 0, at: 95, radius: 1 }], held: [], gone: [], shut: [] } } as unknown as Snapshot;
  const out = onRoomClock(s, 1100);
  assert.deepEqual([out.players[0].clock, out.players[0].hookedAt, out.vehicles[0].runaway, out.vehicles[0].clock, out.objective!.startTick, out.told![0].at, out.phones![0].until], [1100, 1090, 1400, 1100, 1050, 1020, 1130]);
  assert.deepEqual([out.course!.starts, out.course!.thens, out.course!.ends, out.course!.sweeps[0].at], [[1090, 0], [0, 0], [[1, 1112]], 1095]);
  assert.equal(s.vehicles[0].runaway, 400, 'and the game keeps its own');
});

test('who drives through a wall sees himself drive through it, and a wall that held stands again', () => {
  const level = () => { const g = new Game(config(), { mission: arena({ setup: [{ vehicle: 'pickup', at: [0, 0, 0], yaw: 0 }] as never }), buildings: [building(wall([0, 1.5, -20], [4, 1.5, 0.09], { health: 90 }))] }); return g; };
  const here = level(), { world } = here, mirror = new Mirror({ world, cityIndex: null }), car = structuredClone(here.s.vehicles[0]);
  assert.ok(car, 'there is a car');
  car.occupants = [0];
  mirror.drive.answer({ ...car, driveSpeed: 16, velocity: [0, 0, -16] }, 0);
  for (let t = 1; t <= 45; t++) mirror.step(frame(t, { moveY: 1 }));
  const at = mirror.drive.show(0, 1)!.position[2];
  assert.ok(at < -22, `he stands at ${at.toFixed(1)}, the wall at -20`);
  // Without a word from the server it was a mistake.
  for (let t = 46; t <= 100; t++) mirror.step(frame(t));
  assert.ok(world.hp[0] > 0, 'the wall stands again');
  // Plain prediction stops at it.
  let plain = stepVehicle({ ...car, driveSpeed: 16, velocity: [0, 0, -16] }, null, world);
  for (let t = 1; t < 45; t++) plain = stepVehicle(plain, frame(t, { moveY: 1 }), world);
  assert.ok(plain.position[2] > -20);
});

/** Plays for a while. */
async function evening(mission: string, ping: number, seconds: number, act?: string) {
  const e = new Evening(LINES[ping]);
  e.watchSteps = true;
  await e.arrive(mission);
  for (let i = 1; i < 4; i++) await e.arrive();
  if (act) { startAt(e.game, act); for (const f of e.friends) f.brought = e.time.now + 500; }
  await e.run(seconds);
  e.time.restore();
  return e;
}
const pulls = (e: Evening, metres: number) => e.friends.flatMap((f) => f.pulls).filter((p) => p.metres > metres && !['put somewhere', 'getting in or out'].includes(p.why));

test('150 ms and lost packets: nobody is pulled about, and every machine knows the same walls', { skip }, async () => {
  const e = await evening('13-bus-loop', 150, 25);
  assert.deepEqual(pulls(e, 0.5).map((p) => `${p.metres.toFixed(2)} m ${p.why} ${p.first}`), []);
  assert.ok(pulls(e, 0.05).length < 60, `${pulls(e, 0.05).length} corrections of more than 5 cm in 25 s for four`);
  // The doors and barriers of this act are not in the walls of the town, and were unknown to every client.
  assert.ok(Math.max(...e.friends.map((f) => f.wallsApart)) < 5, `panels that stand only for one side: ${e.friends.map((f) => f.wallsApart)}`);
  const unlike = [...e.unlike.values()].reduce((n, u) => n + u.n, 0);
  assert.ok(unlike / e.stepped < 0.005, `${unlike} of ${e.stepped} steps come out different: ${[...e.unlike.values()][0]?.example}`);
});

test('who rides along sits still in the car, and who drives is hardly corrected', { skip }, async () => {
  const e = await evening('02-toll-road', 150, 25, 'strip');
  const riding = e.friends.reduce((n, f) => n + f.jerks.riding, 0) / 3600, jerks = e.friends.reduce((n, f) => n + f.jerks.on, 0);
  assert.ok(riding > 0.5, 'they are on the road');
  assert.ok(jerks / riding < 30, `${(jerks / riding).toFixed(0)} jerks a minute`);
  assert.deepEqual(pulls(e, 1).filter((p) => p.why === 'at the wheel').map((p) => p.metres), []);
  for (const f of e.friends) assert.equal(f.wrong.get('sits more than 3.5 m from the middle of his car') ?? 0, 0);
});

test('on ground that moves at a gallop nobody is pulled about, on foot or in the saddle, however badly the line stutters', async () => {
  // A deck that gathers speed up to 18 m/s (at once it would leave everybody behind, bodies.ts), with a horse on it. A step that belongs to the wrong tick is 60 cm here.
  const course = { pieces: [{ id: 'deck', at: [0, 1, 0] as Vec3, blocks: [{ at: [0, -0.5, 0] as Vec3, half: [8, 0.5, 8] as Vec3 }], keys: [{ t: 20, move: [0, 0, -240] as Vec3, ease: 'smooth' as const }] }] };
  const mission = arena({ start: [0, 1, 0], course, setup: [{ vehicle: 'horse', at: [1.4, 1, 0], yaw: 0 }] as never });
  const e = new Evening(LINES[150], 3, { mission });
  await e.arrive('arena');
  await e.arrive();
  for (const f of e.friends) f.hand = () => ({});
  await e.run(1);
  // The first one mounts, and on the way he keeps pressing use now and then. That puts him down, and he gets on again.
  e.friends[0].steps = 0;
  e.friends[0].hand = (t) => ({ buttons: t % 90 < 3 ? 128 : 0 });
  await e.run(1.5);
  assert.equal(e.game.s.players[0].vehicle, 0, 'he sits on the horse');
  e.game.runtime.act({ piece: 'deck', do: 'start' });
  await e.run(1);
  for (const f of e.friends) f.pulls.length = 0;
  for (let i = 0; i < 6; i++) { e.stall(e.friends[i % 2], 350); await e.run(2); }
  const { players, vehicles } = e.game.s, under = e.game.world.course!;
  e.time.restore();
  assert.ok(vehicles[0].position[2] < -120 && players[1].position[2] < -120, 'both have come along');
  assert.ok(under.under(players[1].position, players[1].clock!) === 0, 'and stand on it');
  assert.deepEqual(e.friends.flatMap((f) => f.pulls).filter((p) => p.metres > (p.why === 'setting out for a door' ? 0.4 : 0.15) && p.why !== 'getting in or out').map((p) => `${p.metres.toFixed(2)} m ${p.why} ${p.first?.slice(0, 160)}`), []);
});

test('late steps are counted one after the other, and a horse takes those of a rider who gets off among them', () => {
  const course = { pieces: [{ id: 'deck', at: [0, 1, 0] as Vec3, blocks: [{ at: [0, -0.5, 0] as Vec3, half: [8, 0.5, 8] as Vec3 }], keys: [{ t: 20, move: [0, 0, -240] as Vec3, ease: 'linear' as const }] }] };
  const g = new Game(config(), { mission: arena({ start: [0, 1, 0], course, setup: [{ vehicle: 'horse', at: [1.4, 1, 0], yaw: 0 }] as never }) }), p = g.s.players[0], v = g.s.vehicles[0];
  let seq = 0;
  const steps = (n: number, buttons = 0) => { const moves = Array.from({ length: n }, () => frame(++seq, { buttons })); g.input(0, moves.at(-1) ?? frame(seq), moves); g.tick(); };
  steps(1);
  // One is always kept back in the room, so there are never as many as ticks have gone by.
  for (const n of [1, 0, 0, 2, 1, 0, 0, 0, 3, 1, 1]) { const was = p.clock!; steps(n); assert.equal(p.clock, was + n, `${n} steps`); }
  // He walks to the stirrup first and climbs up.
  steps(1, 128); for (let i = 0; i < 90 && (p.vehicle === null || v.settles); i++) steps(1);
  assert.equal(p.vehicle, 0, 'he sits on it');
  g.runtime.act({ piece: 'deck', do: 'start' });
  for (let i = 0; i < 60; i++) steps(1);
  const { clock } = v, z = v.position[2];
  for (let i = 0; i < 7; i++) steps(0);
  assert.deepEqual([v.clock, v.position[2]], [clock, z], 'it waits with him');
  steps(7, 128);
  assert.equal(p.vehicle, null, 'he got off');
  assert.equal(v.clock, clock! + 7);
  assert.ok(Math.abs(v.position[2] - z + 7 * 0.4) < 0.05, `the horse has come ${(z - v.position[2]).toFixed(2)} m of 2.80`);
});

test('who closes the page after a long time and opens the link again is the same player, and with an old ticket still gets in', async () => {
  const kept = new Map<string, string>(), { now } = Date, held = (globalThis as { localStorage?: unknown }).localStorage;
  const storage = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); }, removeItem: (k: string) => { kept.delete(k); } };
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  const e = new Evening(LINES[80], 1, { mission: arena() });
  Date.now = () => 1.7e12 + e.time.now;
  try {
    const f = await e.arrive('arena');
    f.hand = () => ({});
    await e.run(200);
    const room = lastRoom();
    assert.ok(room, 'after three minutes of play his place is still written down');
    // The page is gone without a word.
    f.hidden = true;
    (f.net as unknown as { open(): void }).open = () => {};
    (f.net as unknown as { socket: { close(): void } }).socket.close();
    clearInterval((f.net as unknown as { timer: number }).timer);
    await e.run(20);
    const again = await e.until(connect({ url: 'ws://here/ws', code: 'ABCDE', token: lastRoom()!.token }));
    assert.deepEqual([again.playerId, again.roster.length], [f.net.playerId, 1]);
    const stranger = await e.until(connect({ url: 'ws://here/ws', code: 'ABCDE', token: 'a-ticket-from-yesterday-xx' }));
    assert.deepEqual([stranger.playerId, stranger.roster.length], [1, 2]);
    again.close();
    stranger.close();
  } finally {
    e.end();
    Date.now = now;
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: held });
  }
});

test('a blow on a copy of a player hits the player, and one for somebody who has left hits nobody', () => {
  const g = new Game(config(3, 2), { mission: arena() }), copy = structuredClone(g.s.players[1]);
  hurt(g, copy, 1000, [0, 0, 5]);
  assert.deepEqual([g.s.players[1].stance, g.s.players[1].health, g.s.players[0].health], ['downed', 0, 100]);
  g.leave(1);
  hurt(g, { ...copy, health: 100 }, 1000, [0, 0, 5]);
  assert.equal(g.s.players[0].health, 100);
});
