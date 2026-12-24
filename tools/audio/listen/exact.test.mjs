// node --test --experimental-strip-types --no-warnings tools/audio/listen/exact.test.mjs : what is drawn in a frame is heard in that frame.
import assert from 'node:assert/strict';
import test from 'node:test';
import { ANIMS, TICK_DT, UNITS } from '../../../src/shared/constants.ts';
import { Scene } from '../../../src/client/audio/engine.ts';
import { Mixer, travel } from '../../../src/client/audio/mixer.ts';
import { LEAD } from '../../../src/client/audio/steel.ts';

/** The game's own engine without a sound card: it notes when everything would start. */
function stage(men = 0) {
  const s = { count: men, id: new Uint16Array(men), unit: new Uint8Array(men).fill(UNITS.indexOf('levy')), anim: new Uint8Array(men), phase: new Float32Array(men), x: new Float32Array(men), y: new Float32Array(men), z: new Float32Array(men), yaw: new Float32Array(men), look: new Uint16Array(men), flags: new Uint8Array(men) };
  for (let i = 0; i < men; i++) s.id[i] = i + 1;
  const me = { id: 0, position: [0, 0, 0], velocity: [0, 0, 0], stance: 'stand', health: 100, weapon: 'pistol', vehicle: null, ammo: 9 };
  const ctx = { transport: { playerId: 0 }, tier: 'high', alpha: 0, snapshot: { tick: 0, soldiers: s, players: [me], vehicles: [] }, environment: { wetness: 0, snow: 0, weather: 'clear', wind: [0, 0, 0] }, level: null, local: null, assets: {} };
  const clock = { currentTime: 0 }, scene = new Scene(clock, ctx), heard = [], spoken = [];
  let flushed = 0;
  scene.core = { rate: 48000, lost: false, say: (...a) => spoken.push(a), flush: () => flushed++ };
  Object.assign(scene.bank, { manifest: { sfx: {}, voice: {}, music: {} }, has: () => true, ready: () => true, pick: () => ({ slot: 1, seconds: 0.5, bytes: 1 }) });
  scene.mixer = new Mixer(clock, scene.bank, scene.core, 'high');
  scene.mixer.heard = (kind, id, _take, at) => { if (kind === 'play') heard.push({ id, at }); };
  scene.mixer.frame(0, 1.6, 0, 0, 0, -1);
  return { scene, ctx, clock, heard, s, me, flushed: () => flushed };
}
const hit = (position, surface = 'plate') => ({ type: 'impact', position, normal: [0, 0, 1], surface, energy: 90, seed: 1 }), man = (position, armor) => ({ type: 'soldierHit', soldier: 1, position, impulse: [0, 0, 0], part: 'torso', armor });

test('a hit is heard in its frame, at any distance you can see it from, and is on its way before the frame is drawn', () => {
  for (const d of [1, 9, 20, 44]) {
    const at = [0, 1.3, -d];
    for (const events of [[man(at, 'none')], [hit(at), man(at, 'deflect')], [hit(at, 'mail'), man(at, 'pierce')], [hit(at, 'glass')], [hit(at, 'wood')], [{ type: 'kick', player: 0, soldier: 1, position: at, direction: [0, 0, -1], push: 6, edge: false }], [{ type: 'tumble', soldier: 1, what: 'struck', position: at, velocity: [0, 0, -5], by: 2 }],
      [{ type: 'heave', piece: 'x', what: 'hit', position: at, energy: 1, seed: 1 }], [{ type: 'explosion', position: at, radius: 6, kind: 'grenade', seed: 1 }]]) {
      const g = stage(); g.clock.currentTime = 5.0123;
      g.scene.events(events);
      assert.ok(g.heard.length, `${events[0].type} at ${d} m says something`);
      assert.equal(Math.min(...g.heard.map((h) => h.at)), 5.0123, `${events[0].type} at ${d} m: ${JSON.stringify(g.heard)}`);
      assert.equal(g.flushed(), 1);
    }
  }
  assert.ok(travel(44) === 0 && travel(200) > 0.4, 'further off the sound still travels');
});
test('a shell, a dropped helmet and a magazine sound on the frame they are drawn in, without waiting for the rest of the frame', () => {
  const g = stage(); g.clock.currentTime = 3; g.scene.mixer.frame(0, 1.6, 0, 0, 0, -1);
  g.scene.touch.moment('case', [0.6, 0, 0.3], 0.7, 'pistol'); g.scene.touch.landed('helmet', 4, 0, -12, 5); g.scene.touch.moment('insert', [0.1, 1.3, -0.2], 1, 'pistol');
  assert.deepEqual(g.heard.map((h) => h.at), [3, 3, 3]);
  assert.equal(g.flushed(), 3);
});
test('the loudest moment of a swing stands on the tick of the blow, whatever the frame rate', () => {
  for (const fps of [30, 47, 60, 144]) for (const prep of [14, 20, 27]) {
    const g = stage(1), { s, ctx, clock } = g; s.z[0] = -1.6;
    // The simulation's own count: phase 1 - wind / prep, and on wind 1 he strikes. A snapshot arrives and is drawn over the following tick.
    let struck = -1, worst = 0;
    for (let f = 0; f < fps * 2 && struck < 0; f++) {
      const t = f / fps, tick = Math.floor(t / TICK_DT + 1e-6); clock.currentTime = t; ctx.alpha = t / TICK_DT - tick; ctx.snapshot.tick = tick + 1;
      const wind = prep - (tick - 4); s.anim[0] = tick >= 4 ? ANIMS.indexOf('attackHigh') : 0; s.phase[0] = tick >= 4 ? 1 - Math.max(1, wind) / prep : 0;
      if (tick >= 4 && wind <= 1) struck = t;
      g.scene.mixer.frame(0, 1.6, 0, 0, 0, -1); g.scene.steel.update();
    }
    const swing = g.heard.filter((h) => h.id === 'sword.swing');
    assert.equal(swing.length, 1, `${fps} fps, ${prep} ticks: ${swing.length} swings`);
    worst = swing[0].at + LEAD - (prep - 1 + 4) * TICK_DT;
    assert.ok(Math.abs(worst) < 0.004, `${fps} fps, ${prep} ticks: ${(worst * 1000).toFixed(1)} ms off`);
    assert.ok(struck - (swing[0].at + LEAD) < 1 / fps + 0.004, 'the frame that shows it is the next one');
  }
});
test('hands: one grip, one rung after the other, one clasp for two people', () => {
  const g = stage(), { scene, ctx, me, heard, clock } = g, step = (dt = 1 / 60) => { clock.currentTime += dt; scene.mixer.frame(0, 1.6, 0, 0, 0, -1); scene.stunts.update(dt); };
  const count = (p) => heard.filter((h) => h.id.startsWith(p)).length;
  me.stunt = { kind: 'climb', on: 0, t: 0, n: 0, u: 0, face: 0 }; step();
  assert.equal(count('grab.'), 1);
  for (let i = 0; i < 120; i++) { me.stunt.u += 1.6 / 60; me.position[1] += 1.6 / 60; step(); }
  assert.ok(Math.abs(count('climb.') - 3.2 / 0.42) <= 1, `${count('climb.')} rungs in 3.2 m`);
  const friend = { ...me, id: 1, position: [0, 3, 0], stunt: undefined }; ctx.snapshot.players.push(friend);
  me.stunt = { ...me.stunt, kind: 'held', with: 1 }; friend.stunt = { ...me.stunt, kind: 'grip', with: 0 }; step(); step();
  assert.equal(count('hand.clasp'), 1);
  me.stunt = { ...me.stunt, kind: 'lift' }; step(); assert.equal(count('haul'), 1);
  delete me.stunt; delete friend.stunt; step(); step(); assert.equal(scene.stunts.tracks.size, 0);
});
