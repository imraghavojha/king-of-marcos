// Twelve men led to twelve places at once, on four flows that keep a way each and on four that share the last sixteen: the same next square for
// everybody in every step, and what it costs. Walls keep falling and places move meanwhile.
//   node --experimental-strip-types --no-warnings tests/needs/speed/ways.ts [mission]
import { Session } from '../../../src/lab/session.ts';
import { Flow, Ways } from '../../../src/sim/navigation.ts';
import { levelFor } from '../../../tools/lab/level.ts';

const mission = process.argv[2] ?? '14-office-hours', MEN = 12, STEPS = 900;
const { game } = new Session({ mission, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor(mission))()), { land, world } = game;
let seed = 3;
const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const home = land.near(game.s.players[0].position, 30), n = land.spread(home, 60), around = [...land.reached.slice(0, n)];
const place = () => land.point(around[Math.floor(random() * n)]), to = Array.from({ length: MEN }, place), men = Array.from({ length: MEN }, place);
const old = Array.from({ length: 4 }, () => new Flow()), ways = new Ways(4), spent = [0, 0], most = [0, 0];
let asked = 0, found = 0;
for (let t = 1; t <= STEPS; t++) {
  land.tick = t;
  if (random() < 0.02) to[Math.floor(random() * MEN)] = place();
  if (random() < 0.05) { const [x, , z] = place(); land.refresh([[x - 1, z - 1, x + 1, z + 1]]); }
  land.settle(250);
  const next = [old, ways.flows].map((own, k) => {
    const from = performance.now(), out = men.map((at, i) => { const f = own[i & 3]; f.update(world, ...to[i]); return f.next(at[0], at[2], world, at[1]); }), ms = performance.now() - from;
    spent[k] += ms;
    if (t > 100) most[k] = Math.max(most[k], ms);
    return out;
  });
  next[0].forEach((j, i) => { asked++; if (j >= 0) found++; if (j !== next[1][i]) { console.log(`step ${t}, man ${i}: ${next[1][i]}, was ${j}`); process.exit(1); } });
  men.forEach((_, i) => { if (next[0][i] >= 0) men[i] = land.point(next[0][i]); else if (random() < 0.1) men[i] = place(); });
}
console.log(`${mission}  ${asked} times the next square, ${found} with a way, every one the same.  ${MEN} men, ms for each step: ${(spent[0] / STEPS).toFixed(2)} → ${(spent[1] / STEPS).toFixed(2)}, longest ${most[0].toFixed(1)} → ${most[1].toFixed(1)}`);
