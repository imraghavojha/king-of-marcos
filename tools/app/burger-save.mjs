// For burger.mjs: mission 2 at the act `strip`, twenty-five metres before the burger place. Prints JSON.
import assert from 'node:assert/strict';
import { levelFor } from '../lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/sim/start-at.ts';

/** What JSON cannot say: typed arrays, maps, sets, and numbers that are none. */
const pack = v => typeof v === 'number' && !Number.isFinite(v) ? { $n: String(v) } : v === undefined ? { $u: 1 } : v === null || typeof v !== 'object' ? v : ArrayBuffer.isView(v) ? { $t: v.constructor.name, v: [...v].map(pack) }
  : v instanceof Map ? { $m: [...v].map(e => e.map(pack)) } : v instanceof Set ? { $s: [...v].map(pack) } : Array.isArray(v) ? Array.from(v, pack) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, pack(x)]));
const out = [];
for (const [mission, act] of [['02-toll-road', 'strip']]) {
  const level = await levelFor(mission), g = new Game({ seed: 5, mission, difficulty: 'easy', players: [{ id: 0, name: '', character: 'raghav' }] }, level()); startAt(g, act);
  g.s.players[0].position = [2410, g.world.groundHeight(2410, -372, -26.5), -372];
  for (let i = 0; i < 2; i++) g.tick();
  assert.equal(g.s.objective.id, act);
  out.push({ mission, act, checkpoint: pack(structuredClone(g.copy())) });
}
process.stdout.write(JSON.stringify(out));
