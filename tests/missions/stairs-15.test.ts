import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import { wound } from '../../src/sim/combat.ts';
import type { SimEvent, Vec3 } from '../../src/shared/types.ts';
import { beacon, PLACES, STAIRS } from '../../content/missions/15-open-gym/blanco.ts';
import { CUPBOARD, PUSH, type Side } from '../../content/missions/15-open-gym/stairs.ts';

// Blanco Hall fights on its stairs with the men it has: a cupboard comes down, one man holds the last door with his weight, and if he is
// let go there is no fight on the roof (content/missions/15-open-gym/stairs.ts).
const level = await levelFor('15-open-gym');
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const, NONE = { moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
const FLIGHT: Record<Side, Vec3> = { west: [-1342.5, 25.9, 224.1], east: [-1275.8, 25.9, 270.6] };
const DOORWAY: Record<Side, { at: Vec3; yaw: number }> = { west: { at: [-1338.808, 32.3, 223.083], yaw: -0.873 }, east: { at: [-1274.404, 32.3, 266.948], yaw: 0.061 } };
const inside = (side: Side, by: number): Vec3 => { const { at, yaw } = DOORWAY[side]; return [at[0] + Math.sin(yaw) * by, 32.4, at[2] + Math.cos(yaw) * by]; };
class House {
  g: Game; events: SimEvent[] = []; side: Side;
  /** Everybody is awake, and what was loud was on this side. Those with the food, the boy and the lawn are not what is asked here. */
  constructor(side: Side, players = 1) {
    this.side = side;
    this.g = new Game({ seed: 5, mission: '15-open-gym', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: CREW[id] })) }, level());
    this.tick(); this.g.runtime.act({ goto: 'officers' }); this.wait(1.4, [-1190, 24, 30]);
    // After a start in the middle of the mission the map of the ground is still being made, and as long as it does not reach here nobody finds a way.
    const { land } = this.g, all = PLACES.watch.slice(0, 3), known = () => { const from = land!.near(all[0], 4), to = from < 0 ? -1 : land!.near(STAIRS[side].foot, 1.6, land!.part[from]); if (to < 0) return false; land!.spread(from, 400, to); return !!land!.route(to) && all.every((q) => land!.near(q, 4) >= 0); };
    assert.ok(known() || this.wait(20, [-1190, 24, 30], known), 'the map reaches the house');
    const a = this.g.s.army, v = a.view;
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !/^hall\/(watch|edge|asleep)|^life/.test(a.groups[a.group[i]] ?? '')) this.g.runtime.retire(v.id[i]);
    this.g.s.director.enabled = false;
    const n = this.g.s.counters, [x, y, z] = STAIRS[side].foot;
    Object.assign(n, { 'hall/x': x, 'hall/y': y, 'hall/z': z, 'hall/last': this.g.s.time, 'hall/up': this.g.s.time, 'hall/shout': this.g.s.time });
  }
  tick(moveY = 0, yaw?: number) {
    for (const p of this.g.s.players) this.g.input(p.id, { ...NONE, moveY, yaw: yaw ?? p.yaw, seq: this.g.s.time + 1 });
    const { events } = this.g.tick(); this.events.push(...events); return events;
  }
  put(at: Vec3) { this.g.s.players.forEach((p, k) => { p.position = [at[0] + k * 0.3, this.g.world.groundHeight(at[0], at[2], at[1] + 0.6), at[2]]; p.velocity = [0, 0, 0]; }); }
  wait(seconds: number, at?: Vec3, until?: () => boolean) { for (let t = 0; t < seconds * 30; t++) { if (at) this.put(at); this.tick(); if (until?.()) return true; } return !until; }
  said(phase: string) { return this.events.some((e) => e.type === 'mission' && e.phase === phase); }
  hurts(amount: number) { return this.events.filter((e) => e.type === 'playerHurt' && e.amount === amount).length; }
  men(group: string) { const a = this.g.s.army, v = a.view, k = a.groups.indexOf(group), out: number[] = []; if (k > 0) for (let i = 0; i < v.count; i++) if (a.group[i] === k && a.hp[i] > 0) out.push(i); return out; }
  does(i: number) { return ANIMS[this.g.s.army.view.anim[i]]; }
  get keeper() { return this.g.s.army.view.id.indexOf(this.g.s.counters['hall/door/man']); }
  /** Up in the hut, in front of the shut door, and nobody of the watch behind them. */
  atDoor() {
    assert.ok(this.wait(40, STAIRS[this.side].foot, () => this.said('hall/door/shut')), 'somebody holds the door');
    for (const i of this.men('hall/watch')) if (i !== this.keeper) this.g.runtime.retire(this.g.s.army.view.id[i]);
    this.put(inside(this.side, 0.9));
  }
  /** Seconds they push until it gives. */
  push(most: number) { const { yaw } = DOORWAY[this.side]; for (let t = 0; t < most * 30; t++) { this.tick(1, yaw); if (this.said('hall/door/gives')) return t / 30; } return Infinity; }
}
test('nobody comes: both doors to the roof stand open, and the cupboards stand where they stood', () => {
  const r = new House('west'), c = r.g.world.course!;
  assert.deepEqual(c.state.opens?.map((o) => o[1]), [1, 1]);
  assert.ok(!r.said('hall/cupboard/west'));
});
for (const side of ['west', 'east'] as const) test(`the cupboard: one hears it first, and whoever is on the flight goes down with it: ${side}`, () => {
  const r = new House(side), stand = (): boolean => r.men('hall/watch').filter((i) => r.does(i) === 'brace' && Math.abs(r.g.s.army.view.y[i] - 26.53) < 0.3).length === 2;
  // From their room to the east stair they run 110 m through the house and round its furniture, which stops them since 31 December: 45.4 s, before 44.1.
  // This is how long the test waits, not something the scene promises.
  assert.ok(r.wait(side === 'east' ? 50 : 45, STAIRS[side].foot, stand), 'two stand behind it');
  r.g.s.players[0].health = 100;
  const from = r.events.length;
  r.put(FLIGHT[side]);
  assert.ok(r.wait(1, undefined, () => r.said('hall/cupboard/' + side)));
  r.wait(CUPBOARD.rocks); assert.equal(r.hurts(CUPBOARD.harm), 0, 'time to get out of its way');
  assert.ok(r.events.slice(from).some((e) => e.type === 'heave' && e.what === 'creak'), 'it creaks');
  r.wait(2.5); assert.equal(r.hurts(CUPBOARD.harm), 1, 'once');
  assert.ok(r.g.s.players[0].health > 0);
  // The way is free again.
  r.wait(1); const c = r.g.world.course!; assert.equal(c.overlap(...(FLIGHT[side] as [number, number, number]), 0.4, 1.8), 0);
});
test('the cupboard: back round the corner in time, and it was only a noise', () => {
  const r = new House('west');
  assert.ok(r.wait(45, STAIRS.west.foot, () => r.men('hall/watch').filter((i) => r.does(i) === 'brace' && Math.abs(r.g.s.army.view.y[i] - 26.53) < 0.3).length === 2));
  r.put(FLIGHT.west); r.wait(1.2); r.put(STAIRS.west.foot); r.wait(5, STAIRS.west.foot);
  assert.ok(r.said('hall/cupboard/west')); assert.equal(r.hurts(CUPBOARD.harm), 0);
});
for (const side of ['west', 'east'] as const) test(`the last door: it gives under one of them, he asks for his life, and nobody fights on the roof: ${side}`, () => {
  const r = new House(side); r.atDoor();
  const s = r.push(8); assert.ok(s > PUSH - 0.3 && s < PUSH + 1.5, s + ' s');
  r.wait(2.4); assert.equal(r.does(r.keeper), 'cower');
  assert.ok(r.wait(16, undefined, () => r.said('hall/spared')), 'he runs and says it');
  r.wait(1);
  const top = [...r.men('hall/edge'), ...r.men('hall/asleep'), r.keeper]; assert.ok(top.length >= 3); assert.ok(top.every((i) => r.does(i) === 'cower'), top.map((i) => r.does(i)).join());
  const before = r.g.s.players[0].health; r.wait(8, [-1326.6, 32.25, 211.4]); assert.ok(r.g.s.players[0].health >= before, 'nobody touches them');
});
test('the last door: two push faster than one, and nobody pushes for him', () => {
  const two = new House('west', 2); two.atDoor(); assert.ok(two.push(8) < PUSH * 0.8);
  const none = new House('west'); none.atDoor(); none.wait(6, inside('west', 3)); assert.ok(!none.said('hall/door/gives'));
});
test('the last door: whoever has to go down again in between does not begin anew', () => {
  const r = new House('west'); r.atDoor(); assert.equal(r.push(PUSH / 2), Infinity);
  r.wait(25, STAIRS.west.foot); assert.ok(!r.said('hall/door/gives'));
  r.put(inside('west', 0.9)); const s = r.push(8); assert.ok(s < PUSH * 0.75, s + ' s');
});
test('the last door: whoever is shot for it has said nothing to anybody', () => {
  const r = new House('west'); r.atDoor(); r.push(8); r.wait(2);
  wound(r.g, r.keeper, 500, [0, 0, 0], 'bullet'); r.wait(12);
  assert.ok(r.said('hall/door/dead')); assert.ok(!r.said('hall/spared'));
});
test('the top landing: nobody walks off it beside the last flight', () => {
  for (const [side, x, z, yaw] of [['west', -1339.74, 225.96, -4.015], ['east', -1272.66, 269.41, -3.081]] as const) {
    const r = new House(side), s = Math.sin(yaw), c = Math.cos(yaw);
    r.put([x + s * 1.2, 32.25, z + c * 1.2]);
    // Towards the well, for two seconds. Forward is -sin, -cos.
    for (let t = 0; t < 60; t++) r.tick(1, yaw);
    assert.ok(Math.abs(r.g.s.players[0].position[1] - 32.25) < 0.1, `${side} ${r.g.s.players[0].position}`);
  }
});
test('the sign: from below in front of the shut door, up there on it, and after it the banner', () => {
  const r = new House('west'), at = () => { r.tick(); return beacon(r.g.runtime) as Vec3; }, near = (p: Vec3, q: Vec3) => Math.hypot(p[0] - q[0], p[2] - q[2]) < 0.1; r.atDoor();
  assert.ok(near(at(), inside('west', -0.45)));
  r.put([STAIRS.west.foot[0], 29.4, STAIRS.west.foot[2]]); assert.ok(near(at(), inside('west', 0.75)));
  r.put(inside('west', 0.9)); r.push(8); r.wait(0.5); assert.equal(beacon(r.g.runtime), 'banner');
});
