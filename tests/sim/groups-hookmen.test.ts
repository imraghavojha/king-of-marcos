import test from 'node:test';
import assert from 'node:assert/strict';
import { B, UNITS, field, go, gunner, look, pain, phases, run, wall, why } from './groups-field.ts';

const HOOK = UNITS.indexOf('hookman');
const rope = (all: ReturnType<typeof run>) => all.filter((e) => e.type === 'hook');

test('hookmen: the rope turns for more than a second. Whoever stands still hangs on it', () => {
  for (const level of ['easy', 'regular', 'hard'] as const) {
    const { g, band } = field({ kind: 'hookmen', level, weapons: ['knife'] });
    const all = run(g, 25, (_t, g, k) => void look(g, k, band.x, band.z), (e) => e.some((x) => x.type === 'hook'));
    const tell = phases(all, 'rope/tight')[0].t;
    assert.equal(rope(all).length, 1);
    assert.ok(rope(all)[0].t - tell >= 34, level + ' ' + (rope(all)[0].t - tell));
  }
});

test('hookmen: a step aside at the end, or something between him and the hook, and it misses', () => {
  const step = field({ kind: 'hookmen', weapons: ['knife'], seed: 2 });
  let all = run(step.g, 25, (_t, g, k) => {
    look(g, k, step.band.x, step.band.z);
    g.s.kit[k].frame.moveX = step.band.state === 'striking' && g.s.time - step.band.since > 34 ? 1 : 0;
  }, () => step.band.state === 'open');
  assert.equal(rope(all).length, 0);
  assert.equal(pain(all), 0);
  const cover = field({ kind: 'hookmen', weapons: ['knife'], walls: [{ ...wall([0, 1.2, -2], [2.6, 1.2, 0.12]), health: 1e6 }] });
  all = run(cover.g, 14, (_t, g, k) => void look(g, k, cover.band.x, cover.band.z));
  assert.equal(rope(all).length, 0);
});

test('hookmen: alone, five quick pulls and he is off it, and it costs them their nerve', () => {
  const { g, band } = field({ kind: 'hookmen', weapons: ['knife'] });
  const all = run(g, 30, (t, g, k) => {
    look(g, k, band.x, band.z);
    // Slow hands: one pull every third of a second.
    g.s.kit[k].frame.buttons = g.s.players[k].hooked !== undefined && t % 10 < 3 ? B.use : 0;
  }, (e) => e.some((x) => x.type === 'unhook'));
  const off = all.find((e) => e.type === 'unhook')!;
  assert.equal(off.type === 'unhook' && off.how, 'torn');
  assert.ok(off.t - rope(all)[0].t < 75);
  run(g, 0.2);
  assert.ok(band.nerve <= 62, 'nerve ' + band.nerve);
  assert.ok(g.s.players[0].health > 60);
});

test('hookmen: nobody who has a friend beside him is taken, and nobody twice in twenty seconds', () => {
  const two = field({ kind: 'hookmen', players: 2, weapons: ['knife'] });
  let all = run(two.g, 40, (_t, g, k) => {
    g.s.players[k].health = 100;
    look(g, k, two.band.x, two.band.z);
  });
  assert.equal(rope(all).length, 0);
  const one = field({ kind: 'hookmen', weapons: ['knife'], seed: 6 });
  all = run(one.g, 100, (t, g, k) => {
    const p = g.s.players[k];
    p.health = 100;
    look(g, k, one.band.x, one.band.z);
    const f = g.s.kit[k].frame;
    f.buttons = p.hooked !== undefined && t % 10 < 3 ? B.use : 0;
    // He keeps his distance.
    f.moveY = Math.hypot(one.band.x - p.position[0], one.band.z - p.position[2]) < 9 ? -1 : 0;
  });
  const at = rope(all).map((e) => e.t);
  assert.ok(at.length >= 1);
  at.slice(1).forEach((t, n) => assert.ok(t - at[n] >= 600));
});

test('hookmen: shoot the man with the rope when he steps out, and the others go', () => {
  let won = 0;
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const { g, band } = field({ kind: 'hookmen', seed, weapons: [seed & 1 ? 'pistol' : 'carbine'] });
    const all = run(g, 40, gunner(seed, (g, i, d) => (g.s.army.view.unit[i] === HOOK ? d - 60 : d), () => band.state === 'striking'), () => band.state === 'broken');
    if (why(all, 'hookmen') === 'cut' && !rope(all).length && g.s.players[0].health > 60) won++;
  }
  assert.ok(won >= 5, String(won));
  void go;
});
