import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Button as B, type UnitId } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from './arenas.ts';

/** Some of them six metres behind somebody who goes away from them for so many seconds. */
function away(unit: UnitId, count: number, sprints: boolean, seconds = 10, turns = false) {
  let hurt = 0, near = 0, n = 0, last = 0;
  for (const seed of [1, 2, 3, 4]) {
    const g = new Game(config(seed), { capacity: 20, mission: arena({ setup: [{ spawn: { unit, count, at: [0, 0, -6], fixed: true, yaw: Math.PI } }] }) }), p = g.s.players[0], f = g.s.kit[0].frame, a = g.s.army, b = a.view;
    let worst = 0;
    const second: number[] = [];
    for (let t = 0; t < seconds * 30; t++) {
      p.health = 100;
      Object.assign(f, { yaw: Math.PI + (turns && Math.floor(t / 20) % 2 ? 1.3 : 0), moveY: 1, buttons: sprints ? B.sprint : 0 });
      g.tick();
      const now = g.events.reduce((sum, e) => sum + (e.type === 'playerHurt' ? e.amount : 0), 0);
      hurt += now; second.push(now);
      worst = Math.max(worst, second.slice(-30).reduce((x, y) => x + y, 0));
      last = Infinity;
      for (let i = 0; i < b.count; i++) if (a.hp[i] > 0) last = Math.min(last, Math.hypot(b.x[i] - p.position[0], b.z[i] - p.position[2]));
      if (t > 90) { n++; if (last < 2.2) near++; }
    }
    assert.ok(worst <= 45, `${worst} in one second`);
  }
  return { hurt: hurt / 4, near: near / n, last };
}
test('a jog is not safe from men on foot, a sprint is', () => {
  const jog = away('levy', 8, false), sprint = away('levy', 8, true);
  assert.ok(jog.near > 0.12 && jog.hurt > 0, JSON.stringify(jog));
  assert.ok(sprint.hurt === 0 && sprint.last > 14, JSON.stringify(sprint));
  // Mail keeps up with him and catches nobody.
  assert.ok(away('manAtArms', 8, false).last < 18);
});
test('after some seconds they are out of breath and fall back', () => {
  const long = away('levy', 8, false, 30);
  assert.ok(long.last > 5, JSON.stringify(long));
  assert.ok(long.hurt < 100, JSON.stringify(long));
});
test('dogs catch a jogger and bite while they run', () => {
  const jog = away('dog', 3, false), sprint = away('dog', 3, true);
  assert.ok(jog.hurt > 15 && jog.hurt < 100, JSON.stringify(jog));
  assert.ok(sprint.hurt < jog.hurt / 2, JSON.stringify({ jog, sprint }));
});
/** The same number of men in front of him, and he walks backwards with his eyes on them. */
function backs(unit: UnitId, count: number, seconds = 10) {
  let chased = 0, least = 0;
  for (const seed of [1, 2, 3, 4]) {
    const g = new Game(config(seed), { capacity: 20, mission: arena({ setup: [{ spawn: { unit, count, at: [0, 0, -6], fixed: true, yaw: Math.PI } }] }) }), p = g.s.players[0], f = g.s.kit[0].frame;
    let near = Infinity;
    for (let t = 0; t < seconds * 30; t++) {
      p.health = 100;
      Object.assign(f, { yaw: 0, moveY: -1, buttons: 0 });
      g.tick();
      const a = g.s.army;
      for (let i = 0; i < a.view.count; i++) { if (a.breath[i]) chased++; near = Math.min(near, Math.hypot(a.view.x[i] - p.position[0], a.view.z[i] - p.position[2])); }
    }
    least += near / 4;
  }
  return { chased, least };
}
test('whoever steps back and keeps his eyes on them fights, and nobody runs him down', () => {
  const face = backs('levy', 8);
  assert.equal(face.chased, 0, JSON.stringify(face));
  // They come all the same.
  assert.ok(face.least < 6.5, JSON.stringify(face));
});
