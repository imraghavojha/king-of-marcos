import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { board } from '../../src/sim/vehicles.ts';
import city13 from '../../content/missions/13-bus-loop/index.ts';
import { areas, busWay, groups, ids, start as START } from '../../content/missions/13-bus-loop/places.ts';
import { coach } from '../../content/missions/13-bus-loop/crowd.ts';
import { clinging, drive } from '../../content/missions/13-bus-loop/home.ts';
import { lines } from '../../content/missions/13-bus-loop/lines.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';

// Empty ground has no buildings to dress.
const { heroSets: _, ...loop } = city13;

// What the critic asked for in mission 13 (reports/critique/13.md), on flat, empty ground.
function start() {
  const g = new Game({ seed: 5, mission: loop.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission: loop, capacity: 400 });
  g.runtime.act({ director: false });
  return g;
}
const me = (g: Game) => g.s.players[0], act = (g: Game) => g.s.objective?.id;
function run(g: Game, seconds: number, at?: Vec3, drive?: (g: Game) => { moveX: number; moveY: number }) {
  const events: SimEvent[] = [];
  for (let i = 0; i < seconds * 30; i++) {
    if (at) { me(g).position = [...at]; me(g).velocity = [0, 0, 0]; }
    me(g).health = 100;
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, ...drive?.(g), yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 });
    events.push(...g.tick().events);
  }
  return events;
}
const told = (events: SimEvent[]) => events.flatMap((e) => (e.type === 'mission' ? [e.phase] : []));
const said = (events: SimEvent[]) => events.flatMap((e) => (e.type === 'line' ? [e.id] : []));
/** At the wheel, from corner to corner. */
const home = (g: Game) => {
  const bus = coach(g.runtime)!;
  let k = 0;
  busWay.forEach((p, i) => { if (Math.hypot(p[0] - bus.position[0], p[2] - bus.position[2]) < Math.hypot(busWay[k][0] - bus.position[0], busWay[k][2] - bus.position[2])) k = i; });
  const to = busWay[Math.min(k + 1, busWay.length - 1)], turn = bus.yaw - Math.atan2(bus.position[0] - to[0], bus.position[2] - to[2]), e = Math.atan2(Math.sin(turn), Math.cos(turn));
  return { moveX: Math.max(-1, Math.min(1, e * 2)), moveY: bus.speed < (Math.abs(e) > 0.8 ? 3 : 11) ? 1 : 0 };
};
const out = () => { const g = start(); for (const id of ids) for (const key of ['go/', 'line/', 'in/']) g.s.counters[key + id] = 1; g.runtime.act({ goto: 'out' }); return g; };

test('the driver counts aloud after every group, and never says zero to people who are there', () => {
  const g = start(), bus: Vec3 = [-586, 13.6, -39], events = run(g, 0.2, bus);
  assert.equal(act(g), 'queue');
  for (const id of ['ballroom', 'jackson'] as const) { g.s.counters['go/' + id] = 1; g.s.counters['way/' + id] = 1e4; events.push(...run(g, 5, bus)); }
  const words = said(events);
  assert.ok(words.includes(lines.counts[9].line), words.join(' | '));
  assert.ok(words.includes(lines.counts[14].line), words.join(' | '));
  assert.ok(!words.includes(lines.driver1.line) || words.indexOf(lines.driver1.line) < words.indexOf(lines.counts[9].line));
  // Every sum that can come about has its line. The last number is the end's.
  const sizes = ids.map((id) => groups[id].people);
  for (const a of sizes) { assert.ok(lines.counts[a], String(a)); assert.ok(lines.counts[18 - a], String(18 - a)); }
});
test('six seconds after the tower stands, those on the deck come by themselves', () => {
  const g = start(), bus: Vec3 = [-586, 13.6, -39];
  run(g, 0.2, bus);
  assert.ok(!told(run(g, 3, bus)).includes('found/deck'));
  g.s.counters['keep/stands'] = g.s.time;
  assert.ok(!told(run(g, 5, bus)).includes('found/deck'));
  assert.ok(told(run(g, 2, bus)).includes('found/deck'));
});
test('the first act stays quiet for somebody who walks, until he is seen', () => {
  const g = new Game({ seed: 5, mission: loop.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission: loop, capacity: 400 });
  // A hundred metres from the start, and nobody near him.
  g.s.army.hp.fill(0);
  for (let i = 0; i < 40; i++) { run(g, 1, [START[0] + 100, START[1], START[2] + 100]); g.s.army.hp.fill(0); }
  assert.equal(act(g), 'rain');
  assert.equal(g.s.director.enabled, false);
});
test('one drives home oneself: the marker is the bus, the wreck, one at the door, and home', () => {
  const g = out(), events = run(g, 0.5, [-640, 24.9, -50]);
  assert.equal(act(g), 'out');
  const bus = coach(g.runtime)!;
  const off = () => { const mark = g.s.objective!.target!; return Math.hypot(mark[0] - bus.position[0], mark[2] - bus.position[2]); };
  // From the roof it is the stair (west.test.ts): the bus lies below the gap in the wall, and people walked into that.
  assert.ok(off() > 20);
  events.push(...run(g, 0.2, [-592, 14, -30]));
  assert.ok(off() < 1);
  // It waits, also for somebody who is right above it on the deck.
  events.push(...run(g, 30, [bus.position[0] - 6, bus.position[1] + 11, bus.position[2]]));
  assert.ok(Math.hypot(bus.position[0] - areas.bus.center[0], bus.position[2] - areas.bus.center[2]) < 1, 'it left without them');
  events.push(...run(g, 0.5, [bus.position[0], bus.position[1], bus.position[2]]));
  assert.ok(said(events).includes(lines.go.line), said(events).join(' | '));
  me(g).vehicle = null;
  g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: Button.use });
  events.push(...g.tick().events);
  assert.notEqual(me(g).vehicle, null, 'nobody at the wheel');
  events.push(...run(g, 6));
  assert.ok(said(events).includes(lines.pedal.line));
  let hung = false;
  for (let s = 0; s < 90 && act(g) === 'out'; s++) { events.push(...run(g, 1, undefined, home)); hung ||= clinging(g.runtime); }
  const phases = told(events);
  for (const id of ['bus/driven', 'bus/wreck', 'door/on', 'door/off']) assert.equal(phases.filter((p) => p === id).length, 1, id);
  assert.ok(hung);
  assert.ok(said(events).includes(lines.wood.line) && said(events).includes(lines.ticket.line));
  assert.equal(act(g), 'counted');
});
test('whoever begins the game on the garage sees the tower come', () => {
  const g = start();
  g.runtime.act({ goto: 'tower' });
  // Alone up there, far from where it begins: it must arrive, and never jump back to where it stood.
  let last = 0;
  for (let s = 0; s < 120 && g.s.counters['keep/stands'] === undefined; s++) { run(g, 1, [-640, 24.9, -20]); const now = g.runtime.piece('roller'); assert.ok(now >= last, `${last} -> ${now}`); last = now; }
  assert.notEqual(g.s.counters['keep/stands'], undefined);
});

test('a soldier who lost the moving handrail stays where he fell', () => {
  const g = out(), bus = coach(g.runtime)!;
  const at: Vec3 = [bus.position[0] + 42, bus.position[1], bus.position[2]];
  const v = g.s.army.view, i = v.count;
  g.runtime.act({ spawn: { unit: 'crossbowman', at, fixed: true, group: 'street' } });
  assert.ok(v.count > i);
  const before = [v.x[i], v.y[i], v.z[i]];
  bus.occupants = [me(g).id];
  me(g).vehicle = bus.id;
  g.s.counters['bus/wreck'] = g.s.time - 80;
  g.s.counters['door/id'] = v.id[i];
  g.s.counters['door/on'] = g.s.time - 40;
  drive(g.runtime);
  assert.ok(!clinging(g.runtime));
  assert.deepEqual([v.x[i], v.y[i], v.z[i]], before);
});

test('the relief van is for its passengers and never offers a second driver seat', () => {
  const g = start();
  g.s.counters['go/jackson'] = 1;
  g.runtime.act({ goto: 'out' });
  run(g, 0.3, [-690, 10, 70]);
  const van = g.runtime.vehicle('van')!;
  assert.ok(van);
  const [x, y, z] = van.position;
  me(g).position = [x, y, z + 1.8];
  assert.equal(board(g, me(g), false, van), false);
});
