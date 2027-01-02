// For walls.mjs --wagons: a save of mission 11 at the act `bed`, made by the same code as the program, with the player before the gap or before a wagon. Prints JSON.
import { levelFor } from '../lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { OUT, WAGONS, wagon } from '../../content/missions/11-last-mile/places.ts';
import { GATE } from '../../content/missions/11-last-mile/wagons.ts';

const level = await levelFor('11-last-mile');
/** What JSON cannot say: typed arrays, maps, sets, and numbers that are none. */
const pack = v => typeof v === 'number' && !Number.isFinite(v) ? { $n: String(v) } : v === undefined ? { $u: 1 } : v === null || typeof v !== 'object' ? v : ArrayBuffer.isView(v) ? { $t: v.constructor.name, v: [...v].map(pack) }
  : v instanceof Map ? { $m: [...v].map(e => e.map(pack)) } : v instanceof Set ? { $s: [...v].map(pack) } : Array.isArray(v) ? Array.from(v, pack) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, pack(x)]));
const out = {};
// A guard stands 2.5 m before the gap. He begins behind that guard, or the guard and not the gap would decide.
for (const [name, k, before] of [['gap', GATE, 1.2], ['wagon', 1, 5]]) {
  const g = new Game({ seed: 5, mission: '11-last-mile', difficulty: 'easy', players: [{ id: 0, name: '', character: 'raghav' }] }, level()); startAt(g, 'bed');
  for (let i = 0; i < 30; i++) g.tick();
  const { view, hp } = g.s.army; for (let i = 0; i < view.count; i++) hp[i] = 0;
  const at = wagon(WAGONS[k]), p = g.s.players[0], from = [at[0] + OUT[0] * before, 0, at[2] + OUT[1] * before];
  from[1] = g.world.groundHeight(from[0], from[2], at[1] + 1.2);
  p.vehicle = null; p.velocity = [0, 0, 0]; p.position = from; p.health = 100;
  const far = Math.hypot(at[0] - from[0], at[2] - from[2]);
  out[name] = { from, to: at, middle: far, tick: g.s.time, checkpoint: pack(structuredClone(g.copy())) };
}
process.stdout.write(JSON.stringify(out));
