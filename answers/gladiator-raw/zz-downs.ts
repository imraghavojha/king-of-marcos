// Untracked helper: plays the same games as `lab acts` again and writes when each down happened.
import { fileURLToPath } from 'node:url';
import { writeFileSync } from 'node:fs';
import { play } from './tools/lab/curve.ts';
import { levelFor } from './tools/lab/level.ts';
import { pool, worker } from './tools/lab/pool.ts';
type T = { mission: string; seed: number; crew: number; minutes: number };
type O = { seed: number; crew: number; seconds: number; finished: boolean; helped: number[]; restarts: number[]; downs: { act: string; second: number; player: number; at: number[] }[] };
const run = async (t: T): Promise<O> => {
  const level = await levelFor(t.mission), downs: O['downs'] = [];
  let tick = 0;
  const c = play(t, level, 1500, (g, events) => {
    tick++;
    for (const e of events) if (e.type === 'playerDowned') downs.push({ act: g.mission.acts?.[g.s.step]?.id ?? 'end', second: Math.floor(tick / 30), player: e.player, at: g.s.players.find((p) => p.id === e.player)!.position.map((v) => Math.round(v)) });
  });
  return { seed: t.seed, crew: t.crew, seconds: c.seconds, finished: c.finished, helped: c.helped, restarts: c.restarts, downs };
};
worker<T, O>(import.meta.url, run);
const [crew, n, out] = process.argv.slice(2);
if (crew !== '--worker') {
  const all: O[] = [];
  await pool<T, O>(fileURLToPath(import.meta.url), Array.from({ length: Number(n) }, (_, i) => ({ mission: '04-new-year', seed: i + 1, crew: Number(crew), minutes: 25 })), '', (_, o) => { all.push(o); writeFileSync(out, JSON.stringify(all)); console.log(`crew ${o.crew} seed ${o.seed}: ${o.seconds} s, ${o.downs.length} downs`); });
}
