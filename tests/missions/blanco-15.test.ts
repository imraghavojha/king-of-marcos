import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { route } from '../../tools/lab/route.ts';
import { ANIMS, UNITS } from '../../src/shared/constants.ts';
import { Button, type SimEvent, type Snapshot, type UnitId, type Vec3 } from '../../src/shared/types.ts';
import { beacon, CASK, doorstep, DUTY, HOUSE, indoors, OPEN, PLACES, STAIRS } from '../../content/missions/15-open-gym/blanco.ts';
import { areas } from '../../content/missions/15-open-gym/places.ts';
import { inside } from '../../src/sim/region.ts';
import { poses } from '../../src/sim/roles.ts';
import { openGym } from '../../src/client/stage/missions/15.ts';
import { common } from '../../src/client/stage/common.ts';
import { Timeline } from '../../src/client/stage/score.ts';

// The act "officers": Blanco Hall has a plan for the day somebody comes, and every way up is a hole in it. Everybody here walks on his own
// legs, over the ground as it is, so that a way which only exists on paper fails.
const level = await levelFor('15-open-gym');
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
const AWAY: Vec3 = [-1190, 24, 30];
const NONE = { moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
type How = 'crouch' | 'jog' | 'sprint';
class Run {
  g: Game; events: SimEvent[] = []; snap!: Snapshot; hurt = 0;
  constructor(players = 1, seed = 5, from = AWAY, left: UnitId[] = []) {
    this.g = new Game({ seed, mission: '15-open-gym', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: CREW[id] })) }, level());
    this.tick(); this.g.runtime.act({ goto: 'officers' });
    for (const unit of left) this.g.runtime.act({ spawn: { unit, at: [from[0] + 6, from[1], from[2] + 9], count: 2, group: 'left' } });
    this.put(from); this.wait(1.4, from);
    assert.equal(this.g.s.objective?.id, 'officers');
    // What happens on the lawn is not what is asked here.
    if (!left.length) this.clear();
  }
  /** Nobody outside, as if they had fought well. */
  clear() { const a = this.g.s.army, v = a.view; for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !/^(hall|life)/.test(a.groups[a.group[i]] ?? '')) this.g.runtime.retire(v.id[i]); this.g.s.director.enabled = false; }
  tick(inputs: (typeof NONE | undefined)[] = []) {
    for (const [i, p] of this.g.s.players.entries()) { if (p.health < 100) { this.hurt += p.health > 0 ? 100 - p.health : 0; p.health = 100; } this.g.input(p.id, { ...(inputs[i] ?? { ...NONE, yaw: p.yaw }), seq: this.g.s.time + 1 }); }
    const { snapshot, events } = this.g.tick(); this.snap = snapshot; this.events.push(...events);
    return events;
  }
  put(at: Vec3, who?: number) { this.g.s.players.forEach((p, i) => { if (who === undefined || who === i) { p.position = [at[0] + (who === undefined ? i * 0.7 : 0), this.g.world.groundHeight(at[0], at[2], at[1] + 0.6), at[2]]; p.velocity = [0, 0, 0]; } }); }
  /** Stands there, whatever comes. */
  wait(seconds: number, at?: Vec3, until?: () => boolean) { for (let t = 0; t < seconds * 30; t++) { if (at) this.put(at); this.tick(); if (until?.()) return true; } return false; }
  /**
   * On foot to each of these places, point by point, and fails when he does not get there. Returns the seconds it took. The legs of the lab are
   * not used: below 2.2 m/s they take themselves for stuck, and jump. These here only jump where the next point is a ledge.
   */
  walk(to: Vec3[], how: How, who = 0) {
    const from = this.g.s.time, p = this.g.s.players[who];
    for (const q of to) {
      let way: Vec3[] = [], k = 0, planned = -999, last = 9e9, since = this.g.s.time;
      // One step after the other, where it is narrow.
      const close = off(p.position, q) < 1.3 ? 0.22 : 0.8;
      for (const began = this.g.s.time; ;) {
        const now = this.g.s.time, at = p.position;
        if (off(at, q) < close && Math.abs(at[1] - q[1]) < 0.6) break;
        assert.ok(now - began < 75 * 30, `no way to ${q}, still at ${at.map((v) => v.toFixed(1))}`);
        if (close < 0.8) way = [q];
        if (!way.length || (now - since > 45 && now - planned > 45 && p.stance !== 'air' && p.stance !== 'mantle')) { way = [...route(this.g.world, at, q, 0.5, 60_000, 1.2, true).points.slice(1), q]; k = 0; planned = since = now; last = 9e9; }
        while (k < way.length - 1 && off(at, way[k]) < (how === 'crouch' ? 0.2 : 0.4) && Math.abs(at[1] - way[k][1]) < 0.7) { k++; last = 9e9; }
        const n = way[k], far = off(at, n); if (far + Math.abs(n[1] - at[1]) < last - 0.05) { last = far + Math.abs(n[1] - at[1]); since = now; }
        const f = { ...NONE, moveY: 1, yaw: Math.atan2(at[0] - n[0], at[2] - n[2]) };
        if (how === 'crouch') f.buttons |= Button.crouch; else if (how === 'sprint') f.buttons |= Button.sprint;
        // A high ledge at once, a step only when the legs do not find it by themselves.
        if (now % 2 === 0 && far < 1.6 && (n[1] > at[1] + 1 || (n[1] > at[1] + 0.45 && now - since > 12))) f.buttons |= Button.jump;
        const all: (typeof NONE)[] = []; all[who] = f; this.tick(all);
      }
    }
    return (this.g.s.time - from) / 30;
  }
  /** Holds use until the rope gives way, or for so long. */
  cut(seconds = 9) { for (let t = 0; t < seconds * 30 && !this.said('banner/down'); t++) this.tick(this.g.s.players.map(() => ({ ...NONE, buttons: Button.use }))); return this.said('banner/down'); }
  use(prop: string, seconds = 4) { for (let t = 0; t < seconds * 30 && !this.g.s.used.includes(prop); t++) this.tick([{ ...NONE, buttons: Button.use }]); assert.ok(this.g.s.used.includes(prop), prop); }
  count(phase: string) { return this.events.filter((e) => e.type === 'mission' && e.phase === phase).length; }
  said(phase: string) { return this.count(phase) > 0; }
  men(group: string) {
    const a = this.g.s.army, v = a.view, k = a.groups.indexOf(group), out: { i: number; at: Vec3; anim: string; pose: number }[] = [];
    if (k > 0) for (let i = 0; i < v.count; i++) if (a.group[i] === k && a.hp[i] > 0) out.push({ i, at: [v.x[i], v.y[i], v.z[i]], anim: ANIMS[v.anim[i]], pose: v.pose[i] });
    return out;
  }
  /** A bang at a place, as if somebody had fired there. */
  /** What casks alone have done to anybody. */
  get crushed() { return this.events.filter((e) => e.type === 'playerHurt' && e.amount === CASK.harm && Math.min(off(e.from, STAIRS.west.well), off(e.from, STAIRS.east.well)) < 0.1).length; }
  bang(at: Vec3) { const p = this.g.s.players[0], was = [...p.position] as Vec3; p.position = [at[0], this.g.world.groundHeight(at[0], at[2], at[1] + 0.6), at[2]]; for (let t = 0; t < 40; t++) if (this.tick([{ ...NONE, pitch: 1.2, buttons: Button.fire }]).some((e) => e.type === 'shot')) break; p.position = was; }
  kill(group: string) { for (const m of this.men(group)) this.g.runtime.retire(this.g.s.army.view.id[m.i]); }
}
const off = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const HUT: Record<'west' | 'east', Vec3> = { west: STAIRS.west.out, east: STAIRS.east.out };
const ROPE: Vec3 = [-1326.6, 32.25, 211.4];
const LOBBY: Vec3 = [-1331.2, 23.67, 217.7];
/** Until the man at the head of the west stair has just turned away. */
const away = (r: Run) => r.wait(DUTY.round + 1, undefined, () => { const t = r.g.runtime.elapsed % DUTY.round; return t > DUTY.looks + 0.5 && t < DUTY.looks + 1.5; });

test('the outline: whoever is inside is inside, and a balcony is not', () => {
  for (const p of [STAIRS.west.foot, STAIRS.east.foot, doorstep.portal, PLACES.switch, PLACES.plan, areas.banner.center]) assert.ok(inside(HOUSE, ...p), String(p));
  for (const p of [[-1322.3, 23.6, 208.6], areas.lawn.center, PLACES.balcony, doorstep.back] as Vec3[]) assert.ok(!indoors({ position: p } as never), String(p));
});
test('the way up is held: whoever comes from the captain does not send the men of this act home, and meets them', () => {
  // Where the captain goes down. left = [] would clear the lawn, and the lawn is what is asked.
  const from: Vec3 = [-1218, 20.1, 51], r = new Run(1, 5, from, ['levy']), flee = poses.indexOf('flee');
  for (const [group, at] of [['readmen', areas.slope.center], ['colours', areas.fire.center], ['door', areas.portal.center]] as const) {
    const men = r.men(group); assert.ok(men.length >= 2, group);
    for (const m of men) { assert.notEqual(m.pose, flee, `${group} runs`); assert.ok(off(m.at, at) < 25, `${group} at ${m.at.map((v) => v.toFixed(0))}`); }
  }
  // The levy of the field does run.
  assert.ok(r.men('left').every((m) => m.pose === flee));
  const way = route(r.g.world, from, doorstep.portal, 1.5, 90_000).points;
  for (const at of [areas.slope.center, areas.fire.center]) assert.ok(Math.min(...way.map((q) => off(q, at))) < 20, String(at));
});
test('three doors stand open, and through each of them one gets to the rope', () => {
  const r = new Run(), w = r.g.world;
  for (const { id, at } of OPEN) assert.ok(!w.around(at[0], at[2], 0.5).some((j) => w.boxes[j].panel.kind === 'door' && w.hp[j] > 0 && Math.abs(w.boxes[j].panel.center[1] - at[1]) < 0.4), id);
  for (const group of ['watch', 'mess', 'boy', 'clerk', 'edge', 'asleep', 'head']) r.kill('hall/' + group);
  r.put([-1320.4, 23.6, 206.6]); assert.ok(r.walk([doorstep.portal, STAIRS.west.foot, HUT.west, ROPE], 'jog') < 45);
  r.put(doorstep.back); assert.ok(r.walk([STAIRS.east.foot, HUT.east, ROPE], 'jog') < 80);
  assert.ok(r.cut() && !r.wait(6, undefined, () => r.g.s.objective?.id === 'officers' && false));
  assert.equal(r.g.s.objective?.id, 'ridge');
});
test('nobody comes: they eat, talk and nod, and nobody is up', () => {
  const r = new Run(); r.wait(100, AWAY);
  assert.ok(!r.said('hall/shout') && !r.said('hall/bell') && !r.said('hall/in'));
  assert.ok(r.count('hall/boy/wakes') >= 5 && r.count('hall/boy/wakes') <= 7 && r.said('hall/edge/looks'));
  for (const [group, n] of [['watch', 4], ['mess', 3], ['boy', 1], ['clerk', 1], ['edge', 1], ['asleep', 1], ['head', 1]] as const) { assert.equal(r.men('hall/' + group).length, n, group); assert.ok(r.men('hall/' + group).every((m) => m.pose > 0), group); }
});
test('way 1, the front stair: past the table on all fours, wait until he turns away, and nobody ever knows', () => {
  const r = new Run(); r.put([-1320.4, 23.6, 206.6]);
  r.wait(17, undefined, () => r.g.runtime.elapsed % 16 < 1);
  r.walk([doorstep.portal, LOBBY, STAIRS.west.foot], 'crouch');
  assert.ok(!r.said('hall/shout'), 'past the mess and the boy');
  r.walk([[-1339.8, 26.53, 219.6]], 'crouch');
  assert.ok(away(r)); r.walk([HUT.west], 'crouch');
  assert.ok(!r.said('hall/shout') && !r.said('hall/bell'), 'past the man at the head of the stair');
});
test('way 1, loud: the bell, the watch at the head of the stair, and casks; the wall side is safe', () => {
  const r = new Run(); r.put(STAIRS.west.foot); r.bang(STAIRS.west.foot);
  for (const m of [...r.men('hall/mess'), ...r.men('hall/head')]) r.g.runtime.retire(r.g.s.army.view.id[m.i]);
  const { well } = STAIRS.west, near = r.g.world;
  // Two places on the same stair, one at the rail and one along the wall.
  const spot = (d0: number, d1: number) => { for (let a = 0; a < 64; a++) for (let d = d0; d < d1; d += 0.1) { const x = well[0] + d * Math.cos(a / 10.2), z = well[2] + d * Math.sin(a / 10.2), y = near.groundHeight(x, z, 24.2); if (y > 20.7 && y < 23.8 && !near.blocked(x, y, z, 0.28, 1.7)) return [x, y, z] as Vec3; } throw new Error('no such place'); };
  const rail = spot(1.0, 1.5), wall = spot(1.8, 2.4);
  assert.ok(r.wait(25, wall, () => r.said('hall/cask/west')), 'a cask comes');
  r.wait(CASK.warns + CASK.falls, wall); assert.equal(r.crushed, 0, 'along the wall');
  const n = r.count('hall/cask/west'); assert.ok(r.wait(CASK.every + 1, rail, () => r.count('hall/cask/west') > n)); r.wait(CASK.warns + CASK.falls, rail);
  assert.equal(r.crushed, 1, 'at the rail');
  r.wait(60, wall); assert.ok(r.count('hall/cask/west') <= CASK.most, 'they run out of casks');
});
test('way 2, the other stair: the watch sits on the one that was loud', () => {
  const r = new Run(); r.put(doorstep.portal); r.bang(STAIRS.west.foot); r.kill('hall/mess'); r.kill('hall/edge'); r.kill('hall/head'); r.kill('hall/asleep');
  r.put(doorstep.back); assert.ok(r.wait(30, doorstep.back, () => r.men('hall/watch').every((m) => off(m.at, STAIRS.west.well) < 5)), 'all of them west');
  // Those who came to the back door while he stood there are another matter.
  r.clear(); r.hurt = 0; r.walk([STAIRS.east.foot, HUT.east], 'crouch');
  assert.equal(r.hurt, 0); assert.ok(r.men('hall/watch').every((m) => off(m.at, STAIRS.west.well) < 5));
  assert.ok(!r.said('hall/cask/east'));
});
test('way 2, the wrong way round: loud in the east, and they come over', () => {
  const r = new Run(); r.put(STAIRS.east.foot); r.bang([-1275.4, 26.53, 266.8]); r.put(AWAY);
  assert.ok(r.wait(50, AWAY, () => r.men('hall/watch').every((m) => off(m.at, STAIRS.east.well) < 6)), JSON.stringify(r.men('hall/watch').map((m) => m.at.map(Math.round))));
  assert.ok(r.said('hall/post/east'));
});
test('a bottle: before the bell one man goes and looks, after the bell all of them do', () => {
  const r = new Run(), throwIt = (at: Vec3) => { r.g.s.players[0].position = [at[0], at[1], at[2]]; r.g.s.players[0].holding = 'bottle'; r.g.s.players[0].stance = 'crouch'; for (let t = 0; t < 90; t++) if (r.tick([{ ...NONE, yaw: 0, pitch: -1.2, buttons: Button.crouch | (t < 20 ? Button.throwItem : 0) }]).some((e) => e.type === 'clatter')) return true; return false; };
  assert.ok(throwIt([-1338.4, 29.39, 212.4])); r.put(AWAY);
  assert.ok(r.said('hall/odd') && !r.said('hall/shout'));
  assert.ok(r.wait(16, AWAY, () => r.men('hall/watch').some((m) => off(m.at, [-1338.4, 0, 212.4]) < 3 && m.anim === 'kneel')), 'he kneels where it broke');
  assert.ok(r.wait(20, AWAY, () => off(r.men('hall/watch')[0].at, [-1338.4, 0, 212.4]) > 8), 'and goes back');
  r.put(STAIRS.west.foot); r.bang(STAIRS.west.foot); r.put(AWAY); assert.ok(r.wait(20, AWAY, () => r.count('hall/post/west') === 1));
  r.wait(6, AWAY); assert.ok(throwIt(STAIRS.east.foot)); r.put(AWAY);
  assert.ok(r.wait(8, AWAY, () => r.said('hall/post/east')));
});
test('way 3, the light: two of them have to go down to the cellar, and there are two fewer on the stair', () => {
  const r = new Run(); r.put(STAIRS.west.foot); r.bang(STAIRS.west.foot); r.kill('hall/mess'); r.put(AWAY); r.wait(14, AWAY);
  const n = r.men('hall/watch').length; assert.equal(n, 4);
  r.put([PLACES.switch[0] + 0.8, PLACES.switch[1], PLACES.switch[2] + 0.8]); r.use('hall/switch');
  assert.ok(r.said('hall/dark') && r.g.s.lightsOut);
  r.put([-1356, 17.95, 186]); r.put(AWAY); assert.ok(r.wait(8, AWAY, () => r.said('hall/lantern')));
  assert.ok(r.wait(60, AWAY, () => r.said('hall/light')), 'they find the switch');
  // One of them came from the landing with the cupboard, the other from the head of the stair.
  assert.ok(!r.g.s.lightsOut); assert.ok(r.wait(8, AWAY, () => r.men('hall/watch').filter((m) => off(m.at, PLACES.switch) < 6).length === 2), 'two of them');
  assert.ok(r.g.s.props.find((p) => p.id === 'hall/switch')!.active, 'it can be done again');
  r.g.s.players[0].position = [PLACES.switch[0] + 0.8, PLACES.switch[1], PLACES.switch[2] + 0.8]; r.kill('hall/watch'); r.g.s.used = r.g.s.used.filter((u) => u !== 'hall/switch'); r.use('hall/switch');
  assert.equal(r.count('hall/dark'), 2); r.wait(20, AWAY); assert.ok(r.g.s.lightsOut, 'nobody left to find it');
});
test('way 4, the builders\' stair: whoever runs has the pans round his ankles, whoever crouches does not', () => {
  const foot: Vec3 = [-1353.4, 23.67, 193.4], wall: Vec3[] = [[-1353.7, 23.67, 192.1], [-1354.6, 23.67, 192.2], [-1355, 24, 192.6], [-1355.9, 24.7, 192.9], [-1356.6, 25.1, 192.7], [-1356.7, 25.2, 192.1], [-1356.4, 25.4, 191.7], [-1355.8, 25.8, 191.6], [-1355.4, 26.1, 191.6]];
  const quiet = new Run(); quiet.put(foot); quiet.walk(wall, 'crouch');
  assert.ok(!quiet.said('hall/pans/1') && !quiet.said('hall/pans/2') && !quiet.said('hall/shout'));
  const loud = new Run(); loud.put(foot); loud.walk(wall, 'jog');
  assert.ok(loud.said('hall/pans/1') && loud.said('hall/shout'));
  const cut = new Run(); cut.put([-1355.4, 24.4, 192.3]); cut.use('hall/strings'); cut.put(foot); cut.walk(wall, 'jog');
  assert.ok(!cut.said('hall/pans/1'));
  assert.ok(route(cut.g.world, wall[8], [-1354.53, 32.25, 191.1], 1, 20_000, 1.2, true).reached, 'and it goes on to the roof');
});
test('way 5, the balconies: he looks over the edge now and then, and only then', () => {
  const lawn: Vec3 = [-1300, 23.6, 228], top: Vec3 = [-1303.6, 29.39, 236.8], t0 = (r: Run) => r.g.runtime.elapsed % 91;
  const free = new Run(); assert.ok(free.wait(100, AWAY, () => t0(free) > 58 && t0(free) < 60)); free.put(lawn); free.walk([PLACES.balcony, top], 'jog');
  assert.ok(!free.said('hall/shout'), 'while he walks back');
  const seen = new Run(); assert.ok(seen.wait(100, AWAY, () => t0(seen) > 47.5 && t0(seen) < 49)); seen.wait(9, lawn);
  assert.ok(seen.said('hall/shout'), 'while he looks');
});
test('way 5, further: through the top floor to the last steps of the front stair, behind their backs', () => {
  const r = new Run(); r.put(STAIRS.east.foot); r.bang([-1275.4, 26.53, 266.8]); r.put(AWAY);
  assert.ok(r.wait(50, AWAY, () => r.men('hall/watch').every((m) => off(m.at, STAIRS.east.well) < 6)));
  r.kill('hall/head'); r.kill('hall/asleep'); r.kill('hall/edge'); r.put([-1303.6, 29.39, 236.8]); r.hurt = 0;
  assert.ok(r.walk([[-1340.5, 29.39, 224.4], HUT.west, ROPE], 'jog') < 45); assert.equal(r.hurt, 0);
});
test('way 6, their own stair: bring it down, and all of them stand at the edge and look', () => {
  const r = new Run(), w = r.g.world, j = w.around(-1325.9, 257.1, 0.4).find((j) => w.boxes[j].panel.kind === 'column' && w.boxes[j].panel.half[1] > 4.5)!;
  r.g.runtime.act({ collapse: w.boxes[j].b, panels: [j - w.panelBase(w.boxes[j].b)!] });
  assert.ok(r.wait(3, AWAY, () => r.said('hall/crash')) && !r.said('hall/bell'));
  assert.ok(r.wait(30, AWAY, () => r.men('hall/watch').every((m) => m.at[1] > 32 && PLACES.south.some((q) => off(m.at, q) < 1))), 'on the roof, at the south edge');
  const [near] = r.men('hall/watch'); assert.ok(off(near.at, STAIRS.east.out) > 30);
});
test('way 6, up their stair: the bell calls the man away from its head', () => {
  const r = new Run(), foot: Vec3 = [-1329, 22.2, 263.2], head: Vec3 = [-1317.7, 33.4, 246.9];
  r.put(foot); r.bang(STAIRS.west.foot); r.put(foot); r.wait(12, foot);
  assert.ok(off(r.men('hall/head')[0]?.at ?? PLACES.mast[2], PLACES.head) > 12);
  assert.ok(r.walk([head], 'jog') < 25);
});
test('the boy: shot on his way there is no bell; without a hammer he has to run up and say it', () => {
  const r = new Run(); r.put(doorstep.portal); r.bang(doorstep.portal); assert.ok(r.wait(2, AWAY, () => r.said('hall/shout')));
  r.kill('hall/boy'); r.wait(25, AWAY); assert.ok(r.said('hall/stopped') && !r.said('hall/bell') && !r.said('hall/up') && !r.said('hall/watch/up'));
  const q = new Run(); q.put([PLACES.bell[0] + 0.7, 26.53, PLACES.bell[2] - 0.7]); q.g.s.players[0].stance = 'crouch';
  for (let t = 0; t < 60 && !q.g.s.used.includes('hall/hammer'); t++) q.tick([{ ...NONE, buttons: Button.use | Button.crouch }]);
  assert.ok(q.g.s.used.includes('hall/hammer') && !q.said('hall/shout'));
  q.put(doorstep.portal); q.bang(doorstep.portal);
  const t0 = q.g.s.time; assert.ok(q.wait(12, AWAY, () => q.said('hall/silent')) && !q.said('hall/bell'));
  assert.ok(q.wait(40, AWAY, () => q.said('hall/told')) && q.said('hall/watch/up') && !q.said('hall/bell')); assert.ok((q.g.s.time - t0) / 30 > 12, 'that took a while');
});
test('the bell can be rung by anybody, with a bullet', () => {
  const r = new Run(), k = r.g.mission.props!.findIndex((p) => p.id === 'hall/bell'); r.wait(1, AWAY); r.g.runtime.activate(k); r.wait(1, AWAY);
  assert.ok(r.said('hall/watch/up') && r.count('hall/bell') >= 1 && r.said('hall/post/west'));
});
test('the plan on the table: the clerk burns it unless somebody was there first, and it shows the stair that is free', () => {
  const r = new Run(); r.put([-1280.6, 26.53, 251.6]); r.g.s.players[0].stance = 'crouch'; r.kill('hall/clerk'); r.use('hall/plan'); r.bang(STAIRS.west.foot); r.put(AWAY); r.wait(12, AWAY);
  r.put(LOBBY); r.tick(); const at = r.g.s.objective!.target!; assert.ok(off(at, STAIRS.east.foot) < 0.1, String(at));
  const q = new Run(); q.bang(STAIRS.west.foot); q.wait(30, AWAY); assert.ok(q.said('hall/burnt') && !q.g.s.props.find((p) => p.id === 'hall/plan')!.active);
});
test('those on the lawn do not come in: they hold the doors, and they are awake again when somebody comes out', () => {
  const r = new Run(); r.g.runtime.act({ spawn: { unit: 'levy', at: [-1312, 23.6, 204], count: 3, group: 'lawnmen' } }); r.put([-1318, 23.6, 206]); r.wait(1);
  assert.ok(r.men('lawnmen').some((m) => !m.pose));
  r.put([-1331.2, 23.67, 217.7]); r.wait(4, [-1331.2, 23.67, 217.7]);
  assert.ok(r.said('hall/bag') && r.men('lawnmen').filter((m) => !inside(HOUSE, ...m.at)).every((m) => m.pose > 0));
  r.put([-1318, 23.6, 206]); r.wait(5, [-1318, 23.6, 206]); assert.ok(r.men('lawnmen').some((m) => !m.pose), 'he is out again');
});
test('four players: more of them, and the banner falls for everybody', () => {
  const r = new Run(4); assert.equal(r.men('hall/watch').length, 8);
  r.g.s.players.forEach((_, i) => r.put([STAIRS.west.foot[0], 23.67, STAIRS.west.foot[2] - i * 0.5], i)); r.bang(STAIRS.west.foot);
  // One stays in the west and is loud, one goes up in the east.
  r.put(doorstep.back, 3); r.put(AWAY, 2); r.put(AWAY, 1); r.wait(12);
  r.walk([STAIRS.east.foot, HUT.east], 'crouch', 3); assert.ok(r.men('hall/watch').filter((m) => m.pose).every((m) => off(m.at, STAIRS.east.well) > 20));
  r.g.s.players.forEach((_, i) => r.put(ROPE, i)); assert.ok(r.cut()); r.wait(6); assert.equal(r.g.s.objective?.id, 'ridge');
});
test('save and restore: the house goes on where it was, and does the same again', () => {
  const r = new Run(); r.put(STAIRS.west.foot); r.bang(STAIRS.west.foot); r.wait(4, AWAY);
  const save = r.g.save(), look = () => ['watch', 'mess', 'boy', 'edge', 'head'].map((g) => r.men('hall/' + g).map((m) => [...m.at.map((v) => v.toFixed(2)), m.anim, m.pose].join()).join(';')).join('|');
  // From the save both times: after a restart the ways through what is broken open again within two seconds, see remap() in src/sim/acts.ts.
  // And not from the first one: it numbers the ground anew, and men go a hand's breadth beside where they went.
  r.g.restore(save); r.wait(1, AWAY); r.g.restore(save); r.wait(12, AWAY); const one = look(), post = r.g.s.counters['hall/post']; r.g.restore(save); r.wait(12, AWAY);
  assert.equal(r.g.s.counters['hall/post'], post); assert.equal(look(), one);
});
test('the beacon leads: the nearer door, then the nearer stair floor by floor, then the rope', () => {
  const r = new Run(), at = (p: Vec3) => { r.put(p); r.tick(); return r.g.s.objective!.target!; };
  assert.ok(off(at([-1284, 21, 196]), doorstep.portal) < 0.1); assert.ok(off(at([-1284, 18, 283]), doorstep.back) < 0.1);
  assert.deepEqual(at(LOBBY), STAIRS.west.foot); assert.equal(at(STAIRS.west.foot)[1], 26.53); assert.equal(at([-1339.8, 26.53, 223.92])[1], 29.39); assert.deepEqual(at([-1339.8, 29.39, 223.92]), STAIRS.west.out);
  assert.deepEqual(at([-1356, 17.95, 186]).map((v) => +v.toFixed(2)), [-1339.8, 17.95, 223.92]); assert.equal(at([-1274.33, 17.95, 268.25])[1], 20.81); assert.deepEqual(at([-1295, 26.53, 251]), [-1274.33, 26.53, 268.25]); assert.ok(off(at([-1330, 32.25, 216]), areas.banner.center) < 0.1);
  assert.equal(typeof beacon, 'function'); assert.ok(UNITS.length);
});
test('across the field: whoever is still there runs home, and everybody has two boxes and a horse', () => {
  const middle: Vec3 = [-1284, 21.9, -5];
  for (const crew of [1, 4]) {
    const r = new Run(crew, 5, middle, ['levy', 'spearman']), { g } = r, { s } = g, v = s.army.view, k = s.army.groups.indexOf('left');
    let men = 0; for (let i = 0; i < v.count; i++) if (s.army.group[i] === k && s.army.hp[i] > 0) { men++; assert.equal(v.pose[i], poses.indexOf('flee'), 'he runs'); }
    assert.ok(men > 0); assert.equal(s.counters.regroup, undefined, 'and he does not come back'); assert.equal(s.director.enabled, false, 'nobody else comes');
    const horses = s.vehicles.filter((c) => c.tag?.startsWith('hall/horse/'));
    assert.equal(horses.length, crew);
    const spots = horses.map((h) => [...h.position] as Vec3);
    for (const at of spots) assert.ok(s.players.some((p) => off(p.position, at) < 24));
    assert.ok(s.pickups.filter((q) => q.reward === 'ammo' && s.players.some((p) => off(p.position, q.position) < 16)).length >= 2 * crew);
    // A horse is in its own way, so they step aside first.
    horses.forEach((h, n) => { h.position = [-1262, 60, 10 + 5 * n]; }); r.tick();
    for (const [x, y, z] of spots) assert.ok(!g.world.blocked(x, y + 0.4, z, 0.6, 1.3), 'a horse has room');
  }
  assert.ok(!new Run(1, 5, [-1322, 22, 196]).g.s.vehicles.some((c) => c.tag?.startsWith('hall/horse/')), 'nobody who stands at the house gets one');
});
test('whoever falls on the stair begins again in the house, alone and four', () => {
  for (const crew of [1, 4]) {
    const r = new Run(crew), { g } = r;
    r.put(LOBBY); r.wait(3, LOBBY);
    assert.ok(g.s.counters['hall/saved'] !== undefined);
    g.s.army.hp.fill(0); r.put([-1339.6, 26.53, 224]);
    g.s.players.forEach((p) => { p.health = 0; p.stance = 'dead'; }); g.s.retry = true;
    r.events.length = 0; const { events } = g.tick(); assert.ok(events.some((e) => e.type === 'mission' && e.phase === 'restore'));
    for (const p of g.s.players) { assert.ok(p.health > 0); assert.ok(off(p.position, LOBBY) < 14 && Math.abs(p.position[1] - LOBBY[1]) < 1.2, `${p.position}`); }
    assert.equal(g.s.objective?.id, 'officers'); assert.ok(g.s.army.hp.some((h) => h > 0), 'and so do those who live there');
  }
});
test('the stairs hold a fight, not a charge, and when a flight is gone the sign shows the other one', () => {
  const r = new Run(), w = r.g.world, last = [...w.around(STAIRS.west.well[0], STAIRS.west.well[2], 3.5)].filter((j) => w.boxes[j].panel.kind === 'stair' && w.boxes[j].owner === j).sort((a, b) => w.boxes[b].panel.center[1] - w.boxes[a].panel.center[1]);
  assert.equal(last.length, 10); assert.ok(last.every((j) => w.hp[j] > 20 * 144), 'twenty shells of the automatic shotgun');
  r.put(LOBBY); r.tick(); assert.deepEqual(r.g.s.objective!.target, STAIRS.west.foot);
  r.g.runtime.act({ collapse: w.boxes[last[1]].b, panels: [last[1] - w.panelBase(w.boxes[last[1]].b)!] }); r.put(LOBBY); r.tick(); assert.deepEqual(r.g.s.objective!.target, [STAIRS.east.foot[0], 23.67, STAIRS.east.foot[2]]);
});
test('somebody who joins late sees the same: the doors, the bell, the plan, the casks, the pans, the lantern', () => {
  const r = new Run(), m = level().mission, early = new Timeline();
  /** What stands there for somebody who was there all the time, and for somebody who has come just now. */
  const see = (at: Vec3) => {
    r.put(at); r.tick(); const snap = structuredClone(r.snap), old = early.read(m, snap, r.events), late = new Timeline().read(m, snap, []);
    for (const f of [old, late]) { common(f, null, 1); openGym(f); for (const n of f.notes) assert.ok([...n.position, n.yaw, n.pitch ?? 0, n.roll ?? 0, n.size ?? 1].every(Number.isFinite), n.key); }
    const mine = (f: typeof old) => f.notes.filter((n) => n.key.startsWith('hall/'));
    assert.deepEqual(mine(late), mine(old)); assert.ok(mine(old).length < 70, 'too many things');
    return new Map(mine(old).map((n) => [n.key, n]));
  };
  const lawn = see([-1318, 23.6, 204]); assert.ok(lawn.has('hall/spill') && lawn.has('hall/porch0'), 'light falls out of the door that is open');
  assert.ok(see(doorstep.back).has('hall/prop'));
  let at = see(STAIRS.west.foot); assert.ok(at.has('hall/bell') && at.has('hall/hammerHead') && at.has('hall/stack/west0') && !at.has('hall/cask/west'));
  assert.ok(see(PLACES.plan).has('hall/page0')); assert.ok(see([-1353.4, 23.67, 193.4]).has('hall/string0'));
  r.kill('hall/mess'); r.put(STAIRS.west.foot); r.bang(STAIRS.west.foot);
  assert.ok(r.wait(9, STAIRS.west.foot, () => r.said('hall/bell'))); at = see(STAIRS.west.foot); assert.ok(!at.has('hall/hammerHead')); assert.ok(Math.abs(see(STAIRS.west.foot).get('hall/bell')!.roll!) > 0.01, 'it swings');
  assert.ok(see(PLACES.plan).has('hall/planFire'));
  assert.ok(r.wait(25, STAIRS.west.foot, () => r.said('hall/cask/west'))); const over = see(STAIRS.west.foot).get('hall/cask/west')!; assert.ok(over.position[1] > 30, 'on the rail');
  r.wait(CASK.warns + 0.8, STAIRS.west.foot); const falls = see(STAIRS.west.foot).get('hall/cask/west')!; assert.ok(falls.position[1] < 29 && falls.position[1] > 18);
  r.wait(1.5, STAIRS.west.foot); assert.ok(see(STAIRS.west.foot).has('hall/stave/west0'));
  r.put(AWAY); r.wait(8, AWAY); r.put([PLACES.switch[0] + 0.8, PLACES.switch[1], PLACES.switch[2] + 0.8]); assert.ok(see([PLACES.switch[0] + 0.8, PLACES.switch[1], PLACES.switch[2] + 0.8]).has('hall/boardLight')); r.use('hall/switch');
  assert.ok(r.wait(9, AWAY, () => r.said('hall/lantern'))); r.wait(4, AWAY); const dark = see(LOBBY); assert.ok(dark.has('hall/lanternLight') && dark.has('hall/lantern'), 'the lantern is the only light'); assert.ok(!dark.has('hall/spill'));
  const y0 = dark.get('hall/lantern')!.position[1]; r.wait(6, AWAY); assert.ok(see(LOBBY).get('hall/lantern')!.position[1] < y0 - 1, 'it comes down the stair');
  assert.ok(r.wait(60, AWAY, () => r.said('hall/light'))); r.wait(1, AWAY); assert.ok(!see(LOBBY).has('hall/lantern'));
});
test('whoever only leans on the wall is not in the house: nobody stops fighting, nothing is saved, nobody speaks of stairs', () => {
  const r = new Run(), m = r.g.s.counters;
  for (const at of [[-1304, 23.65, 234], [-1303, 23.65, 232], [-1304.5, 23.65, 233.5], [-1305.2, 23.65, 235]] as Vec3[]) { r.wait(1, at); assert.equal(m['hall/in'], undefined, String(at)); assert.ok(off(beacon(r.g.runtime as never) as Vec3, doorstep.portal) < 0.1, String(at)); }
  assert.equal(m['hall/saved'], undefined);
  r.wait(1, LOBBY); assert.ok(m['hall/in'] !== undefined);
});
test('the field is over: whoever is still awake behind the players runs, and those on the lawn stay', () => {
  const r = new Run(1, 5, AWAY, ['levy']), a = r.g.s.army, v = a.view, men = (n: string) => Array.from({ length: v.count }, (_, i) => i).filter((i) => a.hp[i] > 0 && a.groups[a.group[i]] === n);
  r.g.runtime.act({ spawn: { unit: 'levy', at: [-1150, 20.4, -10], count: 3, group: 'stampede/street' } }); r.g.runtime.act({ spawn: { unit: 'levy', at: areas.lawn.center, count: 2, group: 'stay' } });
  r.wait(1, AWAY);
  assert.ok(men('stampede/street').length === 3 && men('stampede/street').every((i) => v.pose[i] === poses.indexOf('flee')));
  assert.ok(men('stay').length && men('stay').every((i) => v.pose[i] !== poses.indexOf('flee')));
});
test('whoever loses the fight at the door begins again before the lawn, and the arrow never points at the roof meanwhile', () => {
  for (const crew of [1, 4]) {
    const r = new Run(crew), { g } = r, before: Vec3 = [-1304, 23.4, 150];
    r.wait(3, AWAY); assert.equal(g.s.counters['hall/near'], undefined);
    r.put(before); r.wait(2); assert.ok(g.s.counters['hall/near'] !== undefined);
    r.wait(3, doorstep.portal.map((v, i) => v - [0, 0, 5][i]) as Vec3);
    g.s.players.forEach((p) => { p.health = 0; p.stance = 'dead'; });
    assert.ok(off(beacon(g.runtime as never) as Vec3, doorstep.portal) < 0.1);
    g.s.retry = true; r.events.length = 0; g.tick();
    for (const p of g.s.players) assert.ok(p.health > 0 && off(p.position, before) < 14, `${p.position}`);
  }
});

test('the horses for Blanco wait beside the field at the start of the ride and stay when officers begins', () => {
  const g = new Game({ seed: 3, mission: '15-open-gym', players: CREW.map((character, id) => ({ id, name: '', character })) }, level());
  const mounts = () => g.s.vehicles.filter(h => h.tag?.startsWith('hall/horse/'));
  g.runtime.act({ goto: 'ride' });
  g.tick(); g.tick();
  const waiting = mounts().map(h => ({ id: h.id, at: [...h.position] as Vec3 }));
  assert.equal(waiting.length, 4);
  for (const { at } of waiting) {
    assert.ok(g.s.players.every(p => off(p.position, at) > 60));
    assert.ok(off(at, [-1258, 21.8, -8]) < 24);
    assert.equal(waiting.filter(h => off(at, h.at) < 2.5).length, 1);
  }
  g.runtime.act({ goto: 'officers' });
  for (const p of g.s.players) p.position = [-1258 + 2 * p.id, 21.8, -8];
  for (let t = 0; t < 40; t++) g.tick();
  assert.equal(g.s.objective?.id, 'officers');
  assert.deepEqual(mounts().map(h => h.id), waiting.map(h => h.id));
  for (const { id, at } of waiting) assert.ok(off(g.s.vehicles[id].position, at) < 0.2);
});
