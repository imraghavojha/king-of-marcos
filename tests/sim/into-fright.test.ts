// A slab comes down among men, and a player runs through them meanwhile and afterwards. Two things lead the same men then: heed.ts (they look up, they flee) and jostle.ts (they give way to him).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CourseDef } from '../../src/shared/course.ts';
import { gait } from '../../src/shared/gait.ts';
import { Button as B, type Vec3 } from '../../src/shared/types.ts';
import { spawn } from '../../src/sim/army.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, config } from './arenas.ts';

const drops: CourseDef = { pieces: [{ id: 'slab', at: [0, 10, 0], blocks: [{ at: [0, 0, 0], half: [3, 0.2, 2] }], keys: [{ t: 0.1 }, { t: 1.5, move: [0, -9.8, 0], ease: 'fall' }], cues: [{ t: 1.5, what: 'hit', energy: 0.8 }] }] };
/** Metres a tick: whoever flees or closes in goes up to 0.35 by himself, measured with nobody giving way to the player. */
const START = 40, HIT = START + 45, LEAP = 0.36;
/** Fourteen men beside the slab, in his way. He runs along them, `from` so early that he is among them at `meet`, and a second time after it has struck. */
function through(meet: number, seed: number) {
  const g = new Game(config(seed), { capacity: 30, mission: arena({ weapons: ['pistol'], start: [4.2, 0, 14], course: structuredClone(drops) }) } as ConstructorParameters<typeof Game>[1]);
  g.tick(); const p = g.s.players[0], a = g.s.army, b = a.view;
  for (const z of [8, 6.5, 5, 3.5, 2, 0.5, -1]) for (const x of [3.9, 4.6]) spawn(g, { unit: 'levy', at: [x, 0, z] as Vec3, fixed: true, yaw: 0, pose: 'guard' } as Parameters<typeof spawn>[1]);
  g.world.course!.state.starts[0] = START; const was = [...Array(b.count).keys()].map((i) => [b.x[i], b.z[i]]);
  let seq = 1, leap = 0, met = 0, low = 9; const last = was.map((w) => [...w]), touched = new Set<number>();
  for (let t = 0; t < HIT + 420; t++) {
    const away = t < meet - 60 ? 0 : t < HIT + 90 ? 1 : 0;
    g.input(0, { seq: ++seq, moveX: 0, moveY: away ? 1 : 0, yaw: 0, pitch: 0, buttons: away ? B.sprint : 0, weaponSlot: 0 } as never); p.health = 100;
    g.tick();
    for (let i = 0; i < b.count; i++) {
      const d = Math.hypot(b.x[i] - last[i][0], b.z[i] - last[i][1]); if (!a.thrown[i] && a.hp[i] > 0) leap = Math.max(leap, d); last[i] = [b.x[i], b.z[i]];
      if (a.hp[i] > 0) low = Math.min(low, b.y[i]);
      if (Math.hypot(b.x[i] - p.position[0], b.z[i] - p.position[2]) < 0.9) { met++; touched.add(i); }
    }
  }
  return { leap, met, low, touched: touched.size, off: was.map((w, i) => (a.hp[i] > 0 ? Math.hypot(b.x[i] - w[0], b.z[i] - w[1]) : 0)), poses: was.map((_, i) => (a.hp[i] > 0 ? b.pose[i] : 3)), stuns: was.map((_, i) => (a.hp[i] > 0 ? a.stun[i] : 0)) };
}
test('a player runs through men who look up at a falling slab, flee from it or lie beside it: nobody leaps, sinks or stays stuck', () => {
  gait.on = true; const bad: string[] = []; let met = 0;
  for (const [name, meet] of [['while they look up', HIT - 30], ['while it strikes', HIT], ['while they lie', HIT + 30]] as const) for (const seed of [1, 2]) {
    const r = through(meet, seed), what = `${name}, ${seed}`; met += r.met; if (process.env.SAY) console.log(what, JSON.stringify(r));
    if (r.leap > LEAP) bad.push(`${what}: a leap of ${r.leap.toFixed(2)} m`);
    if (r.low < -0.05) bad.push(`${what}: somebody is at ${r.low.toFixed(2)} m`);
    if (r.stuns.some((v) => v > 0)) bad.push(`${what}: somebody is still dazed after fourteen seconds`);
  }
  assert.ok(met > 40, `he touched them only for ${met} ticks`); assert.deepEqual(bad, []);
});
