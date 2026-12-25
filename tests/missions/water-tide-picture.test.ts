import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { highWater } from '../../src/client/stage/missions/07.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { toWorld, type Pose } from '../../src/shared/course.ts';
import { Button, type SimEvent } from '../../src/shared/types.ts';
import { branch, car, CAR, HANDS } from '../../content/missions/07-high-water/hands.ts';
import { isAt } from '../../content/missions/07-high-water/tide.ts';

// Mission 7, act `tide`: what one sees of the ride on the door. water-tide.test.ts has the rest.
const level = await levelFor('07-high-water');
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
const ctx = (g: Game) => g.runtime as unknown as MissionContext;
const deck = (g: Game): Pose => g.world.course!.pose(g.world.course!.piece('door'));
const age = (g: Game) => g.world.course!.age(g.world.course!.piece('door'), g.s.time);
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
test('the picture: the side goes down on which somebody hangs, the plank is under his arms, and the car comes from where it has been', () => {
  const m = level().mission, t = new Timeline(), g = start();
  const draw = () => { const { snapshot, events } = g.tick(), f = t.read(m, structuredClone(snapshot), events); highWater(f); for (const n of f.notes) assert.ok([...n.position, n.yaw, n.pitch ?? 0, n.roll ?? 0, n.size ?? 1].every(Number.isFinite), n.key); return new Map(f.notes.map((n) => [n.key, n])); };
  const watch = (until: number, way: () => Way) => { let notes = draw(); while (age(g) < until) { ride(g, age(g) + 0.01, way); notes = draw(); } return notes; };
  const flat = watch(33, aboard());
  for (const k of ['treeTrunk', 'treeBranch', 'riverCar', 'raftPlank0']) assert.ok(flat.has(k), k);
  const low = watch(37.5, aboard()), roll = (n: typeof low) => n.get('frontDoors')!.roll! ;
  assert.ok(holding(g).includes(0) && roll(low) < roll(flat) - 0.02, `${roll(flat)} to ${roll(low)}: down on the right is minus`);
  assert.ok(!low.has('raftPlank1'), 'one is enough for one');
  // Under the branch: the drawn one is where the host has it.
  const drawn = low.get('treeBranch')!.position;
  assert.ok(branch(drawn[0], drawn[2]) < 0.1);
  assert.ok(Math.hypot(car(0).at[0] - car(0.1).at[0], car(0).at[1] - car(0.1).at[1]) < 0.2 && Math.hypot(car(CAR.comes).at[0] - car(CAR.comes + 0.1).at[0]) < 0.4, 'it jumps');
});
