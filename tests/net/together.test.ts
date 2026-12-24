import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { onRoomClock } from '../../server/room-clock.ts';
import { Room } from '../../server/room.ts';
import type { HostedSim } from '../../server/sim-contract.ts';
import { Playout } from '../../src/client/core/net-playout.ts';
import { PROTOCOL, encodeInput, type StatePacket } from '../../src/shared/codec.ts';
import { flatWorld, newMotion, stepMovement } from '../../src/shared/movement.ts';
import type { InputFrame, PlayerState, Snapshot, SoldierView, Vec3 } from '../../src/shared/types.ts';
import { startAt } from '../../src/lab/adapter.ts';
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

test('everything that names a tick is on the clock of the room', () => {
  const s = { tick: 100, players: [player(0, [0, 0, 0], { clock: 100, hookedAt: 90 })], vehicles: [{ id: 0, runaway: 400, clock: 100 }], objective: { id: 'a', target: null, progress: 0, startTick: 50 }, told: [{ id: 'x', at: 20 }], phones: [{ id: 1, position: [0, 0, 0], until: 130 }] } as unknown as Snapshot;
  const out = onRoomClock(s, 1100);
  assert.deepEqual([out.players[0].clock, out.players[0].hookedAt, out.vehicles[0].runaway, out.vehicles[0].clock, out.objective!.startTick, out.told![0].at, out.phones![0].until], [1100, 1090, 1400, 1100, 1050, 1020, 1130]);
  assert.equal(s.vehicles[0].runaway, 400, 'and the game keeps its own');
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
