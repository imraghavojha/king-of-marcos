import assert from 'node:assert/strict';
import test from 'node:test';
import { registerHooks } from 'node:module';
import { Game } from '../../src/sim/index.ts';
import type { Checkpoint } from '../../src/sim/index.ts';
import { recover } from '../../src/sim/recovery.ts';
import { Field } from '../../src/sim/land.ts';
import { enlist, problems, watch } from '../../src/sim/population.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { seeker } from '../../tools/lab/players.ts';
import { led } from '../../src/lab/adapter.ts';
import { poses } from '../../src/sim/roles.ts';
import { SET_ID } from '../../src/shared/stage-set.ts';
import { UNITS } from '../../src/shared/constants.ts';
import { placeOf, things, tied } from '../../content/missions/02-toll-road/camp.ts';
import { scenes, towelsAt, type Id } from '../../content/missions/02-toll-road/life.ts';
import { deck, GATE, HOOK, ladders, wreckAt } from '../../content/missions/02-toll-road/places.ts';
import { OWN } from '../../src/shared/parked.ts';
import { course, landing, LIP, PIER_AT, rampAt, SITES, SPAN, TOP, Z } from '../../content/missions/02-toll-road/flyover.ts';
import { freed, gateFalls, jammed, open } from '../../content/missions/02-toll-road/road.ts';
import { paid, SPOT } from '../../content/missions/02-toll-road/fare.ts';
import { shoot as bullet } from '../../src/sim/combat.ts';
import { stalled } from '../../content/missions/02-toll-road/stall.ts';
import { WALKIN } from '../../content/missions/02-toll-road/harold.ts';
import { loadOf, stacks, type Load } from '../../content/missions/02-toll-road/load.ts';
import { inesHome, opened, roundAt } from '../../content/missions/02-toll-road/ines.ts';
import { CART, HOODS, ready, there } from '../../content/missions/02-toll-road/cart.ts';
import { big } from '../../content/missions/02-toll-road/moment.ts';
import { toLocal } from '../../src/shared/course.ts';
import { unit } from '../../src/sim/state.ts';
import { Button, type SimEvent, type Snapshot, type Vec3 } from '../../src/shared/types.ts';

// Mission 2 on the real road and the real bridge. What it promises, whatever the players do.
const level = await levelFor('02-toll-road'), EAST = -Math.PI / 2;
const crew = (n: number) => Array.from({ length: n }, (_, id) => ({ id, name: '', character: (['raghav', 'aadin', 'mohit', 'dhruv'] as const)[id] }));
function start(players = 1, act?: string, seed = 5) {
  const g = new Game({ seed, mission: '02-toll-road', players: crew(players) }, level());
  if (act) { g.runtime.act({ goto: act }); stand(g, act === 'motel' ? [2690, -32.1, -404] : act === 'out' ? [2590, -31.7, -411] : act === 'gate' ? [2500, -30.8, -411] : act === 'stall' ? [2560, -31.1, -407] : [2380, -28.1, -366]); hold(g, 0.1); }
  return g;
}
test('a recovery route through the ramp stops at the concrete before a soldier needs moving out', () => {
  const g = start(1, 'out'), { land, world } = g, a = g.s.army, b = a.view;
  const x = 2707.5, z = -422.5, y = world.groundHeight(x, z, -31.7);
  const i = b.count;
  // This man is already at the ramp. A reinforcement would enter from
  // outside the player's view, beyond the reach of this recovery field.
  g.runtime.act({ spawn: { unit: 'levy', at: [x, y, z], fixed: true, stays: true } });
  assert.equal(b.count, i + 1);
  assert.deepEqual([b.x[i], b.z[i]], [x, z]);
  // A map from before the ramp leads straight south through its fill (four, seed 1). The map of today knows the concrete (next test), so the old way is written down here.
  const goal: Vec3 = [x, y, -435.5], field = new Field();
  field.fill(land, land.near(goal, 2), x, goal[2], 0, 0, 0);
  for (let v = z, n = 13; v > goal[2]; v--, n--) {
    const from = land.at(x, y, v), to = land.at(x, y, v - 1);
    assert.ok(from >= 0 && to >= 0);
    field.cost[from] = n;
    field.parent[from] = to;
  }
  g.crowd.near[i] = 0;
  g.crowd.flows[0].field = field;
  a.rail[i] = 7;
  a.railTo[i] = land.at(x, y, z);
  assert.ok(field.cost[a.railTo[i]] > 0);
  for (let t = 0; t < 60 && a.rail[i]; t++) {
    recover(g, i, goal, true);
    assert.ok(!world.blocked(b.x[i], b.y[i], b.z[i], 0.28, 1.66), `step ${t} at ${b.x[i]}, ${b.z[i]}`);
  }
  assert.ok(b.z[i] < z - 0.2 && b.z[i] > -423.3);
  assert.equal(a.rail[i], 0);
});

test('the map leads a recovering soldier round the ramp, and he gets to the other side of it', () => {
  const g = start(1, 'out'), { land, world } = g, a = g.s.army, b = a.view;
  const x = 2707.5, z = -422.5, y = world.groundHeight(x, z, -31.7), i = b.count;
  g.runtime.act({ spawn: { unit: 'levy', at: [x, y, z], fixed: true, stays: true } });
  assert.equal(b.count, i + 1);
  const goal: Vec3 = [x, y, -435.5], field = new Field(), end = land.near(goal, 2);
  field.fill(land, end, x, goal[2], 0, 0, 0);
  g.crowd.near[i] = 0;
  g.crowd.flows[0].field = field;
  a.railTo[i] = land.at(x, y, z);
  // Rails end after seven squares. Here he gets the next ones at once, so that he walks the whole way on them.
  for (let t = 0; t < 900 && a.railTo[i] !== end; t++) {
    a.rail[i] = 7;
    recover(g, i, goal, true);
    assert.ok(a.rail[i], `refused at ${b.x[i]}, ${b.z[i]}`);
    assert.ok(!world.blocked(b.x[i], b.y[i], b.z[i], 0.28, 1.66), `step ${t} at ${b.x[i]}, ${b.z[i]}`);
  }
  assert.ok(Math.hypot(b.x[i] - goal[0], b.z[i] - goal[2]) < 1.2, `ends at ${b.x[i]}, ${b.z[i]}`);
});

test('marching cavalry leave the street route before it leads inside the ramp', () => {
  const g = start(1, 'out', 2), { s, world } = g, b = s.army.view, i = b.count;
  const x = 2708.5, z = -422, y = world.groundHeight(x, z, -31.7);
  g.runtime.act({ spawn: { unit: 'cavalry', at: [x, y, z], fixed: true, pose: 'patrol' } });
  assert.equal(b.count, i + 1);
  const q = enlist(g, i, s.step, { going: 'march', way: [x, y, z, x, y, -432], stop: s.time + 150 });
  for (let t = 0; t < 30 && !q.awake; t++) {
    s.time++;
    watch(g);
    assert.ok(!world.blocked(b.x[i], b.y[i], b.z[i], 0.42, 2.5), `step ${t} at ${b.x[i]}, ${b.z[i]}`);
  }
  assert.ok(b.z[i] < z - 0.2);
  assert.ok(q.awake);
  assert.deepEqual(q.way, []);
});

test('a patrol stops and replans outside the ramp without starting a fight', () => {
  const g = start(1, 'out', 2), { s, world } = g, b = s.army.view, i = b.count;
  const x = 2708.5, z = -422, y = world.groundHeight(x, z, -31.7);
  g.runtime.act({ spawn: { unit: 'spearman', at: [x, y, z], fixed: true, pose: 'patrol' } });
  assert.equal(b.count, i + 1);
  const q = enlist(g, i, s.step, { going: 'walk', way: [x, y, z, x, y, -432], stop: s.time + 150 });
  for (let t = 0; t < 70 && q.way.length; t++) {
    s.time++;
    watch(g);
    assert.ok(!world.blocked(b.x[i], b.y[i], b.z[i], 0.28, 1.66), `step ${t} at ${b.x[i]}, ${b.z[i]}`);
  }
  assert.ok(b.z[i] < z - 0.2);
  assert.ok(!q.awake && q.pause > s.time);
  assert.deepEqual(q.way, []);
});

test('a patrol climbing the ramp never drops through it when the street file stays level', () => {
  const g = start(1, 'out', 2), { s, world } = g, b = s.army.view, i = b.count;
  const x = 2722.5, z = -427.32, y = world.groundHeight(x, z, -31.7);
  g.runtime.act({ spawn: { unit: 'manAtArms', at: [x, y, z], fixed: true, pose: 'patrol' } });
  const q = enlist(g, i, s.step, { going: 'walk', way: [x, y, z, 2700, y, z] });
  for (let t = 0; t < 180 && q.way.length; t++) {
    s.time++;
    watch(g);
    assert.ok(!world.blocked(b.x[i], b.y[i], b.z[i], 0.28, 1.66), `step ${t} at ${b.x[i]}, ${b.y[i]}`);
    assert.ok(b.y[i] >= rampAt(b.x[i] - 2640)[1] - 0.08);
  }
  assert.ok(b.x[i] < 2720);
});

/** Out of the truck and to a place, one beside the other. */
function stand(g: Game, at: Vec3) {
  for (const v of g.s.vehicles) v.occupants = [];
  g.s.players.forEach((p, i) => { p.vehicle = null; p.stance = 'stand'; p.velocity = [0, 0, 0]; const x = at[0] + i * 1.1; p.position = [x, g.world.groundHeight(x, at[2], at[1] + 1.5), at[2]]; });
}
const act = (g: Game) => g.s.objective?.id;
const heard = (events: SimEvent[], phase: string) => events.filter((e) => e.type === 'mission' && e.phase === phase).length;
/** Nobody does anything, and nobody dies of it. */
function hold(g: Game, seconds: number, buttons = 0, until?: () => boolean, look?: Vec3) {
  const events: SimEvent[] = [];
  for (let i = 0; i < seconds * 30 && !until?.(); i++) {
    for (const p of g.s.players) { p.health = 100; g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: look ? Math.atan2(p.position[0] - look[0], p.position[2] - look[2]) : 0, pitch: 0, weaponSlot: 0, buttons }); }
    events.push(...g.tick().events);
  }
  return events;
}
/** Everybody follows the marker, as the lab's finisher does. */
function follow(g: Game, seconds: number, until: () => boolean, each?: () => void) {
  const seek = seeker(g, 3), events: SimEvent[] = [];
  let now = { tick: g.s.time, players: g.s.players, soldiers: g.s.army.view, vehicles: g.s.vehicles, objective: g.s.objective, props: g.s.props, people: g.s.people, pickups: g.s.pickups } as unknown as Snapshot;
  for (let i = 0; i < seconds * 30 && !until(); i++) {
    const to = led(g, now);
    g.s.players.forEach((p, k) => { p.health = 100; g.input(p.id, { ...seek.play(to, k), seq: g.s.time + 1 }); });
    const out = g.tick();
    now = out.snapshot;
    events.push(...out.events);
    each?.();
  }
  return events;
}
/** The act ends with the moment. */
const ended = (g: Game) => act(g) === 'motel' || g.runtime.big === 'over';
const everybodyUp = (g: Game) => g.s.players.every((p) => p.position[0] > LIP - 0.5 && p.position[1] > rampAt(Math.max(0, p.position[0] - LIP))[1] - 1.2);
/** Follows it to the end and says whether everybody was up when the view stood still. After that the lab's player gets bored and may hop over the rail. */
function upAtLook(g: Game, seconds: number) {
  let up: boolean | null = null;
  follow(g, seconds, () => ended(g), () => { if (up === null && g.runtime.big === 'look') up = everybodyUp(g); });
  return up === true;
}
/** On the ramp in the truck, with some speed. */
function drive(g: Game, tag = 'truck') {
  const v = g.runtime.vehicle(tag)!;
  stand(g, rampAt(30));
  v.position = [...rampAt(34)]; v.yaw = Math.PI / 2; v.speed = 8; v.health = 500; delete v.route;
  g.s.players.forEach((p) => { p.vehicle = v.id; p.stance = 'driving'; v.occupants.push(p.id); });
  return v;
}

test('everybody has a place to stand, and everybody begins in the truck', () => {
  for (const n of [1, 4]) {
    const g = start(n);
    assert.deepEqual(problems(g), []);
    hold(g, 0.2);
    assert.ok(g.s.players.every((p) => p.vehicle === g.runtime.vehicle('truck')!.id));
  }
});
test('the shield wall opens for one volley, says so first, and closes again', () => {
  const g = start(1), men = () => g.s.army.view;
  const wall: number[] = [];
  for (let i = 0; i < men().count; i++) if (men().unit[i] === unit.manAtArms && Math.abs(men().z[i] - deck(0, 34)[2]) < 30 && Math.abs(men().x[i] - deck(0, 34)[0]) < 24) wall.push(i);
  assert.ok(wall.length > 60, `a wall of ${wall.length}`);
  const from = wall.map((i) => [men().x[i], men().z[i]]);
  let bolts = -1, most = 0, said = -1;
  stand(g, deck(-2, 64, -26));
  const before = g.s.time;
  for (let i = 0; i < 30 * 16; i++) {
    for (const e of hold(g, 1 / 30)) if (e.type === 'mission' && e.phase === 'volley/line' && said < 0) said = g.s.time;
    if (said > 0 && bolts < 0 && g.s.missiles.length > 0) bolts = g.s.time;
    most = Math.max(most, ...wall.map((k, n) => Math.hypot(men().x[k] - from[n][0], men().z[k] - from[n][1])));
    if (bolts > 0 && g.s.time - bolts > 130) break;
  }
  assert.ok(said > before, 'somebody calls it');
  assert.ok(bolts - said >= 15, `half a second to get behind something, not ${bolts - said} ticks`);
  assert.ok(most > 0.2 && most < 1.6, 'the files step aside, and not far: ' + most);
  const after = wall.filter((k, n) => g.s.army.hp[k] > 0 && Math.hypot(men().x[k] - from[n][0], men().z[k] - from[n][1]) > 0.15).length;
  assert.ok(after < 4, `${after} still stand apart`);
});
for (const how of ['the chain', 'their own winch', 'explosives'] as const)
  test('the gate goes down: ' + how, () => {
    const g = start(1, 'gate'), c = g.runtime;
    stand(g, [2374, -28.1, -362]);
    hold(g, 3);
    const events: SimEvent[] = [];
    if (how === 'the chain') {
      const v = c.vehicle('one')!;
      v.position = [HOOK[0] - 4, -31.3, HOOK[2]]; v.yaw = -Math.PI / 2;
      stand(g, [HOOK[0], HOOK[1], HOOK[2] + 1]);
      hold(g, 0.3);
      events.push(...hold(g, 2, Button.use, () => c.counters.towing !== undefined));
      assert.ok(c.counters.towing !== undefined, 'one press, no more');
      // Nobody does anything any more: Walt sits in it, and pulls.
      events.push(...hold(g, 75, 0, () => open(c)));
    } else if (how === 'their own winch') {
      stand(g, [2554.6, -31.4, -409.4]);
      hold(g, 0.3);
      events.push(...hold(g, 12, Button.use, () => open(c)));
    } else for (let i = 0; i < 12 && !open(c); i++) { c.act({ blast: [GATE[0] - 1, GATE[1] + 1.5, GATE[2]], radius: 7, damage: 600 }); events.push(...hold(g, 0.2)); }
    assert.ok(open(c), how);
    // The small door comes out first, and then one sees the big leaves give.
    assert.equal(heard(events, 'gate/jams'), how === 'the chain' ? 1 : 0);
    hold(g, 5);
    assert.equal(act(g), 'stall');
  });
test('a truck on the bridge overhead is not beside the chain', () => {
  const g = start(1, 'gate'), c = g.runtime, v = c.vehicle('one')!;
  c.act({ director: false });
  v.position = [HOOK[0] - 3, -25.5, HOOK[2]]; v.speed = 0;
  stand(g, [HOOK[0], HOOK[1], HOOK[2] + 1]);
  hold(g, 1);
  assert.ok(v.position[1] > -27, 'it stands on the bridge');
  assert.ok(!c.prop('hook')!.active);
});
test('a hurt truck boils on the chain; whoever lifts the hood is quicker than Walt, and nobody has to', () => {
  const pull = (help: boolean) => {
    const g = start(1, 'gate'), c = g.runtime, v = c.vehicle('one')!;
    stand(g, [2374, -28.1, -362]);
    hold(g, 1);
    v.position = [HOOK[0] - 4, -31.3, HOOK[2]]; v.yaw = Math.PI / 2; v.health = 200;
    stand(g, [HOOK[0], HOOK[1], HOOK[2] + 1]);
    hold(g, 0.3);
    hold(g, 2, Button.use, () => c.counters.towing !== undefined);
    hold(g, 25, 0, () => c.counters.steam !== undefined);
    assert.ok(c.counters.steam !== undefined && c.prop('hood')!.active, 'it boils');
    const from = g.s.time, at = c.prop('hood')!.position;
    // In front of the hood and looking at it. Beside the fender the same key opens the door.
    if (help) {
      stand(g, [at[0] - 1.1, at[1], at[2] + 0.4]);
      hold(g, 8, Button.use, () => c.used('hood'), at);
      // And out of its way again.
      stand(g, [at[0] - 1.1, at[1], at[2] + 4]);
    }
    hold(g, 60, 0, () => open(c));
    assert.ok(open(c));
    return { seconds: (g.s.time - from) / 30, health: v.health };
  };
  const helped = pull(true), alone = pull(false);
  assert.ok(helped.seconds + 5 < alone.seconds, JSON.stringify({ helped, alone }));
  assert.ok(helped.health > alone.health);
});
test('the hood is done once somebody has looked under it, also while the truck stands with a slack chain', () => {
  const g = start(1, 'gate'), c = g.runtime, v = c.vehicle('one')!;
  stand(g, [2374, -28.1, -362]);
  hold(g, 1);
  v.position = [HOOK[0] - 4, -31.3, HOOK[2]]; v.yaw = -Math.PI / 2; v.health = 200;
  stand(g, [HOOK[0], HOOK[1], HOOK[2] + 1]);
  hold(g, 0.3);
  hold(g, 2, Button.use, () => c.counters.towing !== undefined);
  hold(g, 25, 0, () => c.counters.steam !== undefined);
  // Those who stand round it keep it from driving off: the chain stays slack.
  const slack: Vec3 = [HOOK[0] + 0.8, -31.3, HOOK[2]], stuck = () => { v.position = [...slack]; v.speed = 0; return c.counters.cooled !== undefined; };
  stuck();
  hold(g, 0.1, 0, stuck);
  const at = c.prop('hood')!.position;
  stand(g, [at[0] + 0.5, at[1], at[2] + 1.2]);
  hold(g, 8, Button.use, stuck);
  assert.ok(c.used('hood'), 'somebody has looked under it');
  assert.ok(c.counters.cooled !== undefined && !c.prop('hood')!.active, 'and nobody is sent there again');
});
for (const id of ['doors', 'chest', 'gas'] as Load[])
  test('one load and no other: ' + id, () => {
    const g = start(1, 'gate'), c = g.runtime, v = c.vehicle('one')!;
    v.position = [2402, -28.7, -386]; v.speed = 0; delete v.route;
    // The household has nothing to do with this.
    c.act({ director: false });
    stand(g, [stacks[id][0], stacks[id][1], stacks[id][2] + 0.6]);
    hold(g, 0.3);
    assert.ok(c.prop('load/' + id)!.active, 'offered beside a car');
    hold(g, 3, Button.use, () => !!loadOf(c));
    assert.equal(loadOf(c)?.load, id);
    assert.ok(Object.keys(stacks).every((k) => !c.prop('load/' + k)!.active), 'no room for a second');
    const car = g.s.vehicles[loadOf(c)!.car];
    if (id === 'gas') { hold(g, 0.2); assert.equal(g.s.tanks.filter((t) => t.on === car.id).length, 2); }
    if (id === 'doors') { const was = car.health; hold(g, 0.1); car.health -= 90; hold(g, 0.1); assert.ok(was - car.health < 40, `${was} to ${car.health}`); }
    if (id === 'chest') {
      const p = g.s.players[0];
      stand(g, [car.position[0] + 2.6, car.position[1], car.position[2] + 2.6]);
      const had = g.s.pickups.length;
      p.health = 30;
      for (let i = 0; i < 4; i++) { g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); }
      assert.ok(p.health === 100 || g.s.pickups.length > had, 'it opens for whoever is hurt');
    }
  });
test('the builders raise a breastwork, unless somebody stops the hammers', () => {
  for (const stop of [false, true]) {
    const g = start(1, 'out'), c = g.runtime, k = g.world.course!, east = k.piece(SITES[1].id);
    c.act({ director: false });
    stand(g, [2650, -32, -402]);
    c.act({ send: ['engineer', 'engineer', 'manAtArms', 'manAtArms', 'manAtArms', 'crossbowman'], from: 'store', group: 'works', plan: 'tollworks' });
    hold(g, 2);
    if (stop) { const a = g.s.army; for (let i = 0; i < a.view.count; i++) if (a.view.unit[i] === unit.engineer) a.hp[i] = 0; }
    hold(g, stop ? 25 : 80, 0, () => k.state.starts.some((s, i) => s > 0 && SITES.some((q) => k.piece(q.id) === i)));
    assert.equal(k.state.starts[east] > 0, !stop, stop ? 'dead men do not build' : 'it stands');
    if (stop) continue;
    // They vault over it when they go for somebody. Nobody is lifted up with it and stays there.
    const { hp, view: v } = g.s.army, [x, y, z] = SITES[1].at, up: Record<number, number> = {};
    hold(g, 12, 0, () => {
      for (let i = 0; i < v.count; i++) {
        up[i] = hp[i] > 0 && Math.hypot(v.x[i] - x, v.z[i] - z) < 2.9 && v.y[i] > y + 0.7 ? (up[i] ?? 0) + 1 : 0;
        assert.ok(up[i] < 60, `man ${i} stands on top of it`);
      }
      return false;
    });
  }
});
test('the road gives way: in the truck, alone, and up the slab', () => {
  const g = start(1, 'out'), c = g.runtime, steps: string[] = [];
  hold(g, 1);
  const v = drive(g);
  const events = follow(g, 90, () => ended(g), () => { if (c.big && steps.at(-1) !== c.big) steps.push(c.big); });
  assert.deepEqual(steps, big.steps.map((s) => s.id), 'every part of it, in this order');
  assert.ok(everybodyUp(g), JSON.stringify(g.s.players[0].position));
  assert.equal(heard(events, 'deck/boom'), 1);
  assert.equal(v.health, 0);
  assert.ok(g.world.groundHeight(LIP - SPAN / 2, Z, TOP + 1) < TOP - 6, 'there is no road there any more');
});
test('whoever stands on the slab on foot when it drops gets to the truck and up on their own feet, not in one leap', () => {
  for (const [x, side] of [[LIP - 13.5, 1], [LIP - 8.2, 2.6], [LIP - 4, -2]] as const) {
    const g = start(1, 'out'), c = g.runtime, p = g.s.players[0];
    hold(g, 1);
    stand(g, rampAt(16));
    follow(g, 60, () => c.big === 'gives');
    assert.equal(c.big, 'gives', 'it begins');
    p.position = [x, g.world.groundHeight(x, Z + side, TOP + 1), Z + side];
    // Measured on the slab and beside it: what carries him is no step of his own. Whichever of the two is smaller is what he did.
    const own = () => toLocal(g.world.course!.pose(course.pieces!.findIndex((q) => q.id === 'span'), g.s.time), [...p.position] as Vec3);
    let most = 0, where = '', was = [...p.position], rode = own();
    hold(g, 40, 0, () => {
      const now = own(), far = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i])), d = Math.min(far([...p.position], was), far(now, rode));
      if (d > most) [most, where] = [d, `${c.big} ${p.stunt?.kind} tick ${g.s.time} at ${p.position}, with the slab ${far([...p.position], was).toFixed(2)}`];
      [was, rode] = [[...p.position], now];
      return c.big === 'look' || ended(g);
    });
    console.log('SLAB', x, side, most.toFixed(3), where);
    // A run is 0.2 m in a tick.
    assert.ok(most < 0.35, `from ${x}, ${side}: ${most.toFixed(2)} m in one tick, ${where}`);
    assert.ok(everybodyUp(g), JSON.stringify(p.position));
  }
});
test('on foot, four of them: everybody climbs, nobody waits for a second pair of hands', () => {
  const g = start(4, 'out'), c = g.runtime;
  hold(g, 1);
  stand(g, rampAt(16));
  const up = upAtLook(g, 110);
  assert.ok(ended(g), c.big);
  assert.ok(up, 'somebody was not up at `look`');
});
test('whoever takes the family’s own car onto the deck loses it there, and the motel does not wait for it', () => {
  const g = start(1, 'out'), c = g.runtime;
  hold(g, 1);
  drive(g, 'one');
  follow(g, 200, () => !g.s.objective);
  assert.equal(act(g), undefined);
});
test('three of the four do nothing at all, and it still ends', () => {
  const g = start(4, 'out'), c = g.runtime;
  hold(g, 1);
  drive(g);
  const seek = seeker(g, 3);
  let now = g.tick().snapshot;
  for (let i = 0; i < 30 * 120 && !ended(g); i++) {
    const to = led(g, now);
    g.s.players.forEach((p, k) => { p.health = 100; g.input(p.id, k ? { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, weaponSlot: 0, buttons: 0 } : { ...seek.play(to, 0), seq: g.s.time + 1 }); });
    now = g.tick().snapshot;
  }
  assert.ok(ended(g), c.big);
  assert.ok(everybodyUp(g));
});
test('somebody who comes late, at any part of it, is in the middle of it and gets up as well', () => {
  for (const step of ['groans', 'trestle', 'hangs', 'slips', 'truck', 'falls']) {
    const g = start(1, 'out'), c = g.runtime;
    hold(g, 1);
    drive(g);
    follow(g, 60, () => c.big === step);
    assert.ok(g.join({ id: 7, name: '', character: 'mohit' }));
    assert.equal(g.s.players.length, 2);
    // Up before the look back. What they do up there after that is their business.
    follow(g, 80, () => c.big === 'look' || ended(g));
    assert.ok(everybodyUp(g), `${step}: ${g.s.players.map((p) => p.position.map((v) => v.toFixed(1)).join()).join(' | ')}`);
    follow(g, 20, () => ended(g));
    assert.ok(ended(g), `${step}: ${c.big}`);
  }
});
for (const [id, wait] of [['line', 12], ['strip', 14], ['ines', 12], ['batteries', 34], ['gate', 9], ['out', 12], ['motel', 8]] as const)
  test('saved and restored in the middle of it: ' + id, () => {
    const play = (again: boolean) => {
      const g = start(1, id === 'line' ? undefined : id);
      hold(g, wait);
      const save: Checkpoint = g.save(); if (again) { hold(g, 6); g.restore(save); }
      const events = hold(g, 10), { players, vehicles, counters } = g.s;
      let men = 0;
      for (const hp of g.s.army.hp) if (hp > 0) men++;
      return { act: act(g), men, events: events.filter((e) => e.type === 'mission' && e.phase !== 'restore').length, players: players.map((p) => p.position), cars: vehicles.map((v) => [v.position, v.health]), counters: { ...counters } };
    };
    assert.deepEqual(play(true), play(false));
  });
test('saved and restored while they hang over the edge', () => {
  const g = start(2, 'out'), c = g.runtime;
  hold(g, 1);
  drive(g);
  follow(g, 40, () => c.big === 'slips');
  const save = g.save();
  follow(g, 80, () => c.big === 'look');
  assert.ok(everybodyUp(g));
  follow(g, 20, () => ended(g));
  g.restore(save);
  assert.equal(c.big, 'slips');
  assert.equal(g.world.course!.state.thens[course.pieces!.findIndex((p) => p.id === 'span')], 0, 'the slab hangs there again');
  follow(g, 80, () => c.big === 'look');
  assert.ok(everybodyUp(g));
  follow(g, 20, () => ended(g));
  assert.ok(ended(g), c.big);
});
test('whoever will not look at it is waited for, twelve seconds in all, however often he steps off', () => {
  const g = start(2, 'out'), c = g.runtime, on: Vec3 = [2618, TOP, Z], off: Vec3 = [LIP + 6, TOP, Z];
  c.act({ director: false });
  let out = 0;
  for (let i = 0; i < 40 * 30 && c.big === ''; i++) {
    if (i % 150 === 0) stand(g, i % 300 ? off : on);
    if (i % 300 < 150) out++;
    for (const p of g.s.players) { p.health = 100; g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: EAST, pitch: 0, weaponSlot: 0, buttons: 0 }); }
    g.tick();
  }
  assert.equal(c.big, 'groans');
  assert.ok(out > 11.5 * 30 && out < 14 * 30, `after ${(out / 30).toFixed(1)} s out there`);
  // And a warning before anything gives.
  const events = hold(g, 2.5);
  assert.equal(events.filter((e) => e.type === 'heave').length, 3);
  assert.equal(c.big, 'groans');
  hold(g, 0.5);
  assert.equal(c.big, 'gives');
});
test('whoever steps off the side while it only groans is up there again when it gives', () => {
  const g = start(1, 'out'), c = g.runtime, p = g.s.players[0];
  c.act({ director: false });
  stand(g, [LIP - 5, TOP, Z]);
  for (let i = 0; i < 15 * 30 && c.big !== 'groans'; i++) { g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: Math.PI / 2, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); }
  assert.equal(c.big, 'groans');
  p.position = [LIP, TOP - 5, Z + 7];
  hold(g, 0.3);
  assert.ok(p.position[1] > TOP - 1 && Math.abs(p.position[2] - Z) < 4.4, p.position.join());
  const up = upAtLook(g, 60);
  assert.ok(ended(g) && up, c.big);
});
// Until 1 January this demanded that "spikes" stop it at x 2869 to 2882. None were ever drawn: a player was held by nothing, and in the ditch at the same line for three minutes (the third review of driving).
test('nothing that one cannot see stops a truck on the road out of town, and it drives back', () => {
  const g = start(1), v = g.runtime.vehicle('truck')!;
  g.runtime.act({ director: false });
  if (g.s.players[0].vehicle === null) { g.s.players[0].vehicle = v.id; g.s.players[0].stance = 'driving'; v.occupants = [0]; }
  const go = (seconds: number, moveY: number, moveX = () => 0) => { for (let i = 0; i < seconds * 30; i++) { v.health = 500; g.s.players[0].health = 100; g.input(0, { seq: g.s.time + 1, moveX: moveX(), moveY, yaw: v.yaw, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); } };
  hold(g, 0.1);
  v.position = [2866, g.world.groundHeight(2866, -690, -28), -690]; v.yaw = -Math.PI / 2; v.speed = 10;
  // Three seconds: after that stands a tree, which one can see.
  go(3, 1);
  assert.ok(v.position[0] > 2900, `it stops at ${v.position[0].toFixed(0)}`);
  // It brakes first, and then it goes back. He steers the way he came: the oak in front (2932.6, -690.2) turns the truck on its corner, and whoever then
  // backs up without touching the wheel, as this test did, runs into the next oak (2926.4, -682.8). One sees both. Measured: 24 m in the six seconds.
  const home = () => { const off = Math.atan2(Math.sin(v.yaw + Math.PI / 2), Math.cos(v.yaw + Math.PI / 2)); return Math.abs(off) < 0.1 ? 0 : -Math.sign(off); };
  for (let n = 0; n < 90 && v.speed > 0.5; n++) go(1 / 30, -1);
  const at = v.position[0];
  go(6, -1, home);
  assert.ok(v.position[0] < at - 15, `and comes back to ${v.position[0].toFixed(0)}`);
});
test('after it is over, whoever hangs on the broken edge and does not get up is helped up', () => {
  const g = start(1, 'out'), c = g.runtime, p = g.s.players[0];
  hold(g, 1);
  drive(g);
  follow(g, 90, () => act(g) === 'motel');
  hold(g, 1);
  // Out here nobody of theirs is lying at the edge with an arm out.
  p.position = [LIP - 0.3, TOP - 2, Z - 3.1]; p.velocity = [0, 0, 0]; p.stance = 'mantle';
  p.stunt = { kind: 'hang', on: 2, u: 1, t: 0, n: 0, face: EAST };
  const holds = () => g.s.players[0].stunt?.kind;
  hold(g, 3);
  assert.equal(holds(), 'hang', 'three seconds are his own');
  hold(g, 4);
  assert.ok(!holds(), `still ${holds()}`);
  assert.ok(g.s.players[0].position[1] > TOP - 0.5 && g.s.players[0].position[0] > LIP, 'and he is up');
});
// Until 31 December the mission pushed a stuck car sideways through the world, five centimetres a tick, and two tests held it to that: one that it
// did so for somebody who keeps driving at the wreck, one that it did not push a wing into a trunk. Cars roll on tyres now and nothing pushes them.
// So this asks what the player needs: he drives against any of the eight wrecks, from each of four sides, does what everybody does, back with the wheel
// turned and on again, and is away from it. With a wheel that only knows left, right and a clock. Each case is a test, so one that fails stays visible.
// Until the end of 31 December it asked for 12 m from where the truck began, within 20 s, and wreck 2, 3.14, was red with 11.96 m: off the wreck after 4.5 s and 12 m from it after
// 7.4 s, and then the blind wheel, which turns right for ever, led it round in a circle. What a player sees is the wreck behind him, so the wreck is what it measures from now, and
// because that is up to 5 m more it has half the time. Measured in all 32: a gap of a metre after 4.5 s at most, 12 m after 7.4 s at most.
// Until 1 January his hands went by a clock: on for 2 s, back from 2.5 s on, whatever the truck did. Since all four wheels pull on grass, at wreck 6, 0, it was past the wreck and ran at
// 5 m/s when the clock put it into reverse, back against the wreck. Nobody does that: he goes back when he stands, and on when he has room or stands again. The limits are the same.
for (const w of wreckAt.keys()) for (const turn of [0, 1.57, 3.14, 4.71])
  test(`whoever has driven against a dead car gets away from it by reversing and steering: wreck ${w}, ${turn}`, () => {
    const g = start(1), v = g.runtime.vehicle('truck')!, [x, up, z] = wreckAt[w], to = deck(0, 40), yaw = Math.atan2(x - to[0], z - to[2]) + turn, X = x + Math.sin(yaw) * 5, Z = z + Math.cos(yaw) * 5;
    g.runtime.act({ director: false });
    if (g.s.players[0].vehicle === null) { g.s.players[0].vehicle = v.id; g.s.players[0].stance = 'driving'; v.occupants = [0]; }
    const a = g.s.army; for (let i = 0; i < a.view.count; i++) a.hp[i] = 0;
    v.position = [X, g.world.groundHeight(X, Z, up + 1.2), Z]; v.yaw = yaw; v.speed = 0;
    hold(g, 0.2);
    let met: [number, number] | null = null, far = 0, k = 0, free = 0, back = false, stands = 0, since = 0;
    for (; k < 10 * 30 && far < 12; k++) {
      v.health = 500;
      stands = Math.abs(v.speed) < 1 ? stands + 1 : 0; since++;
      if (since > 30 && (stands > 15 || (back && since > 75))) { back = !back; since = 0; }
      g.input(0, { seq: g.s.time + 1, moveX: k < 60 ? 0 : back ? -1 : 1, moveY: back ? -1 : 1, yaw, pitch: 0, weaponSlot: 0, buttons: 0 });
      g.tick();
      // Since 1 January the cars of the queue give way. So it is measured from where the car is now, or from where the truck met it: wreck 3, 4.71, is shoved aside, and he is past it without
      // ever going back. Seven metres of way are twice what it took while the wreck stood. The limits are the same.
      const now = g.world.lot!.bodies.get(OWN + w)!.state, [X0, , Z0] = v.position;
      if (!met && Math.hypot(now.x - x, now.z - z) > 0.05) met = [X0, Z0];
      far = Math.max(far, Math.hypot(X0 - now.x, Z0 - now.z), met ? Math.hypot(X0 - met[0], Z0 - met[1]) : 0);
      // From here on nothing of the one can touch anything of the other, however they stand.
      if (far < 7) free = k + 1;
    }
    assert.ok(free <= 6 * 30, `wreck ${w}, ${turn}: still beside it after ${(free / 30).toFixed(1)} s`);
    assert.ok(far >= 12, `wreck ${w}, ${turn}: it got ${far.toFixed(2)} m away from it in 10 s`);
  });
test('from the bridge the marker leads a truck down to the others, and not into the rail', () => {
  for (const id of ['strip', 'gate']) {
    // Past the wall the first act is over, and whoever is still up there when the people are out is in the third.
    const g = start(id === 'gate' ? 2 : 1, id === 'gate' ? 'gate' : undefined), v = g.runtime.vehicle('truck')!, me = g.s.players[0], at = deck(0, -20);
    g.runtime.act({ director: false });
    if (me.vehicle !== v.id) { me.vehicle = v.id; me.stance = 'driving'; v.occupants = [0]; }
    v.position = [at[0], g.world.groundHeight(at[0], at[2], -24), at[2]]; me.position = [...v.position]; v.yaw = Math.PI - 0.67; v.speed = 0;
    hold(g, 0.5);
    assert.equal(act(g), id);
    const from = v.health, below = () => v.position[1] < -28.8 && v.position[0] < 2500;
    let took = 0;
    follow(g, 40, () => { took++; return below(); });
    assert.ok(below(), `${id}: after ${(took / 30).toFixed(0)} s it is at ${v.position.map((n) => n.toFixed(0)).join()}`);
    assert.ok(v.health > from - 100, `${from} before, ${v.health} after`);
  }
});
test('a truck with its nose against the stair gets away from it and up the ramp', () => {
  const g = start(1, 'out'), v = g.runtime.vehicle('truck')!, p = g.s.players[0];
  g.runtime.act({ director: false });
  hold(g, 0.5);
  p.vehicle = v.id; p.stance = 'driving'; v.occupants = [0];
  // As the lab found it: beside the stair, looking west, and the way is east.
  v.position = [2634.2, -32.1, -420.1]; p.position = [...v.position]; v.yaw = 1.09; v.speed = 0;
  let took = 0;
  follow(g, 60, () => { took++; v.health = 500; return v.position[0] > 2700; });
  assert.ok(v.position[0] > 2700, `after ${(took / 30).toFixed(0)} s it is at ${v.position.map((n) => n.toFixed(0)).join()}`);
});
test('one man with a spear does not cost the whole truck', () => {
  const g = start(1, 'strip'), v = g.runtime.vehicle('truck')!;
  g.runtime.act({ director: false });
  g.s.players[0].vehicle = v.id; g.s.players[0].stance = 'driving'; v.occupants = [0];
  hold(g, 1.2);
  const from = (v.health = 500);
  // As the engine does it when he stands in front of the hood: a hundred, four times in less than a second.
  for (let i = 0; i < 4; i++) { v.health = Math.max(0, v.health - 100); hold(g, 0.2); }
  assert.ok(v.health >= from - 280 && v.health < from, String(v.health));
});
test('on foot, the marker leads through the toll and not to it', () => {
  const g = start(1), p = g.s.players[0];
  g.runtime.act({ director: false });
  stand(g, deck(0, 6));
  hold(g, 0.3);
  const to = g.s.objective!.target!, along = 0.619 * (to[0] - 2575.7) - 0.786 * (to[2] + 424);
  assert.ok(along < -18, `it lies ${along.toFixed(0)} m from the beam`);
  follow(g, 40, () => act(g) !== 'line');
  assert.notEqual(act(g), 'line', p.position.join());
});
test('on every landing of the stair the marker leads up, and nobody is sent to and fro below it', () => {
  const g = start(1, 'out'), p = g.s.players[0], to = () => g.s.objective!.target!;
  g.runtime.act({ director: false });
  // The top landing, where the lab found somebody who was sent down again.
  for (const at of [[2637.4, TOP, -420.7], [2636.7, -25.4, -421.8], [2633.8, -20, -421.5]] as Vec3[]) {
    p.position = [...at]; p.velocity = [0, 0, 0];
    hold(g, 0.1);
    assert.ok(to()[1] > TOP - 1 && to()[0] < LIP, `at ${at.join()} it leads to ${to().join()}`);
  }
  let turns = 0, last = 0;
  for (let i = 0; i < 12; i++) {
    stand(g, [i % 2 ? 2661 : 2676, -32.1, -400]);
    hold(g, 0.2);
    const way = Math.sign(to()[0] - p.position[0]);
    if (last && way !== last) turns++;
    last = way;
  }
  assert.ok(turns <= 1, `it turned round ${turns} times`);
});
test('whoever ends up on foot under the new bridge walks up the workmen’s stair', () => {
  const g = start(4, 'out'), c = g.runtime;
  c.act({ director: false });
  stand(g, [2612, -32, -418]);
  g.s.players.forEach((p) => { p.position[1] = g.world.groundHeight(p.position[0], p.position[2], -31); });
  hold(g, 0.5);
  assert.ok(g.s.objective!.target![0] > 2630 && g.s.objective!.target![0] < 2640, 'the marker shows them the stair');
  follow(g, 60, () => g.s.players[0].position[1] > TOP - 0.3);
  assert.ok(g.s.players[0].position[1] > TOP - 0.3, g.s.players[0].position.join());
  follow(g, 40, () => c.big !== '');
  assert.notEqual(c.big, '', 'and the moment begins for them');
});
test('a car that stops for somebody on foot does not call down whoever is on the stair or at its top', () => {
  // Until 25 December the marker went to its door whenever it stood within 45 m on the map, thirteen metres below them.
  const g = start(4, 'out'), c = g.runtime, two = c.vehicle('two')!;
  c.act({ director: false });
  stand(g, [2612, -32, -418]);
  hold(g, 0.5);
  /** The car stands there, and the first of them is here, the others below at the foot of the stair. */
  const shows = (at: Vec3) => {
    two.position = [2622, -32.1, -411]; two.speed = 0; two.occupants = []; two.health = 500; delete two.route;
    g.s.counters['ride/two'] = g.s.time; delete g.s.counters['rode/two']; delete g.s.counters['way/door'];
    g.s.players.forEach((p, i) => { p.vehicle = null; p.velocity = [0, 0, 0]; p.position = i ? [2640 + i, g.world.groundHeight(2640 + i, -419, -31), -419] : [...at]; });
    g.s.counters['way/who'] = 0;
    hold(g, 0.1);
    return g.s.objective!.target!;
  };
  const down = shows([2612, g.world.groundHeight(2612, -416, -31), -416]);
  assert.ok(Math.hypot(down[0] - 2622, down[2] + 411) < 8, `on the road it shows the car: ${down}`);
  for (const [x, y, z] of [[2632, -29.5, -422.6], [2634, -23.7, -422.6], [2637, TOP, -421.5], [2636, TOP, -424], [2630, TOP, -426]]) {
    const at: Vec3 = [x, g.world.groundHeight(x, z, y + 0.7), z], to = shows(at);
    assert.ok(to[1] > -20, `at ${at.map((q) => q.toFixed(1))} it shows ${to.map((q) => q.toFixed(1))}`);
  }
});
test('in the motel act the marker leads on from everywhere under the broken bridge, and never back', () => {
  for (const at of [[2610, -32, -417], [2606, -32, -410], [2627, -32, -421], [2600, -31.9, -424], [2618, -32, -430]] as Vec3[]) for (const players of [1, 2]) {
    const g = start(players, 'motel'), c = g.runtime;
    stand(g, at);
    hold(g, 0.5);
    let back = 0, was = Infinity;
    follow(g, 60, () => g.s.players.every((p) => p.position[0] > 2690), () => { const x = g.s.objective?.target?.[0] ?? was; if (x < was - 20 && was !== Infinity) back++; was = x; quietly(g); });
    assert.ok(g.s.players.some((p) => p.position[0] > 2690), `${at} with ${players}: ${c.id} ${g.s.players.map((p) => p.position.map(Math.round))}`);
    assert.ok(back <= 1, `${at}: sent back ${back} times`);
  }
});
test('in the motel act the marker that has changed at the foot of the ramp stays changed, whoever steps up it again or walks along its edge', () => {
  // Down the ramp a step and up it a step, where it changes; and over its edge and back, beside the place where one gets off.
  const places: [string, Vec3, Vec3][] = [
    ...[69, 70.5, 71.5].map((d): [string, Vec3, Vec3] => [`ramp ${d}`, rampAt(d), rampAt(d + 1.6)]),
    ...[60, 66, 70].flatMap((d) => [-1, 1].map((side): [string, Vec3, Vec3] => [`edge ${d}, ${side}`, rampAt(d, side * 4.6), rampAt(d, side * 5.6)])),
    ...[2677, 2679, 2681].map((x): [string, Vec3, Vec3] => [`beside ${x}`, [x, -31.2, -432.6], [x, -31.2, -433.4]]),
  ];
  for (const [name, here, there] of places) {
    const g = start(1, 'motel'), p = g.s.players[0], seen: number[] = [];
    for (let i = 0; i < 16; i++) {
      const at = i % 2 ? there : here;
      p.position = [at[0], at[1] + 0.05, at[2]]; p.velocity = [0, 0, 0];
      hold(g, 0.2);
      const now = Math.round(g.s.objective!.target![0]);
      if (now !== seen.at(-1)) seen.push(now);
    }
    assert.ok(seen.length <= 2 && seen.every((x, k) => !k || x > seen[k - 1]), `${name}: ${seen.join(' ')}`);
  }
});
test('nobody counts as gone between the gate and the ramp, or on the stair, and no act begins there too early', () => {
  for (const at of [[2600, -32, -411], [2640, -32, -412], [2637, -32, -423], [2632, -26, -422], [2670, -32, -405]] as Vec3[]) {
    const g = start(1, 'out'), p = g.s.players[0];
    stand(g, at);
    for (let i = 0; i < 40; i++) { hold(g, 0.5); if (Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) > 3) stand(g, at); quietly(g); assert.equal(g.s.acts.outside[p.id], undefined, at.join()); }
    assert.equal(act(g), 'out');
  }
  const g = start(1, 'stall');
  stand(g, [2612, -32, -411]);
  hold(g, 3);
  assert.equal(act(g), 'stall', 'walking ahead of the car');
});
test('whoever has nothing left to shoot with is called to a crate at one of the cars, once, and not while a box lies there', () => {
  for (const box of [false, true]) {
    const g = start(1, 'out'), c = g.runtime, p = g.s.players[0], at: Vec3 = [2600, -32, -404];
    c.act({ director: false });
    hold(g, 1);
    g.s.pickups.length = 0;
    const car = c.vehicle('one')!;
    car.position = [2606, -32, -411];
    if (box) c.act({ reward: 'ammo', at: [2607, -32, -398] });
    stand(g, at);
    let put = 0;
    for (let t = 0; t < 30; t++) {
      const had = g.s.pickups.length;
      p.ammo = p.reserve = 0;
      hold(g, 0.5, 0, () => { p.ammo = p.reserve = 0; return false; });
      stand(g, at);
      put += Math.max(0, g.s.pickups.filter((q) => q.reward === 'ammo').length - had);
    }
    assert.equal(put, box ? 0 : 1, `box ${box}`);
    if (box) continue;
    const crate = g.s.pickups.find((q) => q.reward === 'ammo')!.position;
    stand(g, [crate[0], crate[1], crate[2] + 1]);
    hold(g, 0.5);
    assert.ok(p.reserve > 0, 'and it can be taken');
  }
});
test('beside the ramp, at its rail, the marker leads round the foot of it', () => {
  for (const at of [[2708, -32, -422.5], [2697, -32, -422], [2716, -32, -434]] as Vec3[]) {
    const g = start(1, 'out'), c = g.runtime, p = g.s.players[0];
    c.act({ director: false });
    hold(g, 1);
    c.counters['ramp/foot'] = g.s.time;
    stand(g, at);
    follow(g, 45, () => p.position[1] > -30 && Math.abs(p.position[2] - Z) < 5, () => quietly(g));
    assert.ok(p.position[1] > -30 && Math.abs(p.position[2] - Z) < 5, `${at}: ${p.position.map(Math.round)}, ${g.s.objective?.target?.map(Math.round)}`);
  }
});
test('a crate for everybody whose gun is empty, not one for all four', () => {
  const g = start(4, 'out'), c = g.runtime, dry = () => { for (const p of g.s.players.slice(1)) p.ammo = p.reserve = 0; return false; };
  c.act({ director: false });
  hold(g, 1);
  g.s.pickups.length = 0;
  c.vehicle('one')!.position = [2606, -32, -411];
  let most = 0;
  for (let t = 0; t < 24; t++) { stand(g, [2590, -32, -396]); dry(); hold(g, 0.5, 0, dry); most = Math.max(most, g.s.pickups.filter((q) => q.reward === 'ammo').length); }
  assert.equal(most, 3);
});
test('a shot below the bridge does not empty it: three of the column come down, and one more for each player', () => {
  for (const players of [1, 4]) {
    const g = start(players, 'out'), a = g.s.army, v = a.view;
    g.runtime.act({ director: false });
    hold(g, 1);
    stand(g, [2600, -32, -426]);
    for (const i of men(g, 'column')) v.pose[i] = 0;
    let most = 0;
    hold(g, 20, 0, () => {
      quietly(g);
      if (g.s.time % 10 === 1) most = Math.max(most, men(g, 'column').filter((i) => !v.pose[i] && g.s.players.every((p) => Math.hypot(v.x[i] - p.position[0], v.y[i] - p.position[1], v.z[i] - p.position[2]) > 8)).length);
      return false;
    });
    assert.ok(most <= 3 + players, `${players}: ${most} at once`);
    assert.ok(men(g, 'column').filter((i) => v.pose[i] === 3).length > 30, 'the others stand to be counted');
  }
});
test('one or two at the foot of the ramp, or of the stair: the men from the houses are called away before it begins, and those at the ramp are not', () => {
  const left = (players: number) => {
    const g = start(players, 'out'), c = g.runtime, a = g.s.army;
    hold(g, 6);
    for (const [group, x, z] of [['out/street', 2722, -404], ['out/street', 2726, -400], ['works', 2748, -404], ['cornermen', 2752, -412]] as const) c.act({ spawn: { unit: 'levy', at: [x, -32, z], group, yaw: 0 } });
    const spare = () => g.s.players.reduce((n, p) => n + p.reserve, 0), before = spare();
    stand(g, [2734, -32.1, -420]);
    hold(g, 1);
    const near = (group: string) => men(g, group).filter((i) => !a.view.pose[i] && Math.hypot(a.view.x[i] - 2734, a.view.z[i] + 420) < 45);
    // Not one look at the end: a noise may wake somebody at any moment, and he needs a moment to turn. The longest that one of them stays, over the whole time.
    const since = new Map<number, number>();
    let stays = 0;
    for (let t = 0; t < 12; t += 0.1) {
      hold(g, 0.1);
      const now = new Set([...near('out/street'), ...near('works')].map((i) => a.view.id[i]));
      for (const id of since.keys()) if (!now.has(id)) since.delete(id);
      for (const id of now) { since.set(id, (since.get(id) ?? 0) + 0.1); stays = Math.max(stays, since.get(id)!); }
    }
    return [stays, near('cornermen').length, g.s.pickups.filter((q) => q.reward === 'ammo' && Math.hypot(q.position[0] - 2734, q.position[2] + 420) < 8).length, spare() - before];
  };
  const u = start(1, 'out'), up = u.s.players[0];
  hold(u, 6);
  for (const [x, group] of [[2650, 'column'], [2654, 'column'], [2652, 'cornermen']] as const) u.runtime.act({ spawn: { unit: 'levy', at: [x, -32, -430], group, yaw: 0 } });
  stand(u, landing);
  up.reserve = 0;
  up.health = 40;
  hold(u, 1);
  assert.ok(up.reserve > 0 && up.health === 100, `the workmen's things on the landing: ${up.reserve}, ${up.health}`);
  hold(u, 14);
  const squad = men(u, 'column'), at = u.s.army.view;
  assert.equal(squad.filter((i) => at.y[i] < -29.5 && !at.pose[i] && Math.hypot(at.x[i] - 2637, at.z[i] + 423) < 30).length, 0, 'the squad on the road goes');
  assert.ok(squad.filter((i) => at.y[i] > -29.5 && at.pose[i] === 3).length > 40, 'and those on the bridge stay');
  assert.equal(men(u, 'cornermen').filter((i) => at.x[i] < 2700 && !at.pose[i]).length, 0, 'whoever followed from the corner goes as well');
  const h = start(2, 'out'), a = h.s.army;
  hold(h, 6);
  for (const x of [2650, 2654]) h.runtime.act({ spawn: { unit: 'levy', at: [x, -32, -406], group: 'toll', yaw: 0 } });
  stand(h, [2637, -32, -420]);
  hold(h, 10);
  assert.ok(h.runtime.counters['ramp/called'] !== undefined && !h.s.director.enabled, 'and at the stair as well');
  assert.equal(men(h, 'toll').filter((i) => !a.view.pose[i] && Math.hypot(a.view.x[i] - 2637, a.view.z[i] + 420) < 45).length, 0);
  const [one, two, three] = [left(1), left(2), left(3)];
  assert.ok(one[0] < 1 && two[0] < 1, `they run: ${one[0]} s, ${two[0]} s`);
  assert.ok(one[1] > 0 && three[0] > 5, `${one} | ${two} | ${three}`);
  // Nobody shoots here. With an army's supplies he has fewer rounds on him, so he picks the box up as he comes by: it lies there, or he has what was in it.
  assert.ok(one[2] > 0 || one[3] > 0, `something to shoot with: ${one[2]} lying there, ${one[3]} rounds more on him`);
});
test('when their road is gone, whoever is still after them lets go of them', () => {
  const g = start(1, 'motel'), c = g.runtime, p = g.s.players[0];
  c.act({ spawn: { unit: 'levy', at: [2690, -32.1, -404], count: 8, group: 'after' } });
  stand(g, [2690, -32.1, -424]);
  const { hp, view: v, groups, group } = g.s.army, theirs = () => [...Array(v.count).keys()].filter((i) => groups[group[i]] === 'after' && hp[i] > 0);
  assert.equal(theirs().length, 8);
  // Nobody lifts a finger against them. Without the helper, which would heal him every tick.
  p.health = 80;
  let hurt = 0;
  for (let i = 0; i < 25 * 30; i++) {
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 });
    hurt += g.tick().events.filter((e) => e.type === 'playerHurt').length;
  }
  assert.equal(hurt, 0);
  const far = theirs().map((i) => Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]));
  assert.ok(far.length <= 4 && far.every((d) => d > 12), far.map((d) => d.toFixed(0)).join());
});
test('nobody from the shield wall crouches at the motel', () => {
  const g = start(1, 'out');
  g.runtime.act({ director: false });
  g.runtime.act({ spawn: { unit: 'manAtArms', at: [2758, -31.7, -468], count: 6, group: 'wallRight', pose: 'flee' } });
  const { hp, view: v } = g.s.army, there = () => { let n = 0; for (let i = 0; i < v.count; i++) if (hp[i] > 0 && g.s.army.groups[g.s.army.group[i]] === 'wallRight' && Math.hypot(v.x[i] - 2758, v.z[i] + 468) < 20) n++; return n; };
  assert.equal(there(), 6);
  hold(g, 3);
  assert.equal(there(), 0);
});
test('from the broken edge to the motel, and the mission ends', () => {
  const g = start(1, 'out'), c = g.runtime;
  hold(g, 1);
  drive(g);
  const events = follow(g, 200, () => !g.s.objective);
  assert.equal(heard(events, 'complete'), 1, `still in ${act(g)}`);
  assert.equal(heard(events, 'film/tray'), 1);
  assert.ok(c.used('bar') || c.counters.freed !== undefined, 'the people were let out');
});

// ---- Life in the places we have: ten small things, see life.ts. They run without a player, and each way of meeting one ends.
/** One player at a place in the right act. What is loud at the start of an act is over by then. */
function visit(s: (typeof scenes)[Id], at: Vec3, seconds = 0.1, seed = 5, from: Vec3 = [2690, -32.1, -404]) {
  // `start(1, 'strip')` stands in the dining room, and there that act is over.
  const g = start(1, undefined, seed);
  if (s.acts[0] !== 'line') g.runtime.act({ goto: s.acts[0] });
  // Nobody appears in plain view, so he comes from far away. The gate falls at the start of `out`, and that is loud.
  if (s.acts[0] === 'out') { stand(g, from); hold(g, 8); }
  if (s.acts[0] === 'strip') { stand(g, [2500, -31, -409]); hold(g, 3); }
  stand(g, at); hold(g, seconds);
  return g;
}
const place = (s: (typeof scenes)[Id], far: number): Vec3 => [s.tool[0], s.tool[1], s.tool[2] - far];
const told = (g: Game, id: Id, what: string) => g.s.counters[`life/${id}/${what}`] !== undefined;
/** His people: the index of each, and whether he is alive. */
const people = (g: Game, id: Id) => { const a = g.s.army; return [...Array(a.view.count).keys()].filter((i) => a.hp[i] > 0 && (a.groups[a.group[i]] ?? '').startsWith('life/' + id)); };
const list = Object.values(scenes);
const FLEES = poses.indexOf('flee');
const shoot = (g: Game) => { for (let i = 0; i < 12; i++) hold(g, 0.1, i % 2 ? 0 : Button.fire); };

test('life: it goes on without anybody, and starts again', () => {
  const g = start(1), v = g.s.army.view, did = new Map<Id, Set<number>>(), first = new Map(list.map((s) => [s.id, people(g, s.id).length]));
  stand(g, [2737, -27.7, -630]);
  const events: SimEvent[] = [];
  for (const id of ['line', 'strip', 'out'] as const) {
    if (id !== 'line') g.runtime.act({ goto: id });
    for (let i = 0; i < 62 * 5; i++) {
      stand(g, id === 'line' ? deck(0, 75, -25.9) : id === 'strip' ? [2420, -29.6, -400] : [2672, -32, -404]);
      events.push(...hold(g, 0.2));
      if (act(g) !== id) g.runtime.act({ goto: id });
      for (const s of list) if (s.acts.includes(id)) for (const k of people(g, s.id)) did.set(s.id, (did.get(s.id) ?? new Set()).add(v.anim[k]));
    }
  }
  for (const s of list) {
    if (!s.men.length) continue;
    assert.equal(first.get(s.id), s.men.length, s.id + ': everybody is there');
    assert.ok((did.get(s.id)?.size ?? 0) >= 3, `${s.id}: they did only ${did.get(s.id)?.size} different things`);
    assert.ok(!told(g, s.id, 'spoiled') && !told(g, s.id, 'used'), s.id + ' ended by itself');
  }
  assert.ok(heard(events, 'life/kettle/whistles') >= 1, 'the kettle boils');
  // Hers and the one on the roof are drawn from the tick alone.
  const doors = new Set(Array.from({ length: 60 }, (_, i) => towelsAt(i).door));
  assert.equal(doors.size, 4);
});
for (const s of list) test(`life: ${s.id}, passed by, used and spoiled`, () => {
  // Somebody stands there and watches for more than one look up. Nothing is lost by it.
  const near = place(s, s.id === 'receipt' ? 1.8 : 3), g = visit(s, near, 0.1), before = people(g, s.id).length;
  for (let i = 0; i < 100; i++) { stand(g, near); hold(g, 0.2); }
  assert.ok(!told(g, s.id, 'spoiled'), 'watching ended it');
  assert.equal(people(g, s.id).length, before);

  // The hand on it.
  const u = visit(s, place(s, 0.9)), events: SimEvent[] = [];
  for (let i = 0; i < 20 && !told(u, s.id, 'used'); i++) events.push(...hold(u, 0.2, Button.use));
  assert.ok(told(u, s.id, 'used'), 'cannot be used');
  assert.equal(heard(events, `life/${s.id}/used`), 1);
  if (s.after !== undefined) { hold(u, s.after + 1); const men = people(u, s.id).filter((i) => s.id !== 'window' || u.s.army.groups[u.s.army.group[i]] === 'life/window'); assert.ok(men.every((i) => u.s.army.view.pose[i] === FLEES), 'they are still there'); }

  // A shot beside it.
  const q = visit(s, place(s, s.id === 'kettle' || s.id === 'wedding' ? 2.5 : 5)); shoot(q);
  if (s.id === 'roof') assert.ok(q.s.counters['life/roof/ducks'] !== undefined, 'he does not duck');
  else {
    assert.ok(told(q, s.id, 'spoiled'), 'a shot changes nothing');
    hold(q, 8);
    assert.ok(people(q, s.id).every((i) => (s.then === 'join' ? !q.s.army.view.pose[i] : q.s.army.view.pose[i] === FLEES)), `somebody neither ${s.then}s nor left`);
    assert.equal(q.s.props.find((p) => p.id === 'life/' + s.id)!.active, false);
  }
});
test('life: a receipt keeps the men at the scale quiet, until a shot falls', () => {
  const g = visit(scenes.receipt, place(scenes.receipt, 0.9));
  hold(g, 3, Button.use);
  const a = g.s.army, there = () => [...Array(a.view.count).keys()].filter((i) => a.groups[a.group[i]] === 'clerk');
  // They may come after it is used, and have to know about it all the same.
  for (let i = 0; i < 60 && !there().length; i++) { stand(g, [2500, -31, -409]); hold(g, 0.2); }
  const clerk = there();
  assert.ok(clerk.length >= 4);
  stand(g, [2394.5, -28.6, -374]); hold(g, 6);
  assert.ok(clerk.every((i) => a.view.pose[i]), 'somebody has stood up although it is paid');
  shoot(g); hold(g, 6);
  assert.ok(clerk.some((i) => !a.view.pose[i]), 'a shot does not wake them');
});
test('life: the light on the roof sends the patrol away, and the keys call the others to the car', () => {
  // With a place to look for, instead of a fixed one, the patrol was missing in the first three of these: it appears unseen, and that place is seen from far.
  for (const seed of [4, 7, 10, 5]) {
    const g = visit(scenes.roof, place(scenes.roof, 0.9), 0.1, seed), a = g.s.army, drive = () => [...Array(a.view.count).keys()].filter((i) => a.hp[i] > 0 && a.groups[a.group[i]] === 'drive');
    assert.ok(drive().length > 0, `seed ${seed}: there is no patrol on the drive`);
    hold(g, 3.5, Button.use);
    assert.ok(drive().every((i) => a.view.pose[i] === FLEES), `seed ${seed}: they still walk about`);
  }
  // Out of a quiet camp. Whoever has been woken by the gate is after him already, and does not go to look at a car.
  for (const seed of [5, 1, 2, 3]) {
    const k = visit(scenes.window, place(scenes.window, 0.9), 0.1, seed, [2585, -31.7, -411]), events = hold(k, 2, Button.use);
    assert.ok(events.some((e) => e.type === 'heard' && e.goes), `seed ${seed}: nobody goes to look at the car`);
  }
});
test('life: what goes on is the same after a restore', () => {
  const g = visit(scenes.drill, place(scenes.drill, 20), 4), save: Checkpoint = g.save();
  const men = () => people(g, 'drill').map((i) => [g.s.army.view.anim[i], g.s.army.view.x[i].toFixed(3), g.s.army.view.z[i].toFixed(3)]);
  hold(g, 9);
  const once = men();
  g.restore(save); hold(g, 9);
  assert.equal(once.length, 5);
  assert.deepEqual(men(), once);
});
test('the three horses at the picket stand on the road, clear of everything and of each other, with their heads at the rail', () => {
  const w = start().world, rail = placeOf(things.find((t) => t.id === 'picket')!);
  for (const { position: [x, y, z], yaw } of tied) {
    assert.ok(Math.abs(w.groundHeight(x, z, y + 0.9) - y) < 0.05, 'in the air or in the ground');
    // Since 31 December the horse itself is solid. Without it nothing else may stand where it stands: not the rail, not the next horse.
    const own = w.boxes.findIndex((b) => b.b === SET_ID && Math.hypot(b.panel.center[0] - x, b.panel.center[2] - z) < 0.05), hp = w.hp[own];
    assert.ok(own >= 0 && w.blocked(x, y, z, 0.35, 1.6), 'one walks through it');
    w.hp[own] = 0;
    // Head to tail 2.54 m, as in src/shared/vehicle.ts.
    // The muzzle may hang over the trough and the hay, half a metre high and solid since 31 December. No leg may stand in them.
    for (const k of [-1, -0.5, 0, 0.5, 1]) { const over = k < -0.5 ? 0.6 : 0; assert.ok(!w.blocked(x + k * Math.sin(yaw), y + over, z + k * Math.cos(yaw), 0.35, 1.6 - over), 'inside something'); }
    w.hp[own] = hp;
    const ahead = -Math.sin(yaw) * (rail[0] - x) - Math.cos(yaw) * (rail[2] - z);
    assert.ok(ahead > 1.27 && ahead < 2.2, `the rail is ${ahead.toFixed(2)} m in front of it`);
  }
  for (const a of tied) for (const b of tied) if (a !== b) assert.ok(Math.hypot(a.position[0] - b.position[0], a.position[2] - b.position[2]) > 1);
});
test('both ladders at the motel carry somebody up and down again', () => {
  const g = start(1, 'motel'), p = g.s.players[0];
  for (const l of ladders) for (const down of [false, true]) {
    const from: Vec3 = down ? [l.foot[0] - 1.6, -28.1, l.foot[2] + 1.6] : [l.foot[0] + 0.9, l.foot[1], l.foot[2] - 0.9];
    stand(g, [from[0], from[1] - 0.8, from[2]]);
    const yaw = Math.atan2(0.7, -0.7) + (down ? Math.PI : 0);
    let there = false;
    for (let i = 0; i < 200 && !there; i++) {
      p.health = 100; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw, pitch: 0, weaponSlot: 0, buttons: down && i % 12 === 0 ? Button.jump : 0 }); g.tick();
      there = down ? p.position[1] < -31.5 : p.position[1] > -28.3 && Math.hypot(p.position[0] - l.foot[0], p.position[2] - l.foot[2]) > 0.8;
    }
    assert.ok(there, `${l.id}, ${down ? 'down' : 'up'}: he stands at ${p.position.map((n) => n.toFixed(1))}`);
  }
});
test('a car of the convoy does not push somebody who runs in front of it', () => {
  const g = start(1, 'motel'), v = g.runtime.vehicle('one')!, p = g.s.players[0];
  stand(g, [2690, -32.1, -411]); hold(g, 5);
  // On the straight east of the bridge, where the lab's runner was.
  v.position = [2600, -31.9, -411]; v.yaw = -Math.PI / 2; v.speed = 8; g.s.counters['leg/one'] = 7;
  stand(g, [2606, -32, -411]);
  const moved = v.position[0];
  let inside = 0;
  for (let i = 0; i < 30 * 14; i++) {
    // Straight ahead of it, along the road. After eight seconds he is out of breath and stands there.
    p.health = 100; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: i > 240 ? 0 : 1, yaw: -Math.PI / 2, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick();
    if (p.vehicle === null && p.stance !== 'mantle' && g.world.blocked(p.position[0], p.position[1] + 0.05, p.position[2], 0.12, 0.8)) inside++;
  }
  assert.ok(v.position[0] - moved > 15, `it drives: ${(v.position[0] - moved).toFixed(1)} m`);
  assert.ok(inside < 6, `${inside} ticks inside it`);
});

test('the marker goes by whoever is furthest along, whichever place in the list they have', () => {
  for (const first of [0, 1]) {
    const g = start(2, 'out'), c = g.runtime;
    drive(g);
    const v = c.vehicle('truck')!, back = g.s.players[1 - first];
    v.occupants = [first]; back.vehicle = null; back.stance = 'stand'; back.position = [2325, g.world.groundHeight(2325, -425, -27), -425];
    v.speed = 0;
    hold(g, 1);
    assert.ok(g.s.objective!.target![1] > -21 && Math.abs(g.s.objective!.target![2] - Z) < 5, 'it leads the truck off the ramp: ' + g.s.objective!.target);
    // Two who are about as far do not pull it to and fro.
    const who = c.counters['way/who'];
    back.position = [...rampAt(36)];
    hold(g, 0.5);
    assert.equal(c.counters['way/who'], who);
  }
});

test('in the motel act everybody whose road is gone goes home, also those whom fear would have kept on their knees', () => {
  const g = start(1, 'motel'), c = g.runtime;
  stand(g, [2640, -32.1, -409]);
  hold(g, 0.5);
  // These are the men already left on this stretch of road. New arrivals enter beyond it.
  for (let i = 0; i < 6; i++) c.act({ spawn: { unit: i % 3 ? 'levy' : 'cavalry', at: [2656 + i * 2, -32.1, -412 + (i % 2) * 4], count: 3, group: 'left behind', yaw: 0, stays: true } });
  const v = g.s.army.view, code = g.s.army.groups.indexOf('left behind'), near = () => Array.from(v.id.subarray(0, v.count), (_, i) => i).filter((i) => g.s.army.group[i] === code && g.s.army.hp[i] > 0 && Math.hypot(v.x[i] - g.s.players[0].position[0], v.z[i] - g.s.players[0].position[2]) < 40).length;
  hold(g, 0.1);
  assert.ok(near() >= 12, 'nobody is there to begin with: ' + near());
  hold(g, 22);
  assert.equal(near(), 0);
});

test('no rider follows anybody up the stair', () => {
  const g = start(1, 'out'), c = g.runtime, top: Vec3 = [LIP + 9, TOP - 3.4, Z + 5.4];
  c.act({ spawn: { unit: 'cavalry', at: [2646, -32.1, -421], count: 4, group: 'horse', yaw: Math.PI / 2 } });
  const v = g.s.army.view, code = g.s.army.groups.indexOf('horse'), p = g.s.players[0];
  p.position = [...top];
  let high = -99;
  for (let t = 0; t < 20 * 30; t++) {
    if (Math.hypot(p.position[0] - top[0], p.position[2] - top[2]) > 4) p.position = [...top];
    hold(g, 1 / 30);
    for (let i = 0; i < v.count; i++) if (g.s.army.group[i] === code && g.s.army.hp[i] > 0) high = Math.max(high, v.y[i]);
  }
  assert.ok(high < -29.8, 'a horse stands on the stair, at ' + high.toFixed(1));
});

test('two patrols do not walk inside one another behind somebody\'s back, and nobody vanishes before their eyes', () => {
  // Yaw 0 looks north, and there they are.
  for (const [yaw, left] of [[Math.PI, 1], [0, 2]] as const) {
    const g = start(), c = g.runtime, at: Vec3 = [2574, -27, -455];
    stand(g, [2574, -27, -430]);
    for (const group of ['first patrol', 'second patrol']) c.act({ spawn: { unit: 'spearman', at, group, yaw: 0, pose: 'patrol' } });
    const v = g.s.army.view, there = () => Array.from(v.id.subarray(0, v.count), (_, i) => i).filter((i) => g.s.army.hp[i] > 0 && ['first patrol', 'second patrol'].includes(g.s.army.groups[g.s.army.group[i]]));
    assert.equal(there().length, 2);
    for (let t = 0; t < 45; t++) {
      for (const i of there()) { v.x[i] = at[0]; v.z[i] = at[2]; v.y[i] = g.world.groundHeight(at[0], at[2], -25); }
      g.s.players[0].health = 100;
      g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw, pitch: 0, weaponSlot: 0, buttons: 0 });
      g.tick();
    }
    assert.equal(there().length, left);
  }
});

test('nothing in the camp leaves a slot along the rail in which men get stuck in one another', () => {
  const g = start(), free = (side: number, along: number) => { const p = deck(side, along, -25.6), y = g.world.groundHeight(p[0], p[2], -24.6); return y > -27.5 && !g.world.blocked(p[0], y + 0.35, p[2], 0.05, 1.3); };
  for (const way of [-1, 1]) for (let along = 2; along < 19; along += 0.5) {
    // From the middle of the gap outward and inward, as far as it goes.
    let rail = 7.1; while (rail < 9.5 && free(way * rail, along)) rail += 0.1;
    if (rail >= 9.5) continue;
    let inner = rail - 0.2; while (inner > 2.5 && free(way * inner, along)) inner -= 0.1;
    assert.ok(rail - inner > 1.2, `${(rail - inner).toFixed(1)} m between the rail and something at side ${(way * inner).toFixed(1)}, along ${along}`);
  }
});

// This used to set two of them 9.2 m down beside a trestle that still stood. A man is a body in the engine now, and it put them back where they stood.
// So the trestle falls for real, under the truck, and whoever is on it goes with it.
test('nobody who went down with the trestle lies on down there, stunned for ever and inside the next one', () => {
  for (const seed of [1, 2]) {
    const g = start(1, 'out', seed), a = g.s.army, v = a.view, below = new Map<number, number>();
    hold(g, 1);
    const own = a.groups.indexOf('trestle'), men = new Set([...Array(v.count).keys()].filter((i) => a.group[i] === own && a.hp[i] > 0).map((i) => v.id[i]));
    assert.ok(men.size > 20, 'the shield wall stands on it');
    drive(g);
    let fell = 0;
    follow(g, 40, () => fell > 0 && g.s.time - fell > 12 * 30, () => {
      g.s.players[0].health = 100;
      if (!fell && g.runtime.big === 'hangs') fell = g.s.time;
      for (let i = 0; i < v.count; i++) if (men.has(v.id[i]) && a.hp[i] > 0 && v.y[i] < TOP - 6) below.set(v.id[i], (below.get(v.id[i]) ?? 0) + 1);
    });
    assert.ok(fell, 'it falls');
    const left = [...Array(v.count).keys()].filter((i) => men.has(v.id[i]) && a.hp[i] > 0 && v.y[i] < TOP - 6);
    assert.deepEqual(left.map((i) => v.id[i]), [], `seed ${seed}: alive down there twelve seconds later`);
    assert.ok(Math.max(0, ...below.values()) < 10 * 30, `seed ${seed}: one of them lived ${(Math.max(...below.values()) / 30).toFixed(1)} s down there`);
    assert.ok(men.size - [...Array(v.count).keys()].filter((i) => men.has(v.id[i]) && a.hp[i] > 0).length > 15, `seed ${seed}: it took them with it`);
  }
});

// ---- The one who is missing, and the batteries
const men = (g: Game, ...groups: string[]) => { const a = g.s.army; return [...Array(a.view.count).keys()].filter((i) => a.hp[i] > 0 && groups.includes(a.groups[a.group[i]])); };
const awake = (g: Game, ...groups: string[]) => men(g, ...groups).filter((i) => !g.s.army.view.pose[i]).length;
/** Walks there in a straight line. False if something stands in the way. */
function walk(g: Game, to: Vec3, { low = false, run = false, use = 0, each }: { low?: boolean; run?: boolean; use?: number; each?: () => void } = {}) {
  const p = g.s.players[0];
  for (let i = 0; i < 40 * 30; i++) {
    const x = to[0] - p.position[0], z = to[2] - p.position[2];
    if (Math.hypot(x, z) < 0.7) return true;
    p.health = 100;
    g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw: Math.atan2(-x, -z), pitch: 0, weaponSlot: 0, buttons: use | (low ? Button.crouch : 0) | (run ? Button.sprint : 0) });
    g.tick(); each?.();
  }
  return false;
}
const south = (side: number, along: number) => deck(side, along, -26.2);
/** Without the patrol with the lantern: it has its own round, and this is about the others. */
function queue(at: Vec3) {
  const g = start(1, 'ines');
  hold(g, 1);
  for (const i of men(g, 'lanterns')) g.runtime.retire(g.s.army.view.id[i]);
  stand(g, at);
  return g;
}
const until = (g: Game, what: ReturnType<typeof roundAt>) => hold(g, 60, Button.crouch, () => roundAt(g.s.time / 30) !== what && roundAt((g.s.time + 1) / 30) === what);
const HIDDEN = south(-22.3, -153.5), UNLOCKS = south(7.2, -151);
/** Round the ends of the cars. */
const WAY = [south(-14, -153.5), south(-3, -153), south(-3, -155.6), south(3, -155.8), UNLOCKS];
/** Opens her door from where he stands. */
const knock = (g: Game) => hold(g, 4, Button.use | Button.crouch, () => opened(g.runtime));

test('Ines: whoever crosses while the two warm their hands is at her window and nobody has looked up', () => {
  const g = queue(HIDDEN);
  until(g, 'goes');
  for (const to of WAY) assert.ok(walk(g, to, { low: true }), 'a way between the cars');
  const events = knock(g);
  assert.ok(opened(g.runtime), 'she opens');
  assert.equal(awake(g, 'knock', 'trunks', 'seats'), 0);
  assert.equal(g.s.counters['ines/seen'], undefined);
  assert.equal(heard(events, 'car/alarm'), 1);
  // That was the quiet part.
  hold(g, 5);
  assert.equal(awake(g, 'knock', 'trunks', 'seats'), 6);
});
test('Ines: with a receipt one walks up to her upright, and without one, or at a run, one does not', () => {
  const tried = (receipt: boolean, run: boolean) => {
    const g = queue(south(-12, -138));
    if (receipt) g.s.counters['life/receipt/used'] = g.s.time;
    until(g, 'knocks');
    for (const to of WAY) walk(g, to, { run });
    hold(g, 3);
    return awake(g, 'knock') > 0;
  };
  assert.equal(tried(true, false), false, 'he has paid');
  assert.equal(tried(false, false), true, 'who is that');
  assert.equal(tried(true, true), true, 'nobody runs who has paid');
});
test('Ines: a horn that sticks at the other end draws them there', () => {
  const g = queue(south(-27.2, -108)), end = south(-25, -108), far = () => Math.min(...men(g, 'trunks').map((i) => Math.hypot(g.s.army.view.x[i] - end[0], g.s.army.view.z[i] - end[2])));
  // With his back to the car he has no hand on its horn.
  const before = far(), events = hold(g, 4, Button.use | Button.crouch, undefined, g.runtime.prop('horn/stuck')!.position);
  assert.ok(events.some((e) => e.type === 'heard' && e.goes), 'somebody goes to look');
  stand(g, HIDDEN);
  let least = before;
  hold(g, 14, Button.crouch, () => { least = Math.min(least, far()); return false; });
  assert.ok(least < before - 4, `${before} and then ${least}`);
});
for (const how of ['beside her', 'in her car', 'without anybody'] as const)
  test('Ines comes home: ' + how, () => {
    const g = queue(UNLOCKS), c = g.runtime;
    knock(g);
    assert.ok(opened(c));
    const car = c.vehicle('ines')!;
    if (how === 'in her car') {
      // He goes to her door by himself, and gets in there.
      hold(g, 0.2); hold(g, 0.1, Button.use); hold(g, 4, 0, () => g.s.players[0].vehicle !== null);
      assert.equal(g.s.players[0].vehicle, car.id, 'it is open now');
      follow(g, 60, () => act(g) !== 'ines');
      assert.equal(c.counters['ines/afoot'], undefined);
      assert.ok(Math.hypot(car.position[0] - 2388, car.position[2] + 359) < 45, 'and the car is down there with her');
    } else {
      if (how === 'without anybody') stand(g, [2380, -28.1, -366]);
      hold(g, 120, 0, () => { const h = c.person('ines'); if (h && how === 'beside her') stand(g, [h.position[0] - 3, h.position[1], h.position[2]]); return act(g) !== 'ines'; });
    }
    assert.equal(act(g), 'batteries');
    hold(g, 1);
    assert.ok(c.person('ines'), 'she is there to be counted');
  });
test('the batteries: one pulls, both hoods, and with somebody at the second it takes half as long', () => {
  const took = (helps: boolean) => {
    const g = start(1, 'batteries'), c = g.runtime, p = g.s.players[0];
    c.act({ director: false });
    const quiet = () => { for (const i of men(g, 'toll', 'rush', 'thieves', 'grabbers', 'claim')) c.retire(g.s.army.view.id[i]); };
    hold(g, 0.5); quiet();
    assert.ok(c.vehicle('one')!.held !== undefined && c.vehicle('two')!.held !== undefined, 'nothing to start them with');
    if (helps) {
      stand(g, [CART[0], CART[1], CART[2] - 1.3]);
      hold(g, 0.3, Button.use);
      assert.equal(p.dragging, 'cart/pull');
      for (const to of [[2403, -28.7, -360], [2412, -29, -372], [2411, -29, -381.5], [2409, -29, -384]] as Vec3[]) if (!there(c)) walk(g, to, { use: Button.use, each: quiet });
      assert.ok(there(c), 'he has pulled it all the way');
      stand(g, [HOODS.two[0], HOODS.two[1], HOODS.two[2] + 1.4]);
      // He lets go of the shafts before he takes the battery. Since 2b5a178db a held key is spent when its object is gone, and this one had been down since the fence: nothing was done at the hood in 80 s.
      hold(g, 0.3);
    }
    hold(g, 150, helps ? Button.use : 0, () => { quiet(); return ready(c); });
    assert.ok(ready(c), 'and nobody has to');
    for (const id of ['one', 'two']) assert.equal(c.vehicle(id)!.held, undefined);
    hold(g, 0.2);
    assert.equal(act(g), 'fare');
    return c.tick;
  };
  const alone = took(false), two = took(true);
  assert.ok(two < alone * 0.7, `${two} ticks with a hand, ${alone} without`);
});
test('the chain and the winch together are quicker than the chain alone', () => {
  const took = (cranks: boolean) => {
    const g = start(1, 'gate'), c = g.runtime, v = c.vehicle('one')!;
    v.position = [HOOK[0] - 4, -31.3, HOOK[2]]; v.yaw = -Math.PI / 2;
    stand(g, [HOOK[0], HOOK[1], HOOK[2] + 1]);
    hold(g, 0.3); hold(g, 2, Button.use, () => c.counters.towing !== undefined);
    hold(g, 40, 0, () => jammed(c));
    assert.ok(jammed(c) && !open(c), 'stuck');
    const from = c.tick;
    if (cranks) stand(g, [2554.6, -31.4, -409.4]);
    hold(g, 60, cranks ? Button.use : 0, () => open(c));
    assert.ok(open(c));
    return c.tick - from;
  };
  const alone = took(false), two = took(true);
  assert.ok(alone > 300 && two < alone * 0.5, `${two} ticks with somebody at the winch, ${alone} without`);
});

// ---- Be counted
/** In the row, still, guns down. */
const row = (n = 1) => { const g = start(n, 'fare'); stand(g, [SPOT[0] - (n - 1) * 0.55, SPOT[1], SPOT[2]]); return g; };
for (const n of [1, 4]) test(`counted: ${n} in the row stand still, pay, take the receipt, and nobody has drawn a weapon`, () => {
  const g = row(n), c = g.runtime, events = hold(g, 90, 0, () => c.counters['fare/asks'] !== undefined);
  assert.ok(g.s.weaponsLowered, 'guns are down');
  assert.equal(heard(events, 'fare/count'), 4 + n, 'every head once');
  events.push(...hold(g, 3, Button.use, () => c.counters['fare/given'] !== undefined));
  assert.ok(c.used('fare/pay'), 'one pays');
  events.push(...hold(g, 25, 0, () => c.counters['fare/paper'] !== undefined));
  events.push(...hold(g, 3, Button.use));
  assert.ok(paid(c), 'and one takes it');
  events.push(...hold(g, 20, 0, () => act(g) === 'gate'));
  assert.equal(act(g), 'gate');
  assert.ok(!g.s.weaponsLowered && c.alive('fare') > 0 && c.counters['fare/turns'] === undefined, 'they stay beside the cars and leave everybody alone');
  for (const id of ['one', 'two']) assert.equal(c.vehicle(id)!.held, undefined, 'the keys are back');
});
test('counted: he takes the brick out of their hand, so that they can get into a car afterwards', () => {
  const g = row(), c = g.runtime, p = g.s.players[0];
  p.holding = 'brick';
  hold(g, 80, 0, () => c.counters['fare/counted'] !== undefined);
  assert.equal(p.holding, undefined);
});
test('counted: nobody has to do anything, and nobody who only watches is stuck there', () => {
  const g = start(1, 'fare');
  stand(g, [2398, -28.7, -376]);
  hold(g, 155, 0, () => act(g) === 'gate');
  assert.equal(act(g), 'gate');
  assert.ok(paid(g.runtime), 'Rosa has taken it');
});
test('counted: whoever raises a gun has chosen, and the keys come back at once', () => {
  const g = row(), c = g.runtime;
  hold(g, 22);
  assert.ok(g.s.weaponsLowered);
  hold(g, 0.5, Button.fire);
  hold(g, 0.3);
  assert.ok(!g.s.weaponsLowered && c.counters['fare/broken'] !== undefined && !paid(c));
  assert.equal(c.vehicle('one')!.held, undefined);
  hold(g, 14, 0, () => act(g) === 'gate');
  assert.equal(act(g), 'gate');
});
test('counted: whoever still ran about with an axe is sent away and hits nobody whose hands are empty', () => {
  const g = row(), c = g.runtime;
  hold(g, 8);
  assert.ok(g.s.weaponsLowered);
  c.act({ spawn: { unit: 'levy', at: [SPOT[0] + 6, SPOT[1], SPOT[2] + 14], count: 3, group: 'late' } });
  hold(g, 1);
  const a = g.s.army, late = men(g, 'late');
  assert.ok(late.every((i) => !(a.hp[i] > 0) || poses[a.view.pose[i]] === 'flee'), 'they go');
});
test('counted: a receipt keeps the men under the bridge quiet until the chain rattles', () => {
  const quiet = (has: boolean) => {
    const g = start(1, 'gate'), c = g.runtime;
    if (has) c.counters['fare/paid'] = c.tick;
    c.act({ spawn: { unit: 'levy', at: [2562, -31.2, -407], count: 3, group: 'fires', pose: 'guard', wakes: 'seen' } });
    hold(g, 1);
    const v = g.s.army.view, one = men(g, 'fires').find((i) => g.s.army.hp[i] > 0)!;
    assert.ok(one !== undefined, 'somebody sits there');
    stand(g, [v.x[one], v.y[one], v.z[one] - 6]);
    const awake = () => men(g, 'fires', 'gap').filter((i) => g.s.army.hp[i] > 0 && !g.s.army.view.pose[i]).length;
    hold(g, 9);
    return awake();
  };
  assert.equal(quiet(true), 0);
  assert.ok(quiet(false) > 0, 'without it they get up');
});

// ---- It dies in the gate
/** The gate is down, and it has just died. */
function dies(n = 1) {
  const g = start(n, 'stall'), c = g.runtime;
  gateFalls(c);
  hold(g, 70, 0, () => stalled(c));
  assert.ok(stalled(c), 'it has died');
  return g;
}
const quietly = (g: Game) => { for (const i of men(g, 'rush', 'toll')) g.runtime.retire(g.s.army.view.id[i]); };
/** Behind it, wherever it is. */
const behind = (g: Game, k = 0) => { const p = g.s.players[k], at = g.runtime.prop('stall/push')!.position; p.position = [at[0] - 0.9, g.world.groundHeight(at[0] - 0.9, at[2] + k * 0.9, at[1]), at[2] + k * 0.9]; p.velocity = [0, 0, 0]; };
test('counted: he looks into the wagons, finds a boot, and whoever stands in his light spares them that', () => {
  const looks = (inHisLight: boolean) => {
    const g = row(), c = g.runtime;
    hold(g, 80, 0, () => c.counters['fare/counted'] !== undefined);
    if (inHisLight) stand(g, [2414.6, -29.3, -389]);
    hold(g, 40, 0, () => c.counters['fare/looked'] !== undefined);
    assert.ok(c.counters['fare/looked'] !== undefined && g.s.weaponsLowered);
    return c.counters['fare/peeps/2'] !== undefined;
  };
  assert.ok(looks(false), 'one boot, no charge');
  assert.ok(!looks(true), 'blankets');
});
test('they drive ahead to the gate, he backs up to the chain, and nobody has to know how it opens', () => {
  for (const how of ['follows them', 'comes in a car that cannot pull', 'does nothing at all'] as const) {
    const g = start(1, 'gate'), c = g.runtime, one = c.vehicle('one')!, paid = c.vehicle('paid');
    assert.ok(Math.hypot(one.position[0] - HOOK[0], one.position[2] - HOOK[2]) > 100, 'it stands at the burger place');
    if (how === 'comes in a car that cannot pull' && paid) { paid.position = [2528, -31.2, -404]; paid.yaw = -Math.PI / 2; }
    c.vehicle('truck')!.health = 0;
    stand(g, how === 'does nothing at all' ? [2412, -29, -391] : [2522, -31.2, -404]);
    const quiet = () => { quietly(g); return false; };
    hold(g, 9, 0, quiet);
    assert.ok(['walt', 'rosa', 'teo', 'ines'].every((id) => !c.person(id)), 'everybody has a seat, whatever the player does');
    hold(g, 50, 0, () => quiet() || c.prop('hook')!.active);
    assert.ok(c.prop('hook')!.active && Math.hypot(one.position[0] - HOOK[0], one.position[2] - HOOK[2]) < 9, 'Walt’s hitch is at the chain');
    const from = c.tick;
    hold(g, 60, 0, () => quiet() || open(c));
    assert.ok(open(c), 'and nobody had to do anything: ' + how);
    assert.ok(c.tick - from < 30 * 45, `${(c.tick - from) / 30} s`);
  }
});
test('one chain, hooked on once: it holds when the small door comes out, and he goes on pulling', () => {
  const g = start(1, 'gate'), c = g.runtime, v = c.vehicle('one')!;
  v.position = [HOOK[0] - 4, -31.3, HOOK[2]]; v.yaw = -Math.PI / 2;
  stand(g, [HOOK[0], HOOK[1], HOOK[2] + 1]);
  hold(g, 0.3); hold(g, 2, Button.use, () => c.counters.towing !== undefined);
  hold(g, 40, 0, () => jammed(c));
  hold(g, 1);
  assert.ok(c.counters.towing === v.id && !c.prop('hook')!.active, 'it is still on');
  const events = hold(g, 30, 0, () => open(c));
  assert.ok(open(c), 'nobody has to do anything');
  assert.deepEqual([1, 2, 3].map((k) => heard(events, 'gate/leans/' + k)), [1, 1, 1]);
});
test('gas on the car they have to push: a shot of their own into the bottle kills nobody who pushes, and it is a bomb again as soon as it runs', () => {
  const g = dies(4), c = g.runtime, one = c.vehicle('one')!, bottle = () => g.s.tanks.find((t) => t.on === one.id)!;
  for (const side of [-0.35, 0.35]) g.s.tanks.push({ position: [one.position[0] + side, one.position[1] + 1.15, one.position[2]], velocity: [0, 0, 0], on: one.id });
  const fire = () => { const [x, y, z] = bottle().position; bullet(g, 'huntingRifle', [x - 9, y, z], [1, 0, 0], 3); };
  for (let i = 0; i < 90; i++) { quietly(g); for (const k of [0, 1, 2]) behind(g, k); if (i === 60) fire(); g.tick(); }
  assert.deepEqual(g.s.players.slice(0, 3).map((p) => p.health > 0), [true, true, true]);
  assert.equal(g.s.tanks.filter((t) => t.on === one.id).length, 2, 'both are still on it');
  hold(g, 60, 0, () => { quietly(g); return !stalled(c); });
  stand(g, [one.position[0] - 25, one.position[1], one.position[2]]);
  const before = g.s.tanks.length;
  fire();
  assert.equal(g.s.tanks.length, before - 1, 'now it goes up');
});
test('the car dies in the gate: pushed by two it is over sooner than by one, and by one sooner than by those from the cars', () => {
  const took = (hands: number) => {
    const g = dies(2), c = g.runtime, from = c.tick, at = c.vehicle('one')!.position[0];
    if (!hands) stand(g, [2566, -31.2, -404]);
    for (let i = 0; i < 30 * 130 && stalled(c); i++) {
      for (let k = 0; k < hands; k++) behind(g, k);
      if (hands === 1) g.s.players[1].position = [2570, -31.5, -404];
      hold(g, 1 / 30, hands ? Button.use : 0);
      quietly(g);
    }
    assert.ok(!stalled(c), 'it runs again');
    assert.ok(c.vehicle('one')!.position[0] > at + 10, 'and it has moved');
    for (const id of ['one', 'two']) assert.equal(c.vehicle(id)!.held, undefined);
    hold(g, 4, 0, () => act(g) === 'out');
    assert.equal(act(g), 'out');
    return c.tick - from;
  };
  const [none, one, two] = [took(0), took(1), took(2)];
  assert.ok(two < one && one < none * 0.85 && none < 30 * 35, `${two}, ${one}, ${none} ticks`);
});
test('the car dies in the gate: it never takes a minute, and whoever comes back there finds something to shoot with', () => {
  const g = dies(), c = g.runtime, from = c.counters['stall/at'];
  stand(g, [2566, -31.2, -404]);
  for (let i = 0; i < 30 * 60 && stalled(c); i++) { hold(g, 1 / 30); quietly(g); }
  assert.ok(!stalled(c) && c.counters['stall/all'] !== undefined, 'everybody is out and pushes');
  assert.ok(c.tick - from < 30 * 55);
  for (const id of ['stall', 'out'] as const) {
    const h = start(1, id), p = h.s.players[0].position;
    assert.ok(h.s.pickups.some((q) => q.reward === 'ammo' && Math.hypot(q.position[0] - p[0], q.position[2] - p[2]) < 30), id);
  }
});
test('the car dies in the gate: a bumper does it as well', () => {
  const g = dies(), c = g.runtime, v = c.vehicle('truck')!, one = c.vehicle('one')!;
  const two = c.vehicle('two')!; two.position = [2500, -31, -411];
  v.position = [one.position[0] - 6, one.position[1], one.position[2]]; v.yaw = EAST; v.speed = 0; v.health = 500; v.occupants = [g.s.players[0].id];
  g.s.players[0].vehicle = v.id; g.s.players[0].stance = 'driving';
  for (let i = 0; i < 30 * 40 && stalled(c); i++) { g.s.players[0].health = 100; g.input(g.s.players[0].id, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw: EAST, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); quietly(g); }
  assert.ok(!stalled(c) && c.work('stall/push') < 0.1, 'not a hand on it');
});
test('counted and stalled: saved and restored in the middle of it, it goes on the same', () => {
  const play = (id: 'fare' | 'stall', again: boolean) => {
    const g = id === 'fare' ? row() : dies(), c = g.runtime;
    hold(g, id === 'fare' ? 32 : 20);
    const save: Checkpoint = g.save(); if (again) { hold(g, 5); g.restore(save); }
    hold(g, 6);
    return { act: act(g), counters: Object.entries(c.counters).filter(([k]) => /^(fare|stall)\//.test(k)), car: c.vehicle('one')!.position, low: g.s.weaponsLowered, clerk: men(g, 'fare/clerk').map((i) => [g.s.army.view.x[i], g.s.army.view.z[i], g.s.army.view.anim[i]]) };
  };
  for (const id of ['fare', 'stall'] as const) assert.deepEqual(play(id, true), play(id, false));
});
test('at the door: they ask what a burger costs, and open for whoever knows', () => {
  const g = start(1, 'strip'), c = g.runtime;
  stand(g, [2376.6, -28.1, -363]);
  hold(g, 6);
  assert.ok(!freed(c) && c.counters['door/asks'] !== undefined, 'not yet');
  hold(g, 12, 0, () => freed(c));
  assert.ok(freed(c));
});
test('Harold: he sits in the walk-in, comes when somebody knocks, and also when nobody does', () => {
  const took = (knocks: boolean) => {
    const g = start(1, 'strip'), c = g.runtime;
    stand(g, [2376.6, -28.1, -363]);
    hold(g, 25, 0, () => c.counters['harold/asked'] !== undefined);
    assert.ok(freed(c) && act(g) === 'strip' && c.prop('harold/knock')!.active, 'ten, and one is missing');
    hold(g, 1);
    assert.ok(Math.hypot(g.s.objective!.target![0] - WALKIN[0], g.s.objective!.target![2] - WALKIN[2]) < 2, 'the marker is on his door');
    const from = c.tick;
    if (knocks) { stand(g, [WALKIN[0] + 1.1, WALKIN[1], WALKIN[2] - 1]); hold(g, 1.5, Button.use, () => c.counters['harold/knocked'] !== undefined); }
    hold(g, 45, 0, () => act(g) === 'ines');
    assert.equal(act(g), 'ines');
    assert.ok(!c.prop('harold/knock')!.active);
    return c.tick - from;
  };
  const [knocked, waited] = [took(true), took(false)];
  assert.ok(knocked < 30 * 18 && waited < 30 * 32 && knocked < waited - 200, `${knocked}, ${waited} ticks`);
});
test('Harold: from everywhere on the floor of that house there is a way to his door', () => {
  const g = start(1, 'strip'), c = g.runtime;
  stand(g, [2387.6, -28.2, -359.6]);
  follow(g, 60, () => c.counters['harold/knocked'] !== undefined);
  assert.ok(c.counters['harold/knocked'] - c.counters['harold/asked'] < 30 * 14, 'somebody who follows the marker knocks before Rosa does');
});
test('the batteries: whoever came after them loses them in the dark, and nobody comes until the wheels turn', () => {
  const g = start(1, 'batteries'), c = g.runtime, a = g.s.army;
  // One of those who were after them, not far from the cart.
  c.act({ spawn: { unit: 'levy', at: [2420, -29.4, -362], group: 'posse2', yaw: 0 } });
  hold(g, 13);
  assert.equal(men(g, 'posse2').filter((i) => a.view.pose[i] !== FLEES).length, 0, 'he has given up');
  assert.equal(g.s.director.enabled, false);
  assert.equal(c.counters['cart/moves'], undefined);
  stand(g, [CART[0], CART[1], CART[2] - 1.3]);
  hold(g, 0.3, Button.use);
  walk(g, [2403, -28.7, -360], { use: Button.use });
  hold(g, 1.5);
  assert.ok(c.counters['cart/moves'] !== undefined);
  // They come from where nobody looks, and that takes them up to twenty seconds.
  const come = () => men(g, 'claim', 'thieves');
  hold(g, 25, 0, () => come().length >= 3);
  // Alone nobody comes but those one can see: on foot, and not one with a bow.
  assert.ok(come().length >= 3, `now they have heard it: ${come().length}`);
  assert.ok(come().every((i) => UNITS[a.view.unit[i]] !== 'crossbowman'));
  assert.equal(g.s.director.enabled, false);
  const two = start(2, 'batteries');
  hold(two, 0.5);
  stand(two, [CART[0], CART[1], CART[2] - 1.3]);
  hold(two, 0.3, Button.use);
  walk(two, [2403, -28.7, -360], { use: Button.use });
  hold(two, 1.5);
  assert.equal(two.s.director.enabled, true, 'two of them: one can watch the road');
});
test('whoever hangs over the edge alone is shot at and not hit: his hands are full', () => {
  const g = start(1, 'out'), c = g.runtime, p = g.s.players[0], a = g.s.army;
  drive(g);
  let volleys = 0, hits = 0, hung = 0;
  follow(g, 60, () => c.big === 'climb');
  for (const z of [-3, -1.5, 0, 1.5, 3]) c.act({ spawn: { unit: 'crossbowman', at: [PIER_AT + 1.6, TOP, Z + z], group: 'pier', yaw: EAST, pose: 'guard', fixed: true } });
  // He holds on at one place, everybody on the pier is alive, and the picture is held there for five volleys.
  const at: Vec3 = [...p.position];
  for (let t = 0; t < 20 * 30; t++) {
    p.position = [...at]; p.velocity = [0, 0, 0];
    volleys += hold(g, 1 / 30).filter((e) => e.type === 'mission' && e.phase === 'volley/gap').length;
    hung++;
    if (p.health < 96) hits++;
  }
  assert.ok(hung > 90 && men(g, 'pier').length > 1, `he hangs there for ${hung} ticks, ${men(g, 'pier').length} on the pier`);
  assert.ok(volleys >= 1, `${volleys} volleys`);
  assert.equal(hits, 0);
});
test('alone at a hood or at the chain: nobody shoots at him from the dark', () => {
  const bows = [unit.crossbowman, unit.longbowman];
  for (const id of ['batteries', 'gate'] as const) {
    const g = start(1, id), c = g.runtime, a = g.s.army, from: string[] = [], old = new Set<number>();
    hold(g, 1);
    for (let i = 0; i < a.view.count; i++) old.add(a.view.id[i]);
    if (id === 'gate') { stand(g, [HOOK[0], HOOK[1], HOOK[2] + 1]); c.act({ director: false }); c.counters.hooked = c.tick; }
    for (let t = 0; t < 40; t++) {
      hold(g, 1);
      for (let i = 0; i < a.view.count; i++) if (a.hp[i] > 0 && bows.includes(a.view.unit[i]) && !a.view.pose[i] && (id === 'batteries' || !old.has(a.view.id[i]))) from.push(a.groups[a.group[i]]);
    }
    assert.deepEqual([...new Set(from)], [], id);
  }
});
test('the batteries: whoever lets go of the shafts again and again does not send the marker to and fro', () => {
  const g = start(2, 'batteries'), c = g.runtime;
  c.act({ director: false });
  hold(g, 1);
  let turns = 0, was = '';
  stand(g, [CART[0], CART[1], CART[2] - 1.3]);
  for (let t = 0; t < 30 * 30 && !there(c); t++) {
    for (const k of men(g, 'toll', 'rush')) c.retire(g.s.army.view.id[k]);
    const cart = c.prop('cart/pull')!.position;
    if (Math.hypot(g.s.players[0].position[0] - cart[0], g.s.players[0].position[2] - cart[2]) > 2) stand(g, [cart[0], cart[1], cart[2] + 1]);
    for (const p of g.s.players) { p.health = 100; g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw: -0.21, pitch: 0, weaponSlot: 0, buttons: t % 20 < 14 ? Button.use : 0 }); }
    g.tick();
    const at = g.s.objective!.target!, now = Math.hypot(at[0] - cart[0], at[2] - cart[2]) < 0.5 ? 'cart' : 'cars';
    if (now !== was) turns++;
    was = now;
  }
  assert.ok(c.counters['cart/moves'] !== undefined, 'it moves');
  assert.ok(turns <= 3, `${turns} times`);
});
test('on the way home with her the marker does not go to and fro at the edge of the bank', () => {
  const g = start(1, 'ines'), c = g.runtime;
  hold(g, 1);
  stand(g, UNLOCKS); knock(g); hold(g, 3);
  assert.ok(opened(c));
  let turns = 0, was = '';
  for (let t = 0; t < 40; t++) {
    // One step up and one step down, as in a fight.
    stand(g, t % 2 ? [2489, -29, -366] : [2495, -27, -368]);
    hold(g, 0.1);
    const now = g.s.objective!.target!.map(Math.round).join();
    if (now !== was) turns++;
    was = now;
  }
  assert.ok(turns <= 3, `${turns} times`);
});
test('beyond the gate: a car stops beside whoever is on foot, the marker is that car, and at its door it shows where to drive', () => {
  for (const n of [1, 2]) {
    const g = start(n, 'out'), c = g.runtime, said: string[] = [];
    const look = (seconds: number, buttons = 0, until?: () => boolean) => said.push(...hold(g, seconds, buttons, until).flatMap((e) => (e.type === 'line' ? [e.id] : [])));
    hold(g, 0.3);
    // The road behind them, as it is when the first car has been pushed.
    // The road rises 57 cm between the cars. A common height put the
    // second one inside the asphalt until the old recovery jump freed it.
    for (const [tag, x] of [['one', 2576], ['two', 2560]] as const) {
      const v = c.vehicle(tag)!, y = g.world.groundHeight(x, -411, -30, true);
      assert.ok(!g.world.blocked(x, y, -411, 0.9, 1.5, true), tag);
      v.position = [x, y, -411];
      v.yaw = -Math.PI / 2;
      delete v.route;
    }
    stand(g, [2592, -31.9, -414]);
    c.act({ group: 'cornermen', pose: 'flee' });
    const car = c.vehicle('two')!;
    let [x, , z] = car.position;
    look(12, 0, () => {
      assert.ok(Math.hypot(car.position[0] - x, car.position[2] - z) < 1, 'the car drives up without a jump');
      [x, , z] = car.position;
      return said.some((l) => /^Get in/.test(l));
    });
    const p = g.s.players[0], far = () => Math.hypot(g.s.objective!.target![0] - p.position[0], g.s.objective!.target![2] - p.position[2]);
    assert.ok(c.counters['ride/two'] !== undefined, `${n}: she has stopped`);
    assert.ok(Math.hypot(car.position[0] - p.position[0], car.position[2] - p.position[2]) < 9, 'beside him');
    look(6, 0, () => said.some((l) => /^Get in/.test(l)));
    assert.equal(said.filter((l) => /^Get in/.test(l)).length, 1, 'once');
    assert.equal(c.counters['ride/one'] !== undefined, n === 2, 'Walt as well if there are two of them');
    // Whoever is some way off is led to the car, whoever stands at it is led on.
    stand(g, [car.position[0] - 13, -31.9, -414]);
    hold(g, 0.2);
    assert.ok(far() < 16, `to the car, and not ${far().toFixed(0)} m away`);
    stand(g, [car.position[0], -31.9, car.position[2] + 1.9]);
    hold(g, 0.2);
    assert.ok(far() > 40, 'and on');
    hold(g, 1, Button.use, () => p.vehicle !== null);
    assert.equal(p.vehicle, car.id);
  }
});
test('nobody alone and on foot is ridden down between the gate and the ramp', () => {
  const g = start(1, 'out'), c = g.runtime, a = g.s.army;
  hold(g, 0.5);
  for (const id of ['one', 'two']) c.vehicle(id)!.held = 90;
  c.act({ spawn: { unit: 'cavalry', at: [2570, -31.8, -404], group: 'late', yaw: 0 } });
  let near = 0;
  for (let t = 0; t < 20; t++) { hold(g, 1); for (let i = 0; i < a.view.count; i++) if (a.hp[i] > 0 && a.view.unit[i] === unit.cavalry && !a.view.pose[i]) near++; }
  assert.equal(near, 0);
});
test('no sentence of the mission is given while the one before it can still be read', () => {
  const needs = (text: string) => 0.33 + text.length / 17, SCENES = ['strip', 'ines', 'batteries', 'fare', 'stall'] as const;
  for (const id of SCENES) {
    const g = start(1, id === 'strip' ? undefined : id), c = g.runtime, bad: string[] = [];
    if (id === 'strip') { stand(g, [2392, -28.4, -361]); hold(g, 0.5); }
    c.act({ director: false });
    let last = { text: '', at: -99 };
    for (let t = 0; t < 110 * 30 && (act(g) === id || t < 90); t++) for (const e of hold(g, 1 / 30)) {
      // The friends on the phone and what the engine says about the soldiers wait for their turn by themselves.
      if (e.type !== 'line' || e.speaker === 'phone' || e.speaker === 'player') continue;
      const now = g.s.time / 30;
      if (now - last.at < needs(last.text) - 0.25) bad.push(`${(now - last.at).toFixed(1)} s after "${last.text}": "${e.id}"`);
      last = { text: e.id, at: now };
    }
    assert.deepEqual(bad, [], id);
  }
});
for (const [how, holds] of [['only fiddles with it', (t: number) => t % 40 < 12], ['holds it and stands there', () => true]] as const)
  test('the batteries: the cart gets there with somebody who ' + how, () => {
    const g = start(1, 'batteries'), c = g.runtime, p = g.s.players[0];
    c.act({ director: false });
    for (let i = 0; i < 110 * 30 && !there(c); i++) {
      for (const k of men(g, 'toll', 'rush')) c.retire(g.s.army.view.id[k]);
      const cart = c.prop('cart/pull')!.position;
      if (Math.hypot(p.position[0] - cart[0], p.position[2] - cart[2]) > 2) stand(g, [cart[0], cart[1], cart[2] - 1]);
      hold(g, 1 / 30, holds(i) ? Button.use : 0);
    }
    assert.ok(there(c));
  });
test('whoever skips her and the batteries finds both seen to on the other side', () => {
  const g = start(1, 'ines'), c = g.runtime;
  hold(g, 1);
  stand(g, [2690, -32.1, -404]);
  hold(g, 12);
  assert.equal(act(g), 'out');
  assert.ok(ready(c) && inesHome(c) && open(c));
  for (const id of ['one', 'two', 'ines']) assert.equal(c.vehicle(id)!.held, undefined);
});
test('when the gate has fallen, whoever kept it runs, and those at the ramp stay; at its foot nobody new comes', () => {
  const g = start(1, 'out'), c = g.runtime, a = g.s.army;
  const near = (x: number, z: number) => c.act({ spawn: { unit: 'levy', at: [x, -31.8, z], group: 'gate/street', yaw: 0 } });
  c.act({ director: false });
  hold(g, 0.2);
  const all = () => men(g, 'gate/street'), before = new Set(all().map((i) => a.view.id[i])), added = () => all().filter((i) => !before.has(a.view.id[i]));
  near(2572, -405); near(2676, -412);
  // Somebody who stands between the two, so that neither is far from him.
  stand(g, [2624, -32, -402]);
  hold(g, 1 / 30);
  const who = added().sort((p, q) => a.view.x[p] - a.view.x[q]).map((i) => a.view.id[i]);
  assert.equal(who.length, 2);
  hold(g, 10);
  const fights = (id: number) => all().some((i) => a.view.id[i] === id && a.view.pose[i] !== FLEES);
  assert.ok(!fights(who[0]), 'he at the gate has run');
  assert.ok(fights(who[1]), 'he at the ramp is still there');
  assert.equal(start(4, 'out').s.director.enabled, false, 'and nobody new on the whole road, also with four');
});
for (const how of ['in a car', 'on foot'] as const)
  test('the marker leads through the open gate and not into what stands beside it: ' + how, () => {
    const g = start(1, 'out'), c = g.runtime, p = g.s.players[0];
    hold(g, 0.5);
    c.act({ director: false });
    if (how === 'in a car') {
      const v = c.vehicle('paid')!;
      for (const o of g.s.vehicles) o.occupants = [];
      v.position = [2546, -31.8, -393]; v.yaw = -1.4; v.speed = 0; v.occupants = [p.id];
      p.position = [...v.position]; p.vehicle = v.id;
    } else stand(g, [2547, -27.4, -386.6]);
    follow(g, 45, () => p.position[0] > 2580);
    assert.ok(p.position[0] > 2580, `still at ${p.position.map(Math.round)}`);
  });
test('saved and restored while she is on her way back, and while Walt pulls', () => {
  const play = (id: 'ines' | 'batteries', again: boolean) => {
    const g = start(1, id), c = g.runtime;
    hold(g, 1);
    if (id === 'ines') { stand(g, UNLOCKS); knock(g); hold(g, 9); assert.ok(c.person('ines'), 'on foot'); } else { hold(g, 48); assert.ok(c.counters['cart/walt'] !== undefined, 'he pulls'); }
    // Both go on from the save: it keeps four digits, and whoever never wrote one goes on with all sixteen.
    const save: Checkpoint = g.save(); if (again) hold(g, 6);
    g.restore(save);
    hold(g, 8);
    return { act: act(g), who: c.person(id === 'ines' ? 'ines' : 'walt')?.position, cart: c.prop('cart/pull')?.position };
  };
  for (const id of ['ines', 'batteries'] as const) assert.deepEqual(play(id, true), play(id, false));
});

// ---- What is drawn, for whoever was there and for whoever joins now and has never heard a signal
/** Pictures and programs become their address under Vite. Node needs to be told. */
const address = (url: string) => 'export default ' + JSON.stringify(url);
test('the stage: whoever joins late sees Ines, the cart and the hoods as everybody else does', async () => {
  registerHooks({
    load(url, context, next) {
      const source = url.endsWith('/client/combat/index.ts') ? 'export const combatFor = () => undefined;' : /\.(png|bin)$|\?url$/.test(url) && address(url);
      return source ? { format: 'module', source, shortCircuit: true } : next(url, context);
    },
  });
  const { Timeline } = await import('../../src/client/stage/score.ts'), { tollRoad } = await import('../../src/client/stage/missions/02.ts');
  const drawn = (g: Game, t: InstanceType<typeof Timeline>, now: Snapshot, events: SimEvent[]) => {
    const f = t.read(g.mission, now, events);
    tollRoad(f);
    const keys = f.notes.map((n) => n.key);
    for (const n of f.notes) assert.ok(n.position.every(Number.isFinite), n.key);
    assert.deepEqual(keys.filter((k, i) => keys.indexOf(k) !== i), [], 'two things under one name');
    return ['person:ines', 'inesDome', 'batteries', 'openHoodone', 'openHoodtwo', 'hoodLightone', 'hoodLighttwo'].map((k) => f.notes.find((n) => n.key === k)).filter((n) => n).map((n) => [n!.key, n!.position, n!.yaw]);
  };
  /** One who has heard all of it, and one who comes in now. */
  const same = (g: Game, always: InstanceType<typeof Timeline>, when: string, events: SimEvent[]) => {
    const out = g.tick(), here = drawn(g, always, out.snapshot, [...events, ...out.events]);
    assert.deepEqual(drawn(g, new Timeline(), out.snapshot, []), here, when);
    return here.map((n) => n[0] as string);
  };
  const g = queue(UNLOCKS), t = new Timeline();
  assert.ok(same(g, t, 'locked in', []).includes('person:ines'));
  assert.ok(same(g, t, 'open, and still in it', knock(g)).includes('person:ines'));
  const way = hold(g, 9);
  assert.ok(g.runtime.person('ines'));
  assert.ok(!same(g, t, 'on foot', way).includes('person:ines'), 'she is not in two places');
  const b = start(1, 'batteries'), u = new Timeline(), quiet = () => { for (const i of men(b, 'toll', 'rush')) b.runtime.retire(b.s.army.view.id[i]); return false; };
  b.runtime.act({ director: false });
  assert.deepEqual(same(b, u, 'by the fence', hold(b, 1, 0, quiet)), ['batteries', 'openHoodone', 'openHoodtwo']);
  assert.equal(same(b, u, 'between the cars', hold(b, 150, 0, () => { quiet(); return there(b.runtime); })).length, 5);
  assert.equal(same(b, u, 'one is done', hold(b, 60, 0, () => { quiet(); return ['one', 'two'].some((id) => b.s.counters['fitted/' + id] !== undefined); })).length, 3);
});
test('the woman with the towels walks back to her trolley, she is not there in one step', () => {
  let last = towelsAt(0).at;
  for (let t = 1; t < 130 * 30; t++) { const { at } = towelsAt(t / 30), d = Math.hypot(at[0] - last[0], at[2] - last[2]); assert.ok(d < 0.08, `${d.toFixed(2)} m in one tick at ${(t / 30).toFixed(1)} s`); last = at; }
});
