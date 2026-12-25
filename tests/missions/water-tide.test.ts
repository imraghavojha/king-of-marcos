import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import { wound } from '../../src/sim/combat.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { toLocal, toWorld, type Pose } from '../../src/shared/course.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import { branch, GRIP, HANDS, HOLDS_ON, SEATS, tilt, TREE } from '../../content/missions/07-high-water/hands.ts';
import { hand, isAt, leans, ROOF } from '../../content/missions/07-high-water/tide.ts';

// Mission 7, act `tide`: the ride on the door, with everybody who wants onto it. One test for each way to deal with them, and for doing nothing.
const level = await levelFor('07-high-water');
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
const ctx = (g: Game) => g.runtime as unknown as MissionContext;
const deck = (g: Game): Pose => g.world.course!.pose(g.world.course!.piece('door'));
const age = (g: Game) => g.world.course!.age(g.world.course!.piece('door'), g.s.time);
const said = (events: SimEvent[], phase: string) => events.some((e) => e.type === 'mission' && e.phase === phase);
const count = (events: SimEvent[], start: string) => events.filter((e) => e.type === 'mission' && e.phase.startsWith(start)).length;
const lies = (g: Game, id: string) => g.s.props.find((p) => p.id === id);
/** Where one stands and what one presses, in metres of the door. `free`: he is put there once and then left to himself. */
interface Way { at?: [number, number]; free?: true; buttons?: number; yaw?: number; crouch?: true; mortal?: true }
function start(players = 1) {
  const g = new Game({ seed: 5, mission: '07-high-water', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: CREW[id] })) }, level());
  for (let i = 0; i < 120; i++) g.tick();
  startAt(g, 'tide');
  return g;
}
/** On the door until it is `until` seconds old. */
function ride(g: Game, until: number, way: (k: number) => Way | undefined, stop?: (e: SimEvent[]) => boolean) {
  const events: SimEvent[] = [];
  for (let i = 0; i < 100 * 30 && age(g) < until && !stop?.(events); i++) {
    g.s.players.forEach((p, k) => {
      const w = way(k), pose = deck(g);
      if (w?.at && !w.free) { p.position = toWorld(pose, [w.at[0], 0.075, w.at[1]]); p.velocity = [0, 0, 0]; }
      if (w && !w.mortal) p.health = 100;
      if (w?.crouch) p.stance = 'crouch';
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: w?.yaw ?? p.yaw, pitch: 0, weaponSlot: 0, buttons: (w?.buttons ?? 0) | (w?.crouch ? Button.crouch : 0) });
    });
    events.push(...g.tick().events);
  }
  return events;
}
const aboard = (at: [number, number] = [0.4, 0.9]) => () => ({ at }) as Way;
const holding = (g: Game) => HANDS.flatMap((_, k) => (isAt(ctx(g), k) === 2 ? [k] : []));
/** The first of them has hold. */
function toHand(g: Game, at: [number, number] = [0.4, 0.9]) {
  const events = ride(g, 38, aboard(at), () => holding(g).length > 0);
  assert.deepEqual(holding(g), [0], 'nobody came');
  return events;
}

test('they come, each to his side, the door leans to it, and after ten seconds his arms give out', () => {
  const g = start(), v = g.s.army.view;
  toHand(g);
  ride(g, age(g) + 1.5, aboard());
  assert.ok(leans(ctx(g)) > 0.04, 'towards the right');
  const [u, h, w] = toLocal(deck(g), [v.x[hand(ctx(g), 0)], v.y[hand(ctx(g), 0)], v.z[hand(ctx(g), 0)]]);
  assert.ok(Math.abs(u - GRIP) < 0.15 && Math.abs(w - HANDS[0].along) < 0.15 && h < -0.8 && h > -1.4, `${u} ${h} ${w}`);
  const events = ride(g, 38 + HOLDS_ON, aboard());
  assert.ok(said(events, 'raft/tires/0'));
  ride(g, 70, aboard());
  assert.ok(Math.abs(leans(ctx(g))) < 0.01, 'level again at the end');
  // Nobody of them drowns, whatever one does.
  HANDS.forEach((_, k) => assert.ok(g.s.army.hp[hand(ctx(g), k)] > 0, `${k} is dead`));
});
test('it leans, and whoever stands on it goes where it goes down; crouching he hardly does', () => {
  const slid = [undefined, true].map((crouch) => {
    const g = start();
    toHand(g, [0, 0.9]);
    ride(g, age(g) + 0.1, () => ({ at: [0, 0.9] }));
    ride(g, age(g) + 2.4, () => ({ crouch: crouch as true | undefined }));
    return toLocal(deck(g), g.s.players[0].position)[0];
  });
  assert.ok(slid[0] > 0.45 && slid[0] < 1.75, `standing ${slid[0]}`);
  assert.ok(slid[1] > 0.02 && slid[1] < slid[0] * 0.6, `crouching ${slid[1]}`);
  // Two on one side tilt it more than one, one on each side do not, and there is an end to it.
  const with_ = (list: number[]) => tilt((k) => (list.includes(k) ? 5 : -1), () => -1);
  assert.ok(with_([1, 2]) < with_([1]) && with_([1]) < 0 && Math.abs(with_([0, 1])) < 1e-9 && with_([0, 3, 4, 6]) < 0.13);
});
test('pulled up he sits there, and when two of their own sit there nobody shoots any more', () => {
  const g = start(), v = g.s.army.view, events: SimEvent[] = [];
  for (let n = 0; n < 90 && age(g) < 62; n++) {
    const hold = lies(g, 'raft/hand')!, [u, , w] = toLocal(deck(g), hold.position as Vec3), act = hold.active;
    events.push(...ride(g, age(g) + (act ? 1.8 : 1), act ? () => ({ at: [u * 0.6, w], buttons: Button.use, yaw: Math.atan2(-Math.sign(u), 0) }) : aboard()));
  }
  const up = count(events, 'raft/up/');
  assert.ok(up >= 2, `${up} of them`);
  assert.ok(said(events, 'raft/enough'));
  const last = events.findIndex((e) => e.type === 'mission' && e.phase === 'raft/enough');
  assert.equal(events.slice(last).filter((e) => e.type === 'projectile' && e.kind === 'bolt' && e.origin[1] > -34).length, 0, 'he goes on');
  ride(g, 70, aboard());
  HANDS.forEach((_, k) => {
    if (isAt(ctx(g), k) !== 3) return;
    const i = hand(ctx(g), k), [u, , w] = toLocal(deck(g), [v.x[i], v.y[i], v.z[i]]);
    assert.ok(SEATS.some((s) => Math.hypot(s[0] - u, s[1] - w) < 0.1), `${k} at ${u}, ${w}`);
  });
});
test('a kick, and he has to let go; he lives', () => {
  const g = start();
  toHand(g);
  const events = ride(g, age(g) + 3, () => ({ at: [1, HANDS[0].along], buttons: g.s.time % 20 < 3 ? Button.melee : 0, yaw: Math.PI * 1.5 + 0.2 }));
  assert.ok(said(events, 'raft/kicked/0'));
  assert.equal(isAt(ctx(g), 0), 4);
  assert.ok(g.s.army.hp[hand(ctx(g), 0)] > 0);
});
test('the plank: he has it under his arms, and the door has nobody', () => {
  const g = start();
  assert.ok(!lies(g, 'raft/plank0')?.active, 'nobody needs it yet');
  toHand(g);
  ride(g, age(g) + 0.2, aboard());
  const [u, , w] = toLocal(deck(g), lies(g, 'raft/plank0')!.position as Vec3), events = ride(g, age(g) + 2, () => ({ at: [u, w - 0.5], buttons: Button.use, yaw: Math.PI }));
  assert.ok(count(events, `raft/gives/0/${hand(ctx(g), 0)}`) === 1);
  assert.ok(isAt(ctx(g), 0) === 4 && !lies(g, 'raft/plank0')!.active);
});
test('the tree: whoever stands under its branch has it in his face, whoever crouches or stands on the far side does not', () => {
  const hit = (way: Way) => { const g = start(); ride(g, TREE.at - 0.5, () => way); const hp = g.s.players[0]; void hp; return ride(g, TREE.over + 0.3, () => way).some((e) => e.type === 'mission' && e.phase === 'raft/struck'); };
  assert.ok(hit({ at: [0, -0.4] }));
  assert.ok(!hit({ at: [0, -0.4], crouch: true }));
  assert.ok(!hit({ at: [0, 1.9] }));
  // It stands in the way of the door and not of its boards: the trunk itself never touches it.
  assert.ok(branch(...TREE.from) < 0.01);
});
test('one hears him two seconds before his first bolt, and somebody who shoots back ends it', () => {
  const g = start(), from = (e: SimEvent[]) => e.filter((x) => x.type === 'projectile' && x.kind === 'bolt' && Math.hypot(x.origin[0] - ROOF[0][0], x.origin[2] - ROOF[0][2]) < 3).length;
  ride(g, 45, aboard(), (e) => said(e, 'raft/believes'));
  const t = g.s.time;
  ride(g, 50, aboard(), (e) => from(e) > 0);
  assert.ok(g.s.time - t > 60 && g.s.time - t < 200, `${((g.s.time - t) / 30).toFixed(1)} s`);
  const { army } = g.s, man = [...Array(army.view.count).keys()].find((i) => army.hp[i] > 0 && army.groups[army.group[i]] === 'believer')!;
  wound(g, man, 500, [0, 0, 0], 'bullet');
  assert.equal(from(ride(g, 66, aboard())), 0);
});
test('who does nothing at all goes over the edge when two hang from the same side, and lives; and he gets back onto it', () => {
  const g = start(), p = g.s.players[0], on = () => toLocal(deck(g), p.position).every((q, k) => Math.abs(q) < [2, 0.5, 2.4][k]);
  ride(g, 30, aboard());
  let least = 100, fell = 0;
  ride(g, 75, () => { least = Math.min(least, p.health); if (!fell && !on()) fell = age(g); return { mortal: true }; });
  assert.ok(fell > 44 && fell < 60, `off at ${fell}`);
  assert.ok(least > 0 && least < 80, `least ${least}`);
  // The same again with somebody who swims after it.
  const h = start(), q = h.s.players[0], back = () => { const [x, , z] = toLocal(deck(h), q.position); return Math.abs(x) < 1.8 && Math.abs(z) < 2.2 && q.position[1] > deck(h).p[1] - 0.1; };
  ride(h, 48, aboard());
  q.position = toWorld(deck(h), [-3, -1.2, 0.3]);
  ride(h, 48.3, () => ({}));
  assert.ok(!back());
  for (let n = 0; n < 240 && !back(); n++) {
    const c = deck(h).p;
    h.input(0, { seq: h.s.time + 1, moveX: 0, moveY: 1, yaw: Math.atan2(q.position[0] - c[0], q.position[2] - c[2]), pitch: 0, weaponSlot: 0, buttons: n % 10 < 5 ? Button.jump : 0 });
    h.tick();
  }
  assert.ok(back(), `at ${toLocal(deck(h), q.position)}`);
});
test('nobody on it: nobody comes, nobody shoots, and all of them live', () => {
  const g = start(), events = ride(g, 70, () => undefined);
  assert.equal(count(events, 'raft/'), 0);
  HANDS.forEach((_, k) => assert.ok(g.s.army.hp[hand(ctx(g), k)] > 0));
});
test('four players: more hands, two on the roof, and it is saved and taken up in the middle of it', () => {
  const g = start(4), way = (k: number): Way => ({ at: [[-0.8, 0.8, 0.3, -0.3][k], [-0.4, 0.6, 1.9, 1.2][k]] });
  const before = ride(g, 47, way);
  assert.ok(count(before, 'raft/holds/') >= 3, `${count(before, 'raft/holds/')} by then`);
  const again = start(4);
  again.restore(structuredClone(g.save()));
  const names = (e: SimEvent[]) => e.flatMap((q) => (q.type === 'mission' && q.phase.startsWith('raft/') ? [q.phase] : []));
  const [a, b] = [g, again].map((q) => names(ride(q, 70, way)));
  assert.ok(a.includes('raft/bump') && a.filter((q) => q.startsWith('raft/holds')).length >= 3);
  assert.deepEqual(b, a);
});
