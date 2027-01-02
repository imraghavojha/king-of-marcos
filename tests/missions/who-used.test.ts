// One short press from a step away, and an idle friend stands right at the thing: whoever pressed has it, when his hand is there, and not the friend, and not nobody.
import test from 'node:test';
import assert from 'node:assert/strict';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { offer } from '../../src/sim/offers.ts';
import { Button, type Vec3 } from '../../src/shared/types.ts';

const THINGS: { mission: string; act: string; prop: string; /** One for each of them. */ each?: true; who(k: Record<string, number>): number | undefined }[] = [
  { mission: '05-still-water', act: 'coats', prop: 'cowl', each: true, who: (k) => [0, 1].find((i) => k['cowl/' + i] !== undefined) },
  { mission: '06-home-court', act: 'yard', prop: 'horn', who: (k) => k['horn/by0'] },
  { mission: '06-home-court', act: 'yard', prop: 'horn2', who: (k) => k['horn/by1'] },
  { mission: '07-high-water', act: 'dam', prop: 'plank', each: true, who: (k) => [0, 1].find((i) => k['plank/' + i] !== undefined) },
];
for (const d of THINGS) test(`${d.mission.slice(0, 2)} ${d.prop}`, { timeout: 120_000 }, async () => {
  let tried = 0; const level = await levelFor(d.mission);
  for (let a = 0; a < 8 && tried < 2; a++) {
    const g = new Game({ mission: d.mission, seed: 4, players: [0, 1].map((id) => ({ id, character: 'raghav' as const, name: '' })) }, level()); startAt(g, d.act); g.runtime.act({ director: false });
    const w = g.world, prop = g.runtime.prop(d.prop)!, [friend, he] = g.s.players, at = [...prop.position] as Vec3, angle = a * Math.PI / 4;
    const put = (p: typeof he, far: number, turn: number) => { const x = at[0] + Math.sin(turn) * far, z = at[2] + Math.cos(turn) * far; p.position = [x, w.groundHeight(x, z, at[1] + 0.3), z]; p.velocity = [0, 0, 0]; p.vehicle = null; return Math.abs(p.position[1] - at[1]) < 1.6 && !w.blocked(x, p.position[1] + 0.05, z, 0.3, 1.6); };
    if (!(put(he, 1.5, angle) || put(he, 1.9, angle)) || ![0.5, 0.8, 1.1, 1.3].some((far) => put(friend, far, angle + Math.PI * 0.6))) continue;
    const from = [...he.position], idle = [...friend.position] as Vec3; let seq = g.s.time, got: number | undefined, when = -1, sign = false;
    for (let t = 0; t < 75 && got === undefined; t++) {
      g.s.army.hp.fill(0); friend.position = [...idle]; friend.velocity = [0, 0, 0]; prop.active = true; if (t < 5) { he.position = from as Vec3; he.velocity = [0, 0, 0]; }
      g.input(1, { seq: ++seq, moveX: 0, moveY: 0, yaw: Math.atan2(he.position[0] - at[0], he.position[2] - at[2]), pitch: 0, weaponSlot: 0, buttons: t === 5 || t === 6 ? Button.use : 0 }); g.input(0, { seq, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 });
      // From there it has no sign: behind the corner of a pile.
      if (t === 5) { const on = offer(g, he, g.s.kit[1])?.on; sign = on?.[0] === 'prop' && g.s.props[on[1]] === prop; if (!sign) break; }
      g.tick(); got = d.who(g.s.counters as Record<string, number>); when = t;
    }
    if (!sign) continue;
    assert.equal(got, 1, `from ${a * 45} degrees: ${got === undefined ? 'nobody has it' : 'his friend has it'}, he is ${Math.hypot(he.position[0] - at[0], he.position[2] - at[2]).toFixed(2)} m from it`); assert.ok(when > 5); tried++;
    // He has his, and the sign asks him to take it no more. His friend, who has none, still sees it.
    if (d.each) { const shown = (p: typeof he) => { p.yaw = Math.atan2(p.position[0] - at[0], p.position[2] - at[2]); const on = offer(g, p, g.s.kit[p.id])?.on; return on?.[0] === 'prop' && g.s.props[on[1]] === prop; }; prop.active = true; assert.ok(!shown(he), 'it is offered to whoever has one'); assert.ok(shown(friend), 'his friend has none, and is not asked'); }
  }
  assert.ok(tried > 0, 'no room there to stand');
});
