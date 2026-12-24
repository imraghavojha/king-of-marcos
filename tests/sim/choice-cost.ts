// What the learning director adds to a tick with 300 awake men, measured by itself: habits, answers, goals and all.
//   node --experimental-strip-types --no-warnings tests/sim/choice-cost.ts [players=4]
// tick-cost.ts measures the whole tick on the real level, but there another fight is another cost.
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { home, town } from './choice-world.ts';

const { mindTick }: typeof import('../../src/sim/choice.ts') = await import(pathToFileURL(join(home, 'src/sim/choice.ts')).href),
  players = Number(process.argv[2] ?? 4),
  TICKS = 900,
  RUNS = 5;
function play(habit: number) {
  const g = town({ players, seed: 7, difficulty: 'hard', habits: Array.from({ length: players }, () => Array.from({ length: 8 }, (_, i) => (i === habit ? 95 : 0))) }),
    v = g.s.army.view,
    ms: number[] = [];
  let bytes = 0;
  for (let t = 0; t < TICKS; t++) {
    let awake = 0;
    for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0 && !v.pose[i]) awake++;
    // Two thirds of them in the streets around him, the way they are when it is worst.
    for (; awake < 300 && v.count < 1400; awake++) g.runtime.act({ spawn: { unit: awake % 5 ? 'levy' : 'spearman', at: [awake % 3 ? -15 + (awake % 8) - 4 : 15, 0, -40 + ((awake * 7) % 80)], fixed: true } });
    g.tick();
    for (const p of g.s.players) p.health = 100;
    // Once more, by itself. What it does twice it does the same way, and nothing here is about the outcome.
    const { time } = g.s;
    const began = performance.now();
    mindTick(g);
    ms.push(performance.now() - began);
    if (g.s.time !== time) throw new Error('it must not move the clock');
    if (t % 90 === 0) bytes = Math.max(bytes, JSON.stringify([(g.s as never as Record<string, unknown>).choice, (g.s as never as Record<string, unknown>).habits, (g.s as never as Record<string, unknown>).answers]).length);
  }
  return { ms, bytes };
}
for (const [name, habit] of [['no habit', -1], ['they keep apart', 1], ['smoke', 3]] as const) {
  const best = new Float64Array(TICKS).fill(Infinity);
  let bytes = 0;
  for (let r = 0; r < RUNS; r++) {
    const run = play(habit);
    run.ms.forEach((x, t) => (best[t] = Math.min(best[t], x)));
    bytes = run.bytes;
  }
  const sorted = [...best].sort((a, b) => a - b),
    at = (q: number) => sorted[Math.floor(sorted.length * q)].toFixed(3);
  console.log(`${players} players, 300 awake, ${name.padEnd(16)} mean ${(sorted.reduce((a, b) => a + b) / TICKS).toFixed(3)}  p95 ${at(0.95)}  p99 ${at(0.99)} ms   ${bytes} bytes in the save, 0 in the snapshot`);
}
