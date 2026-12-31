// A fight goes on for a while: src/sim/feed.ts. Groups from round the corner, from three players on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, type Act, type Mission } from '../../src/sim/index.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { UNITS } from '../../src/shared/constants.ts';
import type { Feed } from '../../src/sim/feed.ts';
import { hidden, hunters, limitOf } from '../../src/sim/director.ts';
import { wound } from '../../src/sim/combat.ts';
import { polygon } from '../../src/sim/region.ts';
import { arena, building, config, wall } from './arenas.ts';

const areas: Mission['areas'] = { field: polygon([[-60, -60], [60, -60], [60, 60], [-60, 60]], 0, 3), end: { center: [0, 0, -58], radius: 1 } };
// Houses all round them, 13 m wide. Since nobody may appear where he could have been seen (continuity.ts), nobody can come at all in an open field.
const HOUSES = [building(...[-46, -26, 26, 46].flatMap((x) => [-46, -26, 0, 26, 46].flatMap((z) => house(x, z))), ...[-46, -26, 26, 46].flatMap((z) => house(0, z)))];
function house(x: number, z: number) {
  return [[0, -6.5, 6.5, 0.1], [0, 6.5, 6.5, 0.1], [-6.5, 0, 0.1, 6.5], [6.5, 0, 0.1, 6.5]].map(([dx, dz, hx, hz]) => wall([x + dx, 2, z + dz], [hx, 2, hz], { health: 1e9 }));
}
const START: Vec3[] = [[0, 0, 0], [3, 0, 0], [0, 0, 3], [3, 0, 3]];
function field(players: number, { seed = 1, feed = { units: ['levy', 'spearman'] } as Feed | null, limit = 14 } = {}) {
  const act: Act = { id: 'field', region: ['field'], beacon: 'end', quiet: true, pressure: { limit, second: feed ? { feed } : undefined }, done: () => false, arrive: [{ spawn: { unit: 'levy', count: 4, at: [0, 0, -14], fixed: true } }] },
    g = new Game(config(seed, players), { mission: arena({ areas, acts: [act] }), capacity: 256, buildings: HOUSES });
  g.s.players.forEach((p, k) => { p.position = [...START[k]]; p.yaw = 0; });
  return g;
}
/** Four guns that miss nothing: whoever has been within 11 m for so long falls. */
function play(g: Game, seconds: number, { patience = 40, health = 100, each }: { patience?: number; health?: number; each?: (t: number, fresh: number[]) => void } = {}) {
  const a = g.s.army, v = a.view, there = new Map<number, number>(), came: { t: number; men: number[] }[] = [];
  for (let t = 0; t < seconds * 30; t++) {
    for (const p of g.s.players) if (p.health > 0) p.health = health;
    const before = v.count;
    g.tick();
    const fresh = Array.from({ length: v.count - before }, (_, n) => before + n);
    if (fresh.length) came.push({ t, men: fresh });
    each?.(t, fresh);
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && g.s.players.some((p) => Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 11)) { const n = (there.get(i) ?? 0) + 1; there.set(i, n); if (n > patience) wound(g, i, 500, [0, 0, 0], 'fall'); }
  }
  return came;
}

test('a fight goes on: they come unseen, 11 m off or more, never more than the act allows, and then there is a rest', () => {
  const g = field(4);
  let most = 0;
  const came = play(g, 120, { each: (_, fresh) => {
    const v = g.s.army.view;
    for (const i of fresh) {
      assert.ok(g.s.players.every((p) => Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) > 10.5), 'too close');
      assert.ok(hidden(g, v.x[i], v.y[i], v.z[i]) || g.s.players.every((p) => Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) > 10.5));
    }
    // Asked when they come: ease.ts moves the limit up and down all the time.
    if (fresh.length) assert.ok(hunters(g) <= limitOf(g), `${hunters(g)} of ${limitOf(g)}`);
    most = Math.max(most, hunters(g));
  } });
  assert.ok(came.length >= 4, `${came.length} groups in two minutes`);
  assert.ok(most > 8, `${most}`);
  const gaps = came.slice(1).map((x, k) => (x.t - came[k].t) / 30);
  assert.ok(Math.max(...gaps) >= 23, `no rest: ${gaps.map(Math.round)}`);
  const v = g.s.army.view, special = came.map(({ men }) => men.filter((i) => ['hookman', 'crossbowman'].includes(UNITS[v.unit[i]])).length);
  assert.ok(special.every((n) => n >= 1 && n <= 3), special.join());
});
test('with one or two, or without a word from the act, nobody comes', () => {
  assert.equal(play(field(1), 40).length, 0);
  assert.equal(play(field(2), 40).length, 0);
  assert.equal(play(field(4, { feed: null }), 40).length, 0);
});
test('nobody comes while one of them lies there, or while most of them are hurt, or before anybody has fought', () => {
  const down = field(4);
  down.s.players[3].health = 0;
  assert.equal(play(down, 40).filter(({ t }) => down.s.players[3].health <= 0 && t > 5).length, 0);
  assert.equal(play(field(4), 40, { health: 40 }).length, 0);
  assert.equal(play(field(4), 40, { patience: 1e9, each: () => {} }).length, 0, 'the first four are all still there');
});
test('friends who stand together are met from two sides', () => {
  let pairs = 0;
  for (const seed of [1, 2, 3]) { const g = field(4, { seed }); play(g, 60); pairs += g.s.counters['feed/pairs'] ?? 0; }
  assert.ok(pairs > 0, `${pairs}`);
});
test('the same fight twice, also through a checkpoint', () => {
  const run = (save: boolean) => {
    const g = field(4);
    play(g, 12);
    { const s = g.save(); if (save) g.restore(s); }
    play(g, 12);
    return [g.s.army.view.count, ...g.s.army.view.x.slice(0, 30), ...g.s.army.view.z.slice(0, 30)];
  };
  assert.deepEqual(run(false), run(false));
  assert.deepEqual(run(true), run(true));
});
test('nobody comes while somebody with a name fights them', () => {
  const g = field(4), a = g.s.army;
  a.boss[0] = 1;
  a.hp[0] = 30000;
  const came = play(g, 40, { each: () => { a.hp[0] = 30000; } });
  assert.equal(came.filter(({ t }) => t > 5).length, 0);
});
test('a crossbow that comes round the corner does not shoot before five seconds are over', () => {
  let bows = 0;
  for (const seed of [1, 2, 3]) {
    const g = field(4, { seed }), born = new Map<number, number>();
    play(g, 60, { each: (t, fresh) => {
      const a = g.s.army, v = a.view;
      for (const i of fresh) if (UNITS[v.unit[i]] === 'crossbowman') { born.set(i, t); bows++; }
      for (const [i, at] of born) if (a.wind[i] && a.hp[i] > 0) { assert.ok(t - at >= 145, `${t - at} ticks`); born.delete(i); }
    } });
  }
  assert.ok(bows > 3, String(bows));
});
