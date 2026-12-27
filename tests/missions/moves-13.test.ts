import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { Course } from '../../src/shared/course.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { unit } from '../../src/sim/state.ts';
import { REEL } from '../../src/shared/gait.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { aboard, course, edge, quake, STRIKES } from '../../content/missions/13-bus-loop/bridge.ts';

// The body in mission 13: what strikes him or the floor under him moves him, and nothing else does.
const level = await levelFor('13-bus-loop');

type Row = { back: number; top: number; rose: number; down: boolean; reel: number; hp: number };
/** Four stand on the roof as the bridge comes in, `men` levies as well: what becomes of each in the 3.7 s after it was told to. */
function strike(from: Vec3[], men: Vec3[] = []) {
  const g = new Game({ seed: 5, mission: '13-bus-loop', players: (['raghav', 'aadin', 'mohit', 'dhruv'] as const).map((character, id) => ({ id, name: '', character })) }, level()), P = g.s.players, v = g.s.army.view;
  g.runtime.act({ director: false }); g.runtime.act({ goto: 'tower' });
  g.tick(); g.tick();
  g.runtime.act({ director: false });
  // As in the game: the one that rolls is gone, and the one that rams stands in its place.
  g.world.course!.state.gone = [0];
  const stand = () => P.forEach((p, i) => { p.position = [from[i][0], g.world.groundHeight(from[i][0], from[i][2], 25.4), from[i][2]]; p.velocity = [0, 0, 0]; p.stance = 'stand'; p.health = 100; });
  for (let i = 0; i < 12; i++) { stand(); g.tick(); }
  stand();
  const spots = [...P.map((p) => [...p.position]), ...men.map((at) => [...at])], ids: number[] = [];
  const rows: Row[] = spots.map(() => ({ back: 0, top: 0, rose: 0, down: false, reel: 0, hp: 100 }));
  const moved = (r: Row, was: number[], x: number, y: number, z: number) => { r.back = Math.max(r.back, -(0.71 * (x - was[0]) - 0.704 * (z - was[2]))); r.rose = Math.max(r.rose, y - was[1]); };
  g.runtime.act({ piece: 'keep', do: 'start' });
  for (const a of STRIKES) g.runtime.act(a);
  // The act itself does not run here, so the men get theirs by hand, in the tick in which it would come.
  let struck = -1; const c = { g, get tick() { return g.s.time; } } as unknown as Parameters<typeof quake>[0], began = g.s.time + 12;
  for (let t = 0; t < 110; t++) {
    // Two ticks before it, or they are at the players by then. Somebody who is there anyway, set down on the roof.
    if (t === 64) men.forEach((at, k) => {
      const a = g.s.army; let i = 0;
      while (i < v.count && !((v.unit[i] === unit.levy || v.unit[i] === unit.spearman) && a.hp[i] > 0 && !ids.includes(v.id[i]))) i++;
      assert.ok(i < v.count, 'nobody of them is left');
      // His own group may be told to leave just now.
      let code = a.groups.indexOf('bridgemen'); if (code < 0) code = a.groups.push('bridgemen') - 1;
      a.group[i] = code;
      [v.x[i], v.y[i], v.z[i]] = at; a.vx[i] = a.vz[i] = a.stun[i] = a.passive[i] = a.climb[i] = a.thrown[i] = v.pose[i] = 0; a.hp[i] = a.max[i]; ids.push(v.id[i]); spots[4 + k] = [...at];
    });
    g.tick();
    if (struck < 0 && (g.s.time - began) / 30 > 1.85) { struck = t; g.s.counters['big/rammed'] = g.s.time; }
    if (struck >= 0) quake(c);
    P.forEach((p, k) => { const r = rows[k]; moved(r, spots[k], ...p.position); r.top = Math.max(r.top, Math.hypot(p.velocity[0], p.velocity[2])); r.down ||= !!p.floored; r.hp = Math.min(r.hp, p.health); if ((p.motion?.thrown ?? 0) > REEL.mark) r.reel++; });
    ids.forEach((id, k) => { const i = v.id.indexOf(id), r = rows[4 + k]; if (i < 0 || t > 64 + 24) return; moved(r, spots[4 + k], v.x[i], v.y[i], v.z[i]); r.down ||= !!g.s.army.thrown[i]; if (g.s.army.stun[i] && !g.s.army.thrown[i]) r.reel++; r.hp = (100 * g.s.army.hp[i]) / g.s.army.max[i]; });
  }
  return rows;
}
const say = (rows: Row[]) => rows.map((r) => `[back ${r.back.toFixed(2)} top ${r.top.toFixed(1)} rose ${r.rose.toFixed(2)} down ${r.down} reel ${r.reel} hp ${r.hp.toFixed(0)}]`).join(' ');

test('the bridge throws down whoever is within six metres of where it stops, and the others within twelve reel for 0.6 s, his own men too', () => {
  // Players and men alike: where it comes in, five metres off, eight and a half, and at the other end of the roof.
  const from = [edge(15, -0.6), edge(10.5, -2.5), edge(7.2, -3.2), edge(0, -9)], [near, by, far, off] = strike(from), all = [near, by, far, off];
  assert.ok(near.down && by.down && near.top > by.top && near.top < 7 && near.back > 1 && near.back < 6 && by.back > 0.8, 'thrown, the nearer the faster, no faster than the bridge: ' + say(all));
  assert.ok(!far.down && far.reel >= 17 && far.reel <= 27 && far.back > 0.5 && far.back < 1.3, 'reels and keeps his feet: ' + say(all));
  assert.ok(!off.down && !off.reel && off.top < 0.05, 'far away nobody feels it: ' + say(all));
  assert.ok(all.every((r) => r.rose < 0.9 && r.hp > 99), 'nobody is lifted or hurt: ' + say(all));
  // The players far off meanwhile, or the men strike them.
  const men = strike([0, 1, 2, 3].map((n) => edge(-0.5 * n, -9)), [edge(12, -4), edge(7.5, -5), edge(-1, -8)]).slice(4), [man, second, third] = men;
  assert.ok(man.down && man.back > 0.4 && !second.down && second.reel >= 17 && second.back > 0.4 && !third.down && !third.reel, 'the men: ' + say(men));
  assert.ok(men.every((r) => r.rose < 0.9 && r.hp > 99), 'nor are they: ' + say(men));
  console.log(say(all), '| men', say(men));
});

test('where players stood in thirteen games of the lab as it came in, at least nine of ten feel it', () => {
  const stood: [number, number][] = [[9.2, -2.3], [8, -3.6], [8.5, -4.2], [6.6, -7.6], [7.3, -3.2], [8.7, -2.5], [4.4, -5.6], [7.2, -3.2], [9.7, -1.8], [8.6, -3.2], [5.9, -6.3], [10.2, -3.1], [6.8, -5.7]], felt: Row[] = [];
  for (let k = 0; k < stood.length; k += 4) felt.push(...strike([0, 1, 2, 3].map((n) => edge(...(stood[k + n] ?? [0, -9])))).slice(0, Math.min(4, stood.length - k)));
  assert.ok(felt.filter((r) => r.down || r.reel >= 17).length >= 0.9 * stood.length, say(felt));
  assert.ok(felt.every((r) => r.hp > 99), say(felt));
  console.log(felt.filter((r) => r.down).length, 'thrown,', felt.filter((r) => !r.down && r.reel >= 17).length, 'reel, of', stood.length);
});

test('the tower jerks as it tips, and nobody who runs is thrown down by a jerk before it goes', () => {
  const c = new Course(course), i = 1, begins = 200, feet = [0, 11.95, -3];
  c.state.starts[i] = 1; (c.state.thens as (number | undefined)[])[i] = begins;
  const at = (t: number) => { const { p, r } = c.path(i, t); return [0, 1, 2].map((k) => p[k] + r[k] * feet[0] + r[3 + k] * feet[1] + r[6 + k] * feet[2]); };
  let last = at(begins), v = [0, 0, 0]; const jerks: number[] = [];
  for (let t = begins + 1; t < begins + 9.7 * 30; t++) { const now = at(t), w = now.map((n, k) => (n - last[k]) * 30); jerks.push(Math.hypot(w[0] - v[0], w[2] - v[2])); last = now; v = w; }
  assert.ok(Math.max(...jerks) < 3.4 && jerks.filter((n) => n > 1.4).length >= 3, `jerks ${jerks.filter((n) => n > 1).map((n) => n.toFixed(1))}`);
  assert.ok(Math.hypot(...aboard(0, 11.95, -3).map((n, k) => n - at(begins)[k])) < 0.05, 'it is where one stands');
});
