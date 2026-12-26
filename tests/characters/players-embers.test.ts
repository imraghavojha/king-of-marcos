import assert from 'node:assert/strict';
import { test } from 'node:test';
import { embersOf, type Embers } from '../../src/client/characters/players/embers.ts';

const lamp = (z: number, candela = 90, more = {}) => ({ position: { x: 0, y: 1.2, z }, color: { r: 1, g: 0.2, b: 0.02 }, candela, fire: 0.5, spot: false, alive: true, ...more });
/** The lens stands 2.8 m behind him at +z and looks towards -z. */
const seen = (lamps: ReturnType<typeof lamp>[], exposure = 0.5, covered = () => false) => { const out: Embers = { way: [0, 0, 1], glow: [0, 0, 0], dark: 0 }; embersOf(lamps, [0, 1.2, 0], [0, 1.5, 2.8], exposure, covered, out); return out; };

test('a fire behind him makes a dark shape of him, a fire on the side of the lens does not', () => {
  const before = seen([lamp(-2.6)]); assert.ok(before.dark > 0.9, `${before.dark}`); assert.ok(before.way[2] < -0.95); assert.ok(before.glow[0] > before.glow[2]);
  assert.equal(seen([lamp(2.6)]).dark, 0); assert.equal(seen([]).dark, 0);
  assert.ok(seen([lamp(-2.6), lamp(2.6)]).dark < 0.4, 'light on both sides shows him');
});
test('neither by day nor behind a wall nor far away', () => {
  assert.equal(seen([lamp(-2.6)], 0.001).dark, 0); assert.equal(seen([lamp(-2.6)], 0.5, () => true).dark, 0); assert.equal(seen([lamp(-20, 900)]).dark, 0); assert.equal(seen([lamp(-2.6, 90, { alive: false })]).dark, 0);
});
