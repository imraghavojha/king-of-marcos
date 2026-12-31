import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import { BEDS, beside, GOAL, LAMP, lifeProps, MARE, PANE, spotOn, TREAD, WAITS, WALL, WASH } from '../../content/missions/15-open-gym/life.ts';
import { COUNT, horse, WAYS } from '../../content/missions/15-open-gym/herd.ts';
import { rider, RIDE } from '../../content/missions/15-open-gym/ride.ts';
import { areas, hall } from '../../content/missions/15-open-gym/places.ts';
import { openGym } from '../../src/client/stage/missions/15.ts';
import { common } from '../../src/client/stage/common.ts';
import { Timeline } from '../../src/client/stage/score.ts';

// Ten small situations, docs/LIFE.md. Each one runs without anybody, and each way of meeting it comes to an end.
const level = await levelFor('15-open-gym');
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
const start = (players = 1) => new Game({ seed: 5, mission: '15-open-gym', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: CREW[id] })) }, level());
/** East of the gym, far from all ten. */
const AWAY: Vec3 = [-1010, 17.5, 10];
interface How { yaw?: number; buttons?: number; each?(g: Game, t: number): void; until?(e: SimEvent[]): boolean }
/** Holds everybody at a place, which may move. Nobody dies of it. */
function hold(g: Game, seconds: number, at: Vec3 | (() => Vec3), { yaw = 0, buttons = 0, each, until }: How = {}) {
  const events: SimEvent[] = [];
  for (let i = 0; i < seconds * 30; i++) {
    const [x, y, z] = typeof at === 'function' ? at() : at;
    for (const p of g.s.players) {
      p.position = [x, g.world.groundHeight(x, z, y + 0.6), z]; p.velocity = [0, 0, 0]; p.health = 100;
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw, pitch: 0, weaponSlot: 0, buttons });
    }
    events.push(...g.tick().events);
    each?.(g, i / 30);
    if (until?.(events)) break;
  }
  return events;
}
const count = (events: SimEvent[], phase: string) => events.filter((e) => e.type === 'mission' && e.phase === phase).length;
const said = (events: SimEvent[], phase: string) => count(events, phase) > 0;
const told = (g: Game, id: string) => g.s.told.some((t) => t.id === id);
const men = (g: Game, group: string) => {
  const a = g.s.army, v = a.view, k = a.groups.indexOf(group), out: { i: number; x: number; y: number; z: number; anim: string; pose: number; hp: number }[] = [];
  if (k > 0) for (let i = 0; i < v.count; i++) if (a.group[i] === k && a.hp[i] > 0) out.push({ i, x: v.x[i], y: v.y[i], z: v.z[i], anim: ANIMS[v.anim[i]], pose: v.pose[i], hp: a.hp[i] });
  return out;
};
const off = (m: { x: number; z: number }, [x, , z]: Vec3) => Math.hypot(m.x - x, m.z - z);
const mare = (g: Game) => g.s.vehicles.find((v) => v.tag === MARE.tag)!;
const wound = (g: Game, group: string) => { g.s.army.hp[men(g, group)[0].i] -= 5; };
/** Any gun will do. It is the noise that counts. */
const shoot = (g: Game, at: Vec3) => hold(g, 0.5, at, { buttons: Button.fire, until: (e) => e.some((x) => x.type === 'shot') });
const goal = (right: number, back: number) => beside(GOAL.at, GOAL.yaw, right, back);
const FIRST = ['life/broom', 'life/tread', 'life/groom', 'life/goal'];

test('all of it goes on without anybody', () => {
  const g = start(), was = new Map<number, [number, number]>(), path = new Map<number, number>();
  let mares = 0, at = [...MARE.round];
  const e = hold(g, 125, AWAY, { each: (g, t) => {
    if (t < 1) return;
    for (const id of FIRST) for (const m of men(g, id)) {
      assert.ok(m.pose > 0, `${id} is up at ${t}`);
      const old = was.get(m.i), step = old ? Math.hypot(m.x - old[0], m.z - old[1]) : 0;
      assert.ok(step < 0.2, `${id} jumps ${step} at ${t}`);
      path.set(m.i, (path.get(m.i) ?? 0) + step);
      assert.ok(m.anim === 'walk' && id === 'life/tread' || m.anim === 'pray' || Math.abs(g.world.groundHeight(m.x, m.z, m.y + 0.6) - m.y) < 0.2, `${id} is off the ground at ${t}`);
      was.set(m.i, [m.x, m.z]);
    }
    const p = mare(g).position; mares += t > 1.1 ? Math.hypot(p[0] - at[0], p[2] - at[2]) : 0; at = [...p];
  } });
  for (const [cue, times] of [['life/tread/mile', 2], ['life/mare/down', 2], ['life/goal/knock', 2]] as const) assert.ok(count(e, cue) >= times, cue);
  assert.ok(path.get(men(g, 'life/broom')[0].i)! > 15 && path.get(men(g, 'life/goal')[0].i)! > 15 && mares > 80, String(mares));
  assert.equal(men(g, 'life/tread').length, 2);
  assert.ok(!g.s.told.some((t) => /^life\/.*\/(over|again|halt|arrived|relieved|relief|shies)$/.test(t.id)));
});
test('none of it stands where the horses run', () => {
  const spots = [...lifeProps.map((p) => p.at as Vec3), MARE.round];
  for (let t = 0; t < RIDE; t += 0.1) for (let k = 0; k < 4; k++) for (const s of spots.slice(1)) assert.ok(Math.hypot(rider(k, t).at[0] - s[0], rider(k, t).at[2] - s[2]) > 3, String(s));
  for (let t = 0; t < 40; t += 0.2) for (const w of WAYS) for (let k = 0; k < COUNT; k++) { const h = horse(k, w, t); if (h) for (const s of [GOAL.at, TREAD.at, MARE.round]) assert.ok(Math.hypot(h.at[0] - s[0], h.at[2] - s[2]) > (s === MARE.round ? 6 : 3), `${w} ${s}`); }
});

test('whoever is on his way home is out of the lobby when the four with saddles come', () => {
  const g = start();
  hold(g, 18, AWAY);
  for (const id of ['life/broom', 'life/tread']) g.runtime.activate(g.mission.props!.findIndex((p) => p.id === id));
  hold(g, 24, HALL);
  assert.ok(men(g, 'life/broom').length === 1);
  g.runtime.act({ goto: 'ride' });
  hold(g, 0.2, HALL);
  assert.equal(men(g, 'life/broom').length + men(g, 'life/tread').length, 0);
});

// ---- 1. The free-throw line
const HALL = hall(-7.6, 7);
test('the broom: passed by and watched, he goes on', () => {
  const g = start();
  hold(g, 17, AWAY);
  assert.ok(!said(hold(g, 60, HALL), 'life/broom/again'));
  assert.ok(men(g, 'life/broom')[0].pose === 8 && !told(g, 'life/broom/over'));
});
test('the broom: another groom who stands on his line steps aside', () => {
  const g = start();
  hold(g, 18, AWAY);
  const { i } = men(g, 'grooms')[0], v = g.s.army.view;
  [v.x[i], v.y[i], v.z[i]] = spotOn(7);
  hold(g, 2, AWAY);
  assert.ok(off(men(g, 'grooms').find((m) => m.i === i)!, spotOn(7)) > 0.7);
});
test('the broom: whoever sweeps the last metre with him sees him take the bar off the front door', () => {
  const g = start();
  hold(g, 18, AWAY);
  assert.ok(g.runtime.prop('gateFront')!.active);
  hold(g, 5, hall(-5.3, 2.4), { buttons: Button.use, until: () => g.runtime.used('life/broom') });
  assert.ok(g.runtime.used('life/broom'));
  const e = hold(g, 80, HALL, { until: (e) => said(e, 'gate/front') });
  assert.ok(said(e, 'life/broom/bar') && said(e, 'gate/front'));
  hold(g, 60, HALL, { until: () => !men(g, 'life/broom').length });
  assert.equal(men(g, 'life/broom').length, 0, 'he never got home');
});
test('the broom: boots on the line, and he begins again', () => {
  const g = start();
  hold(g, 18, AWAY);
  const e = hold(g, 4, spotOn(6));
  assert.equal(count(e, 'life/broom/again'), 1);
  assert.equal(men(g, 'life/broom')[0].anim, 'point');
  assert.ok(said(hold(g, 4, HALL), 'life/broom/from'));
});
test('the broom: when the hall goes quiet he drops it and runs', () => {
  const g = start();
  hold(g, 18, AWAY);
  g.runtime.activate(g.mission.props!.findIndex((p) => p.id === 'alarm'));
  hold(g, 1, areas.track.center);
  assert.ok(told(g, 'life/broom/over') && !g.runtime.prop('life/broom')!.active);
  hold(g, 25, AWAY);
  assert.equal(men(g, 'life/broom').length, 0);
});

// ---- 2. Rome
test('the pilgrim stands on the moving belt, between solid handles and behind the console', () => {
  const g = start();
  hold(g, 1, AWAY);
  const [{ x, y, z }] = men(g, 'life/tread');
  const deck = g.world.groundHeight(TREAD.scribe[0], TREAD.scribe[2], y + 0.3);
  assert.ok(Math.abs(y - deck - 0.176) < 0.01);
  assert.ok(Math.abs(y - g.world.groundHeight(x, z, y + 0.4)) < 0.01);
  assert.ok(!g.world.blocked(x, y, z, 0.31, 1.7, true));
  for (const [side, back] of [[-0.385, -0.2], [0.385, -0.2], [0, -0.72]]) {
    const [u, , v] = beside(TREAD.at, TREAD.yaw, side, back);
    assert.ok(g.world.blocked(u, y, v, 0.04, 1.7, true));
  }
});
test('the treadmill: watched, they show how far it is, and go on', () => {
  const g = start(), here: Vec3 = [-1136.4, 21.1, 22.6];
  const e = hold(g, 50, here);
  assert.ok(said(e, 'life/tread/guest') && said(e, 'life/tread/mile') && men(g, 'life/tread').length === 2);
});
test('the treadmill: stopped, it must be Rome, and somebody comes to see it', () => {
  const g = start();
  hold(g, 3, AWAY);
  hold(g, 4, TREAD.scribe, { buttons: Button.use, until: (e) => said(e, 'life/tread/arrived') });
  assert.ok(told(g, 'life/tread/arrived'));
  hold(g, 2, AWAY);
  assert.ok((g.s.lures?.length ?? 0) > 0, 'nobody looks up');
  hold(g, 90, AWAY, { until: () => !men(g, 'life/tread').length });
  assert.equal(men(g, 'life/tread').length, 0);
});
test('the treadmill: a shot, and he falls off it and runs', () => {
  const g = start();
  hold(g, 3, AWAY);
  shoot(g, [-1134.4, 21.1, 25.2]);
  hold(g, 1, AWAY);
  assert.ok(told(g, 'life/tread/over') && ['knockdown', 'getUp'].includes(men(g, 'life/tread')[0].anim));
  hold(g, 40, AWAY);
  assert.equal(men(g, 'life/tread').length, 0);
});

// ---- 3. The mare
const rope = (g: Game) => () => { const [x, y, z] = g.runtime.prop('life/mare')!.position; return [x, y - 1, z] as Vec3; };
test('the mare: watched, nobody minds', () => {
  const g = start(), e = hold(g, 40, [-1163, 16.8, 104]);
  assert.ok(!said(e, 'life/mare/shies') && !told(g, 'life/groom/over') && men(g, 'life/groom').length === 1);
});
test('the mare: hold her for a while, and she is well, and later she waits on the way to the officers', () => {
  const g = start();
  hold(g, 2, AWAY);
  hold(g, 12, rope(g), { buttons: Button.use, until: () => g.runtime.used('life/mare') });
  assert.ok(g.runtime.used('life/mare') && told(g, 'life/mare/help'));
  hold(g, 12, AWAY);
  assert.ok(told(g, 'life/mare/relief') && mare(g).held === undefined);
  // Now anybody can get on.
  g.runtime.act({ goto: 'officers' });
  hold(g, 2, [-1262, 17.6, 150]);
  assert.ok(off({ x: mare(g).position[0], z: mare(g).position[2] }, MARE.read) < 1 && mare(g).held === undefined);
});
test('the mare: nobody gets on while she is ill', () => {
  const g = start();
  hold(g, 2, AWAY);
  hold(g, 1, rope(g), { buttons: Button.use });
  assert.equal(g.s.players[0].vehicle, null);
});
test('the mare: a shot and she stands, and after five seconds they go on', () => {
  const g = start();
  hold(g, 2, AWAY);
  shoot(g, [-1163, 16.8, 104]);
  assert.ok(told(g, 'life/mare/shies'));
  hold(g, 1, AWAY);
  const [x, , z] = mare(g).position;
  hold(g, 2, AWAY);
  assert.ok(off({ x, z }, [...mare(g).position] as Vec3) < 0.05);
  hold(g, 8, AWAY);
  assert.ok(off({ x, z }, [...mare(g).position] as Vec3) > 1);
});
test('the mare: if somebody kills her it is over, and the vet stays', () => {
  const g = start();
  hold(g, 2, AWAY);
  mare(g).health = 0;
  hold(g, 6, AWAY);
  const v = g.s.people.find((p) => p.id === 'life/vet')!;
  assert.ok(told(g, 'life/mare/dead') && !g.runtime.prop('life/mare')!.active && off({ x: v.position[0], z: v.position[2] }, mare(g).position) < 1.6);
});

// ---- 4. The goal
test('the goal: round it is free, through it is not', () => {
  const g = start();
  hold(g, 3, AWAY);
  assert.ok(!said(hold(g, 6, goal(6, -3)), 'life/goal/halt'));
  assert.ok(!said(hold(g, 6, goal(0, 4)), 'life/goal/halt'));
  assert.ok(said(hold(g, 3, goal(0, -5)), 'life/goal/halt'));
  hold(g, 30, AWAY);
  const [m] = men(g, 'life/goal');
  assert.ok(m.pose > 0 && off(m, GOAL.at) < 4, 'he has forgotten his goal');
});
test('the goal: relieved at last, he leaves his weapon and goes', () => {
  const g = start(), had = g.s.pickups.length;
  hold(g, 3, AWAY);
  hold(g, 3, goal(0.8, -0.9), { buttons: Button.use, until: (e) => said(e, 'life/goal/relieved') });
  assert.ok(told(g, 'life/goal/relieved') && g.s.pickups.length > had && men(g, 'life/goal')[0].pose > 0);
  hold(g, 80, AWAY, { until: () => !men(g, 'life/goal').length });
  assert.equal(men(g, 'life/goal').length, 0);
});
test('the goal: shoved or hurt, he is a soldier again', () => {
  for (const how of ['shoved', 'hurt']) {
    const g = start();
    hold(g, 3, AWAY);
    if (how === 'hurt') wound(g, 'life/goal');
    hold(g, how === 'hurt' ? 0.2 : 5, () => { const [m] = men(g, 'life/goal'); return how === 'hurt' || !m ? AWAY : beside([m.x, m.y, m.z], GOAL.yaw, 0, -1.1); }, { until: () => told(g, 'life/goal/over') });
    assert.ok(told(g, 'life/goal/over') && men(g, 'life/goal')[0].pose === 0, how);
  }
});

// ---- Blanco Hall and the road up. They begin with the duel, before anybody is allowed in
const HOUSE = ['life/beds', 'life/pane', 'life/bridle', 'life/wash', 'life/lamp'];
/** On the lawn, forty metres from the nearest of them. */
const LAWN: Vec3 = [-1300, 17.5, 150];
function house(seconds = 3) { const g = start(); g.runtime.act({ goto: 'officers' }); hold(g, seconds, LAWN); return g; }
const animal = (g: Game, tag: string) => g.s.vehicles.find((v) => v.tag === tag)!;
const folk = (g: Game, id: string) => { const p = g.s.people.find((q) => q.id === id)!.position; return { x: p[0], y: p[1], z: p[2] }; };
test('the house: all of it goes on without anybody', () => {
  const g = house(1), was = new Map<number, [number, number]>(), path = new Map<string, number>();
  const e = hold(g, 100, LAWN, { each: (g, t) => { for (const id of HOUSE) for (const m of men(g, id)) {
    assert.ok(m.pose > 0, `${id} is up at ${t}`);
    const old = was.get(m.i), step = old ? Math.hypot(m.x - old[0], m.z - old[1]) : 0;
    assert.ok(step < 0.2, `${id} jumps ${step} at ${t}`);
    path.set(id, (path.get(id) ?? 0) + step); was.set(m.i, [m.x, m.z]);
    assert.ok(Math.abs(g.world.groundHeight(m.x, m.z, m.y + 0.6) - m.y) < 0.2, `${id} is off the ground at ${t}`);
  } } });
  for (const cue of ['life/beds/snore0', 'life/beds/snore2', 'life/wall/knock', 'life/wall/answer', 'life/pane/sees', 'life/wash/holds', 'life/waits/calls', 'life/lamp/asks']) assert.ok(count(e, cue) >= 2, `${cue} ${count(e, cue)}`);
  for (const [id, metres] of [['life/beds', 15], ['life/bridle', 25], ['life/wash', 8]] as const) assert.ok(path.get(id)! > metres, `${id} ${path.get(id)}`);
  assert.ok(!g.s.told.some((t) => /^life\/.*\/(over|please|clear|given|tore|taken|yours|runs|hush|dryer)$/.test(t.id)));
});
test('the house: nobody walks through a wall', () => {
  const g = house(1), w = g.world;
  hold(g, 48, LAWN, { each: () => { for (const id of ['life/beds', 'life/wash', 'life/bridle']) for (const m of men(g, id)) if (!(id === 'life/beds' && m.anim === 'knockdown')) assert.ok(!w.blocked(m.x, m.y + 0.05, m.z, 0.12, 1.5), `${id} ${m.x.toFixed(1)} ${m.z.toFixed(1)}`); } });
});

// ---- 5. Eight beds
test('the beds: he asks for quiet, and goes on when nobody makes any noise', () => {
  const g = house(), e = hold(g, 30, BEDS.rest);
  assert.ok(said(e, 'life/beds/please') && men(g, 'life/beds').length === 4 && men(g, 'life/beds').every((m) => m.pose > 0));
});
test('the beds: a shot, and all four are up within four seconds', () => {
  const g = house();
  shoot(g, BEDS.rest);
  hold(g, 5, LAWN);
  assert.ok(told(g, 'life/beds/over') && men(g, 'life/beds').every((m) => m.pose === 0));
});
test('the beds: with their laces tied only one comes, and the others never fight', () => {
  const g = house();
  hold(g, 4, [-1236, 29.4, 218.7], { buttons: Button.use, until: () => g.runtime.used('life/beds') });
  assert.ok(g.runtime.used('life/beds'));
  shoot(g, BEDS.rest);
  hold(g, 6, LAWN);
  assert.ok(told(g, 'life/beds/laces'));
  assert.equal(men(g, 'life/beds').filter((m) => m.pose === 0).length, 1);
  hold(g, 45, LAWN, { each: () => assert.ok(men(g, 'life/beds').filter((m) => m.pose === 0).length <= 1) });
  assert.ok(men(g, 'life/beds').length <= 1, 'they are still there');
});

// ---- 6. The wall
test('the wall: watched, they go on; a shot, and nobody lives here for a while', () => {
  const g = house(), there: Vec3 = [-1320.5, 20.8, 236.2];
  assert.ok(said(hold(g, 36, there), 'life/wall/knock'));
  shoot(g, there);
  assert.ok(told(g, 'life/wall/hush') && !said(hold(g, 13, LAWN), 'life/wall/knock'));
  assert.ok(said(hold(g, 10, LAWN), 'life/wall/knock'));
});
test('the wall: whoever knocks brings them together', () => {
  const g = house(), had = g.s.pickups.length;
  hold(g, 3, [-1322, 20.81, 236.6], { buttons: Button.use, until: () => g.runtime.used('life/wall') });
  const e = hold(g, 25, LAWN, { until: (e) => said(e, 'life/wall/met') });
  const a = folk(g, 'life/one'), b = folk(g, 'life/two');
  assert.ok(said(e, 'life/wall/met') && Math.hypot(a.x - b.x, a.z - b.z) < 1.2 && Math.abs(a.y - b.y) < 0.3 && g.s.pickups.length > had);
});

// ---- 7. The clean window
test('the window: water for him, and he lends you his horse', () => {
  const g = house();
  assert.ok(animal(g, PANE.tag).held !== undefined);
  // The key does what he looks at, and with his back to a window he does not mean it.
  hold(g, 4, PANE.side, { yaw: Math.atan2(PANE.side[0] - PANE.cot[0], PANE.side[2] - PANE.cot[2]), buttons: Button.use, until: () => g.runtime.used('life/pane') });
  const e = hold(g, 25, LAWN, { until: (e) => said(e, 'life/pane/yours') }), m = animal(g, PANE.tag);
  assert.ok(said(e, 'life/pane/yours') && m.held === undefined && off({ x: m.position[0], z: m.position[2] }, PANE.under) < 1);
});
test('the window: watched, nothing changes; a shot, and the groom runs and the horse is anybody\'s', () => {
  const g = house();
  hold(g, 20, PANE.side);
  assert.ok(!told(g, 'life/pane/over'));
  shoot(g, [-1250, 18, 266]);
  assert.ok(told(g, 'life/pane/over'));
  hold(g, 30, LAWN);
  assert.ok(animal(g, PANE.tag).held === undefined && men(g, 'life/bridle').length === 0 && men(g, 'life/pane').length === 1);
});

// ---- 8. The laundry
const TUB: Vec3 = [-1264.2, 17.95, 265.6];
test('the laundry: watched, he shows whose fault it was', () => {
  const g = house(), e = hold(g, 20, TUB);
  assert.ok(said(e, 'life/wash/dryer') && men(g, 'life/wash')[0].pose > 0 && !told(g, 'life/wash/over'));
});
test('the laundry: pull with him, and it tears, and he goes home', () => {
  const g = house();
  hold(g, 5, [-1261.7, 17.95, 264.7], { buttons: Button.use, until: () => g.runtime.used('life/wash') });
  assert.ok(g.runtime.used('life/wash'));
  hold(g, 60, LAWN, { until: () => !men(g, 'life/wash').length });
  assert.ok(told(g, 'life/wash/tore') && !men(g, 'life/wash').length && !told(g, 'life/wash/over'));
});
test('the laundry: a shot, and he is under the bench, and then gone', () => {
  const g = house();
  shoot(g, TUB);
  hold(g, 1, LAWN);
  assert.equal(men(g, 'life/wash')[0]?.anim, 'cower');
  hold(g, 40, LAWN);
  assert.equal(men(g, 'life/wash').length, 0);
});

// ---- 9. The horse that waits
test('the stake: she looks at whoever comes, runs from a shot, and comes back', () => {
  const g = house(), near: Vec3 = [-1350, 23, -5], pos = () => ({ x: animal(g, WAITS.tag).position[0], z: animal(g, WAITS.tag).position[2] });
  hold(g, 6, near);
  assert.ok(off(pos(), WAITS.stake) < 3 && animal(g, WAITS.tag).held !== undefined);
  shoot(g, near);
  hold(g, 6, LAWN);
  assert.ok(off(pos(), WAITS.stake) > 12 && told(g, 'life/waits/runs'));
  hold(g, 45, LAWN);
  assert.ok(off(pos(), WAITS.stake) < 3);
});
test('the stake: take the helmet, and she is yours', () => {
  const g = house();
  hold(g, 4, by(WAITS.stake), { buttons: Button.use, until: () => g.runtime.used('life/waits') });
  assert.ok(told(g, 'life/waits') && animal(g, WAITS.tag).held === undefined);
});
const by = ([x, y, z]: Vec3): Vec3 => [x - 0.9, y, z - 0.6];

// ---- 10. The light that answers
test('the lantern: watched, he asks again; send it yourself, and he has seen enough', () => {
  const g = house();
  assert.ok(said(hold(g, 26, [-1394, 27.3, -112]), 'life/lamp/asks'));
  hold(g, 4, LAMP.at, { buttons: Button.use, until: () => g.runtime.used('life/lamp') });
  hold(g, 1, LAWN);
  assert.ok(told(g, 'life/lamp/yours'));
  hold(g, 70, LAWN, { until: () => !men(g, 'life/lamp').length });
  assert.ok(!men(g, 'life/lamp').length && !told(g, 'life/lamp/over'));
});
test('the lantern: he runs, and Old Main answers all the same', () => {
  const g = house();
  wound(g, 'life/lamp');
  hold(g, 11, LAWN);
  assert.ok(told(g, 'life/lamp/over') && told(g, 'life/lamp/still'));
});

// ---- All of them
const GROUPS = [...FIRST, ...HOUSE];
const look = (g: Game) => JSON.stringify([GROUPS.map((id) => men(g, id)), g.s.vehicles.filter((v) => v.tag?.startsWith('life/')), g.s.people, g.s.told.filter((t) => t.id.startsWith('life/'))]);
for (const late of [false, true]) test('after a save each of them goes on where it was: ' + (late ? 'the house' : 'the stable'), () => {
  const g = late ? house() : start();
  hold(g, 40, AWAY);
  const save = g.save();
  hold(g, 25, AWAY);
  const one = look(g);
  g.restore(save);
  hold(g, 25, AWAY);
  assert.equal(look(g), one);
});
for (const late of [false, true]) test('somebody who joins late sees the same: ' + (late ? 'the house' : 'the stable'), () => {
  const g = late ? house() : start(), m = level().mission, early = new Timeline();
  const draw = (t: Timeline, near: Vec3) => { hold(g, 0.04, near); const f = t.read(m, structuredClone(g.tick().snapshot), g.events); common(f, null, 1); openGym(f); for (const n of f.notes) assert.ok([...n.position, n.yaw, n.pitch ?? 0, n.roll ?? 0, n.size ?? 1].every(Number.isFinite), n.key); return f.notes.filter((n) => /life\//.test(n.key)); };
  hold(g, 40, late ? LAWN : HALL);
  for (const [at, keys] of (late ? [[BEDS.rest, ['life/night3', 'life/bedCandle', 'person:life/one']], [WALL.one, ['person:life/one', 'life/watch1/3']], [PANE.side, ['life/mug', 'life/small']], [WASH.sews, ['life/small', 'life/dryerSock']], [WAITS.stake, ['life/stake', 'life/stakeHelmet']], [LAMP.at, ['life/lampCase', 'life/lampLight']]] : [[HALL, ['life/broom', 'life/line0.5', 'life/straw7']], [TREAD.scribe, ['life/mile20', 'life/romeFlame']], [GOAL.at, ['life/bar', 'life/ball']], [MARE.bucket, ['life/bucket']]]) as [Vec3, string[]][]) {
    const one = draw(early, at), snap = structuredClone(g.tick().snapshot), a = early.read(m, snap, []), b = new Timeline().read(m, snap, []);
    for (const f of [a, b]) { common(f, null, 1); openGym(f); }
    const mine = (n: typeof a) => JSON.stringify(n.notes.filter((q) => /life\//.test(q.key)));
    assert.equal(mine(b), mine(a));
    for (const k of keys) assert.ok(one.some((n) => n.key === k), k);
  }
});
