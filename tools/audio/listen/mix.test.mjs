// node --test --experimental-strip-types --no-warnings tools/audio/listen/mix.test.mjs : distance, bursts, horses, what comes after a collapse, breath.
import assert from 'node:assert/strict';
import test from 'node:test';
import { ANIMS, UNITS } from '../../../src/shared/constants.ts';
import { OP } from '../../../src/client/audio/core.ts';
import { FAR, FLAT, NOW, URGENT, travel } from '../../../src/client/audio/mixer.ts';
import { GAP } from '../../../src/client/audio/friends.ts';
import { GAITS, gaitOf, strides } from '../../../src/client/audio/ride.ts';
import { airCutoff } from '../../../src/client/audio/sounds.ts';
import { stage } from './bench.mjs';

const A = (a) => ANIMS.indexOf(a), HORSE = UNITS.indexOf('cavalry');
const shot = (shooter, d = 0, weapon = 'carbine') => ({ type: 'shot', shooter, weapon, origin: [0, 1.5, -d], direction: [0, 0, -1], seed: 1 });
/** Runs the parts under test, sixty frames a second, and calls `each` before every frame. */
function run(g, seconds, each, parts) {
  const { scene, clock } = g, dt = 1 / 60, from = clock.currentTime;
  for (let f = 0; f < seconds * 60; f++) { clock.currentTime = from + f * dt; scene.mixer.frame(0, 1.6, 0, 0, 0, -1); each?.(f * dt, dt); parts(scene, dt); if (f % 6 === 0) scene.mixer.sweep(); }
}
const of = (g, p) => g.heard.filter((h) => h.id.startsWith(p));

// Keep the pitch and spacing checks repeatable even when two random pitches round to the same value.
for (const seed of [1, 2, 3]) test(`a burst: a loud first shot, no edge on the others, no two alike, and the place answers once, when the last one is out (seed ${seed})`, (t) => {
  let state = seed;
  t.mock.method(Math, 'random', () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 2 ** 32));
  const g = stage(); let next = 0, n = 0;
  run(g, 3, (t) => { if (n < 10 && t >= next) { g.scene.fight.events([shot(0)]); next += 0.09; n++; } }, (s, dt) => s.fight.update(dt));
  const first = of(g, 'gun.carbine.close'), shots = [...first, ...of(g, 'gun.carbine.burst')], rolls = of(g, 'roll.'); assert.equal(first.length, 1); assert.equal(shots.length, 10); assert.ok(of(g, 'gun.body.rifle').length < 8);
  assert.equal(of(g, 'tail.').length, 1, 'one tail, for the first'); assert.equal(rolls.length, 1); assert.ok(rolls[0].at > shots.at(-1).at + 0.1 && rolls[0].at < shots.at(-1).at + 0.35);
  // Speed and level of every start, from the commands themselves.
  const starts = g.spoken.filter((c) => c[0] === OP.start), key = new Set(starts.map((c) => `${c[4].toFixed(4)}`)); assert.ok(key.size > starts.length * 0.9, `${key.size} pitches in ${starts.length} sounds`);
  const gaps = shots.slice(1).map((s, i) => (s.at - shots[i].at).toFixed(4)); assert.ok(new Set(gaps).size > 6, `gaps ${gaps}`);
  // A single shot is answered at once, and only once. So are two. In a stairwell nothing knocks afterwards.
  const h = stage(); h.scene.fight.events([shot(0, 0, 'huntingRifle')]); run(h, 2, null, (s, dt) => s.fight.update(dt)); assert.equal(of(h, 'tail.').length, 1); assert.equal(of(h, 'roll.').length, 0);
  const st = stage(); st.scene.space.place = 'stair'; n = next = 0; run(st, 3, (t) => { if (n < 10 && t >= next) { st.scene.fight.events([shot(0)]); next += 0.09; n++; } }, (s, dt) => s.fight.update(dt)); assert.equal(of(st, 'roll.').length, 0);
});
test('four guns at once: yours and the nearest friend have an edge, the others are distance', () => {
  const g = stage(), at = [0, 6, 9, 12]; let next = 0;
  run(g, 2, (t) => { if (t >= next) { g.scene.fight.events([0, 1, 2, 3].map((who) => shot(who, at[who]))); next += 0.1; } }, (s, dt) => s.fight.update(dt));
  // The very first moment nobody can know who will go on firing.
  const late = g.heard.filter((h) => h.at > 0.3), n = (id) => late.filter((h) => h.id === id).length; assert.equal(n('gun.carbine.close'), 0); assert.ok(n('gun.carbine.burst') > 20 && n('gun.carbine.burst') < 40, `${n('gun.carbine.burst')} with an edge`); assert.ok(n('gun.carbine.away') > 8, `${n('gun.carbine.away')} far`);
  const far = stage(); next = 0; run(far, 1, (t) => { if (t >= next) { far.scene.fight.events([shot(1, 18)]); next += 0.1; } }, (s, dt) => s.fight.update(dt)); assert.equal(of(far, 'gun.carbine.close').length + of(far, 'gun.carbine.burst').length, 0, 'eighteen metres away it is a rattle');
});
test('the answer to a hit: the first is news, those that follow at once are only just there', () => {
  const g = stage(), { touch, mixer } = g.scene; mixer.trim.hit = 1; const levels = [];
  run(g, 1, (t) => { if (Math.round(t * 60) % 6 === 0) { touch.mineUntil = mixer.now + 0.1; const n = g.spoken.length; touch.ring('hit.clang', 0, 1, -10); levels.push(g.spoken.slice(n).find((c) => c[0] === OP.start)?.[10] ?? 0); } }, () => {});
  assert.ok(levels[0] > 0); for (const v of levels.slice(1)) assert.ok(v < levels[0] * 0.55, `${v} after ${levels[0]}`);
});
test('far away: late by the speed of sound, without its body and without its edge', () => {
  assert.equal(travel(44), 0); for (const d of [95, 200, 400]) assert.ok(Math.abs(travel(d) - d / 343) < 1e-9);
  for (let d = 0, last = -1; d < 300; d++) { assert.ok(travel(d) >= last, `at ${d} m`); last = travel(d); }
  const near = stage(), far = stage(); near.scene.fight.events([shot(5, 5)]); far.scene.fight.events([shot(5, 200)]);
  assert.ok(of(near, 'gun.body').length && of(near, 'gun.carbine.close').length); assert.ok(!of(far, 'gun.body').length && !of(far, 'gun.carbine.close').length);
  assert.ok(of(far, 'gun.carbine.far')[0].at > 0.55); assert.ok(airCutoff(300) < 1800 && airCutoff(140) < 5000 && airCutoff(5) > 15000);
});
test('a horse: the gait of its speed, every foot once a stride, on the ground it is on', () => {
  assert.deepEqual([1.5, 3.6, 7, 11].map(gaitOf), ['walk', 'trot', 'canter', 'gallop']);
  // Measured on real horses: about 0.9, 1.4, 1.7 and 2.2 strides a second.
  for (const [v, f] of [[1.6, 0.9], [3.8, 1.4], [6.5, 1.7], [12, 2.2]]) assert.ok(Math.abs(strides(v) - f) < 0.16, `${v} m/s: ${strides(v).toFixed(2)}`);
  for (const v of [1.5, 3.6, 7, 11]) {
    const g = stage(1), { s } = g; s.unit[0] = HORSE; s.anim[0] = A('mountedCharge'); s.x[0] = -v * 1.5; s.z[0] = -7;
    run(g, 3, (_t, dt) => { s.x[0] += v * dt; }, (c, dt) => c.riders.update(dt));
    const feet = of(g, 'hoof.').length, want = GAITS[gaitOf(v)].length * strides(v) * 2.8; assert.ok(Math.abs(feet - want) <= 4, `${v} m/s: ${feet} feet, ${want.toFixed(1)} expected`);
    assert.ok(of(g, 'hoof.road').length === feet);
  }
});
test('a rider from behind is heard two seconds before he is there, whatever else goes on', () => {
  for (const v of [9, 12.5]) {
    const g = stage(1), { s, scene } = g, there = 6; s.unit[0] = HORSE; s.anim[0] = A('mountedCharge'); s.x[0] = 1; s.z[0] = v * there; scene.mixer.din = 1;
    let danger = 0; run(g, there - 0.1, (t, dt) => { s.z[0] -= v * dt; if (Math.abs(t - (there - 2)) < 0.02) danger = scene.riders.danger; }, (c, dt) => c.riders.update(dt));
    const feet = of(g, 'hoof.'), inTime = feet.filter((h) => h.at > there - 3 && h.at < there - 2); assert.ok(inTime.length >= 5, `${v} m/s: ${inTime.length} feet in the third second before`); assert.ok(danger > 0.9, `the rest makes room: ${danger}`);
  }
});
const LIKE = /^(rubble|fall|heave|cough|alarm|v:|any|collapse)/;
test('after something enormous: a roar, then nothing for seconds, then one voice, and an alarm that dies', () => {
  const g = stage(3), { scene, ctx } = g; g.s.z.fill(-14); g.clock.currentTime = 200; scene.voices.pick = (id) => `v:${id}`; scene.mixer.frame(0, 1.6, 0, 0, 0, -1); assert.ok(scene.after.birds);
  scene.after.big(3, 0, -20, 1); const hears = [], still = [];
  run(g, 100, (t) => { if (Math.abs(t % 1) < 1e-6 || t % 1 > 0.99) hears.push(scene.after.hearing); if (scene.after.silent) still.push([t, scene.mixer.still, scene.after.heart[0]]); if (t < 60) assert.ok(!scene.after.birds, `a bird after ${t.toFixed(0)} s`); }, (s, dt) => s.after.update(dt));
  assert.equal(of(g, 'ring.after').length, 1); assert.ok(scene.after.birds, 'and later they are back');
  assert.ok(Math.min(...hears) < 0.35 && scene.after.hearing === 1);
  const from = still[0][0], to = still.at(-1)[0]; assert.ok(from < 3 && to - from > 4.4 && to - from < 6.2, `silent from ${from} to ${to}`);
  assert.ok(still.filter(([t]) => t > from + 0.6).every(([, s, heart]) => s < 0.06 && heart > -3), 'nothing is left but the heart');
  const told = g.heard.filter((h) => LIKE.test(h.id)).map((h) => [h.at - 200, h.id]), inside = told.filter(([t]) => t > from && t < to); assert.deepEqual(inside.map(([, id]) => id), ['rubble.trickle']);
  // The first thing afterwards is one voice, and then nobody for a while.
  const later = told.filter(([t]) => t >= to); assert.ok(later[0][1].startsWith('v:'), later[0][1]);
  const throats = later.filter(([, id]) => id.startsWith('v:') || id === 'cough.dust').map(([t]) => t); for (let i = 1; i < throats.length; i++) assert.ok(throats[i] - throats[i - 1] > 3.9, 'never two together');
  const alarm = later.filter(([, id]) => id === 'alarm.car').map(([t]) => t); assert.ok(alarm[0] > 20 && alarm.length >= 2 && alarm.length <= 3, `alarm ${alarm}`);
  ctx.snapshot.fires = [{ position: [10, 0, -30], radius: 3 }]; assert.ok(!scene.after.birds); ctx.snapshot.fires = [];
  scene.host.foughtAt = scene.mixer.now - 10; assert.ok(!scene.after.birds);
});
test('the silence in a fight is a held breath, and it never swallows a warning or your own gun', () => {
  const g = stage(), { scene } = g; g.clock.currentTime = 200; scene.mixer.frame(0, 1.6, 0, 0, 0, -1); scene.host.foughtAt = 199.5; scene.after.big(3, 0, -20, 1); let n = 0;
  run(g, 12, () => { if (scene.after.silent) n++; }, (s, dt) => s.after.update(dt)); assert.ok(n / 60 > 1.7 && n / 60 < 2.2, `${n / 60} s`); assert.equal(scene.mixer.still, 1);
  const level = (id, flags) => { const k = g.spoken.length; scene.mixer.play(id, 0, 1, -5, 0, flags); return g.spoken.slice(k).find((c) => c[0] === OP.start)?.[10] ?? 0; };
  for (const [id, flags, stays] of [['gun.carbine.close', FLAT, 1], ['strike.shout', URGENT, 1], ['foot.grass', 0, 0]]) { const loud = Array.from({ length: 9 }, () => { g.clock.currentTime += 1; scene.mixer.frame(0, 1.6, 0, 0, 0, -1); scene.mixer.still = 1; const a = level(id, flags); g.clock.currentTime += 1; scene.mixer.frame(0, 1.6, 0, 0, 0, -1); scene.mixer.still = 0.05; return level(id, flags) / a; }); const mean = loud.reduce((a, b) => a + b) / 9; assert.ok(stays ? mean > 0.7 : mean < 0.1, `${id} ${mean}`); }
  scene.mixer.still = 1;
});
test('friends: only what is so, one at a time, danger first, never two in four seconds', () => {
  const four = (g) => { g.scene.voices.pick = (id) => (id.startsWith('player.') ? `player:${id.slice(7)}.0` : null); g.ctx.snapshot.players.push({ id: 1, character: 'aadin', position: [2, 0, -3], velocity: [0, 0, 0], stance: 'stand', health: 100, weapon: 'carbine', vehicle: null, ammo: 9, reserve: 90 }, { id: 2, character: 'mohit', position: [-6, 0, -3], velocity: [0, 0, 0], stance: 'stand', health: 100, weapon: 'carbine', vehicle: null, ammo: 9, reserve: 90 }); return g; };
  const calls = (g) => of(g, 'player:').map((h) => h.id.split('.')[1]), go = (g, t, each) => run(g, t, each, (s, dt) => s.friends.update(dt));
  // Nothing happens, nobody talks. A man before you, one behind a wall and one who runs away are no reason either.
  const calm = four(stage(1)); calm.s.anim[0] = A('run'); calm.s.z[0] = -5; go(calm, 20); assert.deepEqual(calls(calm), []);
  calm.s.z[0] = 5; calm.s.anim[0] = A('flee'); go(calm, 2); assert.deepEqual(calls(calm), []); calm.s.anim[0] = A('run'); calm.scene.mixer.muffle = () => 1; go(calm, 2); assert.deepEqual(calls(calm), []);
  calm.scene.mixer.muffle = () => 0; go(calm, 1); assert.deepEqual(calls(calm), ['behind']);
  // The first time a call may still have to be decoded. That is no reason to say it twice.
  const cold = four(stage(1)); cold.s.anim[0] = A('run'); cold.s.z[0] = 5; const asked = [], play = cold.scene.mixer.play; cold.scene.mixer.play = function (id, ...rest) { if (id.startsWith('player:')) { asked.push(id); return 0; } return play.call(this, id, ...rest); }; go(cold, 3); assert.equal(asked.length, 1);
  // Alone there is nobody who could.
  const alone = stage(1); alone.s.anim[0] = A('run'); alone.s.z[0] = 5; go(alone, 3); assert.equal(of(alone, 'player:').length, 0);
  // Everything at once: the danger, and the rest only when its time has come, or not at all.
  const all = four(stage(1)); all.s.anim[0] = A('run'); all.s.z[0] = 5; go(all, 30, (t) => { all.scene.friends.say('reload', 1); all.scene.friends.say('down', 2); all.scene.friends.say('collapse'); });
  assert.ok(['behind', 'collapse'].includes(calls(all)[0])); const at = of(all, 'player:').map((h) => h.at); for (let i = 1; i < at.length; i++) assert.ok(at[i] - at[i - 1] >= GAP - 0.01, `${at[i] - at[i - 1]} s`); assert.ok(at.length <= 8);
  // What they do themselves, told once by the one who does it.
  const self = four(stage()), [, a, m] = self.ctx.snapshot.players; a.ammo = a.reserve = 0; go(self, 40); assert.deepEqual(of(self, 'player:').map((h) => h.id), ['player:aadin.empty.0']);
  m.stance = 'downed'; m.health = 0; m.position = [3, 0, -4]; a.use = 'help'; go(self, 10); assert.equal(calls(self).at(-1), 'revive');
  const nade = four(stage()); nade.scene.fight.events([{ type: 'projectile', kind: 'grenade', id: 1, origin: [2, 1.4, -3], velocity: [0, 6, -12] }]); go(nade, 1); assert.deepEqual(calls(nade), ['grenade']);
  nade.scene.fight.events([{ type: 'projectile', kind: 'grenade', id: 2, origin: [0, 1.4, 0], velocity: [0, 6, -12] }]); go(nade, 9); assert.deepEqual(calls(nade), ['grenade'], 'your own you know about');
});
test('far voices: a sentence in a crowd loses its words with the distance, one that is meant for you does not', () => {
  const g = stage(), { mixer } = g.scene, cut = (id, d, flags) => { g.clock.currentTime += 1; mixer.frame(0, 1.6, 0, 0, 0, -1); const k = g.spoken.length; mixer.play(id, 0, 1.6, -d, 0, flags); const c = g.spoken.slice(k).find((v) => v[0] === OP.start); return [c[11], c[10], c[12]]; };
  assert.ok(cut('calm:boar.calm.0', 8, 0)[0] > 3000); assert.ok(cut('v:boar.taunt.0', 32, 0)[0] < 520); assert.ok(cut('v:boar.taunt.0', 32, URGENT)[0] > 3000);
  const plain = cut('line.scribe.x', 14, URGENT | NOW), far = cut('line.scribe.x', 14, NOW | FAR); assert.ok(far[0] < 520 && far[1] < plain[1] * 0.6 && far[2] > plain[2] * 3, `${far} against ${plain}`);
});
test('breath: none when he is rested, more and faster with every effort, and never a loop', () => {
  const g = stage(), { scene, me } = g, go = (seconds, speed) => { const from = g.heard.length; me.velocity[2] = -speed; run(g, seconds, null, (s, dt) => s.lungs.update(dt, me)); g.clock.currentTime += 1 / 60; return g.heard.slice(from); };
  assert.equal(go(10, 0).length, 0); go(9, 6.2); const run2 = go(6, 6.2); assert.ok(run2.length > 6, `${run2.length} breaths in six seconds of running`);
  assert.ok(run2.some((h) => h.id.endsWith('hard')) && run2.every((h, i) => !i || h.id.split('.')[1] !== run2[i - 1].id.split('.')[1]), 'in, out, in, out');
  const gaps = run2.slice(1).map((h, i) => h.at - run2[i].at), mean = gaps.reduce((a, b) => a + b) / gaps.length; assert.ok(Math.max(...gaps) - Math.min(...gaps) > mean * 0.2, 'no clock');
  go(16, 0); assert.equal(go(8, 0).length, 0, 'rested'); assert.ok(!g.loops.some((l) => l.id === 'player.breath'));
});
test('the crowd comes in waves, and steps back for one voice', () => {
  const g = stage(), { solo, mixer } = g.scene, db = []; for (let t = 0; t < 120; t += 0.1) { mixer.now = t; db.push(solo.swell(8)); }
  assert.ok(Math.max(...db) - Math.min(...db) > 9); assert.ok(db.every((v) => v < 2 && v > -14));
  const was = solo.swell(8); solo.room = 1; assert.equal(was - solo.swell(8), 5);
});
