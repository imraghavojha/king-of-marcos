// Reported from mission 7: whoever stood on a boat doing 14 m/s and jumped came down 9 m behind it. The deck carried only whoever stood on it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Button as B } from '../../../src/shared/types.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, config } from '../arenas.ts';
import { keys } from './both.ts';

/** One drives straight on, the other one stands on the deck, `back` metres behind its middle, and at `JUMP` does what `hand` says for so many ticks. */
const JUMP = 150;
function ride(back: number, hand: (t: number) => object, turn = 0) {
  const g = new Game(config(3, 2), { mission: arena({ setup: [{ vehicle: 'glassBoat', at: [0, 0, 0] }], flood: { level: 2.4, target: 2.4, rate: 0 } } as never) });
  g.tick();
  const [a, p] = g.s.players, v = g.s.vehicles[0];
  a.vehicle = 0; a.stance = 'driving'; v.occupants = [a.id];
  p.position = [0.4, v.position[1] + 0.45, v.position[2] + back]; p.deck = v.id;
  const place = () => { const x = p.position[0] - v.position[0], z = p.position[2] - v.position[2], c = Math.cos(v.yaw), s = Math.sin(v.yaw); return [x * c - z * s, x * s + z * c]; };
  let was = place(), high = 0, air = 0, speed = 0; const seen: { t: number; side: number; back: number; own: number; deck: boolean; stance: string }[] = [];
  for (let t = 0; t < JUMP + 75; t++) {
    g.input(a.id, keys({ seq: t + 1, moveY: 1, moveX: t > 60 ? turn : 0 }));
    g.input(p.id, keys({ seq: t + 1, yaw: v.yaw, ...(t >= JUMP ? hand(t - JUMP) : {}) }));
    const [X, Z] = [p.position[0], p.position[2]];
    g.tick();
    if (t === JUMP - 1) { was = place(); speed = Math.hypot(v.velocity[0], v.velocity[2]); }
    if (t < JUMP) continue;
    const [side, behind] = place(); high = Math.max(high, p.position[1] - v.position[1] - 0.45); if (p.stance === 'air') air++;
    seen.push({ t: t - JUMP, side, back: behind, own: Math.hypot(p.position[0] - X, p.position[2] - Z) * 30, deck: p.deck !== undefined, stance: p.stance });
    if (process.env.SEE && (t - JUMP) % 3 === 0) console.log(t - JUMP, p.stance, p.deck, side.toFixed(2), behind.toFixed(2), 'up', (p.position[1] - v.position[1] - 0.45).toFixed(2), 'own', seen.at(-1)!.own.toFixed(1), 'boat', Math.hypot(v.velocity[0], v.velocity[2]).toFixed(1), p.swimming ? 'swims' : '');
  }
  return { was, seen, high, air, speed, p, v };
}
test('whoever jumps on a boat under way comes down where he jumped', () => {
  for (const turn of [0, 0.5]) {
    const r = ride(1, (t) => ({ buttons: t < 2 ? B.jump : 0 }), turn), end = r.seen.at(-1)!;
    assert.ok(r.speed > 12 && r.high > 0.3 && r.air > 8, `${r.speed.toFixed(1)} m/s, ${r.high.toFixed(2)} m high, ${r.air} ticks`);
    for (const s of r.seen) assert.ok(Math.hypot(s.side - r.was[0], s.back - r.was[1]) < 0.25, `turn ${turn}, tick ${s.t}: ${(s.back - r.was[1]).toFixed(2)} m behind and ${(s.side - r.was[0]).toFixed(2)} beside where he jumped`);
    assert.ok(end.deck && end.stance === 'stand', JSON.stringify(end));
  }
});
test('a jump while he walks takes him as far along the deck as on the ground, forward and back', () => {
  for (const way of [1, -1]) {
    const r = ride(way > 0 ? 2.5 : -0.5, (t) => ({ moveY: t < 24 ? way : 0, buttons: t === 4 ? B.jump : 0 })), far = (r.was[1] - r.seen.at(-1)!.back) * way;
    assert.ok(r.high > 0.3 && far > 0.8 && far < 5 && r.seen.at(-1)!.deck, `${far.toFixed(2)} m, ${JSON.stringify(r.seen.at(-1))}`);
  }
});
test('whoever goes over the stern has the speed of the boat until the water takes it from him', () => {
  for (const jumps of [false, true]) {
    const r = ride(3.6, (t) => ({ moveY: -1, buttons: jumps && t === 6 ? B.jump : 0 })), off = r.seen.findIndex((s) => !s.deck), end = r.seen.at(-1)!;
    assert.ok(off > 0, 'he never left it');
    // His own way back is at most a run of 5 m/s against hers.
    assert.ok(r.seen[off].own > r.speed - 6.5, `the tick he left it: ${r.seen[off].own.toFixed(1)} m/s, she did ${r.speed.toFixed(1)}`);
    assert.ok(!end.deck && end.back > 10 && end.own < 5, JSON.stringify(end));
  }
});
