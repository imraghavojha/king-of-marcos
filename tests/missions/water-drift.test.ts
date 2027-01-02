import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import { wound } from '../../src/sim/combat.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { looks } from '../fixtures/looks.ts';
import { propInReach } from '../../src/sim/offers.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import { vehicleHeight } from '../../src/shared/vehicle.ts';
import { berth, busWay, CREW, farAlong, HOOKS, LONG, pontoon, RAFT } from '../../content/missions/07-high-water/pontoon.ts';
import { SWIMMERS } from '../../content/missions/07-high-water/lakeside.ts';
import { ropes, swings } from '../../content/missions/07-high-water/drift.ts';

// Mission 7, act `drift`: they want the bus as well. One test for each way to get the ropes off it, and for doing nothing.
const level = await levelFor('07-high-water');
const ctx = (g: Game) => g.runtime as unknown as MissionContext;
const boat = (g: Game) => g.s.vehicles.find((v) => v.tag === 'glass')!;
const bus = (g: Game) => g.s.vehicles.find((v) => v.tag === 'gate')!;
const said = (events: SimEvent[], phase: string) => events.some((e) => e.type === 'mission' && e.phase === phase);
const starts = (events: SimEvent[], phase: string) => events.filter((e) => e.type === 'mission' && e.phase.startsWith(phase)).length;
const active = (g: Game, id: string) => !!g.s.props.find((p) => p.id === id)?.active;
const theirs = (g: Game) => { const a = g.s.army, k = a.groups.indexOf('pontoon'); return Array.from({ length: a.view.count }, (_, i) => i).filter((i) => a.group[i] === k); };
const middle = (g: Game): Vec3 => { const v = g.s.army.view, all = theirs(g); return [0, 1, 2].map((k) => all.reduce((n, i) => n + [v.x, v.y, v.z][k][i], 0) / all.length) as Vec3; };
/** Metres beside the bus and along it towards its tail. */
const local = (g: Game, [x, , z]: Vec3) => { const v = bus(g), s = Math.sin(v.yaw), k = Math.cos(v.yaw), dx = x - v.position[0], dz = z - v.position[2]; return [dx * k - dz * s, dx * s + dz * k]; };
function start(players = 1) {
  const g = new Game({ seed: 5, mission: '07-high-water', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: (['raghav', 'aadin', 'mohit', 'dhruv'] as const)[id] })) }, level());
  for (let i = 0; i < 120; i++) g.tick();
  startAt(g, 'drift');
  g.tick();
  return g;
}
interface How { buttons?: number; yaw?: number; /** The prop everybody looks at. Without it, at what he can reach. */ look?: string; each?(t: number): void; until?(e: SimEvent[]): boolean; mortal?: true; /** The throttle, for whoever is at a wheel. */ gas?: number }
/** Who holds the key and sees nothing happen lets go and presses again: a hook wants to be torn at, and the press that did it is spent. */
function run(g: Game, seconds: number, { buttons = 0, yaw, look, each, until, mortal, gas = 0 }: How = {}) {
  const events: SimEvent[] = [];
  for (let i = 0; i < seconds * 30 && !until?.(events); i++) {
    each?.(i / 30);
    const at = look && g.s.props.find((q) => q.id === look)!.position;
    for (const p of g.s.players) { if (!mortal) p.health = 100; g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: gas, ...(at ? { yaw: Math.atan2(p.position[0] - at[0], p.position[2] - at[2]), pitch: 0 } : yaw === undefined && buttons & Button.use ? looks(g, p) : { yaw: yaw ?? 0, pitch: 0 }), weaponSlot: 0, buttons: p.use && !p.done && i % 10 > 7 ? buttons & ~Button.use : buttons }); }
    events.push(...g.tick().events);
  }
  return events;
}
/** The boat lies beside the bus, with everybody on her deck: `u` metres across from its middle, `w` along it. */
function beside(g: Game, u: number, w: number) {
  const v = bus(g), b = boat(g), s = Math.sin(v.yaw), k = Math.cos(v.yaw);
  b.position = [v.position[0] + u * k + w * s, v.position[1] + 1.55, v.position[2] - u * s + w * k]; b.yaw = v.yaw; b.rotation = [0, Math.sin(b.yaw / 2), 0, Math.cos(b.yaw / 2)]; b.speed = 0; b.velocity = [0, 0, 0]; b.occupants.length = 0;
  g.s.players.forEach((p, n) => { p.vehicle = null; p.deck = b.id; p.stance = 'stand'; p.velocity = [0, 0, 0]; p.position = [b.position[0] + 0.4 * (n % 2), b.position[1] + 0.45, b.position[2] + 0.5 * n - 0.6]; });
}
const roped = (g: Game) => run(g, HOOKS[1] + 3);
/** Rope `k` cut from the boat. He looks at it first, and then he presses: since 1 January the key means what he had in view, and with the wheel there he would walk to it (src/shared/boards.ts). */
function cut(g: Game, k: number) { let n = 0; run(g, 0.1, { look: 'drift/rope' + k, each: () => beside(g, 3, k ? 4.6 : -4.6) }); return run(g, 8, { look: 'drift/rope' + k, buttons: Button.use, each: () => { if (n++ % 20 === 0) beside(g, 3, k ? 4.6 : -4.6); }, until: (e) => said(e, 'drift/cut/' + k) }); }

test('they come down behind it, throw two hooks, and pull it on: faster, and nobody up there takes a hand', () => {
  const g = start(), z = bus(g).position[2];
  assert.ok(Math.hypot(middle(g)[0] - bus(g).position[0], middle(g)[2] - bus(g).position[2]) > 15, 'far behind it');
  run(g, 5);
  const slow = (bus(g).position[2] - z) / 5, events = run(g, HOOKS[1] - 2);
  assert.ok(said(events, 'drift/throws/0') && said(events, 'drift/throws/1'));
  assert.equal(ropes(ctx(g)), 2);
  assert.ok(!active(g, 'save/bus') && active(g, 'drift/rope0') && active(g, 'drift/rope1'));
  const y = bus(g).position[2];
  run(g, 5);
  assert.ok((bus(g).position[2] - y) / 5 > slow + 0.6, `${slow} and then ${(bus(g).position[2] - y) / 5}`);
  assert.ok(middle(g)[2] > bus(g).position[2] + 5, 'they are in front of it');
});
test('each rope one cuts makes it turn, and after the second one they take a hand', () => {
  const g = start();
  roped(g);
  for (const k of [0, 1]) {
    const was = swings(ctx(g));
    assert.ok(said(cut(g, k), 'drift/cut/' + k), `rope ${k}`);
    assert.equal(ropes(ctx(g)), 1 - k);
    assert.equal(active(g, 'save/bus'), k === 1);
    run(g, 5);
    assert.ok(swings(ctx(g)) > was + 0.9, `${was} to ${swings(ctx(g))}`);
  }
  let n = 0;
  assert.ok(said(run(g, 14, { look: 'save/bus', buttons: Button.use, each: () => { if (n++ % 20 === 0) beside(g, 3, 0); }, until: (e) => said(e, 'lake/aboard/bus') }), 'lake/aboard/bus'));
});
test('whoever loses his rope to a knife throws his hook, late enough to be seen, and lets go again', () => {
  const g = start(), p = g.s.players[0], caught = (e: SimEvent[]) => e.some((q) => q.type === 'hook');
  roped(g);
  cut(g, 0);
  const events = run(g, 6, { until: (e) => said(e, 'drift/whirls/0') }), t = g.s.time;
  assert.ok(said(events, 'drift/whirls/0'));
  beside(g, 3.4, -4.2);
  assert.ok(caught(run(g, 12, { until: caught })), 'he stands still and is not caught');
  assert.ok(g.s.time - t > 60, `${(g.s.time - t) / 30} s`);
  assert.notEqual(p.hooked, undefined);
  p.health = 60;
  // The crossbowmen on the pontoon shoot at him meanwhile, as they do. What a bolt takes comes with its own event. Whatever else he loses is the rope and the water.
  let had = p.health, lost = 0;
  const count = () => { lost += Math.max(0, had - p.health); had = p.health; }, rest = run(g, 9, { mortal: true, each: count });
  count();
  const bolts = rest.reduce((n, e) => n + (e.type === 'playerHurt' && e.player === 0 && rest.some((w) => w.type === 'rangedWarning' && w.player === 0 && Math.hypot(w.position[0] - e.from[0], w.position[2] - e.from[2]) < 4) ? e.amount : 0), 0);
  assert.equal(p.hooked, undefined);
  assert.equal(rest.filter((e) => e.type === 'hook').length, 0, 'and not a second time');
  assert.ok(p.health > 0 && lost - bolts <= 0, `he has lost ${lost - bolts} on the rope and in the water, and ${bolts} to bolts`);
});
test('whoever takes a step while the hook is whirled is missed', () => {
  const g = start(), p = g.s.players[0];
  roped(g);
  cut(g, 0);
  run(g, 6, { until: (e) => said(e, 'drift/whirls/0') });
  beside(g, 3.4, -4.2);
  const b = boat(g), events: SimEvent[] = [];
  // To and fro on her deck, two metres.
  for (let i = 0; i < 360; i++) { const w = Math.sin(i / 14); p.position = [b.position[0] - Math.sin(b.yaw) * w, b.position[1] + 0.45, b.position[2] - Math.cos(b.yaw) * w]; p.deck = b.id; events.push(...run(g, 1 / 30)); }
  assert.ok((g.s.counters.hookEvaded ?? 0) > 0, 'he has not thrown');
  assert.ok(!events.some((e) => e.type === 'hook'));
});
test('left lying askew and six metres off, she is pulled in, to one rope and then to the other', () => {
  const g = start(), b = boat(g);
  roped(g);
  beside(g, -6, 0);
  b.yaw += 1.2;
  // Whoever is on her presses the key only when he can reach something, or he would take the wheel.
  const reach = () => [0, 1].find((k) => propInReach(g, g.s.players[0], g.s.props.findIndex((o) => o.id === 'drift/rope' + k)));
  const events: SimEvent[] = [];
  for (let i = 0; i < 40 * 30 && ropes(ctx(g)); i++) {
    const k = reach();
    events.push(...run(g, 1 / 30, k === undefined ? {} : { look: 'drift/rope' + k, buttons: Button.use }));
    // Without his hook in the way. That one has its own test.
    for (const k of [0, 1]) if (said(events, 'drift/cut/' + k) && g.s.army.hp[theirs(g)[k]] > 0) wound(g, theirs(g)[k], 500, [0, 0, 0], 'bullet');
  }
  assert.ok(said(events, 'drift/cut/0') && said(events, 'drift/cut/1'));
  assert.equal(g.s.players[0].deck, b.id, 'and he is still on her');
  assert.ok(Math.abs(Math.sin(b.yaw - bus(g).yaw)) < 0.2, 'she lies along it');
});
test('whoever falls off is waited for: she stays by the bus, the bus slows down, and not for ever', () => {
  const g = start(), p = g.s.players[0], b = boat(g), overboard = () => { const s = Math.sin(b.yaw), k = Math.cos(b.yaw); p.vehicle = null; p.deck = undefined; p.stance = 'stand'; p.position = [b.position[0] + 7 * k, b.position[1] - 1.4, b.position[2] - 7 * s]; p.velocity = [0, 0, 0]; }, gap = () => Math.hypot(b.position[0] - bus(g).position[0], b.position[2] - bus(g).position[2]), way = () => g.s.counters['lake/way'];
  roped(g);
  beside(g, 3.4, 0);
  run(g, 1);
  const from = way();
  run(g, 10, { each: overboard });
  assert.ok(way() - from < 11, `the bus has gone ${way() - from} m in ten seconds`);
  assert.ok(gap() < 8, `she is ${gap()} m from it`);
  run(g, 22, { each: overboard });
  const later = way();
  run(g, 5, { each: overboard });
  assert.ok(way() - later > 8, 'after half a minute it goes on');
});
test('one can jump up from the boat, stands on its roof while it turns, and cuts from there', () => {
  const g = start(), p = g.s.players[0], high = () => p.position[1] - bus(g).position[1] - vehicleHeight.bus;
  roped(g);
  beside(g, 3.1, 1.5);
  for (let i = 0; i < 60 && Math.abs(high()) > 0.1; i++) { const q = bus(g).position; p.health = 100; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw: Math.atan2(p.position[0] - q[0], p.position[2] - q[2]), pitch: 0, weaponSlot: 0, buttons: i > 8 && i % 12 < 6 ? Button.jump : 0 }); g.tick(); }
  assert.ok(Math.abs(high()) < 0.15, `${high()} over the roof`);
  run(g, 2);
  const [u, w] = local(g, p.position);
  run(g, 4);
  const [x, y] = local(g, p.position);
  assert.ok(Math.hypot(u - x, w - y) < 0.25 && Math.abs(high()) < 0.15, `from ${u}, ${w} to ${x}, ${y}`);
  // Whoever walks to its end reaches the rope.
  const v = bus(g);
  p.position = [v.position[0] + 4.3 * Math.sin(v.yaw), v.position[1] + vehicleHeight.bus, v.position[2] + 4.3 * Math.cos(v.yaw)];
  assert.ok(said(run(g, 5, { look: 'drift/rope1', buttons: Button.use, until: (e) => said(e, 'drift/cut/1') }), 'drift/cut/1'));
  run(g, 4);
  assert.ok(Math.abs(high()) < 0.15, 'it has turned under him, and he is still on it');
});
test('nobody gets into it: whoever tries stands on its roof', () => {
  const g = start(), p = g.s.players[0], v = bus(g);
  roped(g);
  p.deck = undefined; p.vehicle = v.id; v.occupants = [0]; p.stance = 'driving';
  run(g, 1);
  assert.equal(p.vehicle, null);
  assert.ok(Math.abs(p.position[1] - v.position[1] - vehicleHeight.bus) < 0.2);
  // And not when it lies at the weir either.
  run(g, 120, { until: (e) => said(e, 'lake/jam') });
  p.deck = undefined; p.vehicle = v.id; v.occupants = [0]; p.stance = 'driving';
  run(g, 0.5);
  assert.equal(p.vehicle, null);
});
test('shoot whoever holds a rope: the next one takes it up, and then there is nobody', () => {
  const g = start(), events: SimEvent[] = [];
  roped(g);
  const [a, b, d] = theirs(g), fall = (i: number) => wound(g, i, 500, [0, 0, 0], 'bullet');
  fall(a);
  events.push(...run(g, 4));
  assert.ok(said(events, 'drift/takes/0') && ropes(ctx(g)) === 2);
  fall(d);
  events.push(...run(g, 4));
  assert.ok(said(events, 'drift/slips/0') && ropes(ctx(g)) === 1);
  fall(b);
  events.push(...run(g, 4));
  assert.ok(ropes(ctx(g)) === 0 && starts(events, 'drift/free/') === 1 && active(g, 'save/bus'));
});
test('run the boat into them: one of them loses his rope, and she does not go through', () => {
  const g = start(), b = boat(g), p = g.s.players[0];
  roped(g);
  const [x, , z] = middle(g);
  p.deck = undefined; p.vehicle = b.id; p.stance = 'driving'; b.occupants = [0];
  // Nobody else in her lane. Whoever flees into the river stands there by chance, and she lost her way over three of them before she came to the pontoon.
  const a = g.s.army, crew = new Set(theirs(g));
  for (let i = 0; i < a.view.count; i++) if (!crew.has(i) && a.view.pose[i] === 7 && Math.hypot(a.view.x[i] - x - 4.5, a.view.z[i] - z) < 14) a.hp[i] = 0;
  b.position = [x + 9, b.position[1], z + 2.4]; b.yaw = Math.PI / 2; b.rotation = [0, Math.sin(b.yaw / 2), 0, Math.cos(b.yaw / 2)]; b.speed = 9; b.velocity = [-9, 0, 0];
  let least = 99;
  const events = run(g, 4, { each: () => { const m = middle(g); least = Math.min(least, Math.hypot(b.position[0] - m[0], b.position[2] - m[2])); } });
  assert.ok(starts(events, 'drift/rams/') === 1 && ropes(ctx(g)) === 1, `${starts(events, 'drift/rams/')}, ${ropes(ctx(g))}`);
  assert.ok(least > 2, `${least} m`);
});
test('one hears them two seconds before the first bolt, they shoot after the boat, and then they have had enough', () => {
  const g = start(), from = (e: SimEvent[]) => e.filter((q) => q.type === 'projectile' && q.kind === 'bolt' && Math.hypot(q.origin[0] - middle(g)[0], q.origin[2] - middle(g)[2]) < 6).length;
  run(g, HOOKS[0]);
  run(g, 20, { each: () => beside(g, 3, 0), until: (e) => said(e, 'drift/aims') });
  const t = g.s.time;
  run(g, 20, { each: () => beside(g, 3, 0), until: (e) => from(e) > 0 });
  assert.ok(g.s.time - t > 60 && g.s.time - t < 300, `${(g.s.time - t) / 30} s`);
  cut(g, 0); cut(g, 1);
  assert.ok(said(run(g, 45, { each: () => beside(g, 3, 0), until: (e) => said(e, 'drift/enough') }), 'drift/enough'));
  assert.equal(from(run(g, 8, { each: () => beside(g, 3, 0) })), 0);
});
test('do nothing, and all of them arrive where they would have arrived, and the water goes', () => {
  const g = start(), events: SimEvent[] = [], away = () => { const p = g.s.players[0]; p.vehicle = null; p.deck = undefined; p.position = [482, g.world.groundHeight(482, 211, -37), 211]; p.velocity = [0, 0, 0]; };
  events.push(...run(g, 200, { each: away, until: () => g.s.objective?.id !== 'drift' && g.runtime.id !== 'drift' }));
  for (const cue of ['lake/jam', 'drift/slips/0', 'drift/slips/1', 'lake/gone']) assert.ok(said(events, cue), cue);
  assert.ok(starts(events, 'lake/horn') >= 5, 'the horn');
  const a = g.s.army;
  assert.ok(theirs(g).every((i) => a.hp[i] > 0));
});
test('four players: six men on it, and it is saved and taken up in the middle of it', () => {
  const g = start(4);
  roped(g);
  assert.equal(theirs(g).length, CREW.length);
  const again = start(4);
  again.restore(structuredClone(g.save()));
  const names = (e: SimEvent[]) => e.flatMap((q) => (q.type === 'mission' && q.phase.startsWith('drift/') ? [q.phase] : [])), after = [g, again].map((q) => names([...cut(q, 0), ...cut(q, 1), ...run(q, 6)]));
  assert.ok(after[0].includes('drift/cut/1'));
  assert.deepEqual(after[1], after[0]);
});
test('its way has no jumps and no corners, and it never lies in the bus', () => {
  for (let s = 0; s < LONG - 8; s += 0.5) {
    const a = berth(s), b = berth(s + 0.5), p = pontoon(s, 40), side = Math.hypot(p.x - a.x, p.z - a.z);
    assert.ok(Math.abs(Math.atan2(Math.sin(a.yaw - b.yaw), Math.cos(a.yaw - b.yaw))) < 0.12, `${s}`);
    assert.ok(side > 5.3 + RAFT.half[1] - 0.3, `${side} at ${s}`);
    assert.ok(Math.abs(farAlong(a.x, a.z) - s) < 1.1, `${s}`);
  }
  for (let t = 0; t < 30; t += 0.1) { const p = pontoon(1.7 * t, t), q = pontoon(1.7 * (t + 0.1), t + 0.1); assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 0.9, `${t}`); }
});

test('both ends of the drifting bus clear the two stands of trees, with either rope or neither', () => {
  // Half the drawn length is 6.1 m. Allow space for the roll as well as the trunk and 20 cm of water.
  const trees = [[461.41, 143.58, 0.35], [467.77, 149.48, 0.30], [454.03, 147.56, 0.29],
    [460.48, 180.13, 0.37], [456.08, 188.94, 0.20], [445.70, 188.88, 0.21]];
  for (const swing of [-0.6, -0.35, 0, 0.85, 2.05, 2.4]) {
    let a = busWay(90, swing);
    for (let s = 90.1; s < 201; s += 0.1) {
      const b = busWay(s, swing), sn = Math.sin(b.yaw), cs = Math.cos(b.yaw);
      assert.ok(Math.hypot(b.x - a.x, b.z - a.z) < 0.12 && Math.abs(Math.sin(b.yaw - a.yaw)) < 0.02);
      for (const [x, z, r] of trees) {
        const u = Math.abs((x - b.x) * cs - (z - b.z) * sn), v = Math.abs((x - b.x) * sn + (z - b.z) * cs);
        assert.ok(Math.hypot(Math.max(0, u - 1.29), Math.max(0, v - 6.1)) >= r + 0.4, `tree ${x}, ${z} at ${s}, turn ${swing}`);
      }
      a = b;
    }
  }
});

test('the last swimmer clears the trunk on the way to dry ground', () => {
  const { from: [x, z], to: [u, v] } = SWIMMERS[7];
  const dx = u - x, dz = v - z, t = Math.max(0, Math.min(1, ((411.02 - x) * dx + (89.2 - z) * dz) / (dx * dx + dz * dz)));
  assert.ok(Math.hypot(x + t * dx - 411.02, z + t * dz - 89.2) > 0.52 + 0.31 + 0.15);
  const w = start().world, y = w.groundHeight(u, v, -39);
  assert.ok(y > -39.6 && !w.blocked(u, y, v, 0.31, 1.75), 'he can stand at the landing');
});

test('the pontoon clears the trunks with both ropes and without them, with room for the crew to aim', () => {
  const trees = [[467.77, 149.48, 0.30], [460.48, 180.13, 0.37], [456.08, 188.94, 0.21]];
  for (let n = 800; n <= 2000; n++) {
    const s = n / 10, bus = busWay(s);
    assert.ok(Math.abs(farAlong(bus.x, bus.z) - s) < 0.02);
    const deck = pontoon(s, 40), free = pontoon(s, 40, 10, s - 23);
    assert.ok(Math.hypot(deck.x - free.x, deck.z - free.z) < 0.001);
    const sn = Math.sin(deck.yaw), cs = Math.cos(deck.yaw);
    for (const [x, z, r] of trees) {
      const u = (x - deck.x) * cs - (z - deck.z) * sn, v = (x - deck.x) * sn + (z - deck.z) * cs;
      assert.ok(Math.hypot(Math.max(0, Math.abs(u) - RAFT.half[0]), Math.max(0, Math.abs(v) - RAFT.half[1])) > r + 0.18);
      for (const { at: [a, b] } of CREW) assert.ok(Math.hypot(a - u, b - v) > r + Math.SQRT2 * 0.3 + 0.31);
    }
  }
});

test('the bus and the pontoon float past the submerged bridge and the shed without touching either', () => {
  const w = start().world;
  function clear(p: { x: number; z: number; yaw: number }, s: number, y: number, half: readonly [number, number]) {
    const sn = Math.sin(p.yaw), cs = Math.cos(p.yaw);
    for (const side of [-1, 0, 1]) for (let j = -10; j <= 10; j++) {
      const u = side * half[0], v = j * half[1] / 10;
      const x = p.x + cs * u + sn * v, z = p.z - sn * u + cs * v;
      if (w.blocked(x, y, z, 0.16, 3.1, true)) assert.fail(`at ${s} m, ${x}, ${z} hits panel ${w.stopped} or post ${w.post}`);
    }
  }
  // The bus rides 1.55 m deep. Check the body 45 cm up at the lowest
  // point of its heave, including both ends of the 12.2 m drawn body.
  for (let n = 525; n <= 1050; n++) {
    const s = n / 5;
    for (const swing of [-0.6, -0.35, 0.85, 2.05, 2.4]) clear(busWay(s, swing), s, -40.77, [1.29, 6.1]);
    clear(pontoon(s, 40), s, -40.1, RAFT.half);
  }
});
