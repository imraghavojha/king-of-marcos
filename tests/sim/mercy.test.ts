import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANIMS } from '../../src/shared/constants.ts';
import { Button as B, type UnitId, type Vec3 } from '../../src/shared/types.ts';
import { Game, type Contingent } from '../../src/sim/index.ts';
import { GONE, HAND, KNEE } from '../../src/sim/body.ts';
import { wound } from '../../src/sim/combat.ts';
import { shownAs, type Gestured } from '../../src/sim/gesture.ts';
import type { Plea } from '../../src/sim/mercy.ts';
import { arena, building, config, wall } from './arenas.ts';

/** Eight men, a long wall behind them, and a player who looks at them. */
function scene(contingent?: Contingent, at: Vec3 = [0, 0, -9], seed = 3) {
  const g = new Game(config(seed), {
    capacity: 40,
    buildings: [building(wall([0, 1.5, -26], [16, 1.5, 0.2], { health: 1e9 }))],
    mission: arena({ weapons: ['pistol'], setup: [{ spawn: { unit: 'levy' as UnitId, count: 8, at, fixed: true, group: 'men', ...(contingent && { contingent }) } }] }),
  });
  g.tick();
  g.s.mercy.next = 0;
  return g;
}
const run = (g: Game, n: number, each?: () => void) => { for (let t = 0; t < n; t++) { g.s.players[0].health = 100; g.tick(); each?.(); } };
/** He has just shot at them, and all of them have had enough. */
function afraid(g: Game, each?: () => void) {
  const a = g.s.army;
  for (let t = 0; t < 200 && g.s.mercy.slot < 0; t++) {
    g.s.kit[0].fireTick = g.s.time;
    Object.assign(g.s.players[0], { position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0, health: 100 });
    g.s.kit[0].frame.yaw = Math.atan2(-a.view.x[0], -a.view.z[0]);
    for (let i = 0; i < 8; i++) { a.morale[i] = 20; a.panic[i] = 0; a.delay[i] = 30; }
    each?.();
    g.tick();
  }
  return g.s.mercy.slot;
}
const said = (g: Game, what: string) => g.s.counters['mercy/' + what] ?? 0;

test('one who has had enough begs or throws his weapon down, and only one at a time', () => {
  const kinds = new Set<string>();
  for (let seed = 1; seed <= 6; seed++) {
    const g = scene(undefined, [0, 0, seed % 2 ? -8 : -15], seed), i = afraid(g), a = g.s.army;
    assert.ok(i >= 0, `seed ${seed}: nobody`);
    kinds.add(g.s.mercy.kind);
    assert.ok(a.maimed[i] & HAND && a.maimed[i] & GONE);
    let most = 0, struck = 0;
    run(g, 60, () => { most = Math.max(most, [...a.maimed.subarray(0, 8)].filter((m) => m & GONE).length); if (a.wind[i]) struck++; });
    assert.equal(most, 1);
    assert.equal(struck, 0);
    // Nobody has to beat him to go on.
    assert.equal(g.runtime.remaining('men'), [...a.hp.subarray(0, 8)].filter((h) => h > 0).length - 1);
  }
  assert.ok(kinds.has('beg') && kinds.has('drops'), [...kinds].join());
});
test('spared he leaves for good, once nobody sees him', () => {
  const g = scene(), i = afraid(g), a = g.s.army, id = a.view.id[i];
  assert.ok(i >= 0);
  // The player turns away.
  run(g, 900, () => { g.s.kit[0].frame.yaw = Math.PI; });
  assert.equal(said(g, 'spared'), 1);
  assert.ok(said(g, 'shot') === 0 && g.s.counters['mercy/left'] === 1, JSON.stringify(g.s.mercy));
  assert.ok(!(a.hp[i] > 0) || a.view.id[i] !== id);
});
test('whoever shoots him has others at his throat, and for four minutes nobody gives up any more', () => {
  const g = scene(), i = afraid(g), a = g.s.army;
  run(g, 20);
  a.rage.fill(0);
  const settle = g.world.settle;
  g.world.settle = () => { g.world.settle = settle; wound(g, i, 999, [0, 0, -1], 'bullet'); };
  g.s.falls.push({ at: g.s.time + 1, building: 0, panels: [], seed: 0 });
  g.tick();
  assert.equal(said(g, 'shot'), 1);
  const angry = [...a.rage.subarray(0, 8)].filter((r) => r > 0).length;
  assert.ok(angry >= 1 && angry <= 3, `${angry}`);
  assert.ok(g.s.mercy.next > g.s.time + 7000);
  assert.equal(afraid(g), -1);
});
test('a friend fetches the wounded one, and both are gone', () => {
  let helped = 0;
  for (let seed = 1; seed <= 6 && !helped; seed++) {
    const g = scene('household', [0, 0, -14], seed), a = g.s.army;
    const helper = afraid(g, () => { a.maimed[3] = KNEE | 1; a.kneeUntil[3] = g.s.time + 400; });
    if (g.s.mercy.kind !== 'helps') continue;
    helped++;
    assert.equal(g.s.mercy.friend, 3);
    let together = 0;
    run(g, 1500, () => {
      // He watches them go for three seconds, then looks elsewhere.
      g.s.kit[0].frame.yaw = g.s.mercy.leaves && g.s.time - g.s.mercy.leaves > 90 || !g.s.mercy.kind ? Math.PI : Math.atan2(-a.view.x[3], -a.view.z[3]);
      if (g.s.mercy.leaves && Math.hypot(a.view.x[helper] - a.view.x[3], a.view.z[helper] - a.view.z[3]) < 1.4) together++;
    });
    assert.ok(together > 60, `${together} ticks side by side`);
    assert.equal(g.s.counters['mercy/left'], 1);
  }
  assert.equal(helped, 1);
});
test('one plays dead until you look elsewhere, and cannot bear it when you stand over him', () => {
  for (const near of [false, true]) {
    let g = scene('redBoar', [0, 0, -12]), a = g.s.army;
    const i = afraid(g, () => { for (let j = 0; j < 8; j++) { a.morale[j] = 60; a.hp[j] = 30; a.stun[j] = 5; } });
    assert.equal(g.s.mercy.kind satisfies Plea | '', 'dead');
    run(g, 60);
    assert.equal(ANIMS[a.view.anim[i]], 'knockdown');
    if (near) {
      run(g, 80, () => { g.s.players[0].position = [a.view.x[i] + 1, 0, a.view.z[i]]; });
      assert.equal(g.s.mercy.kind, 'beg');
    } else {
      run(g, 200, () => { g.s.kit[0].frame.yaw = Math.PI; });
      assert.ok(g.s.mercy.leaves > 0 || said(g, 'spared') === 1);
    }
  }
});
test('Lantern Brothers never give up, and in a fight as usual it stays rare', () => {
  assert.equal(afraid(scene('lantern')), -1);
  const g = new Game(config(4), { capacity: 80, mission: arena({ weapons: ['carbine'], setup: (['levy', 'manAtArms', 'spearman'] as const).map((unit, k) => ({ spawn: { unit, count: 16, fixed: true, at: [(k - 1) * 6, 0, -24] as Vec3 } })) }) });
  const a = g.s.army, p = g.s.players[0], f = g.s.kit[0].frame, begun: number[] = [];
  for (let t = 0; t < 30 * 150; t++) {
    p.health = 100; p.reserve = 90;
    let best = -1, d = Infinity;
    for (let i = 0; i < a.view.count; i++) { const r = a.hp[i] > 0 && !(a.maimed[i] & GONE) ? Math.hypot(a.view.x[i] - p.position[0], a.view.z[i] - p.position[2]) : Infinity; if (r < d) { d = r; best = i; } }
    if (best >= 0) f.yaw = Math.atan2(p.position[0] - a.view.x[best], p.position[2] - a.view.z[best]);
    f.buttons = B.aim | (t % 40 < 6 ? B.fire : 0) | (p.ammo ? 0 : B.reload);
    const was = g.s.mercy.slot;
    g.tick();
    if (was < 0 && g.s.mercy.slot >= 0) begun.push(t);
  }
  assert.ok(begun.length <= 3, begun.join());
  for (let n = 1; n < begun.length; n++) assert.ok(begun[n] - begun[n - 1] >= 1500, begun.join());
});
test('giving up is seen within half a second, and heard: he throws it down, both arms go up, and he says so', () => {
  for (const at of [[0, 0, -8], [0, 0, -15]] as Vec3[]) {
    const g = scene(undefined, at, 1), i = afraid(g), v = g.s.army.view as Gestured, seen: number[] = [];
    assert.ok(i >= 0);
    const { kind } = g.s.mercy, id = v.id[i];
    let calls = 0;
    run(g, 60, () => {
      if (v.gesture?.[i] !== seen.at(-1)) seen.push(v.gesture?.[i] ?? 0);
      for (const e of g.events) if (e.type === 'mission' && e.phase.startsWith('mercy/pleads/')) calls++;
    });
    assert.deepEqual(seen.slice(0, 2), [shownAs('letGo'), shownAs(kind === 'beg' ? 'beg' : 'handsUp')], kind);
    assert.ok(calls >= 1, 'he asks for his life');
    // He runs with his arms, not with his hands in the air, and the next man in his place has nothing of it.
    run(g, 900, () => { g.s.kit[0].frame.yaw = Math.PI; if (g.s.mercy.leaves && g.s.mercy.id === id) assert.equal(v.gesture![i], 0); });
  }
});
