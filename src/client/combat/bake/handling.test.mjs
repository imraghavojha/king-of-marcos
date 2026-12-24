import test from 'node:test';
import assert from 'node:assert/strict';
import { Heft, LOADING, darkness, fumble, wanted } from '../handling.ts';
import { WEAPON_STATS } from '../../../shared/weapons.ts';

const out = () => [0, 0, 0, 0, 0, 0];

test('every gun begins and ends a reload where the aim has it', () => {
  for (const [name, kind] of Object.entries(LOADING)) {
    assert.ok(wanted(kind, 0, 0, 0, out()).every((v) => Math.abs(v) < 1e-9), `${name} starts elsewhere`);
    assert.ok(wanted(kind, 1, 1, 1, out()).every((v) => Math.abs(v) < 1e-9), `${name} ends elsewhere`);
    if (WEAPON_STATS[name].reload.length && kind !== 'none') assert.ok(wanted(kind, 1, 0.5, 0, out()).some((v) => Math.abs(v) > 0.05), `${name} does not move`);
  }
});

test('the gun swings alike at any frame rate, stays small and comes to rest', () => {
  const run = (fps) => { const h = new Heft(); h.equip('fiftyCal'); h.knock(1.5, 0.5, 2, 0.1, 0.4, 0.3); const seen = []; for (let i = 0; i < fps * 2; i++) { h.update(1 / fps, out()); if ((i + 1) % (fps / 10) === 0) seen.push(h.at[0]); } return { seen, h }; };
  const a = run(30), b = run(120);
  a.seen.forEach((v, i) => assert.ok(Math.abs(v - b.seen[i]) < 0.012, `at ${i / 10} s: ${v} and ${b.seen[i]}`));
  assert.ok(Math.max(...a.seen.map(Math.abs)) < 0.35);
  assert.ok(b.h.at.every((v) => Math.abs(v) < 1e-3));
});

test('a heavy gun takes longer to come round', () => {
  const time = (w) => { const h = new Heft(), to = [0.5, 0, 0, 0, 0, 0]; h.equip(w); for (let i = 1; i < 200; i++) { h.update(1 / 120, to); if (h.at[0] > 0.45) return i / 120; } return 9; };
  assert.ok(time('pistol') < time('battleRifle') && time('battleRifle') < time('fiftyCal'));
});

test('only the dark makes him search, and he always finds the well', () => {
  assert.equal(darkness(0.0001), 0);
  assert.ok(darkness(0.3) > 0.9);
  assert.deepEqual(fumble(0.6, 0), [0, 0, 0]);
  assert.ok(fumble(0.6, 1).some((v) => Math.abs(v) > 0.004));
  assert.ok(fumble(0.985, 1).every((v) => Math.abs(v) < 0.001));
});
