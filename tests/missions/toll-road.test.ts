import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import type { Checkpoint } from '../../src/sim/index.ts';
import { problems } from '../../src/sim/population.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { seeker } from '../../tools/lab/players.ts';
import { led } from '../../src/lab/adapter.ts';
import { deck, GATE, HOOK, wreckAt } from '../../content/missions/02-toll-road/places.ts';
import { course, LIP, rampAt, SITES, SPAN, TOP, Z } from '../../content/missions/02-toll-road/flyover.ts';
import { open } from '../../content/missions/02-toll-road/road.ts';
import { loadOf, stacks, type Load } from '../../content/missions/02-toll-road/load.ts';
import { big } from '../../content/missions/02-toll-road/moment.ts';
import { unit } from '../../src/sim/state.ts';
import { Button, type SimEvent, type Snapshot, type Vec3 } from '../../src/shared/types.ts';

// Mission 2 on the real road and the real bridge. What it promises, whatever the players do.
const level = await levelFor('02-toll-road'), EAST = -Math.PI / 2;
const crew = (n: number) => Array.from({ length: n }, (_, id) => ({ id, name: '', character: (['raghav', 'aadin', 'mohit', 'dhruv'] as const)[id] }));
function start(players = 1, act?: string, seed = 5) {
  const g = new Game({ seed, mission: '02-toll-road', players: crew(players) }, level());
  if (act) { g.runtime.act({ goto: act }); stand(g, act === 'motel' ? [2690, -32.1, -404] : act === 'out' ? [2590, -31.7, -411] : act === 'gate' ? [2500, -30.8, -411] : [2380, -28.1, -366]); hold(g, 0.1); }
  return g;
}
/** Out of the truck and to a place, one beside the other. */
function stand(g: Game, at: Vec3) {
  for (const v of g.s.vehicles) v.occupants = [];
  g.s.players.forEach((p, i) => { p.vehicle = null; p.stance = 'stand'; p.velocity = [0, 0, 0]; const x = at[0] + i * 1.1; p.position = [x, g.world.groundHeight(x, at[2], at[1] + 1.5), at[2]]; });
}
const act = (g: Game) => g.s.objective?.id;
const heard = (events: SimEvent[], phase: string) => events.filter((e) => e.type === 'mission' && e.phase === phase).length;
/** Nobody does anything, and nobody dies of it. */
function hold(g: Game, seconds: number, buttons = 0, until?: () => boolean) {
  const events: SimEvent[] = [];
  for (let i = 0; i < seconds * 30 && !until?.(); i++) {
    for (const p of g.s.players) { p.health = 100; g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons }); }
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
      events.push(...hold(g, 60, 0, () => open(c)));
    } else if (how === 'their own winch') {
      stand(g, [2554.6, -31.4, -409.4]);
      hold(g, 0.3);
      events.push(...hold(g, 12, Button.use, () => open(c)));
    } else for (let i = 0; i < 12 && !open(c); i++) { c.act({ blast: [GATE[0] - 1, GATE[1] + 1.5, GATE[2]], radius: 7, damage: 600 }); events.push(...hold(g, 0.2)); }
    assert.ok(open(c), how);
    hold(g, 5);
    assert.equal(act(g), 'out');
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
    v.position = [HOOK[0] - 4, -31.3, HOOK[2]]; v.yaw = -Math.PI / 2; v.health = 200;
    stand(g, [HOOK[0], HOOK[1], HOOK[2] + 1]);
    hold(g, 0.3);
    hold(g, 2, Button.use, () => c.counters.towing !== undefined);
    hold(g, 25, 0, () => c.counters.steam !== undefined);
    assert.ok(c.counters.steam !== undefined && c.prop('hood')!.active, 'it boils');
    const from = g.s.time, at = c.prop('hood')!.position;
    if (help) stand(g, [at[0] + 0.5, at[1], at[2] + 1.2]);
    hold(g, 60, help ? Button.use : 0, () => open(c));
    assert.ok(open(c));
    return { seconds: (g.s.time - from) / 30, health: v.health };
  };
  const helped = pull(true), alone = pull(false);
  assert.ok(helped.seconds + 5 < alone.seconds, JSON.stringify({ helped, alone }));
  assert.ok(helped.health > alone.health);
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
    hold(g, stop ? 25 : 50, 0, () => k.state.starts.some((s, i) => s > 0 && SITES.some((q) => k.piece(q.id) === i)));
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
for (const [id, wait] of [['line', 12], ['strip', 14], ['gate', 9], ['out', 12], ['motel', 8]] as const)
  test('saved and restored in the middle of it: ' + id, () => {
    const play = (again: boolean) => {
      const g = start(1, id === 'line' ? undefined : id);
      hold(g, wait);
      if (again) { const save: Checkpoint = g.save(); hold(g, 6); g.restore(save); }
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
test('spikes on every road out of town stop a truck, and it still drives back', () => {
  const g = start(1), v = g.runtime.vehicle('truck')!;
  g.runtime.act({ director: false });
  if (g.s.players[0].vehicle === null) { g.s.players[0].vehicle = v.id; g.s.players[0].stance = 'driving'; v.occupants = [0]; }
  const go = (seconds: number, moveY: number, yaw = v.yaw) => { for (let i = 0; i < seconds * 30; i++) { v.health = 500; g.s.players[0].health = 100; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY, yaw, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); } };
  hold(g, 0.1);
  v.position = [2866, g.world.groundHeight(2866, -690, -28), -690]; v.yaw = -Math.PI / 2; v.speed = 10;
  go(8, 1);
  assert.ok(v.position[0] > 2869 && v.position[0] < 2882, `it stops at ${v.position[0].toFixed(0)}`);
  const at = v.position[0];
  go(6, -1);
  assert.ok(v.position[0] < at - 5, `and comes back to ${v.position[0].toFixed(0)}`);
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
test('a truck wedged against a dead car slides free while the driver keeps his foot down', () => {
  const g = start(1), v = g.runtime.vehicle('truck')!, [x, , z] = wreckAt[7];
  g.runtime.act({ director: false });
  if (g.s.players[0].vehicle === null) { g.s.players[0].vehicle = v.id; g.s.players[0].stance = 'driving'; v.occupants = [0]; }
  const a = g.s.army; for (let i = 0; i < a.view.count; i++) a.hp[i] = 0;
  const to = deck(0, 40), yaw = Math.atan2(x - to[0], z - to[2]), at: Vec3 = [x + Math.sin(yaw) * 5, -26, z + Math.cos(yaw) * 5];
  v.position = [at[0], g.world.groundHeight(at[0], at[2], -24), at[2]]; v.yaw = yaw; v.speed = 0;
  let far = 0;
  for (let i = 0; i < 40 * 30; i++) {
    v.health = 500;
    // As people do it: forward, and when it does not go, back a little, and forward again.
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: i % 120 < 90 ? 1 : -1, yaw, pitch: 0, weaponSlot: 0, buttons: 0 });
    g.tick();
    far = Math.max(far, Math.hypot(v.position[0] - at[0], v.position[2] - at[2]));
  }
  assert.ok(far > 12, `it got ${far.toFixed(1)} m away from there`);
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
  const { hp, view: v } = g.s.army, there = () => { let n = 0; for (let i = 0; i < v.count; i++) if (hp[i] > 0 && Math.hypot(v.x[i] - 2758, v.z[i] + 468) < 20) n++; return n; };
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
