import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { shoot } from '../../src/sim/combat.ts';
import { COAT, MAIL, NONE, PLATE, wears } from '../../src/sim/armour.ts';
import { lookOf, protection } from '../../src/shared/look.ts';
import { UNITS } from '../../src/shared/constants.ts';
import type { UnitId, WeaponId } from '../../src/shared/types.ts';
import { arena, config } from './arenas.ts';

const host = (unit: UnitId, count = 60) => {
  const g = new Game(config(3), { mission: arena({ setup: [{ spawn: { unit, count, at: [0, 0, -30], fixed: true, pose: 'guard' } }] }), capacity: 200 });
  g.tick();
  return g;
};
/** One shot straight at him from the front, at this height. */
function hit(g: Game, i: number, weapon: WeaponId, h: number, x = 0) {
  const b = g.s.army.view;
  b.shield[i] = 0;
  b.yaw[i] = 0;
  b.x[i] = 200 + i * 5;
  b.z[i] = 0;
  g.events.length = 0;
  shoot(g, weapon, [b.x[i] + x, b.y[i] + h, -6], [0, 0, 1]);
  return g.events.find((e) => e.type === 'soldierHit');
}

test('the armour in the simulation is the armour in the picture', () => {
  for (const unit of ['levy', 'spearman', 'manAtArms', 'sergeant', 'knight', 'crossbowman', 'priest'] as const) {
    const g = host(unit),
      a = g.s.army,
      b = a.view;
    for (let i = 0; i < b.count; i++) {
      const look = lookOf(UNITS[b.unit[i]], b.look[i]);
      for (const [part, h] of [['torso', 1.2], ['head', 1.7], ['arm', 1.2], ['leg', 0.4]] as const) {
        const want = part === 'torso' && look.body === 'coatOfPlates' ? COAT : { none: NONE, cloth: NONE, mail: MAIL, plate: PLATE }[protection(look, part)];
        assert.equal(wears(a.armour[i], part, h), want, `${unit} ${i} ${part}`);
      }
      assert.equal(!!(b.flags[i] & 2), protection(look, 'head') === 'plate');
    }
  }
});
test('a breastplate turns a pistol round, a tunic does not, and a rifle goes through both', () => {
  const g = host('manAtArms', 90),
    a = g.s.army;
  const plated = [...a.view.look.subarray(0, a.view.count)].findIndex((_, i) => (a.armour[i] & 3) === PLATE),
    bare = [...a.view.look.subarray(0, a.view.count)].findIndex((_, i) => (a.armour[i] & 3) === NONE);
  assert.ok(plated >= 0 && bare >= 0);
  // From behind, so that shields do not matter either.
  const at = (i: number, w: WeaponId) => (hit(g, i, w, 1.25) as { armor?: string } | undefined)?.armor;
  assert.equal(at(plated, 'pistol'), 'deflect');
  // It still hurts, but only as a blow.
  assert.ok(a.hp[plated] < a.max[plated] && a.hp[plated] > a.max[plated] * 0.75);
  assert.equal(a.stun[plated], 0);
  assert.equal(at(plated, 'huntingRifle'), 'pierce');
  assert.equal(at(bare, 'pistol'), 'none');
});
test('it is kept through a checkpoint', () => {
  const g = host('manAtArms', 20),
    before = [...g.s.army.armour.subarray(0, 20)];
  assert.ok(before.some((x) => x));
  assert.deepEqual([...structuredClone(g.s).army.armour.subarray(0, 20)], before);
});
