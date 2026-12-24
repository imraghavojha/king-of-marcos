import test from 'node:test';
import assert from 'node:assert/strict';
import { Brace, Heft, LOADING, Loader, darkness, fumble, offHand, wanted } from '../handling.ts';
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

/** Plays a reload at 60 pictures a second. `cut` breaks it off after so many seconds and comes back with the same gun. */
const play = (w, { cut = 0, dark = 0, ammo = 0, each } = {}) => {
  const l = new Loader(), spec = WEAPON_STATS[w], p = { weapon: w, ammo, reserve: 99, reloading: true }, told = { began: 0, dropped: 0, fed: 0, closing: 0, shut: 0 }; l.dark = dark;
  const whole = (spec.reload[0].ticks + spec.reload[1].ticks * (spec.perShell ? spec.magazine - ammo : 1) + spec.reload[2].ticks) / 30; let time = 0;
  const step = () => { l.step(p, 1 / 60); time += 1 / 60; for (const k in told) told[k] += Number(l[k]); each?.(l, time); };
  if (cut) { while (time < cut) step(); p.weapon = w === 'pistol' ? 'carbine' : 'pistol'; p.reloading = false; p.ammo = 5; l.step(p, 1 / 60); p.weapon = w; p.ammo = ammo; l.step(p, 1 / 60); const gone = l.missing(w); p.reloading = true; time = 0; const at = []; each = (l2) => at.push([l2.open, l2.insert, l2.chamber]); step(); return { first: at[0], gone, l }; }
  while (time < whole - 1e-6) step(); p.reloading = false; l.step(p, 1 / 60); return { told, l };
};
const guns = Object.keys(LOADING).filter((w) => WEAPON_STATS[w].reload.length);

test('each step of a reload is told once, and every round', () => {
  for (const w of guns) { const { told, l } = play(w), s = WEAPON_STATS[w]; assert.deepEqual(told, { began: 1, dropped: 1, fed: s.perShell ? s.magazine : 1, closing: 1, shut: 1 }, w); assert.equal(l.open, 0); assert.equal(l.missing(w), false, w); }
});

test('a reload broken off goes on where it stopped', () => {
  const [a, b] = WEAPON_STATS.carbine.reload.map((s) => s.ticks / 30);
  assert.ok(play('carbine', { cut: a * 0.5 }).first[0] < 0.2, 'nothing was done yet');
  const out = play('carbine', { cut: a + b * 0.4 }); assert.equal(out.gone, true); assert.equal(out.first[0], 1); assert.ok(out.first[1] < 0.1 && out.first[2] === 0);
  const last = play('carbine', { cut: a + b + 0.1 }); assert.equal(last.first[1], 1); assert.ok(last.first[2] > 0);
  assert.ok(play('carbine', { cut: a + b * 0.4, ammo: 9 }).first[0] < 0.2, 'a round in the chamber: he starts over');
});

test('the hand has the magazine from the pouch to the well, by day and in the dark', () => {
  for (const dark of [0, 1]) for (const w of guns) {
    let last = null; const reach = { at: [0, 0, 0], reach: 0 }; play(w, { dark, each: (l) => { offHand(w, l, reach); const [x, y, z] = reach.at, r = reach.reach; assert.ok([x, y, z, r].every(Number.isFinite), w); assert.ok(r >= 0 && r <= 1, w); assert.ok(Math.hypot(x, y, z) < 1, `${w} reaches ${Math.hypot(x, y, z)} m`); const now = [x * r, y * r, z * r]; if (last) { const d = Math.hypot(...now.map((v, i) => v - last[i])); assert.ok(d < 0.14, `${w} hand jumps ${d.toFixed(3)} m in a picture at ${[l.open, l.insert, l.chamber].map((v) => v.toFixed(2))}`); } last = now; } });
  }
});

test('the body goes with the gun: the heavier the further, never more than the legs can follow, and back to rest', () => {
  const l = new Loader(), far = (w) => { const b = new Brace(); let most = 0; b.shot(w, false, true, 0); for (let i = 0; i < 180; i++) { b.update(1 / 60, w, l, 1); most = Math.max(most, Math.abs(b.out.chest[0])); assert.ok(b.out.hips.every((v) => Math.abs(v) <= 0.06)); } assert.ok([...b.out.chest, ...b.out.head, ...b.out.hips, b.out.shoulder].every((v) => Math.abs(v) < 2e-3), `${w} does not come to rest`); return most; };
  assert.ok(far('carbine') < far('pistol') && far('pistol') < far('pumpShotgun') && far('pumpShotgun') < far('fiftyCal'));
  const b = new Brace(); for (let i = 0; i < 900; i++) { if (i % 5 === 0) b.shot('beltFed', false, true, 3); b.update(1 / 60, 'beltFed', l, 1); assert.ok([...b.out.chest, ...b.out.head].every((v) => Math.abs(v) < 0.5)); }
});
