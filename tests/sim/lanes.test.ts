import { engineOf } from '../../src/sim/authority.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { arena, building, config, wall } from './arenas.ts';

const solid = { health: 1e9 };
/** Two groups of five who are put on the same line, at the same places, in every tick: the way a march or a flight is moved. */
function march(ticks: number, walls: ReturnType<typeof wall>[] = [], each?: (g: Game) => void, more?: (ctx: { tick: number }, view: Game['s']['army']['view']) => void) {
  const g = new Game(config(3), {
    capacity: 40,
    buildings: walls.length ? [building(...walls)] : [],
    mission: {
      ...arena({ setup: ['a', 'b'].map((group) => ({ spawn: { unit: 'levy' as const, count: 5, at: [0, 0, -40] as [number, number, number], fixed: true, pose: 'patrol' as const, group } })) }),
      objectives: [{ id: 'x', kind: 'survive', seconds: 1e6, start: [], update(ctx) {
        const { view } = (ctx as unknown as { g: Game }).g.s.army;
        for (let i = 0; i < 10; i++) { view.x[i] = 0; view.z[i] = -40 + ctx.tick * 0.05 - (i % 5) * 1.4; view.yaw[i] = Math.PI; view.anim[i] = 1; }
        more?.(ctx, view);
      } }],
    },
  });
  g.s.players[0].position = [60, 0, -20];
  let worst = 0, together = 0;
  const b = g.s.army.view;
  for (let t = 0; t < ticks; t++) {
    g.s.players[0].health = 100;
    g.s.army.calm.fill(1);
    g.tick();
    each?.(g);
    if (t < 60) continue;
    let pairs = 0;
    for (let i = 0; i < 10; i++) for (let j = 0; j < i; j++) if (Math.hypot(b.x[i] - b.x[j], b.z[i] - b.z[j]) < 0.3) pairs++;
    if (pairs) together++;
    worst = Math.max(worst, pairs);
  }
  return { g, worst, together };
}
test('two groups on one line walk side by side, whoever moves them', () => {
  const { g, worst } = march(400);
  assert.equal(worst, 0);
  const b = g.s.army.view;
  for (let i = 0; i < 10; i++) {
    assert.ok(Math.abs(b.x[i]) < 1, `${b.x[i]} beside the line`);
    // Along the way everybody is where he was put.
    assert.ok(Math.abs(b.z[i] - (-40 + 400 * 0.05 - (i % 5) * 1.4)) < 0.12, `${b.z[i]}`);
  }
});
test('beside a wall they all go to the open side, and nobody walks in it', () => {
  let into = 0;
  march(400, [wall([0.55, 1.5, -30], [0.1, 1.5, 20], solid)], (g) => {
    const b = g.s.army.view;
    // The wall begins at 0.45. A man is 0.28 to each side, with his shoulders turned 0.2 (src/physics/bodies.ts). Whoever comes at it with a run is up to 5 cm in it for one tick, before the engine puts him back.
    for (let i = 0; i < 10; i++) {
      const off = 0.45 - b.x[i], deep = (engineOf(g).bodies.all.get(b.id[i])?.slim ? 0.2 : 0.28) - off;
      if (deep > 0.02) into++;
      assert.ok(deep < 0.05, `${off.toFixed(3)} m from the wall`);
    }
  });
  assert.ok(into <= 2, `${into} of 4000 times somebody was more than 2 cm in the wall`);
});
test('who gets up stays where he was seen', () => {
  let before: number[] = [];
  march(200, [], (g) => {
    const { army } = g.s, b = army.view;
    if (g.s.time === 150) { before = [b.x[1], b.z[1]]; b.pose[1] = 0; army.passive[1] = 0; army.stun[1] = 4; }
    if (g.s.time === 151) assert.ok(Math.abs(b.x[1] - before[0]) < 0.3 || army.lane[1] === 0);
  });
});
test('when their way turns a corner nobody is a metre further on in the next picture', () => {
  // The same march, and in one tick all of them look another way: what was beside the line is before it now.
  const last = new Map<number, [number, number]>();
  let far = 0;
  const each = (g: Game) => {
    const b = g.s.army.view;
    for (let i = 0; i < 10; i++) { const was = last.get(i); if (was && g.s.time > 62) far = Math.max(far, Math.hypot(b.x[i] - was[0], b.z[i] - was[1])); last.set(i, [b.x[i], b.z[i]]); }
  };
  march(400, [], each, (ctx, view) => { if (ctx.tick > 200) for (let i = 0; i < 10; i++) view.yaw[i] = Math.PI / 2; });
  assert.ok(far < 0.3, `${far.toFixed(2)} m in one step`);
});
test('two who were pushed past each other find back to their own sides', () => {
  const g = new Game(config(3), {
    capacity: 8,
    mission: {
      ...arena({ setup: [{ spawn: { unit: 'levy', count: 2, at: [0, 0, -40], fixed: true, pose: 'patrol', group: 'a' } }] }),
      objectives: [{ id: 'x', kind: 'survive', seconds: 1e6, start: [], update(ctx) {
        const { view } = (ctx as unknown as { g: Game }).g.s.army;
        for (let i = 0; i < 2; i++) { view.x[i] = i * 1.5; view.z[i] = -40; view.yaw[i] = 0; view.anim[i] = 0; }
      } }],
    },
  });
  const a = g.s.army, b = a.view;
  g.s.players[0].position = [60, 0, -20];
  g.tick();
  // As if a third had shoved them through each other.
  a.lane[0] = 0.95; a.lane[1] = -0.95;
  for (let t = 0; t < 400; t++) { a.calm.fill(1); g.tick(); }
  assert.ok(b.x[1] - b.x[0] > 1, `${b.x[0]} and ${b.x[1]}`);
});
test('who marches past a man who stands goes round him, and stops beside him, not in him', () => {
  const g = new Game(config(3), {
    capacity: 8,
    mission: {
      ...arena({ setup: [
        { spawn: { unit: 'levy', count: 1, at: [0, 0, -40], fixed: true, pose: 'patrol', group: 'a' } },
        { spawn: { unit: 'sergeant', count: 1, at: [0, 0, -34], fixed: true, pose: 'guard', group: 'b' } },
      ] }),
      objectives: [{ id: 'x', kind: 'survive', seconds: 1e6, start: [], update(ctx) {
        const { view } = (ctx as unknown as { g: Game }).g.s.army;
        // Up to the very place where the other one stands.
        view.x[0] = 0; view.z[0] = Math.min(-34, -40 + ctx.tick * 0.04); view.yaw[0] = Math.PI; view.anim[0] = view.z[0] < -34 ? 1 : 0;
      } }],
    },
  });
  const a = g.s.army, b = a.view;
  g.s.players[0].position = [60, 0, -20];
  for (let t = 0; t < 400; t++) { a.calm.fill(1); g.tick(); }
  assert.ok(Math.hypot(b.x[0] - b.x[1], b.z[0] - b.z[1]) > 0.35, `${b.x[0]},${b.z[0]} and ${b.x[1]},${b.z[1]}`);
  assert.ok(Math.abs(b.x[1]) < 0.05 && Math.abs(b.z[1] + 34) < 0.05, 'he has not moved');
});
