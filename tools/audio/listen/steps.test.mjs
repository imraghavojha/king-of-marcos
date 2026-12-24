// A step is heard when a foot comes down, where it does, and once. Without a word from the feet the way he makes has to do.
import assert from 'node:assert/strict';
import test from 'node:test';
import { stage } from './bench.mjs';
import { footfall, reach, rhythm, weight } from '../../../src/client/audio/steps.ts';

const DT = 1 / 60;
function path() {
  const s = stage(), { players, mixer } = s.scene, at = [], play = mixer.play.bind(mixer);
  s.scene.ground = () => 'foot.grass';
  mixer.play = (id, x, y, z, db, ...rest) => { at.push({ id, x, y, z, db, t: s.clock.currentTime }); return play(id, x, y, z, db, ...rest); };
  const frame = (speed, feet) => { s.clock.currentTime += DT; mixer.frame(0, 1.6, 0, 0, 0, -1); s.me.position[2] -= speed * DT; players.update(DT); feet?.(); };
  const go = (seconds, speed) => { for (let i = 0; i < Math.round(seconds / DT); i++) frame(speed); };
  /** Walks with real feet: each lands where the body was at that moment, a little ahead. */
  const walk = (seconds, speed, rate) => { let left = 0, n = 0; const fell = []; for (let i = 0; i < Math.round(seconds / DT); i++) frame(speed, () => { if ((left -= DT) <= 0) { left += 1 / rate; n ^= 1; fell.push(s.clock.currentTime); footfall(0, n, n ? 0.1 : -0.1, 0, s.me.position[2] - 0.3); } }); return fell; };
  return { ...s, at, go, walk, frame, steps: () => at.filter((a) => a.id === 'foot.grass'), players };
}

test('by distance alone the rhythm is the one of docs/LOCOMOTION.md', () => {
  for (const [speed, least, most] of [[1.6, 1.7, 2.1], [3.5, 2.5, 2.9], [6, 3.3, 3.8]]) {
    const p = path(); p.go(1, speed); const before = p.steps().length; p.go(8, speed);
    const rate = (p.steps().length - before) / 8;
    assert.ok(rate >= least && rate <= most, `${speed} m/s: ${rate}`);
  }
  assert.ok(reach(1.6, false) < reach(3.5, false) && reach(3.5, false) < reach(6, false) && rhythm(20) <= 4);
  assert.ok(weight(1.6, false) < weight(3.5, false) && weight(3.5, false) < weight(6, false) && weight(1.5, true) < weight(1.6, false));
});
test('with feet every step falls at the moment and in the place of its foot, and none by distance', () => {
  // Quicker feet than the distance would give: only the feet may be heard.
  const p = path(); p.walk(1, 3.5, 3.1); const n = p.steps().length, fell = p.walk(4, 3.5, 3.1), heard = p.steps().slice(n);
  assert.equal(heard.length, fell.length);
  heard.forEach((h, i) => assert.ok(Math.abs(h.t - fell[i]) < 1e-9 && Math.abs(Math.abs(h.x) - 0.1) < 1e-9));
  assert.ok(p.players.steps.led(0));
});
test('a foot that was never lifted makes no step, however often it is told', () => {
  const p = path(); p.go(0.1, 0);
  for (let i = 0; i < 90; i++) p.frame(0, () => { footfall(0, 0, -0.1, 0, 0); footfall(0, 1, 0.1, 0, 0); });
  assert.equal(p.steps().length, 0);
});
test('turning on the spot is a quiet step', () => {
  const p = path(); p.frame(0, () => { footfall(0, 0, -0.1, 0, 0); footfall(0, 1, 0.1, 0, 0); }); p.go(0.5, 0);
  footfall(0, 1, 0.05, 0, 0.15);
  assert.equal(p.steps().length, 1); assert.ok(p.steps()[0].db <= weight(0, false) - 5);
});
test('when nobody tells his feet any more the distance takes over again', () => {
  const p = path(); p.walk(2, 3.5, 2.7); const n = p.steps().length; p.go(3, 3.5);
  assert.ok(!p.players.steps.led(0)); assert.ok(p.steps().length - n >= 5);
});
test('coming down from a jump is one sound, not three', () => {
  const p = path(); p.walk(1, 3.5, 2.7); p.go(0.3, 3.5); const n = p.steps().length;
  p.me.stance = 'air'; p.me.velocity[1] = -6; p.go(0.4, 3.5); p.me.stance = 'stand'; p.me.velocity[1] = 0;
  p.frame(3.5, () => { footfall(0, 0, -0.1, 0, p.me.position[2]); footfall(0, 1, 0.1, 0, p.me.position[2]); });
  assert.equal(p.at.filter((a) => a.id === 'land').length, 1); assert.equal(p.steps().length - n, 1);
});
test('no feet in a car, in the water or on the ground', () => {
  for (const state of [{ vehicle: 3 }, { under: true, swimming: true, stance: 'dive' }, { swimming: true }, { stance: 'downed' }, { stance: 'slide' }]) {
    const p = path(); p.walk(1, 3.5, 2.7); Object.assign(p.me, state); p.frame(3.5); const n = p.steps().length; p.walk(1, 3.5, 2.7);
    assert.equal(p.steps().length, n, JSON.stringify(state));
  }
});
test('after a hard stop the mail arrives, once', () => {
  const p = path(); p.go(2, 6); const n = p.at.length;
  for (let v = 6; v > 0; v -= 8.5 * DT) p.frame(v); p.go(0.5, 0);
  assert.equal(p.at.slice(n).filter((a) => a.id === 'mail.move' && a.db === -9).length, 1);
});
