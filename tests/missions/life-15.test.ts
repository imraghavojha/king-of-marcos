import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import { beside, BROOM, GOAL, lifeProps, LINE, MARE, spotOn, TREAD } from '../../content/missions/15-open-gym/life.ts';
import { COUNT, horse, WAYS } from '../../content/missions/15-open-gym/herd.ts';
import { rider, RIDE } from '../../content/missions/15-open-gym/ride.ts';
import { areas, hall } from '../../content/missions/15-open-gym/places.ts';
import { openGym } from '../../src/client/stage/missions/15.ts';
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

// ---- 1. The free-throw line
const HALL = hall(-7.6, 7);
test('the broom: passed by and watched, he goes on', () => {
  const g = start();
  hold(g, 17, AWAY);
  assert.ok(!said(hold(g, 60, HALL), 'life/broom/again'));
  assert.ok(men(g, 'life/broom')[0].pose === 8 && !told(g, 'life/broom/over'));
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

// ---- All of them
const GROUPS = [...new Set(FIRST)];
const look = (g: Game) => JSON.stringify([GROUPS.map((id) => men(g, id)), mare(g), g.s.people, g.s.told.filter((t) => t.id.startsWith('life/'))]);
test('after a save each of them goes on where it was', () => {
  const g = start();
  hold(g, 40, AWAY);
  const save = g.save();
  hold(g, 25, AWAY);
  const one = look(g);
  g.restore(save);
  hold(g, 25, AWAY);
  assert.equal(look(g), one);
});
test('somebody who joins late sees the same', () => {
  const g = start(), m = level().mission, early = new Timeline();
  const draw = (t: Timeline, near: Vec3) => { hold(g, 0.04, near); const f = t.read(m, structuredClone(g.tick().snapshot), g.events); openGym(f); for (const n of f.notes) assert.ok([...n.position, n.yaw, n.pitch ?? 0, n.roll ?? 0, n.size ?? 1].every(Number.isFinite), n.key); return f.notes.filter((n) => n.key.startsWith('life/')); };
  hold(g, 40, HALL);
  for (const [at, keys] of [[HALL, ['life/broom', 'life/line0.5', 'life/straw7']], [TREAD.scribe, ['life/mile20', 'life/romeFlame']], [GOAL.at, ['life/bar', 'life/ball']], [MARE.bucket, ['life/bucket']]] as [Vec3, string[]][]) {
    const one = draw(early, at), snap = structuredClone(g.tick().snapshot), a = early.read(m, snap, []), b = new Timeline().read(m, snap, []);
    openGym(a); openGym(b);
    const mine = (n: typeof a) => JSON.stringify(n.notes.filter((q) => q.key.startsWith('life/')));
    assert.equal(mine(b), mine(a));
    for (const k of keys) assert.ok(one.some((n) => n.key === k), k);
  }
});
