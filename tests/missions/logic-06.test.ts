import test from 'node:test';
import assert from 'node:assert/strict';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/sim/start-at.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { areas, court, inHall } from '../../content/missions/06-home-court/places.ts';
import { DOOR } from '../../content/missions/06-home-court/lead.ts';
import { things } from '../../content/missions/06-home-court/ready.ts';
import { LOCKER, NOOK } from '../../content/missions/06-home-court/missing.ts';
import { EDGE } from '../../content/missions/06-home-court/ladder.ts';
import { lines } from '../../content/missions/06-home-court/lines.ts';
import { Frame } from '../../src/client/stage/score.ts';
import { homeCourt } from '../../src/client/stage/missions/06.ts';

// What an auditor found in the order of events of mission 6 (docs/evidence/codex/logic-m05-06.md). One test for each, red without its repair.
const level = await levelFor('06-home-court'), CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
type Event = { type: string; id?: string; phase?: string };
function from(act: string, players = 1) {
  const g = new Game({ seed: 27, mission: '06-home-court', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: CREW[id] })) }, level());
  startAt(g, act);
  return g;
}
/** Everybody stays where `at` has him, and well. */
function run(g: Game, seconds: number, at: (Vec3 | undefined)[] = [], until?: () => boolean, press?: (player: number, tick: number) => number) {
  const events: Event[] = [];
  for (let t = 0; t < seconds * 30 && !until?.(); t++) {
    g.s.players.forEach((p, i) => { const to = at[i]; p.health = 100; if (to) { p.position = [to[0], g.world.groundHeight(to[0], to[2], to[1] + 0.6), to[2]]; p.velocity = [0, 0, 0]; } g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, weaponSlot: 0, buttons: press?.(i, t) ?? 0 }); });
    events.push(...(g.tick().events as Event[]));
  }
  return events;
}
const use = (g: Game, id: string, by?: number) => g.runtime.activate(g.mission.props!.findIndex((q) => q.id === id), true, by);
const spoken = (events: Event[]) => events.filter((e) => e.type === 'line').map((e) => e.id);
/** What is said at the four gates as they open. */
const GATES = [lines.coach, lines.nurse, lines.janitor, lines.student].map((l) => l.line), atGates = (events: Event[]) => spoken(events).filter((id) => GATES.includes(id!));
const men = (g: Game, name: RegExp) => [...Array(g.s.army.view.count).keys()].filter((i) => g.s.army.hp[i] > 0 && name.test(g.s.army.groups[g.s.army.group[i]] ?? '')).length;

test('a barricade that was begun and left does not keep them away for ever', () => {
  const g = from('ready'), rack = things[0], beside: Vec3 = [rack.at[0], rack.at[1] - 0.85, rack.at[2]];
  run(g, 0.2, [beside]);
  g.s.counters['work/' + rack.id] = 1;
  run(g, 75, [beside], () => g.runtime.id !== 'ready');
  assert.equal(g.runtime.id, 'board');
});
test('whoever is working at a barricade when the time is up finishes it', () => {
  const g = from('ready'), rack = things[0], beside: Vec3 = [rack.at[0], rack.at[1] - 0.85, rack.at[2]];
  run(g, 61.5, [beside]);
  // His hands are on it, slowly.
  for (let n = 0; n < 120; n++) { g.s.counters['work/' + rack.id] = 1 + n * 0.1; run(g, 1 / 30, [beside]); assert.equal(g.runtime.id, 'ready', `taken away after ${n} ticks`); }
});
test('whoever has looked at the star in the afternoon has not been waiting there since', () => {
  const g = from('yard', 2);
  run(g, 0.2, [undefined, areas.star.center]);
  assert.equal(g.s.counters.there, undefined);
});
test('of two at the rope the one who pressed goes down', () => {
  const g = from('star', 2), at: Vec3 = [EDGE[0], EDGE[1], EDGE[2]];
  run(g, 4, [[at[0], at[1], at[2] - 0.6], [at[0], at[1], at[2] + 0.6]]);
  use(g, 'rope', 1);
  run(g, 1);
  assert.ok(g.s.players[1].stunt, 'he hangs on it');
  assert.ok(!g.s.players[0].stunt, 'and the other one has not moved');
});
for (const act of ['dark', 'zero', 'roof', 'star'] as const) test(`begun at ${act} by its name alone: the board lies, the pens are open, nobody stands under it and nobody says what was said at the gates`, () => {
  const g = from(act), e = run(g, 1.5);
  assert.ok(g.runtime.piece('board') > 30 && g.runtime.piece('gateNW') > 30, `board ${g.runtime.piece('board')}, gate ${g.runtime.piece('gateNW')}`);
  assert.equal(men(g, /^(flood|pushers|host$|mess|porch)/), 0);
  assert.deepEqual(atGates(e), []);
  assert.ok(!e.some((x) => x.type === 'heave'), 'and it makes no noise');
});
test('four who open the four pens in the same moment hear all four, one after the other', () => {
  const g = from('pens', 4);
  run(g, 0.5);
  for (const s of ['NW', 'SW', 'NE', 'SE']) use(g, 'cell/' + s);
  const when: number[] = [];
  for (let t = 0; t < 400; t++) for (const _ of atGates(run(g, 1 / 30))) when.push(t / 30);
  assert.equal(when.length, 4);
  for (let i = 1; i < 4; i++) assert.ok(when[i] - when[i - 1] > 2.5, `${when}`);
});
test('nobody breathes again because a friend at the other end of the room has the inhaler', () => {
  const g = from('missing', 2), far: Vec3 = [LOCKER[0] - 1, NOOK[1], LOCKER[2]], her: Vec3 = [NOOK[0] + 0.9, NOOK[1], NOOK[2]];
  run(g, 0.5, [her, far]);
  g.runtime.person('student')!.position = [...NOOK];
  run(g, 3, [her, far]);
  assert.ok(g.s.counters['one/found'] !== undefined, 'she is found');
  use(g, 'locker', 1);
  run(g, 1, [her, far]);
  assert.equal(g.s.counters['one/runs'], undefined);
  run(g, 1, [her, [NOOK[0], NOOK[1], NOOK[2] - 1]]);
  assert.ok(g.s.counters['one/runs'] !== undefined, 'he brings it');
});
test('the way back with her goes by the one she follows, wherever the others are', () => {
  const g = from('missing', 3), her: Vec3 = [NOOK[0] + 0.9, NOOK[1], NOOK[2]], hall = court(0, 0, 0);
  run(g, 0.5, [her, her, hall]);
  g.runtime.person('student')!.position = [...NOOK];
  run(g, 3, [her, her, hall]);
  use(g, 'locker', 0);
  run(g, 1, [her, her, hall]);
  const to = g.s.objective!.target!;
  assert.ok(to[2] > 125, `through the weights first, not to ${to.map((v) => v.toFixed(1))}`);
});
test('a cable cannot be shot before the board hangs on it', () => {
  const g = from('yard');
  run(g, 0.2);
  for (const id of ['cable/near', 'cable/far']) assert.equal(g.runtime.prop(id)!.active, false, id);
});
test('the buzzer held to the end: the clock reads zero as he hears that it is zero', () => {
  const g = from('dark');
  run(g, 1.5);
  use(g, 'buzzer');
  run(g, 2);
  assert.equal(g.runtime.id, 'zero');
  const f = new Frame(g.mission, (g as unknown as { output: { snapshot: never } }).output.snapshot, new Map([['clock/run', 0], ['strahan/dark', 0], ['zero/nothing', g.s.time - 30]].map(([k, v]) => [k as string, v as number])), 'zero', 0);
  homeCourt(f);
  const figures = f.notes.filter((n) => /^over-?1\d\d$/.test(n.key));
  assert.ok(figures.length > 0 && figures.every((n) => n.model === 'figure0'), figures.map((n) => n.model).join());
});
test('what nobody looks after any more cannot be taken', () => {
  const g = from('doors', 2);
  g.runtime.act({ setProp: 'horn2', active: true });
  run(g, 0.1);
  assert.equal(g.runtime.prop('horn2')!.active, false, 'the second horn after the yard');
  const h = from('missing');
  for (const id of ['phones', 'belt', 'saint', 'horn']) h.runtime.act({ setProp: id, active: true });
  run(h, 0.1);
  for (const id of ['phones', 'belt', 'saint', 'horn']) assert.equal(h.runtime.prop(id)!.active, false, id);
});
test('whoever waits at the place he was sent to stays there', () => {
  const g = from('out', 2);
  run(g, 0.5);
  g.s.counters['out/n'] = 1;
  const at: Vec3 = [DOOR[0], DOOR[1], DOOR[2]];
  run(g, 0.3, [at, court(0, 0, 0)]);
  const e = run(g, 45, [undefined, court(0, 0, 0)], () => g.runtime.id !== 'out');
  assert.ok(!e.some((x) => x.type === 'brought'), 'he is carried off to the front door');
});
test('the plan is told when he can walk, and not over the opening film', () => {
  const at = (walks: number) => { const g = from('yard'); g.events.length = 0; for (let t = 0; t < 20 * 30; t++) { const p = g.s.players[0]; p.health = 100; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: t > walks * 30 ? 0.3 : 0, yaw: p.yaw, pitch: 0, weaponSlot: 0, buttons: 0 }); if (spoken(g.tick().events as Event[]).includes(lines.walk4.line)) return t / 30; } return Infinity; };
  const waits = at(99), skips = at(3);
  assert.ok(waits > 12.2 && waits < 15, `whoever watches it hears it after ${waits} s`);
  assert.ok(skips > 3 && skips < 6, `whoever skips it after 3 s hears it after ${skips} s`);
});
test('the dog, freed with the gate chained, waits before it and does not run through the steel', () => {
  const g = from('ready'), at = () => { const a = g.s.army, i = [...Array(a.view.count).keys()].find((k) => a.hp[k] > 0 && a.groups[a.group[k]] === 'hound')!; return inHall([a.view.x[i], a.view.y[i], a.view.z[i]]); };
  run(g, 0.5);
  assert.ok(at()[2] < -40, `he is tied outside: ${at().map((v) => v.toFixed(1))}`);
  use(g, 'chain'); run(g, 2.5);
  use(g, 'leash'); run(g, 8);
  assert.ok(at()[2] < -39.8 && at()[2] > -42, `before the gate: ${at().map((v) => v.toFixed(1))}`);
  g.s.counters['chain/gives'] = g.s.time; for (const side of ['West', 'East']) g.runtime.act({ piece: 'chainLeaf' + side, do: 'then' });
  run(g, 8);
  assert.ok(at()[2] > -38, `and in, once it is open: ${at().map((v) => v.toFixed(1))}`);
});
