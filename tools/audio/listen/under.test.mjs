// Under water: what is heard, when, and that nothing of it stays in the ears afterwards.
import assert from 'node:assert/strict';
import test from 'node:test';
import { stage } from './bench.mjs';
import { airOf } from '../../../src/client/audio/under.ts';
import { OP } from '../../../src/client/audio/core.ts';

const DT = 1 / 60, FULL = 420;
function lake(field = 'under') {
  const s = stage(), camera = { position: { x: 0, y: 1, z: 0 } };
  s.ctx.camera = camera; s.scene.ground = () => 'foot.grass';
  s.ctx.level = { world: { [field]: { full: FULL } } };
  s.ctx.local = { state: s.me, position: s.me.position, depth: -1 };
  const { under, mixer, players } = s.scene;
  /** Swims for so long at this speed. The breath goes as src/shared/dive.ts takes it. */
  const swim = (seconds, { deep = true, speed = 2.4, air } = {}) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      s.clock.currentTime += DT; mixer.frame(0, 1, 0, 0, 0, -1);
      if (deep) { s.me.under = true; s.me.swimming = true; s.me.stance = 'dive'; s.me.air = air ?? Math.max(0, (s.me.air ?? FULL) - 0.5); s.ctx.local.depth = 1.2; }
      else { delete s.me.under; delete s.me.air; s.me.swimming = false; s.me.stance = 'stand'; s.ctx.local.depth = -0.6; }
      s.me.position[2] -= speed * DT;
      under.update(DT, s.me); players.update(DT);
      if (i % 3 === 0) mixer.sweep();
    }
  };
  const count = (id) => s.heard.filter((h) => h.id.startsWith(id)).length;
  return { ...s, swim, count, under, mixer };
}

test('the breath is read whatever the field of the world is called', () => {
  assert.equal(airOf({}, undefined), 1);
  assert.equal(airOf({ air: 210 }, { dive: { full: 420 } }), 0.5);
  assert.equal(airOf({ air: 210 }, { under: { full: 300 } }), 0.7);
});
test('ears fill in a tenth of a second and run dry in half of one', () => {
  const l = lake(); l.swim(0.2);
  assert.equal(l.under.deep, 1); assert.ok(l.under.hearing < 0.45);
  l.swim(0.6, { deep: false });
  assert.equal(l.under.deep, 0); assert.equal(l.under.hearing, 1); assert.equal(l.mixer.water.deep, 0);
});
test('one goes in once, swims with the arms and not with the feet, and never slides', () => {
  const l = lake(); l.swim(6);
  assert.equal(l.count('under.in'), 1); assert.equal(l.count('foot.'), 0); assert.equal(l.count('slide'), 0); assert.equal(l.count('land'), 0);
  assert.ok(Math.abs(l.count('under.stroke') - 9) <= 1, `${l.count('under.stroke')} strokes for 14.4 m`);
  assert.ok(l.count('under.bubbles') >= 1);
});
test('the chest asks from two fifths of the breath on, more and more often, and chokes at nothing', () => {
  const l = lake(); l.swim(8);
  assert.equal(l.count('under.urge'), 0);
  l.swim(6); const at = l.heard.filter((h) => h.id === 'under.urge').map((h) => h.at);
  assert.ok(at.length >= 3, `${at.length} times`);
  assert.ok(at.at(-1) - at.at(-2) < at[1] - at[0], 'faster towards the end');
  assert.equal(l.count('under.choke'), 0);
  l.swim(3); assert.ok(l.count('under.choke') >= 2);
});
test('the first breath is as long as it was missing', () => {
  const after = (seconds) => { const l = lake(); l.swim(seconds); l.swim(0.3, { deep: false }); return ['sig.breath.in', 'under.gasp.1', 'under.gasp.2'].map((id) => l.count(id)).join(); };
  assert.equal(after(1), '0,0,0'); assert.equal(after(3), '1,0,0'); assert.equal(after(7), '0,1,0'); assert.equal(after(12), '0,0,1');
});
test('the heart gets louder and faster as the breath goes', () => {
  const l = lake(); l.swim(0.3);
  const full = l.under.heart(1), half = l.under.heart(0.5), none = l.under.heart(0);
  assert.ok(full[0] < half[0] && half[0] < none[0] && full[1] < half[1] && half[1] < none[1]);
});
test('what is above the surface is duller and quieter than what is in the water', () => {
  const l = lake(); l.swim(0.3);
  // Same distance, same sound: one a metre and a half over the surface, one in the water.
  const cut = (y) => { l.mixer.play('knock', 0, y, -8); l.mixer.place({ spec: { gain: 0, ref: 8, roll: 1, bus: 'world', send: 0 }, x: 0, y, z: -8, db: 0, flags: 0 }); return { ...l.mixer.cuts }; };
  const over = cut(3), within = cut(0);
  assert.ok(over.x <= 420 && within.x > over.x && within.x <= 1100, `${over.x} ${within.x}`);
});
test('a friend who dives is heard where he is, and does not close anybody else’s ears', () => {
  const l = lake(), friend = { ...l.me, id: 1, position: [4, -1, -6], under: true, swimming: true, stance: 'dive', air: 200 };
  l.ctx.snapshot.players.push(friend); l.swim(0.5, { deep: false });
  assert.equal(l.count('under.in'), 1); assert.equal(l.under.deep, 0); assert.equal(l.count('under.urge'), 0);
});
test('nothing of it is left after a new start', () => {
  const l = lake(); l.swim(2); l.under.reset();
  assert.equal(l.mixer.water.deep, 0); assert.equal(l.under.hearing, 1);
});
test('the mixer is told', () => {
  assert.ok(OP.set !== undefined);
  const l = lake(); l.swim(0.3); assert.ok(l.loops.some((h) => h.id === 'under.hush') && l.loops.some((h) => h.id === 'heart'));
});
