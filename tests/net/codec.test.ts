import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BitReader, BitWriter, Col, decodeInput, encodeInput, quantizeInput, readEvent, ROW, SnapshotDecoder, SnapshotEncoder, WorldFrame, writeEvent, type InputPacket, type StatePacket,
} from '../../src/shared/codec.ts';
import type { PlayerState, SimEvent, Snapshot, SoldierView } from '../../src/shared/types.ts';
import { newMotion } from '../../src/shared/movement.ts';
import { createHostedSim } from './battle.ts';

const near = (a: number, b: number, e: number, what = '') => assert.ok(Math.abs(a - b) <= e, `${what} ${a} is not within ${e} of ${b}`);
const nearAll = (a: readonly number[], b: readonly number[], e: number, what = '') => { assert.equal(a.length, b.length); a.forEach((v, i) => near(v, b[i], e, `${what}[${i}]`)); };
const player = (over: Partial<PlayerState> = {}): PlayerState => ({
  id: 0, character: 'dhruv', position: [12.34, 5.6, -789.01], velocity: [1.5, -9.8, 0.25], yaw: -3.1, pitch: 0.7, stance: 'crouch', health: 62.5, weapon: 'carbine', ammo: 29,
  reserve: 300, reloading: true, aiming: false, vehicle: null, ackSeq: 123456, ...over,
});
const none = (): SoldierView => ({
  count: 0, id: new Uint16Array(4), unit: new Uint8Array(4), anim: new Uint8Array(4), phase: new Float32Array(4), x: new Float32Array(4), y: new Float32Array(4), z: new Float32Array(4),
  yaw: new Float32Array(4), look: new Uint16Array(4), flags: new Uint8Array(4),
});
const world = (over: Partial<Snapshot> = {}): Snapshot => ({ tick: 1, players: [player()], soldiers: none(), vehicles: [], objective: null, ...over });

/** One player's stream with nothing in between. */
function stream() {
  const encoder = new SnapshotEncoder(3), decoder = new SnapshotDecoder(3), frame = new WorldFrame();
  return {
    encoder, decoder, frame,
    send(s: Snapshot, events: SimEvent[] = [], budget = 1e5): Uint8Array {
      frame.update(s);
      return encoder.encode(frame, { tolerance: new Float32Array(s.soldiers.count).fill(0.04), budget, events, ref: [0, 0, 0], stamp: 7, echo: { stamp: 9, held: 4 } });
    },
    round(s: Snapshot, events: SimEvent[] = []): StatePacket { const p = decoder.decode(this.send(s, events))!; encoder.acknowledge(decoder.ack!); return p; },
  };
}

test('bit writer and reader agree on edge values', () => {
  const w = new BitWriter(1), ints = [0, 1, -1, 63, -64, 2 ** 29, -(2 ** 29)], uints = [0, 1, 255, 65536, 0xffffffff];
  for (const v of ints) w.int(v, 5);
  for (const v of uints) { w.uint(v, 3); w.bits(v, 32); }
  w.string('Sewell Park é 🏰');
  const r = new BitReader(w.finish());
  for (const v of ints) assert.equal(r.int(5), v);
  for (const v of uints) { assert.equal(r.uint(3), v); assert.equal(r.bits(32), v); }
  assert.equal(r.string(), 'Sewell Park é 🏰');
  assert.throws(() => r.bits(32), RangeError);
});

test('input survives the trip, with repeated frames and added fields', () => {
  const frames = Array.from({ length: 8 }, (_, i) => ({ seq: 100 + i, moveX: i / 8, moveY: -1, yaw: i - 4, pitch: 0.5, buttons: i * 37, weaponSlot: i & 3, view: 500.25 + i, lean: i / 2 }));
  const packet: InputPacket = { epoch: 200, ack: { seq: 65535, bits: 0xf0000001 }, stamp: 1234, echo: { stamp: 60000, held: 12 }, frames };
  const data = encodeInput(packet), out = decodeInput(data);
  assert.deepEqual({ ...out, frames: [] }, { ...packet, frames: [] });
  out.frames.forEach((f, i) => {
    const q = quantizeInput(frames[i]);
    assert.deepEqual({ ...f }, { ...q });
    near(Math.cos(f.yaw), Math.cos(frames[i].yaw), 1e-3);
  });
  const plain = encodeInput({ ...packet, frames: frames.map(({ lean: _, ...f }) => f) });
  assert.ok(plain.length < 100, `${plain.length} bytes`);
});

test('every kind of event survives the trip', () => {
  const at: [number, number, number] = [101.5, 20.25, -340.75], push: [number, number, number] = [3, -200, 0.5];
  const events: SimEvent[] = [
    { type: 'shot', shooter: 3, weapon: 'poleaxe', origin: at, direction: [0.6, 0, -0.8], seed: 0xffffffff },
    { type: 'impact', position: at, normal: [0, -1, 0], surface: 'foliage', energy: 3300, seed: 1 },
    { type: 'soldierHit', soldier: 65535, position: at, impulse: push, part: 'leg', armor: 'deflect' },
    { type: 'soldierDeath', soldier: 7, unit: 'boss', look: 65535, position: at, yaw: 1, impulse: push, cause: 'crush' },
    { type: 'projectile', kind: 'boulder', id: 90000, origin: at, velocity: [30, 40, -50] },
    { type: 'explosion', position: at, radius: 6.5, kind: 'propane', seed: 5 },
    { type: 'panelBreak', building: 9000, panel: 812, impulse: push, point: at, seed: 6 },
    { type: 'collapse', building: 9000, panels: [5, 4, 900, 0], seed: 6 },
    { type: 'playerHurt', player: 1, from: at, amount: 12.5 },
    { type: 'playerDowned', player: 2 }, { type: 'playerRevived', player: 2, by: null }, { type: 'playerRevived', player: 2, by: 1 },
    { type: 'pickup', player: 0, weapon: 'knife' }, { type: 'line', speaker: 'herald', id: 'truck-1' }, { type: 'mission', id: 'x', phase: 'restore' },
  ];
  const compare = (a: any, b: any, key = '') => {
    if (typeof b === 'number') near(a, b, Math.max(0.03, Math.abs(b) * 0.003), key);
    else if (Array.isArray(b)) { assert.equal(a.length, b.length); b.forEach((v, i) => compare(a[i], v, key)); }
    else if (b && typeof b === 'object') { assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort()); for (const k in b) compare(a[k], b[k], k); }
    else assert.equal(a, b, key);
  };
  for (const event of events) { const w = new BitWriter(); writeEvent(w, event, [100, 20, -340]); compare(readEvent(new BitReader(w.finish()), [100, 20, -340]), event); }
  // Fields and types this codec has never heard of.
  const later = [{ type: 'line', speaker: 'a', id: 'b', volume: 0.25, tags: ['x', null, { deep: true }] }, { type: 'bell', rings: 3, at }] as unknown as SimEvent[];
  for (const event of later) { const w = new BitWriter(); writeEvent(w, event); assert.deepEqual(readEvent(new BitReader(w.finish())), event); }
});

test('players, vehicles, objective and world values are delta coded and exact enough', () => {
  const s = stream();
  const motion = { buttons: 5, ticks: 12, cooldown: 0, grace: 3, buffered: 0, action: 'vault' as const, x: 1.5, y: 0, z: -2 };
  const full = world({
    players: [player({ motion }), player({ id: 2, vehicle: 77 })], objective: { id: 'Hold the gate', target: [1, 2, 3], progress: 0.5 }, weather: 'storm', hour: 7.25,
    vehicles: [{ id: 77, kind: 'bus', position: [1, 2, 3], rotation: [0, 0.6, 0, 0.8], velocity: [10, 0, 0], steer: -0.5, wheelSpin: 12, health: 900, occupants: [2] }],
    pickups: [{ position: [4, 5, 6], reward: 'heal' }, { position: [7, 8, 9], reward: 'carbine' }], fires: [{ position: [1, 0, 1], radius: 2, ticks: 300 }],
  });
  const a = s.round(full), before = s.send({ ...full, tick: 1 }).length;
  nearAll(a.players[0].position, full.players[0].position, 0.001);
  near(a.players[0].yaw, -3.1, 1e-4);
  assert.deepEqual(a.players[0].motion, motion);
  assert.equal(a.players[0].stance, 'crouch'); assert.equal(a.players[0].ackSeq, 123456); assert.equal(a.players[1].vehicle, 77); assert.equal(a.players[1].motion, undefined);
  nearAll(a.vehicles[0].rotation, [0, 0.6, 0, 0.8], 0.001);
  assert.deepEqual(a.vehicles[0].occupants, [2]);
  assert.equal(a.objective!.id, 'Hold the gate');
  assert.deepEqual(a.world, { weather: 'storm', hour: 7.25, pickups: full.pickups, fires: full.fires });
  assert.ok(before < 40, `an unchanged world took ${before} bytes`);
  const b = s.decoder.decode(s.send({ ...full, tick: 31, objective: null, weather: undefined, fires: [{ position: [1, 0, 1], radius: 2, ticks: 270 }] }))!;
  assert.equal(b.objective, null); assert.equal(b.world.weather, undefined); assert.equal(b.world.fires![0].ticks, 270);
});

test('fields added later still arrive', () => {
  const s = stream(), soldiers = Object.assign(none(), { count: 2, fear: new Float32Array([0.25, 0.5]), squad: new Uint8Array([3, 4]) });
  soldiers.id.set([5, 9]);
  const snapshot = { ...world({ players: [{ ...player(), stance: 'swimming', stamina: 0.75 } as unknown as PlayerState], soldiers }), wind: [1, 0, 0.5] } as Snapshot;
  const first = s.round(snapshot), p = first.players[0] as unknown as Record<string, unknown>;
  assert.equal(p.stance, 'swimming'); assert.equal(p.stamina, 0.75);
  assert.deepEqual((first.world as Record<string, unknown>).wind, [1, 0, 0.5]);
  assert.deepEqual(first.channels, [{ name: 'fear', float: true }, { name: 'squad', float: false }]);
  assert.equal(first.rows[Col.extra + 1], 3); assert.equal(first.rows[ROW + Col.extra + 1], 4);
  const again = s.round({ ...snapshot, tick: 2, players: [player()] } as Snapshot).players[0] as unknown as Record<string, unknown>;
  assert.equal(again.stance, 'crouch'); assert.ok(!('stamina' in again));
});

test('bad numbers do not break the stream', () => {
  const s = stream(), p = s.round(world({ players: [player({ position: [NaN, Infinity, -1e12], yaw: NaN, health: -Infinity })] })).players[0];
  for (const v of [...p.position, p.yaw, p.health]) assert.ok(Number.isFinite(v));
});

for (const loss of [0, 0.03, 0.25]) {
  test(`soldiers stay within tolerance when ${loss * 100}% of packets vanish`, async () => {
    const sim = await createHostedSim({ mission: 'battle-600', seed: 5, players: [{ id: 0, character: 'raghav', name: '' }] }), s = stream();
    let seed = 1;
    const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    const shown = new Map<number, Int32Array>(), acks: { at: number; ack: NonNullable<SnapshotDecoder['ack']> }[] = [], sentEvents = new Map<string, number>(), got = new Map<string, number>();
    let retry: SimEvent[] = [], bytes = 0, sum = 0, n = 0, worst = 0;
    const count = (m: Map<string, number>, list: SimEvent[]) => { for (const e of list) if (e.type === 'projectile') m.set(String(e.id), (m.get(String(e.id)) ?? 0) + 1); };
    for (let tick = 1; tick <= 420; tick++) {
      const { snapshot, events } = sim.tick();
      while (acks.length && acks[0].at <= tick) retry.push(...s.encoder.acknowledge(acks.shift()!.ack));
      if (s.encoder.blocked) assert.fail('window filled up');
      if (tick <= 380) count(sentEvents, events);
      const data = s.send(snapshot, [...retry, ...events], 4000);
      retry = [];
      bytes += data.length;
      if (random() >= loss) {
        const packet = s.decoder.decode(data)!;
        count(got, packet.events);
        packet.ids.forEach((id, i) => shown.set(id, packet.rows.slice(i * ROW, (i + 1) * ROW)));
        if (random() >= loss) acks.push({ at: tick + 6, ack: s.decoder.ack! });
      }
      if (tick < 60) continue;
      const v = snapshot.soldiers;
      for (let i = 0; i < v.count; i++) {
        const row = shown.get(v.id[i])!, dt = tick - row[Col.tick], x = row[0] / 64 + (row[3] / 32) * (dt / 30), z = row[2] / 64 + (row[5] / 32) * (dt / 30), e = Math.hypot(x - v.x[i], z - v.z[i]);
        sum += e; n++; worst = Math.max(worst, e);
      }
    }
    assert.ok(sum / n < 0.04 + loss * 0.5, `mean error ${sum / n}`);
    if (loss === 0) assert.ok(worst < 0.2, `worst error ${worst}`);
    for (const id of sentEvents.keys()) assert.equal(got.get(id), 1, `arrow ${id} arrived ${got.get(id)} times`);
  });
}

test('the budget is respected and the nearest news goes first', async () => {
  const sim = await createHostedSim({ mission: 'battle-3000', seed: 5, players: [{ id: 0, character: 'raghav', name: '' }] }), s = stream();
  for (let i = 0; i < 60; i++) {
    const data = s.send(sim.tick().snapshot, [], 1200);
    assert.ok(data.length < 1500, `${data.length} bytes`);
    s.decoder.decode(data);
    s.encoder.acknowledge(s.decoder.ack!);
  }
});

test('truncated and random packets throw RangeError and nothing else', () => {
  const good = encodeInput({ epoch: 1, ack: { seq: 5, bits: 1 }, stamp: 1, echo: null, frames: [{ seq: 1, moveX: 0, moveY: 1, yaw: 0, pitch: 0, buttons: 1, weaponSlot: 0, view: 3 }] });
  for (let n = 0; n < 20_000; n++) {
    const data = n % 2 ? Uint8Array.from({ length: Math.random() * 200 }, () => Math.random() * 256) : good.slice(0, Math.random() * good.length);
    if (n % 2) data[0] = 1; else if (data.length) data[(Math.random() * data.length) | 0] ^= 1 << (Math.random() * 8);
    try {
      for (const f of decodeInput(data).frames) {
        for (const v of Object.values(f)) assert.ok(Number.isFinite(v));
        assert.ok(Math.abs(f.moveX) <= 1 && Math.abs(f.moveY) <= 1 && Math.abs(f.pitch) <= 1.5708 && f.view >= 0);
      }
    } catch (e) { assert.ok(e instanceof RangeError, String(e)); }
  }
});

test('people and parked cars cost only what changed, and trembling costs nothing', () => {
  const s = stream(), person = (n: number, x: number) => ({ id: 'runner' + n, kind: 'neighbour' as const, position: [x, -32.12345678, n] as [number, number, number], mode: 'wait' as const });
  const crowd = Array.from({ length: 8 }, (_, n) => person(n, n));
  s.round(world({ people: crowd }));
  let bytes = 0;
  for (let t = 2; t < 32; t++) {
    crowd.forEach((h, n) => { h.position = [n + t * 0.1433333333, -32.12345678 + t * 1e-7, n]; });
    const data = s.send(world({ tick: t, people: crowd })), out = s.decoder.decode(data)!;
    s.encoder.acknowledge(s.decoder.ack!);
    out.world.people!.forEach((h, n) => { assert.equal(h.id, 'runner' + n); nearAll(h.position, crowd[n].position, 0.001); });
    bytes += data.length;
  }
  assert.ok(bytes < 6000, `${bytes} bytes for a second of eight people running`);
  // Joining, leaving, a field that goes away.
  assert.equal(s.round(world({ tick: 40, people: [...crowd, { ...person(8, 1), hideAt: [1, 2, 3] }] })).world.people!.length, 9);
  assert.deepEqual(s.round(world({ tick: 41, people: [...crowd, person(8, 1)] })).world.people![8].hideAt, undefined);
  assert.equal(s.round(world({ tick: 42, people: crowd.slice(1) })).world.people![0].id, 'runner1');
});

test('everything a body needs to remember for its next step arrives to the last digit', () => {
  const motion = { ...newMotion(), buttons: 2048 | 8, action: 'climb' as const, x: 100.000244140625, y: -3.5, z: 7.25, pressing: 3, leavingLadder: true, wish: 5805, thrown: 11, tired: 200 };
  const p = { id: 1, character: 'raghav', position: [3518.914306640625, -25.359130859375, -293.72216796875], velocity: [0.122802734375, -0.60009765625, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'pistol', ammo: 1, reserve: 1, reloading: false, aiming: false, vehicle: null, ackSeq: 4, motion } as unknown as PlayerState;
  const none = { count: 0, id: new Uint16Array(1), unit: new Uint8Array(1), anim: new Uint8Array(1), phase: new Float32Array(1), x: new Float32Array(1), y: new Float32Array(1), z: new Float32Array(1), yaw: new Float32Array(1), look: new Uint16Array(1), flags: new Uint8Array(1) } as SoldierView;
  const frame = new WorldFrame(), encoder = new SnapshotEncoder(1), decoder = new SnapshotDecoder(1);
  frame.update({ tick: 1, players: [p], vehicles: [], soldiers: none, objective: null } as Snapshot);
  const got = decoder.decode(encoder.encode(frame, { tolerance: new Float32Array(1), budget: 5000, events: [], ref: [3519, -25, -294], stamp: 0, echo: null }))!.players[0];
  assert.deepEqual([got.position, got.velocity, got.motion], [p.position, p.velocity, motion]);
  assert.equal(decodeInput(encodeInput({ epoch: 1, ack: null, stamp: 0, echo: null, frames: [{ seq: 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 2048 | 1, weaponSlot: 0, view: 0 }] })).frames[0].buttons, 2049);
});

test('a car arrives as exactly as its driver needs it, and what it remembers costs little', () => {
  const none = { count: 0, id: new Uint16Array(1), unit: new Uint8Array(1), anim: new Uint8Array(1), phase: new Float32Array(1), x: new Float32Array(1), y: new Float32Array(1), z: new Float32Array(1), yaw: new Float32Array(1), look: new Uint16Array(1), flags: new Uint8Array(1) } as SoldierView;
  const frame = new WorldFrame(), encoder = new SnapshotEncoder(1), decoder = new SnapshotDecoder(1), chassis = Array.from({ length: 29 }, (_, i) => (i === 3 ? 60_000_000 : i * 7 - 60));
  let bytes = 0, seed = 5;
  const step = (n: number) => { seed = (seed * 16807) % 2147483647; return Math.round((seed / 2147483647 - 0.5) * n); };
  for (let tick = 1; tick <= 120; tick++) {
    // About as much as changes in a car at speed on a bad road.
    [0, 0, 0, 200, 60, 20, 40, 20, 40, 40, 60, 40, 40, 40, 40, 20, 20, 20, 20, 6, 6].forEach((most, i) => (chassis[i] += step(most)));
    const car = { id: 1, kind: 'pickup', position: [2566 + tick * 0.6 + 1 / 1024, -25.5 - 3 / 1024, -412.25], rotation: [0, 0, 0, 1], velocity: [18, 0, 0], steer: 0.25, wheelSpin: tick, health: 540, occupants: [0], driveSpeed: 18 + step(512) / 512, slip: step(512) / 512, chassis: [...chassis] };
    car.position = car.position.map((v) => Math.round(v * 1024) / 1024);
    frame.update({ tick, players: [], vehicles: [car], soldiers: none, objective: null } as unknown as Snapshot);
    const data = encoder.encode(frame, { tolerance: new Float32Array(1), budget: 5000, events: [], ref: [2600, -25, -412], stamp: tick, echo: null }), got = decoder.decode(data)!;
    encoder.acknowledge(decoder.ack!);
    const it = got.vehicles[0] as unknown as typeof car;
    assert.deepEqual([it.position, it.driveSpeed, it.slip, it.chassis], [car.position, car.driveSpeed, car.slip, car.chassis]);
    if (tick > 1) bytes += data.length;
  }
  assert.ok(bytes / 119 < 75, `${(bytes / 119).toFixed(0)} bytes a tick`);
});
