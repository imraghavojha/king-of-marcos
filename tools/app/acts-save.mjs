// For opens.mjs: saves of any acts, made by the same code as the program. Prints JSON.
//   node --experimental-strip-types tools/app/acts-save.mjs 12-quiet-floor:names 13-bus-loop:queue
import assert from 'node:assert/strict';
import { levelFor } from '../lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/sim/start-at.ts';

/** What JSON cannot say: typed arrays, maps, sets, and numbers that are none. */
const pack = v => typeof v === 'number' && !Number.isFinite(v) ? { $n: String(v) } : v === undefined ? { $u: 1 } : v === null || typeof v !== 'object' ? v : ArrayBuffer.isView(v) ? { $t: v.constructor.name, v: [...v].map(pack) }
  : v instanceof Map ? { $m: [...v].map(e => e.map(pack)) } : v instanceof Set ? { $s: [...v].map(pack) } : Array.isArray(v) ? Array.from(v, pack) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, pack(x)]));
const out = [];
for (const [mission, act] of process.argv.slice(2).map(a => a.split(':'))) {
  const level = await levelFor(mission), g = new Game({ seed: 5, mission, difficulty: 'easy', players: [{ id: 0, name: '', character: 'raghav' }] }, level()); startAt(g, act);
  for (let i = 0; i < 2; i++) g.tick();
  assert.equal(g.s.objective.id, act);
  out.push({ mission, act, checkpoint: pack(structuredClone(g.copy())) });
}
process.stdout.write(JSON.stringify(out));
