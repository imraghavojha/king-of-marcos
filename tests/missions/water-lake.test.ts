import assert from 'node:assert/strict';
import test from 'node:test';
import type { Game } from '../../src/sim/index.ts';
import { Session } from '../../src/lab/session.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { enter } from '../../src/sim/vehicles.ts';
import { wound } from '../../src/sim/combat.ts';
import { ANIMS, UNITS } from '../../src/shared/constants.ts';
import { looks } from '../fixtures/looks.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import { lake as flood, LAKE, meadows, RIVER, spread, squares } from '../../content/missions/07-high-water/basin.ts';
import { crew, DECK, DOOR, DOWN, FLOTSAM, MOORED, sail, SHORE, SLIP, spots, STALL, SWIMMERS, UP } from '../../content/missions/07-high-water/lakeside.ts';
import { along, slot, where } from '../../content/missions/07-high-water/lake.ts';
import { EDGE } from '../../content/missions/07-high-water/shallows.ts';
import { gestureOf } from '../../src/sim/gesture.ts';
import { highWater } from '../../src/client/stage/missions/07.ts';
import { river } from '../../src/client/stage/river.ts';
import { Timeline } from '../../src/client/stage/score.ts';

// The park as a lake: up on a door, round in a boat, out to a bus, and all of it gone again. Everybody here can be helped or left.
const level = await levelFor('07-high-water');
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
const start = (act: string, players = 1, seed = 5) => new Session({ mission: '07-high-water', seed, act, players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: CREW[id] })) }, level()).game;
const ctx = (g: Game) => g.runtime as unknown as MissionContext;
const boat = (g: Game) => g.s.vehicles.find((v) => v.kind === 'glassBoat')!;
const bus = (g: Game) => g.s.vehicles.find((v) => v.kind === 'bus')!;
const spot = (id: string) => spots.find((s) => s.id === id)!;
const said = (e: SimEvent[], phase: string) => e.some((x) => x.type === 'mission' && x.phase === phase);
const up = (g: Game) => RIVER - Math.min(0, g.s.flood?.drawdown ?? 0);
interface How { buttons?: number; /** The prop everybody looks at. Without it, at what he can reach. */ look?: string; /** Also without the key he looks at what he could reach. */ sees?: true; each?(g: Game, t: number): void; until?(e: SimEvent[]): boolean }
function run(g: Game, seconds: number, { buttons = 0, look, sees, each, until }: How = {}) {
  const events: SimEvent[] = [];
  for (let i = 0; i < seconds * 30; i++) {
    const at = look && g.s.props.find((q) => q.id === look)!.position;
    for (const p of g.s.players) { p.health = 100; g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, ...(at ? { yaw: Math.atan2(p.position[0] - at[0], p.position[2] - at[2]), pitch: 0 } : sees || buttons & Button.use ? looks(g, p) : { yaw: 0, pitch: 0 }), weaponSlot: 0, buttons }); }
    events.push(...g.tick().events);
    each?.(g, i / 30);
    if (until?.(events)) break;
  }
  return events;
}
/** The boat lies still beside somebody, with everybody on her deck. */
function moor(g: Game, x: number, z: number) {
  const b = boat(g);
  b.position = [x, up(g), z]; b.velocity = [0, 0, 0]; b.speed = 0; b.occupants.length = 0;
  g.s.players.forEach((p, k) => { p.vehicle = null; p.stance = 'stand'; p.velocity = [0, 0, 0]; p.deck = b.id; p.position = [x + 0.5 * (k % 2), b.position[1] + 0.5, z + 0.6 * k - 0.6]; });
}
const beside = (g: Game, id: string): [number, number] => { const [x, , z] = where(ctx(g), spot(id)); const yaw = bus(g).yaw; return id === 'bus' ? [x + 3.4 * Math.cos(yaw), z - 3.4 * Math.sin(yaw)] : [x + 2.6, z + 1.4]; };
function save(g: Game, id: string, seconds = 14) {
  moor(g, ...beside(g, id));
  // He has come alongside, and the hand that is held out to him turns to him. Only then does he press, and anew for each of them.
  run(g, 0.1, { look: 'save/' + id });
  // The door does not wait: whoever is at the wheel stays beside it.
  return run(g, seconds, { look: 'save/' + id, buttons: Button.use, each: (_, t) => { if (id === 'chair' && Math.round(t * 30) % 15 === 0) moor(g, ...beside(g, id)); }, until: (e) => said(e, 'lake/aboard/' + id) });
}
/** Their pontoon has had its ropes on the bus, and nobody is left to hold them. water-drift.test.ts has the other ways. */
function unroped(g: Game) {
  run(g, 13);
  const a = g.s.army, group = a.groups.indexOf('pontoon');
  for (let i = 0; i < a.view.count; i++) if (a.group[i] === group) wound(g, i, 500, [0, 0, 0], 'bullet');
  run(g, 4);
}
/** At the slip until the last has got out. */
const land = (g: Game, ...ids: string[]) => { moor(g, SLIP[0] - 12, SLIP[1] - 6); run(g, 0.2); moor(g, ...SLIP); return run(g, 8, { until: (e) => ids.every((id) => said(e, 'lake/ashore/' + id)) }); };
const men = (g: Game, id: string) => crew.flatMap((m, n) => (m.spot === id ? [slot(ctx(g), n)] : []));
const round = (g: Game) => { for (const id of ['table', 'rice', 'post']) assert.ok(said(save(g, id), 'lake/aboard/' + id), id); return land(g, 'table', 'rice', 'post'); };

test('the water has a shape: over the lawns, never into the river centre, and drawn where the river is not', () => {
  const h = start('rain').world.ground!, found = squares(h), { position, bed, index } = meadows(h);
  assert.ok(found.size > 2000, `${found.size}`);
  assert.equal(position.length, bed.length * 3);
  assert.ok(index.length > 6000 && index.every((k) => k < bed.length));
  // Before it rises, all of it is under the grass. Where it meets the river it ends at the river's own edge.
  let above = 0;
  for (let k = 0; k < bed.length; k++) if (position[k * 3 + 1] > bed[k] + 0.6) above++;
  assert.ok(above < bed.length * 0.02, `${above} of ${bed.length} corners show`);
  // Whoever comes to the picture after the water draws the same lake: he saw a boat float above dry lawns.
  spread(h);
  assert.equal(squares(h).size, found.size);
  assert.deepEqual(meadows(h), { position, bed, index });
  Object.assign(h.flood, flood(LAKE - RIVER));
  const surface = h.waterLevel(494, 176);
  assert.ok(surface !== null && Math.abs(surface - LAKE) < 0.25, `${surface}`);
  for (const [x, z] of SHORE) assert.ok(h.terrainHeight(x, z) > LAKE - 1.2, `${x},${z}`);
});

test('the door comes for whoever waits at the pool, and carries everybody up the lawn', () => {
  for (const players of [1, 4]) {
    const g = start('tide', players), { course } = g.world, i = course!.piece('door'), at = () => course!.poseAt(i, g.s.time).p, seen: SimEvent[] = [];
    let on = false, wet = 0;
    // Down on their knees, or it tips them off, water-tide.test.ts.
    seen.push(...run(g, DOOR.ends + 12, { buttons: Button.crouch, each: (_, t) => {
      const d = at();
      if (!on && t > UP + 1) { on = true; g.s.players.forEach((p, k) => { p.position = [d[0] - 0.6 + 0.8 * (k % 2), d[1] + 0.1, d[2] + 0.2 + 0.9 * (k >> 1)]; p.velocity = [0, 0, 0]; }); }
      if (on && t > UP + 2 && course!.age(i, g.s.time) < DOOR.ends - 1) for (const p of g.s.players) if (p.position[1] < LAKE - 0.3) wet++;
    } }));
    assert.ok(Math.abs(up(g) - LAKE) < 0.02);
    assert.ok(wet < 30 * players, `${players}: ${wet} ticks in the water`);
    for (const p of g.s.players) assert.ok(Math.hypot(p.position[0] - MOORED[0], p.position[2] - MOORED[1]) < 14, `${p.position}`);
    for (const cue of ['lake/rises', 'lake/bolt']) assert.ok(said(seen, cue), cue);
    assert.ok(g.s.players.every((p) => p.health > 0));
  }
});

test('three places, four people, and at the slip all of them get out', () => {
  const g = start('lake');
  run(g, 1);
  const [knight] = men(g, 'table');
  assert.equal(UNITS[g.s.army.view.unit[knight]], 'knight');
  assert.ok(said(save(g, 'table'), 'lake/aboard/table'));
  // His iron is on the table now.
  assert.equal(UNITS[g.s.army.view.unit[knight]], 'levy');
  assert.ok(said(save(g, 'rice'), 'lake/aboard/rice'));
  assert.ok(said(save(g, 'post'), 'lake/aboard/post'));
  // Nobody sits in anybody.
  const aboard = [...men(g, 'table'), ...men(g, 'post')], v = g.s.army.view;
  for (const i of aboard) for (const j of aboard) if (i < j) assert.ok(Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) > 0.5);
  const out = land(g, 'table', 'rice', 'post');
  for (const id of ['table', 'rice', 'post']) assert.ok(said(out, 'lake/ashore/' + id), id);
  run(g, 24);
  for (const i of aboard) {
    assert.ok(g.s.army.hp[i] > 0);
    assert.ok(SHORE.some(([x, z]) => Math.hypot(v.x[i] - x, v.z[i] - z) < 0.3), `${v.x[i]}, ${v.z[i]}`);
    assert.ok(Math.abs(v.y[i] - g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.5)) < 0.3);
  }
  assert.equal(g.s.objective?.id, 'horse');
});

test('without a boat nobody is helped, and somebody says so', () => {
  const g = start('lake');
  run(g, 1);
  const [x, , z] = spot('post').at, e: SimEvent[] = [];
  e.push(...run(g, 6, { buttons: Button.use, each: () => { const p = g.s.players[0]; p.position = [x + 0.9, spot('post').at[1] - 0.4, z]; p.velocity = [0, 0, 0]; } }));
  assert.ok(!said(e, 'lake/aboard/post'));
});

test('on the second round a tent gets into the propeller, and only a hand gets it out', () => {
  const g = start('horse');
  run(g, 1);
  const b = boat(g);
  const drive = () => { b.position = [440, LAKE, 112]; b.occupants = [0]; const p = g.s.players[0]; p.vehicle = b.id; p.stance = 'driving'; p.position = [440, LAKE, 112]; };
  let e = run(g, 3, { each: drive, until: (x) => said(x, 'lake/fouls') });
  assert.ok(said(e, 'lake/fouls') && b.throttleLocked);
  const tent = () => g.s.props.find((p) => p.id === 'lake/tent')!;
  assert.ok(tent().active);
  moor(g, 440, 112);
  const aft = () => { const p = g.s.players[0], [x, , z] = tent().position; p.position = [x - 0.4 * Math.sin(b.yaw), b.position[1] + 0.5, z - 0.4 * Math.cos(b.yaw)]; p.velocity = [0, 0, 0]; };
  // Pressed when he is there, not on the way: that would be the wheel.
  aft();
  e = run(g, 12, { look: 'lake/tent', buttons: Button.use, each: aft, until: (x) => said(x, 'lake/free') });
  assert.ok(said(e, 'lake/tent') && said(e, 'lake/free') && !b.throttleLocked && !tent().active);
});

/** Where the mare waits. */
const MARE = spots.find((s) => s.id === 'horse')!.at;
test('the mare waits beside the ways of the boat and not on one', () => {
  // Half the boat and half the horse are three metres. She lay 1.5 m off the straight way from the mooring to the table, where the arrow leads first, and the hull went through her.
  const places = [MOORED, SLIP, ...spots.filter((s) => !['horse', 'bus', 'chair'].includes(s.id)).map((s) => [s.at[0], s.at[2]] as const)];
  for (const [a, c] of places) for (const [d, e] of places) {
    const u = d - a, v = e - c, t = Math.max(0, Math.min(1, ((MARE[0] - a) * u + (MARE[2] - c) * v) / (u * u + v * v || 1))), off = Math.hypot(MARE[0] - a - u * t, MARE[2] - c - v * t);
    assert.ok(off > 6, `${off.toFixed(1)} m from the way ${a}, ${c} to ${d}, ${e}`);
  }
});

test('use beside the stranded mare never pulls a swimmer into the saddle', () => {
  const g = start('horse'), p = g.s.players[0];
  run(g, 1);
  p.vehicle = null; delete p.deck; p.stance = 'stand'; p.velocity = [0, 0, 0];
  p.position = [MARE[0] + 1.1, LAKE - 1.24, MARE[2] + 3.2];
  for (let k = 0; k < 30; k++) {
    const [x, , z] = p.position;
    run(g, 1 / 30, { buttons: k % 10 === 0 ? Button.use : 0 });
    const step = Math.hypot(p.position[0] - x, p.position[2] - z);
    assert.ok(step < 0.4, `swimmer moved ${step} m in one tick`);
    assert.equal(enter(g, p, false), false);
  }
});

test('the horse swims behind the boat, never faster than she can, and is somebody\'s horse afterwards', () => {
  const g = start('horse'), h = () => g.s.vehicles.find((v) => v.kind === 'horse' && v.tag === 'mare')!;
  run(g, 1);
  for (const id of ['roof', 'drum']) assert.ok(said(save(g, id), 'lake/aboard/' + id), id);
  assert.ok(said(save(g, 'horse'), 'lake/aboard/horse'));
  const b = boat(g);
  let was = [...h().position], fastest = 0;
  for (let k = 0; k < 90; k++) {
    b.position = [b.position[0] - 0.02, LAKE, b.position[2] + 0.13];
    run(g, 1 / 30);
    fastest = Math.max(fastest, Math.hypot(h().position[0] - was[0], h().position[2] - was[2]) * 30);
    was = [...h().position];
    assert.ok(h().position[1] < LAKE && h().position[1] > LAKE - 1.6);
  }
  assert.ok(fastest > 2 && fastest < 5.5, `${fastest}`);
  assert.ok(said(land(g, 'roof', 'drum', 'horse'), 'lake/ashore/horse'));
  // From the slip to her stall she walks at 2.2 m/s, a good fifty metres. Looked at after exactly 25 s she was half a metre short, as soon as she was let go a few ticks later.
  const paces = Math.hypot(h().position[0] - STALL[0], h().position[2] - STALL[1]) / 2.2;
  run(g, paces + 1);
  assert.ok(Math.hypot(h().position[0] - STALL[0], h().position[2] - STALL[1]) < 1 && !h().throttleLocked, `${h().position}`);
  const p = g.s.players[0];
  p.vehicle = null; delete p.deck; p.position = [h().position[0] + 1, h().position[1], h().position[2]];
  assert.ok(enter(g, p) && p.vehicle === h().id, 'the mare can be ridden once ashore');
});

test('the bus is tied to whoever comes alongside, and goes on without them', () => {
  const g = start('drift');
  unroped(g);
  const b = boat(g), four = men(g, 'bus'), v = g.s.army.view;
  assert.ok(four.every((i) => v.y[i] > bus(g).position[1] + 2));
  moor(g, ...beside(g, 'bus'));
  const gap = Math.hypot(b.position[0] - bus(g).position[0], b.position[2] - bus(g).position[2]), z = bus(g).position[2];
  run(g, 0.1, { look: 'save/bus' });
  const e = run(g, 14, { look: 'save/bus', buttons: Button.use, until: (x) => said(x, 'lake/aboard/bus') });
  assert.ok(said(e, 'lake/aboard/bus'));
  assert.ok(bus(g).position[2] > z + 2.6, `${bus(g).position[2] - z} m`);
  assert.ok(Math.abs(Math.hypot(b.position[0] - bus(g).position[0], b.position[2] - bus(g).position[2]) - gap) < 2, 'the boat stays beside it');
  const rest = run(g, 60, { until: (x) => said(x, 'lake/jam') });
  assert.ok(said(rest, 'lake/jam'));
  assert.ok(four.every((i) => g.s.army.hp[i] > 0));
});

test('nobody helps anybody: it still ends, the lake goes, and everybody can walk home', () => {
  const g = start('drift');
  let done = false;
  const e = run(g, 300, { each: () => { const p = g.s.players[0]; if (g.s.objective?.id === 'drift') { p.position = [482, g.world.groundHeight(482, 211, -37), 211]; p.velocity = [0, 0, 0]; } }, until: (x) => (done = said(x, 'lake/gone')) });
  assert.ok(done);
  assert.ok(said(e, 'lake/jam'));
  assert.ok(Math.abs(up(g) - RIVER) < 0.1, `${up(g)}`);
  assert.equal(g.s.objective?.id, 'after');
  const him = g.s.people.find((p) => p.id === 'angler')!;
  assert.ok(Math.abs(him.position[1] - g.world.groundHeight(him.position[0], him.position[2], him.position[1] + 0.5)) < 0.4, 'he sits on something');
});

test('while the lake runs out there is time to fetch the man on the door', () => {
  const g = start('drift');
  unroped(g);
  save(g, 'bus');
  land(g, 'bus');
  run(g, 70, { until: (e) => said(e, 'lake/jam') });
  run(g, 14);
  assert.ok(up(g) > LAKE - 1);
  const e = save(g, 'chair', 9);
  assert.ok(said(e, 'lake/aboard/chair'));
  assert.ok(up(g) > RIVER + 1, `it was too late: ${up(g)}`);
  assert.ok(said(land(g, 'chair'), 'lake/ashore/chair'));
  run(g, DOWN);
  const him = g.s.people.find((p) => p.id === 'angler')!;
  assert.ok(SHORE.some(([x, z]) => Math.hypot(him.position[0] - x, him.position[2] - z) < 0.4), `${him.position}`);
});

test('once the last of them is ashore nobody stands and waits for the rest of the lake', () => {
  const g = start('drift');
  unroped(g);
  save(g, 'bus');
  land(g, 'bus');
  run(g, 70, { until: (e) => said(e, 'lake/jam') });
  const jam = g.s.time;
  run(g, 14);
  save(g, 'chair', 9);
  land(g, 'chair');
  const left = DOWN + 1.5 - (g.s.time - jam) / 30, before = g.s.time;
  assert.ok(left > 8, `${left}: too late to see anything`);
  let high = up(g), step = 0;
  assert.ok(said(run(g, left, { until: (e) => { step = Math.max(step, high - up(g)); high = up(g); return said(e, 'lake/gone'); } }), 'lake/gone'));
  assert.ok((g.s.time - before) / 30 < left * 0.5, `${(g.s.time - before) / 30} of ${left} s`);
  // It runs out, it does not jump: the level is told in steps of 2.5 cm.
  assert.ok(step < 0.051, `${step} m in one tick`);
});

test('the men on the timber bridge stay on it until the bus comes by', () => {
  const g = start('lake', 2), a = g.s.army, v = a.view;
  run(g, 1);
  const group = a.groups.indexOf('holdouts'), all = [...Array(v.count).keys()].filter((i) => a.group[i] === group && a.hp[i] > 0);
  assert.ok(all.length >= 12, `${all.length}`);
  round(g);
  for (const i of all) if (a.hp[i] > 0) assert.ok(v.x[i] >= DECK.from[0] - 0.1 && v.x[i] <= DECK.to[0] + 0.1 && Math.abs(v.z[i] - DECK.from[1]) < 0.6, `${v.x[i]}, ${v.z[i]}`);
  moor(g, 452, 176);
  assert.ok(said(run(g, 8, { until: (e) => said(e, 'lake/ours') }), 'lake/ours') || g.s.told.some((t) => t.id === 'lake/ours'));
  for (const id of ['roof', 'drum', 'horse']) save(g, id);
  land(g, 'roof', 'drum', 'horse');
  const e = run(g, 180, { until: (x) => said(x, 'lake/jam') });
  assert.ok(said(e, 'lake/jump') && said(e, 'lake/jam'));
  run(g, 2);
  for (const i of all) assert.ok(a.hp[i] <= 0, 'they have gone with it');
});

test('a hull finds open water from every place to every other', () => {
  const places = [SLIP, MOORED, ...spots.filter((s) => s.id !== 'bus' && s.id !== 'horse').map((s) => [s.at[0], s.at[2]] as const)];
  for (const a of places) for (const b of places) {
    if (a === b) continue;
    let at = a, legs = 0;
    while (at !== b && legs++ < 9) at = sail(at, b);
    assert.equal(at, b, `${a} to ${b}`);
  }
  for (const s of [0, 60, 140, 220]) assert.ok(Number.isFinite(along(s).yaw));
});

test('wherever a hull floats, the arrow never leads it through a wall that stands out of the water', () => {
  const g = start('lake');
  run(g, 1);
  const w = g.world, h = w.ground!, y = LAKE + 0.02, walls: [number, number][] = [], open = (x: number, z: number) => w.groundHeight(x, z, y + 0.64, true) < LAKE - 0.05;
  // What of the ground itself stops her: walls and railings, five points to the metre. The same question as in World.blocked.
  for (let x = 376; x <= 516; x += 0.2) for (let z = 54; z <= 212; z += 0.2) if (h.nearby(x, z).some((o) => { const top = h.solidHeight(o, x, z); return top > y + 0.39 && top - h.solids[o + 12] < y + 1.5 && h.solids[o + 13] !== 7; }) && open(x, z)) walls.push([x, z]);
  assert.ok(walls.length > 60, `${walls.length} points of wall`);
  const near = (x: number, z: number, far: number) => walls.some(([a, b]) => Math.abs(a - x) < far && Math.abs(b - z) < far && Math.hypot(a - x, b - z) < far), bad: string[] = [];
  // Only the way to the next place she is shown. From where she lies askew at a wall she first has to get off it.
  const places = [SLIP, ...spots.filter((s) => s.id !== 'bus' && s.id !== 'chair').map((s) => [s.at[0], s.at[2]] as const)];
  let asked = 0;
  for (let x = 400; x <= 512; x += 4) for (let z = 74; z <= 206; z += 4) {
    if (!open(x, z) || near(x, z, 2)) continue;
    for (const to of places) {
      const at = sail([x, z], to), far = Math.hypot(at[0] - x, at[1] - z);
      asked++;
      for (let s = 1; s < far - 3; s += 0.5) if (near(x + ((at[0] - x) * s) / far, z + ((at[1] - z) * s) / far, 0.5)) { bad.push(`${x}, ${z} to ${to}: through the wall at ${(x + ((at[0] - x) * s) / far).toFixed(0)}, ${(z + ((at[1] - z) * s) / far).toFixed(0)}`); break; }
    }
  }
  assert.ok(asked > 2000, `${asked}`);
  assert.deepEqual(bad.slice(0, 12), [], `${bad.length} of ${asked}`);
});

test('out of the corner behind the garden wall, by the arrow alone', () => {
  const g = start('lake'), p = g.s.players[0];
  run(g, 1);
  const b = boat(g);
  // The two from the post have just got in as well, and she is full: to the slip.
  Object.assign(g.s.counters, { 'lake/is/table': 1, 'lake/is/rice': 1, 'lake/is/post': 1 });
  // As a game of the lab had her on 24 December: her nose against the wall, the arrow on the far side of it, and there she stayed for three minutes.
  b.position = [507.2, LAKE, 122.7]; b.yaw = 2.72; b.speed = 0; b.occupants = [0]; p.vehicle = b.id; p.stance = 'driving'; p.position = [...b.position];
  let stuck = 0, was = [...b.position], out = 0;
  for (let i = 0; i < 40 * 30 && !out; i++) {
    const to = g.s.objective!.target!, off = Math.atan2(Math.sin(Math.atan2(b.position[0] - to[0], b.position[2] - to[2]) - b.yaw), Math.cos(Math.atan2(b.position[0] - to[0], b.position[2] - to[2]) - b.yaw));
    if (Math.hypot(b.position[0] - was[0], b.position[2] - was[2]) > 3) { was = [...b.position]; stuck = 0; } else stuck++;
    // Two seconds against something, and anybody goes back a little and turns.
    const back = stuck > 60 && stuck % 120 > 60;
    p.health = 100;
    g.input(0, { seq: g.s.time + 1, moveX: Math.max(-1, Math.min(1, -2 * off)) * (back ? -1 : 1), moveY: back ? -1 : Math.abs(b.speed) > (Math.abs(off) > 0.5 ? 5 : 16) ? 0 : 1, yaw: b.yaw, pitch: 0, weaponSlot: 0, buttons: 0 });
    g.tick();
    if (b.position[0] < 498) out = i / 30;
  }
  assert.ok(out > 0, `she is still at ${b.position.map((v) => v.toFixed(1))}, the arrow at ${g.s.objective?.target?.map((v) => v.toFixed(1))}`);
});

test('the arrow stays on her until she offers a seat: nobody stands two steps away from her and is shown nothing', () => {
  for (const act of ['lake', 'horse']) {
    const g = start(act), p = g.s.players[0], none: string[] = [];
    run(g, 1);
    const b = boat(g);
    for (const far of [2.6, 3.2, 3.8, 4.4, 4.9, 5.2]) for (let k = 0; k < 8; k++) {
      b.position = [SLIP[0], LAKE, SLIP[1]]; b.yaw = 0.35; b.speed = 0; b.velocity = [0, 0, 0]; b.occupants.length = 0;
      const x = SLIP[0] + far * Math.cos(k * 0.785), z = SLIP[1] + far * Math.sin(k * 0.785);
      p.vehicle = null; p.deck = undefined; p.stance = 'stand'; p.velocity = [0, 0, 0]; p.position = [x, Math.max(LAKE - 1.2, g.world.groundHeight(x, z, LAKE + 0.4)), z];
      run(g, 1 / 30);
      if (!g.s.objective?.target && p.use !== 'drive') none.push(`${far} m, ${k * 45} degrees`);
    }
    assert.deepEqual(none, [], act);
  }
});

test('whoever crosses the lake by himself swims with his arms, and gets up where there is ground under him', () => {
  const g = start('lake'), n0 = crew.length - EDGE - SWIMMERS.length, swam = new Set<number>(), dry = new Map<number, number>(), v = g.s.army.view;
  run(g, 100, { each: () => SWIMMERS.forEach((_, k) => {
    const i = slot(ctx(g), n0 + k);
    if (i < 0 || g.s.army.hp[i] <= 0 || gestureOf(g, i) !== 'swim') return;
    swam.add(k);
    // It takes him a moment to find out.
    dry.set(k, v.water[i] ? 0 : (dry.get(k) ?? 0) + 1);
    assert.ok(dry.get(k)! < 4, `${k} swims on the lawn`);
  }) });
  assert.ok(swam.size > SWIMMERS.length / 2, `${swam.size} of ${SWIMMERS.length}`);
  const there = SWIMMERS.map((_, k) => slot(ctx(g), n0 + k)).filter((i) => i >= 0 && ANIMS[v.anim[i]] === 'kneel');
  assert.ok(there.length > 1 && there.every((i) => gestureOf(g, i) === ''), `${there.length} are there`);
});
test('it can be saved and taken up again in the middle of it', () => {
  const g = start('lake');
  run(g, 1);
  save(g, 'table');
  save(g, 'rice');
  const kept = structuredClone(g.save()), [knight] = men(g, 'table');
  run(g, 3);
  land(g, 'table', 'rice');
  g.restore(kept);
  // The table is solid, so the boat lies half a metre further out and he goes round by the edge of it to his seat: 2.3 s and not under 2.
  run(g, 3);
  // Both are in the boat again, wherever she is.
  const b = boat(g), v = g.s.army.view;
  assert.ok(Math.hypot(v.x[knight] - b.position[0], v.z[knight] - b.position[2]) < 4, `${v.x[knight]}, ${v.z[knight]} and ${b.position}`);
  assert.ok(Math.abs(up(g) - LAKE) < 0.05);
  assert.ok(said(save(g, 'post'), 'lake/aboard/post'));
  const out = land(g, 'table', 'rice', 'post');
  for (const id of ['table', 'rice', 'post']) assert.ok(said(out, 'lake/ashore/' + id), id);
});

test('the picture knows where everything is, before, during and after', () => {
  const m = level().mission, t = new Timeline(), g = start('tide'), w = g.world;
  for (const [x, z, y] of FLOTSAM) assert.ok(Math.abs(w.groundHeight(x, z, -38) - y) < 0.06, `${x}, ${z}: ${w.groundHeight(x, z, -38)}`);
  const seen = new Set<string>();
  const draw = () => {
    const { snapshot, events } = g.tick(), f = t.read(m, structuredClone(snapshot), events);
    highWater(f);
    const names = f.notes.map((n) => n.key);
    assert.equal(new Set(names).size, names.length, `twice: ${names.filter((k, i) => names.indexOf(k) !== i)}`);
    for (const n of f.notes) { assert.ok([...n.position, n.yaw, n.pitch ?? 0, n.roll ?? 0, n.size ?? 1].every(Number.isFinite), n.key); seen.add(n.key); }
    return new Map(f.notes.map((n) => [n.key, n]));
  };
  draw();
  run(g, UP + 3);
  let notes = draw();
  for (const k of ['frontDoors', 'parkLamprice', 'parkLamppost', 'hisTable', 'drumBoat', 'person:gardener', 'riceTub', 'person:angler', 'hisChair', 'loose0', 'loose13']) assert.ok(notes.has(k), k);
  assert.ok(!notes.has('fire0') && !notes.has('bridgeFire0') && !notes.has('hisIron'));
  // Whoever waits can be found in the dark: a light with each of them, and one on the boat. Nobody there any more, and it only glows.
  for (const k of ['tableLampfire', 'roofLight', 'parkLightrice', 'parkLightpost', 'boatLampfire', 'anglerLampfire']) assert.ok((notes.get(k)?.cd ?? 0) >= 170, `${k} ${notes.get(k)?.cd}`);
  // The drum is under the man who sits in it, and the floats lie on the water.
  const [sergeant] = men(g, 'drum'), tub = notes.get('drumBoat')!.position;
  assert.ok(Math.hypot(g.s.army.view.x[sergeant] - tub[0], g.s.army.view.z[sergeant] - tub[2]) < 0.4, `${g.s.army.view.x[sergeant]}, ${g.s.army.view.z[sergeant]} in ${tub}`);
  for (const k of ['loose1', 'loose4']) assert.ok(Math.abs(notes.get(k)!.position[1] - LAKE) < 0.3, k);
  for (const model of ['frontDoors', 'parkLamp', 'picnicTable', 'drumBoat', 'hisIron'] as const) assert.equal(typeof river[model], 'function');
});

test('under the timber bridge: whoever dives gets past the men who want the boat, and meets somebody down there', () => {
  // The same way twice, along the bed and under the planks. Once at the top, where twelve men see him, and once two metres down.
  const cross = (down: boolean, seed: number) => {
    const g = start('lake', 1, seed), [p] = g.s.players;
    run(g, 1);
    ctx(g).act({ group: 'holdouts', pose: 'join' });
    ctx(g).counters['lake/ours'] = g.s.time;
    p.position = [433, LAKE - 1.24, 201]; p.velocity = [0, 0, 0];
    let hurt = 0, under = 0, air = 1;
    for (let i = 0; i < 300; i++) {
      p.health = 100;
      // North through the bridge. Down first, and then level.
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: i > 20 ? 1 : 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: down && i < 40 ? Button.crouch : 0 });
      for (const e of g.tick().events) if (e.type === 'playerHurt') hurt += e.amount;
      if (p.under) under++;
      air = Math.min(air, ctx(g).breath?.(p.id) ?? 1);
    }
    return { hurt, under, air, z: p.position[2] };
  };
  // One bolt can miss, so both ways are swum in two games. Whoever dives is hit in neither.
  const both = (down: boolean) => { const [a, b] = [5, 1].map((seed) => cross(down, seed)); return { hurt: a.hurt + b.hurt, under: Math.min(a.under, b.under), air: Math.min(a.air, b.air), z: Math.max(a.z, b.z) }; };
  const above = both(false), below = both(true);
  assert.ok(above.hurt > 0, 'at the top they shoot');
  assert.ok(below.under > 150, `${below.under} ticks under water`);
  assert.equal(below.hurt, 0);
  assert.ok(below.air > 0.1 && below.z < 187 - 3, `through it with ${below.air} of a breath, at ${below.z}`);
});
test('the turtle has her river back, and swims where there is water over her and none of the ground', () => {
  const m = level().mission, t = new Timeline(), g = start('tide'), w = g.world;
  let seen = 0;
  for (let k = 0; k < 14; k++) {
    run(g, k ? 4 : 26);
    const { snapshot, events } = g.tick(), f = t.read(m, structuredClone(snapshot), events);
    highWater(f);
    const it = f.notes.find((n) => n.key === 'turtle');
    if (!it) continue;
    seen++;
    const [x, y, z] = it.position;
    if (g.s.time > 34 * 30) assert.ok(y < up(g) - 0.6, `${y} under ${up(g)}`);
    assert.ok(y > w.groundHeight(x, z, -38) + 0.3, `${x}, ${y}, ${z} over ${w.groundHeight(x, z, -38)}`);
  }
  assert.ok(seen > 9, `${seen}`);
});

test('the one who was held by his boots walks as far as the grass, and lies down there', () => {
  const g = start('lake', 2);
  run(g, 1);
  const [i] = men(g, 'post');
  save(g, 'post');
  assert.equal(gestureOf(g, i), '');
  land(g, 'post');
  run(g, 45, { until: () => gestureOf(g, i) === 'hurt' });
  assert.equal(gestureOf(g, i), 'hurt');
  assert.ok(g.s.army.view.y[i] > RIVER, 'on the grass');
});

// Until 1 January 2027 this demanded the hand for the man on the shed from below its eaves too. The order changed: a sign only for somebody one can see and
// reach. He is five metres up there, and the sign hung on the blank wall.
test('whoever has got out of the boat can help the horse as well, and reads nothing on the wall of the shed', () => {
  const g = start('lake');
  run(g, 1);
  // Close to the wall, at its corner, and beside the boat. The boat lies where one gets out.
  for (const [id, by, feet] of [['roof', [472.4, 158.7], [[473, 154.2], [472.9, 155.4], [470.5, 152], [471.3, 158.1]]], ['horse', [MARE[0] + 2.2, MARE[2] + 6.2], [[MARE[0] + 1.1, MARE[2] + 3.2], [MARE[0] - 2.1, MARE[2] + 0.6]]]] as const)
    for (const at of feet) {
      moor(g, by[0], by[1]);
      const p = g.s.players[0], y = Math.max(g.world.groundHeight(at[0], at[1], -39.5), g.world.waterHeight(at[0], at[1]) - 1.5), seen = new Set<unknown>();
      for (let i = 0; i < 10; i++) { p.deck = undefined; p.vehicle = null; p.position = [at[0], y, at[1]]; p.velocity = [0, 0, 0]; run(g, 1 / 30, { sees: true }); seen.add(p.use); }
      assert.equal(seen.has('work'), id === 'horse', `${id} from ${at.join()}: ${[...seen].join()}`);
    }
});

test('beside the shed the key keeps its meaning while he turns round, also when they are all ashore', () => {
  for (const act of ['lake', 'drift']) {
    const g = start(act), p = g.s.players[0], x = 471.3, z = 158.1, seen = new Set<string>();
    run(g, 1);
    const b = boat(g);
    if (act === 'drift') for (const id of ['roof', 'table', 'rice', 'post', 'drum', 'horse']) assert.ok(!g.s.props.find((q) => q.id === 'save/' + id)!.active, `${id} is ashore`);
    const y = g.world.groundHeight(x, z, -38), at = [...b.position] as Vec3;
    for (let i = 0; i < 120; i++) {
      b.position = [...at]; p.deck = undefined; p.vehicle = null; p.boards = undefined; p.position = [x, y, z]; p.velocity = [0, 0, 0];
      g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: (i / 120) * 4 * Math.PI, pitch: 0, weaponSlot: 0, buttons: 0 });
      g.tick();
      if (p.use) seen.add(`${p.use} ${p.on?.join('/')}`);
    }
    assert.ok(seen.size === 1 && [...seen][0].startsWith('drive'), `${act}: ${[...seen].join()}`);
  }
});

test('whoever cannot get off the timber bridge stands there and does not run on one spot', () => {
  const g = start('lake', 2), a = g.s.army, v = a.view, runs = new Map<number, number>();
  run(g, 1);
  moor(g, 452, 176);
  run(g, 8, { until: () => g.s.told.some((t) => t.id === 'lake/ours') });
  const group = a.groups.indexOf('holdouts'), at = new Map<number, [number, number]>();
  let worst = 0;
  // Where the river comes out from under the lake. From there on, they all want off the planks.
  run(g, 45, { each: () => {
    moor(g, 465, 95);
    for (let i = 0; i < v.count; i++) if (a.group[i] === group && a.hp[i] > 0) {
      const was = at.get(i), now = [v.x[i], v.z[i]] as [number, number], moves = !was || Math.hypot(now[0] - was[0], now[1] - was[1]) > 0.5;
      if (moves) at.set(i, now);
      runs.set(i, moves || !['run', 'walk'].includes(ANIMS[v.anim[i]]) ? 0 : (runs.get(i) ?? 0) + 1);
      worst = Math.max(worst, runs.get(i)!);
    }
  } });
  assert.ok(at.size >= 12, `${at.size} on it`);
  assert.ok(worst < 90, `one ran for ${worst / 30} s without getting anywhere`);
});
