import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, type Act, type Mission } from '../../src/sim/index.ts';
import { hurt } from '../../src/sim/combat.ts';
import { isAlone } from '../../src/sim/crew.ts';
import { hookOn } from '../../src/sim/hook.ts';
import { polygon } from '../../src/sim/region.ts';
import type { Panel } from '../../src/shared/city.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import { arena, building, config, wall } from './arenas.ts';

// One player and four: section 6 of docs/DIRECTOR.md, src/sim/crew.ts.
const panels: Panel[] = [];
for (const x of [-40, -13, 13, 40])
  for (const z of [-60, -30, 0, 30, 60])
    for (const [dx, dz, hx, hz] of [[0, -7, 7, 0.1], [0, 7, 7, 0.1], [-7, 0, 0.1, 7], [7, 0, 0.1, 7]]) panels.push(wall([x + dx, 1.5, z + dz], [hx, 1.5, hz], { health: 1e9 }));
const areas: Mission['areas'] = { town: polygon([[-60, -85], [60, -85], [60, 85], [-60, 85]], 1.5, 3), gate: { center: [0, 0, -80], radius: 4 } };
function street(players: number, more: Partial<Act> = {}, mission: Partial<Mission> = {}, seed = 3) {
  return new Game(config(seed, players), { mission: arena({ start: [0, 0, 70], areas, acts: [{ id: 'street', region: ['town'], beacon: 'gate', population: [], done: () => false, ...more }], ...mission }), buildings: [building(...panels)], capacity: 1500 });
}
const calm: Partial<Act> = { pressure: { every: [500, 500], mobs: false, specials: false } };
function run(g: Game, seconds: number, each?: (events: SimEvent[]) => void, where?: Vec3[]) {
  for (let t = 0; t < seconds * 30; t++) {
    g.s.players.forEach((p, i) => { if (p.stance !== 'downed') p.health = Math.max(p.health, 60); if (where?.[i]) p.position = [...where[i]]; });
    const { events } = g.tick();
    each?.(events);
  }
}
const lines = (events: SimEvent[]) => events.filter((e) => e.type === 'line');

test('whoever goes off alone gets a pack of his own, announced, and not a second one straight away', () => {
  const g = street(3, calm), heard: string[] = [], targets: number[] = [];
  g.s.director.next = 1e9;
  let before = g.s.acts.turns;
  run(g, 60, (events) => {
    for (const e of events) if (e.type === 'mission' && e.phase.startsWith('special/')) heard.push(e.phase);
    for (const [id, at] of Object.entries(g.s.acts.turns)) if (before[+id] !== at) targets.push(+id);
    before = { ...g.s.acts.turns };
  }, [[0, 0, 70], [2, 0, 70], [0, 0, 15]]);
  assert.equal(heard.length, 1, heard.join());
  assert.deepEqual(targets, [2]);
  assert.ok(g.s.acts.crew.said.some((l) => l.includes('alone')), 'a friend says so');
});
test('together, or in cars, nobody is alone', () => {
  for (const drives of [false, true]) {
    const at: Vec3[] = [[0, 0, 70], [2, 0, 70], drives ? [4, 0, 15] : [4, 0, 45]],
      g = street(3, calm);
    g.s.director.next = 1e9;
    if (drives) {
      g.runtime.act({ vehicle: 'pickup', at: at[2] });
      g.s.players[2].vehicle = g.s.vehicles[0].id;
      g.s.vehicles[0].occupants = [2];
    }
    let n = 0;
    run(g, 40, (events) => { n += events.filter((e) => e.type === 'mission' && e.phase.startsWith('special/')).length; }, drives ? at.slice(0, 2) : at);
    assert.equal(n, 0);
  }
});
test('helping a friend up is worth more than waiting for him to come back, for both of them', () => {
  const g = street(2, { quiet: true }), [a, b] = g.s.players;
  run(g, 1);
  b.position = [a.position[0] + 1, a.position[1], a.position[2]];
  hurt(g, b, 999, [0, 0, 0]);
  a.health = 40;
  for (let t = 0; t < 60 && b.stance === 'downed'; t++) { g.input(0, { seq: t, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: Button.use }); g.tick(); }
  assert.ok(b.health > 70 && a.health > 50, `${b.health} and ${a.health}`);
  assert.ok(g.s.guards[0].strike > g.s.time && g.s.guards[1].shot > g.s.time, 'nobody falls upon them');
  // Nobody came: back after two seconds, but weaker.
  hurt(g, b, 999, [0, 0, 0]);
  g.input(0, { seq: 900, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 });
  a.position = [a.position[0], a.position[1], a.position[2] - 30];
  for (let t = 0; t < 30 * 40 && b.health <= 0; t++) { a.health = 100; g.tick(); }
  assert.ok(b.health > 0 && b.health < 50, String(b.health));
});
test('two at one job are faster, and one can always do it alone', () => {
  const time = (players: number) => {
    const g = street(players, { quiet: true }, { props: [{ id: 'pump', at: [0, 0, 70], via: 'use', radius: 4, work: 6, actions: [] }] });
    for (let t = 1; t < 900; t++) {
      for (const p of g.s.players) { p.position = [p.id * 1.5, 0, 70]; g.input(p.id, { seq: t, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: Button.use }); }
      g.tick();
      if (g.s.used.includes('pump')) return t / 30;
    }
    return Infinity;
  };
  const [one, two, four] = [time(1), time(2), time(4)];
  assert.ok(one > 5.5 && one < 7, String(one));
  assert.ok(two < one * 0.7 && four < two * 0.8, `${one}, ${two}, ${four}`);
});
test('alone the hook lets go after five pulls', () => {
  const g = street(1, { quiet: true }), p = g.s.players[0];
  run(g, 1);
  g.runtime.act({ spawn: { unit: 'hookman', at: [p.position[0], 0, p.position[2] - 7], count: 1, fixed: true } });
  hookOn(g, g.s.army.view.count - 1, p);
  assert.ok(p.hooked !== undefined);
  let pulls = 0;
  for (let t = 0; t < 60 && p.hooked !== undefined; t++) { const down = t % 6 < 3; if (down && t % 6 === 0) pulls++; g.input(0, { seq: 100 + t, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: down ? Button.use : 0 }); g.tick(); }
  assert.equal(p.hooked, undefined);
  assert.ok(pulls <= 6, String(pulls));
});
test('alone a friend rings: rarely, never twice the same, not into a big moment, and not where the author says no', () => {
  const calls = (mission: Partial<Mission>, players = 1) => {
    const g = street(players, {}, mission), out: [number, string][] = [];
    for (let t = 0; t < 30 * 400; t++) {
      for (const p of g.s.players) p.health = t % 3000 < 300 ? 25 : 80;
      const { events } = g.tick();
      for (const e of lines(events)) if (e.type === 'line' && e.speaker === 'phone') out.push([g.s.time, e.id]);
    }
    return out;
  };
  const alone = calls({});
  assert.ok(alone.length >= 2 && alone.length <= 9, alone.map(([t, l]) => t + ' ' + l).join('\n'));
  assert.equal(new Set(alone.map(([, l]) => l)).size, alone.length);
  // A warning cannot wait: somebody is stealing, burning or barring something right now. Whatever else he says keeps its distance.
  const warns = /stealing your ammo|lighting a car|on your door/;
  alone.forEach(([t, line], i) => i && !warns.test(line) && assert.ok(t - alone[i - 1][0] >= 90, alone.join('\n')));
  assert.equal(calls({ phone: false }).length, 0);
  assert.equal(calls({}, 2).length, 0);
});
test('alone there is never more than one group with an idea in the fight', () => {
  const g = street(1, { pressure: { mobs: false, limit: 20 } });
  let most = 0;
  run(g, 240, () => { g.s.acts.heat = {}; most = Math.max(most, g.s.bands.filter((b) => b.formed).length); });
  assert.ok(isAlone(g) && most <= 1, String(most));
});
test('a spear breaks: the car nearly stops, once, and drives on, and a hedge of them costs more than one', () => {
  const through = (men: number) => {
    const g = street(1, { quiet: true });
    g.runtime.act({ vehicle: 'pickup', at: [0, 0, 70] });
    const [car] = g.s.vehicles, full = car.health, first = g.s.army.view.count;
    g.s.players[0].vehicle = car.id;
    car.occupants = [0];
    // Straight ahead, one behind the other, their points towards the car.
    for (let n = 0; n < men; n++) g.runtime.act({ spawn: { unit: 'spearman', at: [car.position[0], 0, 45 - n * 5], yaw: Math.PI, count: 1, fixed: true, pose: 'guard' } });
    let broken = 0;
    for (let t = 1; t < 30 * 14 && car.position[2] > 10; t++) {
      g.input(0, { seq: t, moveX: 0, moveY: 1, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 });
      broken += g.tick().events.filter((e) => e.type === 'mission' && e.phase === 'spear/breaks').length;
    }
    assert.ok(car.position[2] < 25, 'through: ' + car.position[2]);
    for (let n = 0; n < men; n++) assert.ok(g.s.army.hp[first + n] <= 0);
    assert.equal(broken, men);
    return full - car.health;
  };
  const [one, three] = [through(1), through(3)];
  assert.ok(one >= 55 && one < 110 && three >= one + 100, `${one} and ${three}`);
});
