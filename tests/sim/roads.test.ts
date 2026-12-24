// Who is on the ground of the mission, and what happens to whoever leaves it. hunt() in src/sim/director.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, type Mission } from '../../src/sim/index.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { arena, config } from './arenas.ts';

const areas: Mission['areas'] = { home: { center: [0, 0, 0], radius: 12 }, far: { center: [0, 0, -900], radius: 12 } };
/** Two places, 900 m apart, and nothing between them. Puts the first player where `at` says, ten seconds a line. */
function go(seconds: number, at: (t: number) => Vec3, more: Partial<Mission> = {}, players = 1, each?: (g: Game) => void) {
  const g = new Game(config(5, players), { capacity: 120, mission: arena({ start: [0, 0, 0], areas, acts: [{ id: 'way', region: ['home', 'far'], beacon: 'far', quiet: true, done: () => false }], ...more }) });
  let horn = -1, riders = -1, out = 0;
  for (let t = 0; t < seconds * 30; t++) {
    Object.assign(g.s.players[0], { position: at(t / 30), velocity: [0, 0, 0], health: 100 });
    each?.(g);
    for (const e of g.tick().events) if (e.type === 'mission' && e.phase === 'special/horn' && horn < 0) horn = t / 30;
    if (riders < 0 && g.s.acts.hunts) riders = t / 30;
    if (g.s.acts.outside[0] !== undefined) out++;
  }
  return { g, horn, riders, out: out / 30 };
}

test('whoever drives or walks towards the marker is on his way, also where no region is', () => {
  for (const pace of [14, 1.4]) assert.deepEqual([(({ out, riders }) => [out, riders])(go(55, (t) => [0, 0, -t * pace]))], [[0, -1]], `${pace} m/s`);
});
test('he may stop for a while, and look round, before anybody minds', () => {
  assert.equal(go(35, (t) => [0, 0, -Math.min(t, 20) * 10]).riders, -1, 'fifteen seconds');
  assert.ok(go(70, (t) => [0, 0, -Math.min(t, 20) * 10]).riders > 40, 'nearly a minute in the middle of nowhere');
});
test('on a named road nobody is outside, whichever way he goes', () => {
  const roads = { back: [[0, 0], [300, 0], [300, 400]] as const };
  assert.equal(go(60, (t) => (t < 30 ? [t * 10, 0, 20] : [320, 0, (t - 30) * 10])).riders > 0, true, 'without the road');
  assert.equal(go(60, (t) => (t < 30 ? [t * 10, 0, 20] : [320, 0, (t - 30) * 10]), { roads }).out, 0);
});
test('beside a companion, or a friend who is on the ground, he is not alone out there', () => {
  const her = (g: Game) => { g.s.people = [{ id: 'her', kind: 'neighbour', mode: 'follow', position: [200, 0, 10] }]; };
  assert.equal(go(50, () => [200, 0, 0], {}, 1, her).riders, -1);
  assert.equal(go(50, () => [30, 0, 0], {}, 2, (g) => { g.s.players[1].position = [11, 0, 0]; }).riders, -1);
});
test('whoever really leaves hears a horn first, ten seconds before the riders, and one who turns back is left alone', () => {
  const away = go(60, (t) => [0, 0, t * 5]);
  assert.ok(away.horn > 0 && away.riders - away.horn >= 9.5 && away.riders - away.horn < 13, `${away.horn} ${away.riders}`);
  const back = go(60, (t) => [0, 0, t < away.horn + 3 ? t * 5 : 0]);
  assert.ok(back.horn > 0 && back.riders === -1, `${back.horn} ${back.riders}`);
});
test('the rider who gives the sign is far away and does not appear before his eyes', () => {
  let seen = 0;
  go(40, (t) => [0, 0, t * 5], {}, 1, (g) => {
    const v = g.s.army.view, k = g.s.army.groups.indexOf('hunt'), p = g.s.players[0];
    if (seen || k < 0) return;
    for (let i = 0; i < v.count; i++) if (g.s.army.group[i] === k) {
      const dx = v.x[i] - p.position[0], dz = v.z[i] - p.position[2], d = Math.hypot(dx, dz); seen = d;
      assert.ok(d > 55, `${d} m`); assert.ok((-dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw)) / d < 0, 'not in front of him');
    }
  });
  assert.ok(seen > 0);
});
