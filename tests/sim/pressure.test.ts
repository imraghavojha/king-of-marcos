import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { hurt, wound } from '../../src/sim/combat.ts';
import { UNITS } from '../../src/shared/constants.ts';
import { stepMovement } from '../../src/shared/movement.ts';
import { Button as B, type UnitId } from '../../src/shared/types.ts';
import { arena, building, config, wall } from './arenas.ts';
import { breakout, doorway, house, shieldLine, surrounded } from './fights.ts';
import { gait } from '../../src/shared/gait.ts';
import { nudge } from '../../src/shared/stride.ts';

test('few strike at once, no second costs more than it may, and nobody strikes unheard', () => {
  for (const [difficulty, melee, cap] of [['regular', 2, 45], ['hard', 3, 45]] as const)
    for (const players of [1, 2, 4])
      for (const moves of [false, true]) {
        const r = surrounded(players, undefined, { difficulty, moves, seconds: 12, seed: 9 + players }),
          name = JSON.stringify({ difficulty, players, moves, r });
        assert.ok(r.melee <= melee && r.ranged <= 1, name);
        assert.ok(r.worstSecond <= cap, name);
        assert.ok(r.shortestTell >= (difficulty === 'hard' ? 0.35 : 0.4), name);
        assert.equal(r.silent, 0, name);
        // The rest wait, in sight.
        assert.ok(r.within8 <= (moves ? 22 : difficulty === 'hard' ? (gait.on ? 17 : 14) : gait.on ? 12 : 11), name);
        assert.ok(r.front >= 28, name);
        // And yet it is no place to stay.
        // One fight says 8.3 to 12.3 for four players, the mean of twelve is 10.6 the old way and 10.3 with today's pace.
        assert.ok(moves || r.perSecond >= (gait.on ? 8 : 10), name);
      }
});
test('in the thick of them the ring closes, with the same limits', () => {
  // One run says little about how closed it is: on average over some of them.
  const runs = [9, 10, 11, 12, 13].map((seed) => surrounded(1, undefined, { radius: 4.5, seconds: 8, seed })),
    mean = (key: 'closedIn' | 'within8') => runs.reduce((n, r) => n + r[key], 0) / runs.length;
  assert.ok(mean('closedIn') > 0.9 && mean('within8') > 20, `${mean('closedIn')} ${mean('within8')}`);
  for (const r of runs) assert.ok(r.closedIn > 0.6 && r.melee <= 2 && r.ranged <= 1 && r.worstSecond <= 45 && r.silent === 0, JSON.stringify(r));
});
test('nobody who cannot see the player stands about behind a wall', () => {
  const r = doorway();
  assert.ok(r.stuckShare < 0.08, JSON.stringify(r));
});
test('men given the same place stand beside each other', () => {
  const g = new Game(config(5), { capacity: 40, mission: arena({ setup: [0, 1, 2].map(() => ({ spawn: { unit: 'levy' as const, at: [0, 0, -9] as [number, number, number], count: 9, fixed: true, pose: 'spectate' as const } })) }) }),
    v = g.s.army.view;
  for (let i = 0; i < v.count; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) > 0.45, `${i} and ${j}`);
});
test('being closed in: running gets you out slowly, throwing yourself at them quickly', () => {
  for (const seed of [9, 10, 11]) {
    const run = breakout(false, seed),
      dive = breakout(true, seed);
    assert.ok(run[0] < 4 && run[2] < 16, 'run ' + run);
    assert.ok(dive[1] > run[1], `dive ${dive} run ${run}`);
    assert.ok(dive[2] > 12, 'dive ' + dive);
  }
});
test('no unit hits a player within 0.4 s of raising its arm', () => {
  for (const unit of UNITS as readonly UnitId[]) {
    if (unit === 'boss') continue;
    const at: [number, number, number] = [0, 0, unit === 'cavalry' ? -12 : -1.4],
      g = new Game(config(5), { capacity: 16, mission: arena({ day: 10, setup: [{ spawn: { unit, at, fixed: true, count: 3 } }] }) }),
      a = g.s.army;
    const began = new Int32Array(16).fill(-1);
    for (let t = 0; t < 400; t++) {
      g.s.players[0].health = 100;
      for (let i = 0; i < a.view.count; i++) {
        const busy = a.wind[i] || a.press[i] || a.special[i];
        if (!busy) began[i] = -1;
        else if (began[i] < 0) began[i] = t;
      }
      const before = Int32Array.from(began);
      for (const e of g.tick().events)
        if (e.type === 'playerHurt') {
          const who = [...before.keys()].filter((i) => before[i] >= 0 && Math.hypot(a.view.x[i] - e.from[0], a.view.z[i] - e.from[2]) < 0.6);
          for (const i of who) if (!a.wind[i] && !a.press[i] && !a.special[i]) assert.ok(t - before[i] >= 12, `${unit} after ${t - before[i]} ticks`);
        }
    }
  }
});
test('a player can step out of a thrust and dive under a swing, and a hit throws him back', () => {
  for (const [unit, dodge, hit] of [['spearman', 'none', true], ['spearman', 'side', false], ['manAtArms', 'none', true], ['manAtArms', 'dive', false]] as const) {
    const g = new Game(config(5), { capacity: 4, mission: arena({ setup: [{ spawn: { unit, at: [0, 0, unit === 'spearman' ? -2.9 : -1.5], fixed: true, yaw: Math.PI } }] }) }),
      a = g.s.army,
      p = g.s.players[0];
    a.delay[0] = 0;
    while (!a.wind[0]) g.tick();
    const f = g.s.kit[0].frame;
    if (dodge === 'side') f.moveX = 1;
    let thrown = 0;
    while (a.wind[0]) {
      if (dodge === 'dive' && a.wind[0] < 9) Object.assign(f, { buttons: B.dive, moveX: 1 });
      g.tick();
      thrown = Math.max(thrown, Math.hypot(p.velocity[0], p.velocity[2]));
    }
    assert.equal(p.health < 100, hit, unit + ' ' + dodge);
    if (hit) assert.ok(thrown > nudge(5));
  }
});
test('the limit softens blows, not falls, blasts or vehicles', () => {
  const g = new Game(config()),
    p = g.s.players[0];
  hurt(g, p, 40, [0, 0, 1], false, true);
  hurt(g, p, 40, [0, 0, 1], false, true);
  assert.equal(p.health, 55);
  for (let i = 0; i < 30; i++) g.tick();
  hurt(g, p, 10, [0, 0, 1], false, true);
  assert.equal(p.health, 45);
  hurt(g, p, 500, [0, 0, 1]);
  assert.equal(p.health, 0);
});
test('a man who has hold of a player lets go when he is hurt', () => {
  const g = new Game(config(5), { capacity: 4, mission: arena({ setup: [{ spawn: { unit: 'levy', at: [0, 0, 1.2], fixed: true } }] }) }),
    a = g.s.army,
    p = g.s.players[0];
  g.tick();
  const guard = g.s.guards[p.id];
  for (let t = 0; t < 400 && !guard.held; t++) {
    p.health = 100;
    g.tick();
  }
  assert.equal(guard.held, 1);
  g.s.kit[0].frame.moveY = 1;
  for (let i = 0; i < 4; i++) g.tick();
  // What the crowd does to him is in the state that clients predict from.
  const next = stepMovement(p, g.s.kit[0].frame);
  g.tick();
  assert.deepEqual(p.position, next.position);
  assert.ok(Math.hypot(next.position[0], next.position[2]) < 1.2);
  wound(g, 0, 5, [0, 0, 2], 'melee');
  g.tick();
  assert.equal(guard.held, 0);
});
test('a shield line forms, steps forward and closes the hole its dead leave', () => {
  for (const seed of [3, 4, 5]) {
    const r = shieldLine(seed),
      name = JSON.stringify(r);
    assert.equal(r.walls, 1, name);
    assert.ok(r.formed.gap < 1 && r.formed.uneven < 0.6, name);
    assert.ok(r.broken.gap > 1.5, name);
    assert.ok(r.closed.gap < 1 && r.closed.uneven < 0.6, name);
    assert.ok(r.closed.front > r.formed.front + 1, name);
  }
});
test('a house is entered from more than one side, also through the window', () => {
  let back = 0;
  for (const seed of [2, 3, 4]) {
    const r = house(seed),
      name = JSON.stringify(r);
    assert.ok(r.door > 2 && r.window > 1, name);
    back += r.back;
    assert.equal(r.other, 0, name);
    assert.ok(r.outside <= 12, name);
  }
  assert.ok(back > 0, 'somebody finds the back door');
});
test('riders stay out of houses, men on foot do not', () => {
  const side = (x: number, z: number, half: number, yaw: number) => wall([x, 1.6, z], [half, 1.6, 0.1], { health: 1e6, yaw });
  const g = new Game(config(5), {
      capacity: 16,
      mission: arena({ setup: [{ spawn: { unit: 'cavalry', count: 3, at: [0, 0, 14], fixed: true } }, { spawn: { unit: 'levy', count: 6, at: [0, 0, 18], fixed: true } }] }),
      buildings: [building(side(-2.6, 4, 1.8, 0), side(2.6, 4, 1.8, 0), side(0, -4, 4.4, 0), side(-4.3, 0, 4, Math.PI / 2), side(4.3, 0, 4, Math.PI / 2), wall([0, 2.6, 4], [0.8, 0.5, 0.1], { health: 1e6 }), wall([0, 3.3, 0], [4.4, 0.1, 4.2], { kind: 'roof', health: 1e6 }))],
    }),
    v = g.s.army.view;
  let riders = 0,
    foot = 0;
  for (let t = 0; t < 600; t++) {
    const p = g.s.players[0];
    p.health = 100;
    p.position = [0, 0, -1];
    g.tick();
    for (let i = 0; i < 9; i++) if (Math.abs(v.x[i]) < 4 && Math.abs(v.z[i]) < 3.7) i < 3 ? riders++ : foot++;
  }
  assert.equal(riders, 0);
  assert.ok(foot > 0);
});
test('two men inside each other part, also in a dead end and on top of a rail', () => {
  const solid = { health: 1e6 };
  for (const [name, panels, at, y] of [
    // A dead end 0.7 m wide, open to one side only.
    ['dead end', [wall([-0.45, 1.5, -20], [0.1, 1.5, 1.5], solid), wall([0.45, 1.5, -20], [0.1, 1.5, 1.5], solid), wall([0, 1.5, -21.6], [0.6, 1.5, 0.1], solid)], [0, -21.1], 0],
    ['rail', [wall([0, 0.5, -20], [2, 0.5, 0.12], solid)], [0, -20], 1],
  ] as const) {
    const g = new Game(config(5), {
        capacity: 4,
        mission: arena({ setup: [0, 1].map(() => ({ spawn: { unit: 'levy' as const, at: [0, 0, -30] as [number, number, number], fixed: true, pose: 'guard' as const } })) }),
        buildings: [building(...panels)],
      }),
      a = g.s.army,
      v = a.view;
    g.s.players[0].position = [0, 0, 90];
    for (const i of [0, 1]) {
      a.calm[i] = 1;
      v.x[i] = at[0];
      v.y[i] = y;
      v.z[i] = at[1] + i * 0.02;
    }
    for (let t = 0; t < 60; t++) g.tick();
    assert.ok(Math.hypot(v.x[0] - v.x[1], v.z[0] - v.z[1]) > 0.25, `${name}: ${Math.hypot(v.x[0] - v.x[1], v.z[0] - v.z[1])}`);
    for (const i of [0, 1]) assert.ok(!g.world.blocked(v.x[i], v.y[i], v.z[i], 0.2, 1.6), name + ': not in a wall');
  }
});
