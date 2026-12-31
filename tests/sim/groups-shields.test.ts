import test from 'node:test';
import assert from 'node:assert/strict';
import { field, band, beaten, explode, go, has, look, middle, phases, run, alive, wound, type Game } from './groups-field.ts';
import '../../src/sim/groups/index.ts';
import { kickAway } from '../../src/sim/kick.ts';

const ID = 'shields';
const watch = (_t: number, g: Game, k: number) => {
  const m = middle(g);
  g.s.players[k].health = 100;
  if (m) look(g, k, m.x, m.z);
};
test('shield wall: it walks at him, opens for a volley, and shuts again', () => {
  const { g } = field({ kind: ID, far: 26 }),
    z = middle(g)?.z ?? -26,
    all = run(g, 16, watch),
    said = phases(all, `band/${ID}/`).map((e) => e.phase.split('/')[2]).filter((p) => p !== 'step');
  assert.deepEqual(said.slice(0, 5), ['form', 'walk', 'volley', 'open', 'walk']);
  assert.ok(middle(g)!.z > z + 6, `it came ${middle(g)!.z - z} m`);
});
test('shield wall: no bolt before it has been open for a second, on every level', () => {
  for (const level of ['easy', 'regular', 'hard'] as const) {
    let bolts = 0;
    for (const seed of [1, 2, 3]) {
      const { g } = field({ kind: ID, far: 18, level, seed }),
        open = { at: -1 },
        flying = new Set<unknown>();
      run(g, 22, (t, g, k) => {
        watch(t, g, k);
        const b = band(g);
        if (b?.phase === 'volley') open.at = b.since;
        for (const m of g.s.missiles) if (m.enemy && !flying.has(m)) {
          flying.add(m);
          bolts++;
          assert.ok(open.at >= 0 && g.s.time - open.at >= 29, `${level}: a bolt ${g.s.time - open.at} ticks after it opened`);
        }
      });
    }
    assert.ok(bolts >= 3, `${level}: ${bolts} bolts`);
  }
});
test('shield wall: shut, nobody can hit the crossbows. Open, he can', () => {
  const { g } = field({ kind: ID, far: 16 }),
    v = g.s.army.view;
  const covered = () => {
    const p = g.s.players[0].position,
      men = alive(g).filter((i) => v.shield[i]);
    return has(g, 'crossbowman').filter((i) =>
      men.some((j) => {
        const dx = v.x[i] - p[0], dz = v.z[i] - p[2], d = Math.hypot(dx, dz),
          along = ((v.x[j] - p[0]) * dx + (v.z[j] - p[2]) * dz) / d;
        // Edge on it covers nobody.
        const turned = Math.abs(Math.cos(v.yaw[j] - middle(g)!.yaw)) < 0.5;
        return !turned && along < d - 0.3 && Math.abs((v.x[j] - p[0]) * dz - (v.z[j] - p[2]) * dx) / d < 0.35;
      })).length;
  };
  const shut: number[] = [], open: number[] = [];
  run(g, 14, (t, g, k) => {
    watch(t, g, k);
    const b = band(g);
    if (b?.phase === 'walk' && g.s.time - b.since > 60) shut.push(covered() / has(g, 'crossbowman').length);
    if (b?.phase === 'open' && g.s.time - b.since > 5) open.push(covered() / has(g, 'crossbowman').length);
  });
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  assert.ok(shut.length && mean(shut) > 0.7, `shut ${mean(shut)}`);
  assert.ok(open.length && mean(open) < 0.3, `open ${mean(open)}`);
});
/** Lets it walk for a while, does something to it, and says whether it broke and how many ran. */
function after(what: (g: Game) => void, seconds = 2, setup = {}) {
  const { g } = field({ kind: ID, far: 14, ...setup });
  run(g, 5, watch);
  assert.ok(band(g), 'still there before');
  what(g);
  const all = run(g, seconds, (_t, g, k) => void (g.s.players[k].health = 100));
  return { g, broke: phases(all, `band/${ID}/broken`).length, ran: beaten(g) };
}
test('shield wall: a man kicked out of it breaks it, and most of them run', () => {
  const { broke, ran } = after((g) => {
    const v = g.s.army.view, m = middle(g)!,
      i = has(g, 'pavise').concat(has(g, 'manAtArms')).sort((i, j) => Math.hypot(v.x[i] - m.x, v.z[i] - m.z) - Math.hypot(v.x[j] - m.x, v.z[j] - m.z))[0],
      p = g.s.players[0];
    kickAway(g, p, i, 0, -1);
  });
  assert.equal(broke, 1);
  assert.ok(ran >= 2, `${ran} ran`);
});
test('shield wall: somebody at its side for a second and a half breaks it', () => {
  const { g } = field({ kind: ID, far: 12 });
  run(g, 4, watch);
  const all = run(g, 7, (t, g, k) => {
    watch(t, g, k);
    const m = middle(g);
    // Round its right end, and wherever it turns, on round it.
    if (m) go(g, k, m.x + Math.cos(m.yaw) * 5 + Math.sin(m.yaw) * 3, m.z - Math.sin(m.yaw) * 5 + Math.cos(m.yaw) * 3);
  });
  assert.equal(phases(all, `band/${ID}/broken`).length, 1);
});
test('shield wall: a blast, or both crossbows shot, and it is over. One man shot from the front is not enough', () => {
  assert.equal(after((g) => { for (const i of has(g, 'crossbowman')) wound(g, i, 999, [0, 0, -1], 'bullet'); }).broke, 1);
  assert.equal(after((g) => wound(g, has(g, 'manAtArms')[0], 999, [0, 0, -1], 'bullet')).broke, 0);
  const { g } = field({ kind: ID, far: 14 });
  run(g, 3, watch);
  const m = middle(g)!;
  explode(g, [m.x, 0.4, m.z], 5, 'dynamite', 145);
  const all = run(g, 2);
  assert.equal(phases(all, `band/${ID}/broken`).length, 1);
});
test('shield wall: told to hold, it stays where it is and still shoots', () => {
  const { g } = field({ kind: ID, far: 18, band: { goal: 'hold' } });
  run(g, 2, watch);
  const { x, z } = middle(g)!,
    all = run(g, 12, watch);
  assert.ok(Math.hypot(middle(g)!.x - x, middle(g)!.z - z) < 1.5);
  assert.ok(phases(all, `band/${ID}/volley`).length >= 1);
});
test('shield wall: the same after a checkpoint in the middle of a volley', () => {
  const play = (save: boolean) => {
    const { g } = field({ kind: ID, far: 18 });
    run(g, 20, watch, () => band(g)?.phase === 'volley');
    { const s = g.save(); if (save) g.restore(s); }
    run(g, 8, watch);
    const v = g.s.army.view;
    return [band(g)?.phase, ...v.x.slice(0, 6), ...v.z.slice(0, 6)];
  };
  assert.deepEqual(play(true), play(false));
});
