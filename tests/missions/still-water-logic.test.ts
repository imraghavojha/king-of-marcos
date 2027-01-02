import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { SEAT, SWIM_TIME } from '../../content/missions/05-still-water/house.ts';
import { lines } from '../../content/missions/05-still-water/lines.ts';
import { areas, COAT, FLOOR, hall, LAKE, pocket, STAND, walk } from '../../content/missions/05-still-water/places.ts';
import { drift } from '../../content/missions/05-still-water/quiet.ts';
import { journal } from '../../server/friends-save.ts';
import { hosted } from '../../server/host-sim.ts';
import { SnapshotDecoder, SnapshotEncoder, WorldFrame } from '../../src/shared/codec.ts';
import { stillWater } from '../../src/client/stage/missions/05.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { Button, type Vec3 } from '../../src/shared/types.ts';
import { actTick } from '../../src/sim/acts.ts';
import { shoot } from '../../src/sim/combat.ts';
import { Game } from '../../src/sim/index.ts';
import { offer } from '../../src/sim/offers.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { levelFor } from '../../tools/lab/level.ts';

const mission = '05-still-water', players = CHARACTERS.slice(0, 2).map((character, id) => ({ character, id, name: '' }));
const level = await levelFor(mission);
const g = new Game({ mission, seed: 27, players }, level());
const base = g.save(), c = g.runtime;
after(() => g.world.rest());
function start(act: string) {
  g.restore(base);
  startAt(g, act);
}
function put(i: number, at: Vec3) {
  const p = c.players[i];
  p.position = [...at];
  p.velocity = [0, 0, 0];
  return p;
}
// Sample a decision after a delay, without moving players or boats.
function step(ticks = 1) {
  g.events.length = 0;
  g.s.time += ticks;
  actTick(g);
}
const use = (id: string) => assert.ok(c.activate(g.s.props.findIndex(p => p.id === id)), id);
const said = (id: string) => g.events.some(e => e.type === 'line' && e.id === id);
function press(i: number, buttons: number, at: Vec3) {
  const [x, , z] = c.players[i].position;
  g.input(i, { ...g.s.kit[i].frame, seq: g.s.time + 1, buttons, yaw: Math.atan2(x - at[0], z - at[2]) });
  g.tick();
}
const stand = hall(STAND.x, FLOOR + 0.84, STAND.z + 1);

function adrift() {
  start('lake');
  step();
  put(0, [610, LAKE - 1.2, -320]).swimming = true;
  put(1, [611, LAKE - 1.2, -320]).swimming = true;
}
test('a swim already under way at the start of the act gets a rescue clock', () => {
  adrift();
  delete c.counters.adrift;
  for (const tick of [60, 300, 600]) { g.s.time = tick; drift(c); }
  assert.ok(c.vehicle('spare')?.route?.length);
});
test('one replacement comes to the swimmer after the first rescue boat sinks', () => {
  adrift();
  g.s.time = 900;
  drift(c);
  const wreck = c.vehicle('spare')!;
  wreck.health = 0;
  for (const tick of [960, 1020, 1080]) { g.s.time = tick; drift(c); }
  const left = g.s.vehicles.filter(v => v.tag === 'spare' && v.health > 0);
  assert.equal(left.length, 1);
  assert.equal(c.vehicle('spare'), left[0]);
  assert.deepEqual(left[0].route, [[610, LAKE, -320]]);
  assert.notDeepEqual(left[0].position, wreck.position);
});

test('a pistol shot at the bandstand leaves its floor until the slide', () => {
  start('hall');
  put(0, stand);
  g.tick();
  const [x, y, z] = c.prop('bandstand')!.position;
  const floor = () => g.world.groundHeight(x, z, y + 0.6), before = floor();
  const [a, b, d] = c.players[0].position, from: Vec3 = [a, b + 1.6, d];
  const dir = [x - a, y - from[1], z - d];
  shoot(g, 'pistol', from, dir.map(q => q / Math.hypot(...dir)) as Vec3, 0);
  g.tick();
  assert.equal(floor(), before);
  assert.ok(c.prop('bandstand')!.active);
});

test('missing Use on the stand still secures the key before the room moves', () => {
  start('hall');
  put(0, stand);
  put(1, hall(STAND.x + 1, FLOOR + 0.84, STAND.z));
  for (let i = 0; i < 14; i++) press(0, 0, hall(0, FLOOR + 1, -6));
  assert.equal(c.big, 'listen');
  step(210);
  assert.ok(c.used('key'));
  assert.ok(!c.prop('key')!.active);
});

for (const act of ['coats', 'hall', 'lake']) test('the shore route from ' + act + ' reaches the keeper without rescuing a phantom student', () => {
  start(act);
  step();
  put(0, act === 'lake' ? areas.landing.center : areas.lamp.center);
  step();
  step();
  assert.equal(c.id, 'far');
  assert.equal(c.alive('keeper'), 1);
  assert.equal(c.counters['house/free'], undefined);
  put(0, areas.lamp.center);
  for (let i = 0; i < 14; i++) step(30);
  assert.equal(c.id, 'ride');
  assert.equal(c.counters['she/s'], undefined);
  assert.equal(c.counters['say/cable'], undefined);
  const { snapshot, events } = g.tick(), f = new Timeline().read(g.mission, snapshot, events);
  stillWater(f);
  assert.ok(!f.notes.some(n => n.key === 'swimmer'));
});

test('after the ringers die the first press rings their bell', () => {
  start('lake');
  step();
  const a = g.s.army;
  for (let i = 0; i < a.view.count; i++) if (a.groups[a.group[i]] === 'bell0') c.retire(a.view.id[i], true);
  step(40);
  step(70);
  const p = put(0, [796, LAKE - 1.2, -477]);
  p.swimming = true;
  p.yaw = Math.PI / 2;
  const hand = offer(g, p, g.s.kit[0]);
  assert.equal(hand?.on?.[0], 'prop');
  assert.equal(g.s.props[hand!.on![1]].id, 'pull0');
  assert.ok(!c.prop('bell0')!.active);
});
test('the fourth bell offers a coat once and then a pull', () => {
  start('lake');
  step();
  use('coat');
  step();
  step(61);
  const p = put(0, [COAT[0] + 2, LAKE - 1.2, COAT[2]]);
  p.swimming = true;
  p.yaw = Math.PI / 2;
  const hand = offer(g, p, g.s.kit[0]);
  assert.equal(hand?.on?.[0], 'prop');
  const i = hand!.on![1];
  assert.equal(g.mission.props![i].says, 'Ring bell');
  assert.ok(c.activate(i));
  step();
  assert.equal(c.counters['rang/coat'], c.tick);
});

test('prying the grate clears the dive instruction through the start of the current', () => {
  start('house');
  put(0, SEAT).swimming = true;
  step();
  c.counters.trident = c.tick;
  step();
  use('grate');
  step();
  assert.equal(g.s.objective!.goal, '');
  step(181);
  assert.equal(g.s.objective!.goal, '');
});
test('an act-only theatre restart wakes the sleeper at the first air box', () => {
  start('house');
  put(0, pocket(0)).swimming = true;
  c.counters['dived/down'] = 0;
  for (let i = 0; i < 150; i++) step();
  assert.ok(Number.isFinite(c.counters['deep/x']));
  assert.ok(c.prop('pipe0')!.active);
});

test('a second press at the rack cannot dress a distant friend', () => {
  start('coats');
  put(0, hall(14.8, 0.23, 0));
  put(1, hall(7, 0.23, -2));
  g.tick();
  const rack = c.prop('cowl')!.position;
  for (let n = 0; n < 2; n++) { press(0, Button.use, rack); for (let t = 0; t < 45; t++) press(0, 0, rack); assert.ok(c.counters['cowl/0'] !== undefined); }
  assert.equal(c.counters['cowl/1'], undefined);
});
test('the hand that reaches for a coat gets it even beside a closer friend', () => {
  start('coats');
  put(0, hall(14.8, 0.23, 0.7));
  put(1, hall(15.7, 0.23, 0));
  g.tick();
  // One short press: he walks up to it, and the key has long been let go when his hand is there. Until 1 January nobody had it then.
  const rack = c.prop('cowl')!.position;
  press(1, Button.use, rack);
  for (let t = 0; t < 45 && c.counters['cowl/1'] === undefined && c.counters['cowl/0'] === undefined; t++) press(1, 0, rack);
  assert.ok(c.counters['cowl/1'] !== undefined, 'he has no coat');
  assert.equal(c.counters['cowl/0'], undefined);
  const at = c.players[1].position; assert.ok(Math.hypot(at[0] - rack[0], at[2] - rack[2]) < 1, 'it came to him through the air');
});

test('no lament for a glass boat that still has a driver', () => {
  start('house');
  put(0, SEAT);
  const boat = c.vehicle('glass')!;
  boat.occupants.push(1);
  c.players[1].vehicle = boat.id;
  c.counters['house/boat'] = 0;
  step(250);
  const lost = c.counters['house/sinks'];
  step(121);
  assert.ok(boat.health > 0);
  assert.equal(lost, undefined);
  assert.ok(!said(lines.ours.line));
});
test('a friend waiting at the first plank hears the warning only when she arrives', () => {
  start('house');
  put(0, SEAT);
  put(1, walk(1).at);
  c.counters['house/free'] = c.counters['house/current'] = 0;
  step(91);
  step();
  assert.equal(c.counters['say/walk'], undefined);
  step(Math.ceil(30 * SWIM_TIME));
  step();
  assert.ok(c.counters['say/walk'] !== undefined);
  assert.ok(c.counters['she/s'] !== undefined);
});

test('crossbow and clerk clear the furniture at spawn and at rest', () => {
  const four = CHARACTERS.slice(0, 4).map((character, id) => ({ character, id, name: '' }));
  const game = new Game({ mission, seed: 27, players: four }, level());
  startAt(game, 'coats');
  game.s.players.forEach((p, i) => { p.position = i ? hall(6 + i, 0.23, -2) : hall(14.8, 0.23, 0); });
  const a = game.s.army, v = a.view, hits: string[] = [];
  for (let tick = 1; tick <= 30; tick++) {
    game.tick();
    if (tick !== 1 && tick !== 30) continue;
    const i = a.group.indexOf(a.groups.indexOf('clerk'));
    assert.ok(i >= 0 && i < v.count && a.hp[i] > 0);
    const [x, y, z] = game.s.pickups.find(p => p.reward === 'crossbow')!.position;
    if (game.world.blocked(x, y + 0.06, z, 0.07, 0.1)) hits.push('crossbow at ' + tick);
    if (game.world.blocked(v.x[i], v.y[i] + 0.06, v.z[i], 0.26, 1.55)) hits.push('clerk at ' + tick);
  }
  game.world.rest();
  assert.deepEqual(hits, []);
});

test('the guest sees a wreck and its replacement, and only the replacement answers after continue', t => {
  adrift();
  const forgiving = g.forgiving, host = hosted(g);
  t.after(() => { g.forgiving = forgiving; });
  // Real host snapshots omit mission tags. Acknowledge the live hull before sending the change.
  const frame = new WorldFrame(), send = new SnapshotEncoder(1), guest = new SnapshotDecoder(1);
  function receive() {
    const { snapshot } = host.tick();
    frame.update(snapshot);
    const packet = guest.decode(send.encode(frame, { budget: 65536, stamp: snapshot.tick,
      ref: [610, -40, -320], tolerance: new Float32Array(0), echo: null, events: [] }))!;
    send.acknowledge(guest.ack!);
    assert.ok(packet.vehicles.every(v => !('tag' in v)));
    return packet.vehicles;
  }
  g.s.time = 900;
  drift(c);
  const old = c.vehicle('spare')!;
  assert.ok(receive().find(v => v.id === old.id)!.health > 0);
  old.health = 0;
  g.s.time = 960;
  drift(c);
  const next = c.vehicle('spare')!;
  assert.notEqual(next.id, old.id);
  assert.ok(!('tag' in old));
  const seen = receive();
  assert.ok(seen.find(v => v.id === old.id)!.health <= 0);
  assert.ok(seen.find(v => v.id === next.id)!.health > 0);

  const dir = mkdtempSync(join(tmpdir(), 'still-water-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const setup = { mission, seed: 27, players };
  journal(dir).save({ ...setup, difficulty: 'regular', campaign: {}, told: [], checkpoint: g.save() });
  const resumed = new Game(setup, level());
  t.after(() => resumed.world.rest());
  hosted(resumed).loadCheckpoint!(journal(dir).load()!.checkpoint!);
  assert.ok(!('tag' in resumed.s.vehicles.find(v => v.id === old.id)!));
  assert.equal(resumed.runtime.vehicle('spare')?.id, next.id);
  assert.ok(resumed.runtime.vehicle('spare')!.health > 0);
});
