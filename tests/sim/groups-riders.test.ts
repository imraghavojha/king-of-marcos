import test from 'node:test';
import assert from 'node:assert/strict';
import { B, UNITS, bang, field, go, gunner, look, pain, phases, run, wall, why } from './groups-field.ts';

const HORSE = UNITS.indexOf('cavalry');
type Hand = (t: number, g: import('./groups-field.ts').Game, k: number) => void;
const horse = (g: import('./groups-field.ts').Game, band: { men: number[] }) => band.men.find((i) => g.s.army.view.unit[i] === HORSE);

test('riders and foot: the horses are heard and seen well before they are there', () => {
  for (const level of ['easy', 'regular', 'hard'] as const) {
    const { g, band } = field({ kind: 'ridersFoot', level });
    const all = run(g, 14, (_t, g, k) => void look(g, k, band.x, band.z), (e) => e.some((x) => x.type === 'playerHurt'));
    const neigh = phases(all, 'horses/line')[0],
      hurt = all.find((e) => e.type === 'playerHurt')!;
    assert.ok(hurt.t - neigh.t > 75, `${level}: ${hurt.t - neigh.t} ticks`);
    // From the side, not from where the spears are.
    const p = g.s.players[0].position,
      a = Math.atan2(neigh.at![0] - p[0], neigh.at![2] - p[2]),
      s = Math.atan2(band.x - p[0], band.z - p[2]),
      off = Math.abs(Math.atan2(Math.sin(a - s), Math.cos(a - s)));
    assert.ok(off > 1.1, 'at his side: ' + off);
  }
});

test('riders and foot: a few steps aside when they start, and they go past. Then they need three seconds', () => {
  for (const seed of [1, 2, 3, 4]) {
    const { g, band } = field({ kind: 'ridersFoot', seed, weapons: ['knife'] });
    const hands: Hand = (_t, g, k) => {
      const i = horse(g, band)!,
        v = g.s.army.view,
        f = g.s.kit[k].frame;
      look(g, k, v.x[i], v.z[i]);
      f.moveX = band.state === 'striking' && g.s.time - band.since > 36 ? 1 : 0;
    };
    const all = run(g, 14, hands, () => band.state === 'open');
    assert.equal(pain(all), 0, 'seed ' + seed);
    const open = g.s.time;
    run(g, 6, hands, () => band.state !== 'open');
    assert.ok(g.s.time - open >= 75);
  }
});

test('riders and foot: no rider left, no group left', () => {
  const { g, band } = field({ kind: 'ridersFoot' });
  const all = run(g, 40, gunner(2, (g, i, d) => (g.s.army.view.unit[i] === HORSE ? d - 80 : d)), () => band.state === 'broken');
  assert.equal(why(all, 'ridersFoot'), 'unhorsed');
  assert.ok(g.s.players[0].health > 0);
});

test('riders and foot: a loud bang near them, and the horses are gone', () => {
  // Where will they be after four seconds? The same game again, with a bang ten metres from there. It hurts nobody.
  const first = field({ kind: 'ridersFoot', mission: bang(99, 0, -60) }),
    v = first.g.s.army.view;
  run(first.g, 4, (_t, g, k) => void look(g, k, first.band.x, first.band.z));
  const h = horse(first.g, first.band)!,
    out = Math.sign(v.x[h]);
  const { g, band } = field({ kind: 'ridersFoot', mission: bang(4, v.x[h] + out * 10, v.z[h], 'dynamite', 3) });
  const all = run(g, 9, (_t, g, k) => void look(g, k, band.x, band.z), () => band.state === 'broken');
  assert.equal(why(all, 'ridersFoot'), 'panic');
  assert.equal(g.s.kills, 0);
});

test('riders and foot: behind a fence on all sides nobody rides him down, and they give it up', () => {
  const side = 4.5,
    fence = [wall([0, 0.6, -side], [side, 0.6, 0.08]), wall([0, 0.6, side], [side, 0.6, 0.08]), wall([-side, 0.6, 0], [0.08, 0.6, side]), wall([side, 0.6, 0], [0.08, 0.6, side])].map((w) => ({ ...w, health: 1e6 }));
  const { g, band } = field({ kind: 'ridersFoot', walls: fence, weapons: ['knife'] });
  const all = run(g, 30, (_t, g, k) => void look(g, k, band.x, band.z), () => band.state === 'broken');
  assert.equal(phases(all, 'group/ridersFoot/striking').length, 0);
  assert.equal(why(all, 'ridersFoot'), 'ground');
});

test('riders and foot: with a friend. Both can be hit, nobody twice by one ride', () => {
  const { g, band } = field({ kind: 'ridersFoot', players: 4 });
  const all = run(g, 14, (_t, g, k) => void look(g, k, band.x, band.z), () => band.state === 'open');
  const by = all.filter((e) => e.type === 'playerHurt' && e.amount > 30).map((e) => (e.type === 'playerHurt' ? e.player : -1));
  assert.equal(new Set(by).size, by.length);
  void B;
  void go;
});
