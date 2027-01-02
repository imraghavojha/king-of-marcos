// The wagons across the street in mission 11: each of them stops whoever walks into it and the truck, and where the gate was the way is open, in the picture as well.
// Since a start at a later act leaves out what the acts before it said, the gate stood in the gap again in the picture, and one walked through it.
import assert from 'node:assert/strict';
import test from 'node:test';
import { lastMile } from '../../src/client/stage/missions/11.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { Game } from '../../src/sim/index.ts';
import { enter } from '../../src/sim/vehicles.ts';
import { startAt } from '../../src/sim/start-at.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { HALVES, OUT, WAGONS, wagon } from '../../content/missions/11-last-mile/places.ts';
import { GATE } from '../../content/missions/11-last-mile/wagons.ts';

const level = await levelFor('11-last-mile');
const begun = (act: string) => { const g = new Game({ seed: 5, mission: '11-last-mile', players: [{ id: 0, name: '', character: 'raghav' }] }, level()); startAt(g, act); return g; };
const alone = (g: Game) => { const { view, hp } = g.s.army; for (let i = 0; i < view.count; i++) hp[i] = 0; };
const [x15, y15, z15, turn15] = HALVES[10];
/** Middle, and the way across it. */
const all: [string, Vec3, readonly [number, number]][] = [...WAGONS.map((s, k): [string, Vec3, readonly [number, number]] => [`wagon ${k}`, wagon(s), OUT]), ['the half one in the street', [x15, y15, z15], [Math.sin(turn15), Math.cos(turn15)]]];
const across = (p: Vec3, at: Vec3, [x, z]: readonly [number, number]) => (p[0] - at[0]) * x + (p[2] - at[2]) * z;
const put = (g: Game, at: Vec3, [x, z]: readonly [number, number], far: number): Vec3 => { const p: Vec3 = [at[0] + x * far, 0, at[2] + z * far]; p[1] = g.world.groundHeight(p[0], p[2], at[1] + 1.2); return p; };

test('whoever walks into a wagon stops at its boards, from both sides', () => {
  const g = begun('wagons');
  g.tick();
  for (const [what, at, way] of all) for (const side of [-1, 1]) {
    const p = g.s.players[0];
    p.vehicle = null; p.velocity = [0, 0, 0]; p.position = put(g, at, way, side * 2.6);
    let least = Infinity;
    for (let i = 0; i < 60; i++) {
      alone(g); p.health = 100;
      g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw: Math.atan2(way[0] * side, way[1] * side), pitch: 0, weaponSlot: 0, buttons: 0 });
      g.tick();
      least = Math.min(least, side * across(p.position, at, way));
    }
    // Its wheels reach 1.08 m from the middle, and he is 0.3 m wide to each side. The last one has only the engine's own board, 0.85 m.
    assert.ok(least > 1.1 && least < 1.6, `${what}, side ${side}: he came to ${least.toFixed(2)} m from its middle`);
  }
});

test('the truck stops at each of them', () => {
  const g = begun('wagons');
  g.tick();
  const car = g.s.vehicles[g.s.counters['her/car']], p = g.s.players[0];
  for (const [what, at, way] of all) {
    // Before the last one the lawn is too narrow for a run-up.
    // The one in the street is firewood for whoever is fast, and gives way to a bumper after two seconds. So a second, at a walk.
    const half = what.startsWith('the'), last = what === 'wagon 4', fast = half ? 3 : last ? 8 : 14;
    car.position = put(g, at, way, last ? -5 : -7); car.yaw = Math.atan2(-way[0], -way[1]); car.health = 540; car.speed = fast;
    p.position = [...car.position];
    if (p.vehicle === null) assert.ok(enter(g, p, false, car));
    let least = Infinity;
    for (let i = 0; i < (half ? 50 : 40); i++) {
      alone(g); p.health = 100;
      if (i < (half ? 50 : 10)) { car.yaw = Math.atan2(-way[0], -way[1]); if (-across(car.position, at, way) > 4) car.speed = fast; }
      g.tick();
      least = Math.min(least, -across(car.position, at, way));
    }
    assert.ok(least > 2.5 && least < 5, `${what}: the middle of the truck came to ${least.toFixed(2)} m from its middle`);
  }
});

for (const act of ['bed', 'ride', 'gold', 'porch']) test(`begun at ${act}: the gate is gone, and nothing stands in the gap`, () => {
  const g = begun(act), line = new Timeline();
  let f;
  for (let i = 0; i < 90; i++) { const { snapshot, events } = g.tick(); f = line.read(g.mission, snapshot, events); }
  const at = wagon(WAGONS[GATE]);
  // The score draws the wagons for whoever is near.
  f!.s = { ...f!.s, players: [{ ...f!.s.players[0], position: at }] };
  lastMile(f!);
  const drawn = f!.notes.filter((n) => /^wain\d/.test(n.key)).map((n) => n.key);
  assert.ok(!drawn.includes(`wain${GATE}`), 'the gate is drawn in the gap');
  for (const k of [0, 1, 3, 4]) assert.ok(drawn.includes('wain' + k), `wagon ${k} is not drawn`);
  // As wide as the truck, from one side to the other.
  for (let far = -4; far <= 4; far += 0.2) for (const side of [-1.1, 0, 1.1]) {
    const [x, y, z] = put(g, [at[0] - OUT[1] * side, at[1], at[2] + OUT[0] * side], OUT, far);
    assert.ok(!g.world.blocked(x, y + 0.05, z, 0.3, 1.75, true), `something stands in the gap, ${far.toFixed(1)} across, ${side} beside the middle`);
  }
});
