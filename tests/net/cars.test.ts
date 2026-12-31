import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cars } from '../../src/shared/solid.ts';
import type { InputFrame, Vec3 } from '../../src/shared/types.ts';
import { withinVehicle } from '../../src/shared/vehicle.ts';
import { arena } from '../sim/arenas.ts';
import { Evening, LINES } from './friends.ts';

// Four friends on a real line, one of them at the wheel, and he drives at the others.
cars.on = true;

/** Three stand in a row on the road, the fourth comes along it. `gas` says how much of it he gives, by his speed. */
async function road(ping: 80 | 150, seed: number, gas: (speed: number) => number, seconds: number, others: (n: number, t: number) => Partial<InputFrame> = () => ({}), from = 40) {
  const e = new Evening(LINES[ping], seed, { mission: arena({ setup: [{ vehicle: 'pickup', at: [2.2, 0, 0], yaw: 0 }] as never }) });
  await e.arrive('arena');
  for (let n = 1; n < 4; n++) await e.arrive();
  for (const f of e.friends) f.hand = () => ({});
  await e.run(1);
  const { s } = e.game, v = s.vehicles[0], driver = e.friends[0];
  driver.steps = 0;
  driver.hand = (t) => ({ buttons: t > 5 && t < 9 ? 128 : 0 });
  await e.run(1.5);
  assert.equal(s.players[0].vehicle, v.id, 'he sits at the wheel');
  driver.hand = () => ({});
  // Everybody to his place, and time for it to have reached them all.
  v.position = [0, 0, from];
  for (let n = 1; n < 4; n++) s.players[n].position = [[0.1, -0.7, 0.5][n - 1], 0, -(n - 1) * 9] as Vec3;
  await e.run(2.5);
  for (const f of e.friends) { f.pulls.length = 0; f.steps = 0; f.heard.clear(); if (f.n) f.hand = (t) => others(f.n, t); }
  driver.hand = () => ({ moveY: gas(Math.hypot(v.velocity[0], v.velocity[2])) });
  if (process.env.TRACE_PUSH) {
    const f = e.friends[1], pred = f.mirror.predictor, answer = pred.answer.bind(pred);
    const at = (p: typeof pred.current) => p && [p.position[0], p.position[2], p.swept ?? null, p.ackSeq];
    e.after = truth => console.log(JSON.stringify({ tick: truth.tick, ms: e.time.now, side: 'room', person: at(s.players[1]), car: [v.position[2], v.velocity[2]], carPushTick: s.counters['car/push/1'], herds: s.herds.length }));
    pred.answer = (p, led) => {
      const before = at(pred.current);
      answer(p, led);
      console.log(JSON.stringify({ tick: f.net.newest?.tick, ms: e.time.now, side: 'client', wire: at(p), before, replay: at(pred.current), pending: pred['pending'].length, metres: pred.lastError }));
    };
  }
  const seen = { inside: [0, 0, 0, 0], down: [0, 0, 0, 0], fastest: 0, least: 100 };
  for (let t = 0; t < seconds * 30; t++) {
    await e.run(1 / 30);
    seen.fastest = Math.max(seen.fastest, Math.hypot(v.velocity[0], v.velocity[2]));
    for (const p of s.players) {
      if (p.vehicle !== null) continue;
      if (withinVehicle(v, p.position[0], p.position[2], 0)) seen.inside[p.id]++;
      if (p.floored) seen.down[p.id]++;
      seen.least = Math.min(seen.least, p.health);
    }
  }
  return { e, seen, v };
}
const list = (e: Evening) => e.friends.flatMap((f) => f.pulls.map((p) => ({ ...p, line: `${f.n} ${p.metres.toFixed(2)} m ${p.why} ${p.first?.slice(0, 200)}` })));
/** After it, everybody's own machine has him where the room has him. */
async function agree(e: Evening) {
  const v = e.game.s.vehicles[0];
  for (const f of e.friends) f.hand = () => ({});
  v.position = [60, 0, 60];
  v.velocity = [0, 0, 0];
  await e.run(2.5);
  for (const f of e.friends) {
    const here = f.mirror.predictor.current!, there = e.game.s.players[f.n];
    assert.equal(!!here.floored, !!there.floored);
    if (there.vehicle === null) assert.ok(Math.hypot(...here.position.map((x, n) => x - there.position[n])) < 0.05, `${f.n}: ${here.position} and ${there.position}`);
  }
}

// PING=80 SEED=12 SAY=1 plays one evening and tells every correction.
const only = process.env.PING, seed = process.env.SEED ? +process.env.SEED : undefined;
for (const ping of ([80, 150] as const).filter((n) => !only || +only === n)) {
  test(`a friend who drives into the others at ${ping} ms knocks them down once, and every machine tells the same`, async () => {
    const { e, seen, v } = await road(ping, seed ?? 5, (speed) => (ping === 150 || speed < 12 ? 1 : 0), 7.5);
    const pulls = list(e);
    if (process.env.SAY) console.log(ping, 'fast', seen, v.position, pulls.map((p) => p.line));
    try { await agree(e); } finally { e.time.restore(); }
    assert.ok(seen.fastest > 7, `${seen.fastest} m/s`);
    for (let n = 1; n < 4; n++) {
      // He falls, slides as far as the road lets him, lies and gets up (bodies.ts). On a line that is stuck the steps take longer, or come late and all at once.
      assert.ok(seen.down[n] >= 24 && seen.down[n] <= 105, `${n} lay for ${seen.down[n]} ticks`);
      assert.ok(seen.inside[n] < 8, `${seen.inside[n]} ticks inside`);
      // The blow itself comes from the room. That is one correction, and what is left of it must be gone at once: the end of the push takes the three snapshots that are on their way.
      const mine = pulls.filter((p) => p.who === n && p.metres > 0.15);
      assert.ok(mine.length <= 4 && mine.slice(1).every((p) => p.metres < 1.3), mine.map((p) => p.line).join('\n'));
    }
    assert.equal(seen.least, 100, 'it costs nobody health');
  });
  test(`pushed along slowly at ${ping} ms nobody is hurt or pulled about`, async () => {
    const { e, seen, v } = await road(ping, seed ?? 6, (speed) => (speed < 1.2 ? 0.4 : 0), 12, undefined, 6);
    const pulls = list(e);
    if (process.env.SAY) console.log(ping, 'slow', seen, v.position, pulls.map((p) => p.line));
    try { await agree(e); } finally { e.time.restore(); }
    assert.equal(seen.least, 100);
    assert.deepEqual(seen.down, [0, 0, 0, 0]);
    assert.ok(seen.inside[1] < 8, `${seen.inside}`);
    // A lost packet holds up all that follow, and then he learns the end of a push in one go. That is once, not a jitter.
    for (let n = 1; n < 4; n++) {
      const far = pulls.filter((p) => p.who === n && p.metres > 0.35);
      assert.ok(far.length <= 1 && far.every((p) => p.metres < 1), far.map((p) => p.line).join('\n'));
    }
  });
}
