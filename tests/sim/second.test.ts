// The second side: src/sim/second.ts. A warned shot from beside the front, a way out of it, and men who go round.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, type Act, type Mission } from '../../src/sim/index.ts';
import type { UnitId, Vec3 } from '../../src/shared/types.ts';
import { polygon } from '../../src/sim/region.ts';
import { frontOf, type Second } from '../../src/sim/second.ts';
import { wound } from '../../src/sim/combat.ts';
import { arena, config } from './arenas.ts';

const areas: Mission['areas'] = { field: polygon([[-90, -90], [90, -90], [90, 90], [-90, 90]], 0, 3), end: { center: [0, 0, -88], radius: 1 } };
const wrap = (x: number) => Math.atan2(Math.sin(x), Math.cos(x));
type Men = [unit: UnitId, count: number, at: Vec3];
/** They look at a front in the north. */
function field({ second = { from: 2 } as Second | null, players = 2, seed = 1, men = [['manAtArms', 8, [0, 0, -12]], ['crossbowman', 1, [16, 0, 2]]] as Men[], places = [[0, 0, 0], [60, 0, 60], [60, 0, 63], [63, 0, 60]] as Vec3[] } = {}) {
  const act: Act = { id: 'field', region: ['field'], beacon: 'end', quiet: true, pressure: { second: second ?? undefined }, done: () => false, arrive: men.map(([unit, count, at]) => ({ spawn: { unit, count, at, fixed: true } })) },
    g = new Game(config(seed, players), { mission: arena({ areas, acts: [act] }), capacity: 128 });
  g.s.players.forEach((p, k) => { p.position = [...places[k]]; p.yaw = 0; });
  return g;
}
/** What the first of them does about a warning. */
type Does = 'stands' | 'runs' | 'turns' | 'aside' | 'shoots' | 'starts' | 'hurries';
/** `blind`: the man with the bow aims once, when he calls, and does not follow him any more. */
function play(does: Does, seed: number, seconds = 40, blind = false) {
  const g = field({ seed }), a = g.s.army, v = a.view, p = g.s.players[0], shots: { t: number; ticks: number; off: number; id: number }[] = [], thrown = new Set<string>();
  let hurt = 0, step = [0, 0], until = -99;
  const across = does === 'starts' || does === 'hurries';
  for (let t = 0; t < seconds * 30; t++) {
    p.health = 100;
    // What is counted here is the shot from the side, not what ease.ts makes of it. Over 60 seeds it hits as often with it as without: 11 of 187 who step aside, and 9 of 202.
    g.s.ease = {};
    if (does !== 'runs' && !across && Math.hypot(p.position[0], p.position[2]) > 6) p.position = [0, 0, 0];
    const f = g.s.kit[0].frame;
    f.yaw = 0;
    // A quarter of a second after the call he begins to step aside, for half a second. Whoever only runs on has not listened.
    if (does === 'aside') [f.moveX, f.moveY] = t >= until && t < until + 15 ? step : [0, 0];
    if (does === 'turns') f.moveX = t % 180 < 90 ? 1 : -1;
    // Cross the same field under his own power. Turn back at the edge
    // only between attacks, never while the shot is being aimed or flying.
    if (does === 'runs' && t >= until) {
      if (p.position[0] >= 6) f.moveX = -1;
      else if (p.position[0] <= -6 || !f.moveX) f.moveX = 1;
    }
    // Before the call he stands, or strolls across the way of the shot; with the call he runs that way, not because of it. Afterwards he goes home on his own feet.
    if (across) {
      const [x, , z] = p.position, d = Math.hypot(x, z);
      [f.moveX, f.moveY] = t < until ? step : d > 0.5 ? [-x / d, z / d] : [0, 0];
      if (does === 'hurries' && t >= until && d <= 5) [f.moveX, f.moveY] = [0, (t / 150 & 1 ? 1 : -1) * 0.35];
    }
    const front = frontOf(g, 0), aimed = [...Array(v.count).keys()].filter((i) => a.second[i] && a.wind[i] === 1).map((i) => v.id[i]), { events } = g.tick(), after = frontOf(g, 0);
    for (const e of events) if (e.type === 'projectile') thrown[aimed.includes(g.s.missiles.find((m) => m.id === e.id)?.owner ?? -1) ? 'add' : 'delete'](e.origin.join());
    for (const e of events) {
      if (e.type === 'rangedWarning' && e.player === 0 && a.second[e.soldier - 1]) {
        // The game takes the front in the middle of the tick, and it may just have turned round: the front before the tick or after it counts.
        shots.push({ t, ticks: e.ticks, off: Math.max(...[front, after].map((f) => (f === null ? 0 : Math.abs(wrap(Math.atan2(e.position[0] - p.position[0], e.position[2] - p.position[2]) - f))))), id: e.soldier });
        // Across the way the shot will come, not towards it.
        const x = e.position[0] - p.position[0], z = e.position[2] - p.position[2], d = Math.hypot(x, z) * (shots.length & 1 ? 1 : -1);
        step = [-z / d, -x / d];
        until = t + (across ? e.ticks + 20 : does === 'runs' ? e.ticks + 60 : 8);
        if (does === 'hurries') step = [0, Math.sign(f.moveY) || 1];
        if (blind) a.second[e.soldier - 1] = 2;
        if (does === 'shoots') wound(g, e.soldier - 1, 500, [0, 0, 0], 'shot' as never);
      }
      if (e.type === 'playerHurt' && e.player === 0 && thrown.has(e.from.join())) hurt++;
    }
  }
  return { shots, hurt, g };
}

test('it comes from beside the front, announced for 0.9 s, and never twice in 6 s', () => {
  let n = 0;
  for (const seed of [1, 2, 3]) {
    const { shots } = play('stands', seed);
    n += shots.length;
    shots.forEach((x, k) => {
      assert.ok(x.ticks >= 27, `${x.ticks} ticks`);
      assert.ok(x.off > 0.95, `${x.off} rad off the front`);
      if (k) assert.ok(x.t - shots[k - 1].t >= 180, `${x.t - shots[k - 1].t} ticks apart`);
    });
  }
  assert.ok(n >= 6, `${n} shots in two minutes`);
});
test('whoever does not heed the call is hit more often than not, and whoever steps aside or shoots first is not', (t) => {
  // Once in twenty the crowd shoves him back into it.
  const sum = (does: Does) => [1, 2, 3, 4, 5, 6].map((seed) => play(does, seed)).reduce((r, { shots, hurt }) => [r[0] + shots.length, r[1] + hurt], [0, 0]),
    [n, still] = sum('stands'), [m, aside] = sum('aside'), [r, runs] = sum('runs'), [z, turns] = sum('turns'), [, first] = sum('shoots');
  assert.ok(still > n * 0.5, `stands: ${still} of ${n}`);
  // Whoever ignores the call and runs on should be hit more often than
  // not. The original bot turned every 90 ticks and reset at 6 m, even
  // in flight. Its 6 hits in 15 on f27bc1ca4 include genuine dodges.
  t.diagnostic(`runs on: ${runs} of ${r}, turns: ${turns} of ${z}`);
  assert.ok(z > 0 && turns < z, 'the turning run must exercise real misses');
  assert.ok(runs > r * 0.4, `runs on: ${runs} of ${r}`);
  assert.ok(m > 5 && aside <= m * 0.06, `aside: ${aside} of ${m}`);
  assert.equal(first, 0);
});
// Turns red when he does not follow: `follow(g, i, locked)` taken out of src/sim/army.ts. Whoever runs evenly from before the call to the hit ('runs') is hit without it too, 11 times of 16 against 12.
test('the bow follows whoever starts to run or runs faster: aimed once, at the call, it misses him', (t) => {
  for (const does of ['starts', 'hurries'] as const) {
    const [[n, hit], [m, once]] = [false, true].map((blind) => [1, 2, 3, 4, 5, 6].map((seed) => play(does, seed, 40, blind)).reduce((r, { shots, hurt }) => [r[0] + shots.length, r[1] + hurt], [0, 0]));
    t.diagnostic(`${does}: ${hit} of ${n}, aimed once ${once} of ${m}`);
    assert.ok(n >= 12 && m >= 12, `${does}: ${n} and ${m} shots`);
    assert.ok(hit > n * 0.6, `${does}: he follows, and hits ${hit} of ${n}`);
    assert.ok(once < m * 0.3, `${does}: he does not follow, and hits ${once} of ${m}`);
  }
});
test('without a word from the act nothing of it happens, and with one or two only if the act says so', () => {
  const count = (second: Second | null, players: number) => {
    const g = field({ second, players });
    for (let t = 0; t < 900; t++) { for (const p of g.s.players) p.health = 100; g.tick(); }
    return Object.keys(g.s.counters).filter((k) => k.startsWith('second/')).length;
  };
  assert.equal(count(null, 4), 0);
  assert.equal(count({}, 1), 0);
  assert.equal(count({}, 2), 0);
  assert.ok(count({ from: 1 }, 1) > 0);
});
// The throw from the side is announced on its own and is no blow: it does not count here.
test('press and lean: more of those who are there come in, and still never more than two blows at one of them', () => {
  const look = (more: Second) => {
    let men = 0, blows = 0, struck = 0;
    for (const seed of [1, 2, 3]) {
      const g = field({ second: { ...more, men: 0, bows: 0 }, players: 4, seed, men: [['manAtArms', 18, [0, 0, -13]]], places: [[0, 0, 0], [3, 0, 0], [0, 0, 3], [3, 0, 3]] }), a = g.s.army, was = new Uint8Array(64);
      for (let t = 0; t < 600; t++) {
        for (const p of g.s.players) p.health = 100;
        // Four who stand there and never fall: what is counted here is the act, not what ease.ts makes of it.
        g.s.ease = {};
        g.tick();
        const m = [0, 0, 0, 0];
        for (let i = 0; i < a.view.count; i++) { if (a.wind[i] && !a.second[i]) m[g.playerIndex(a.target[i])]++; if (a.wind[i] && !was[i]) struck++; was[i] = a.wind[i] ? 1 : 0; if (t > 90 && a.hp[i] > 0 && (a.wind[i] || a.cast[i])) men++; }
        blows = Math.max(blows, ...m);
      }
    }
    return { men, blows, struck };
  };
  const usual = look({}), more = look({ press: 3 }), eager = look({ press: 3, lean: 3 });
  assert.ok(more.men > usual.men * 1.15 && more.struck > usual.struck, JSON.stringify([usual, more]));
  assert.ok(eager.struck > usual.struck * 1.1, JSON.stringify([usual, more, eager]));
  assert.ok(more.blows <= 2 && eager.blows <= 2, JSON.stringify([usual, more, eager]));
});
const crowd: Men[] = [['levy', 14, [0, 0, -14]]];
function rounds(places: Vec3[], seconds = 40) {
  const g = field({ players: 4, men: crowd, places }), a = g.s.army, v = a.view, first = v.count;
  let widest = 0, most = 0;
  for (let t = 0; t < seconds * 30; t++) {
    for (const p of g.s.players) p.health = 100;
    g.tick();
    let n = 0;
    for (let i = 0; i < v.count; i++) if (a.flank[i] > g.s.time) { n++; widest = Math.max(widest, Math.abs(wrap(Math.atan2(v.x[i], v.z[i]) - Math.PI))); }
    most = Math.max(most, n);
  }
  assert.equal(v.count, first, 'nobody new comes for it');
  return { widest, most, n: g.s.counters['second/round'] ?? 0 };
}
test('from three players on a few leave the front and go round, less often against friends who stand together', () => {
  const alone = rounds([[0, 0, 0], [25, 0, 0], [28, 0, 0], [25, 0, 3]]), together = rounds([[0, 0, 0], [3, 0, 0], [0, 0, 3], [3, 0, 3]]);
  assert.ok(alone.n > 1 && alone.widest > 1.3 && alone.most <= 6, JSON.stringify(alone));
  assert.ok(together.n < alone.n, JSON.stringify({ alone, together }));
});
test('the same fight twice, also through a checkpoint', () => {
  const run = (save: boolean) => {
    const g = field({ players: 4, men: crowd, places: [[0, 0, 0], [25, 0, 0], [28, 0, 0], [25, 0, 3]] });
    for (let t = 0; t < 600; t++) {
      for (const p of g.s.players) p.health = 100;
      if (save && t === 300) g.restore(g.save());
      g.tick();
    }
    return [...g.s.army.view.x.slice(0, 14), ...g.s.army.view.z.slice(0, 14), g.s.counters['second/thrown'] ?? 0];
  };
  assert.deepEqual(run(false), run(false));
  assert.deepEqual(run(true), run(true));
});
