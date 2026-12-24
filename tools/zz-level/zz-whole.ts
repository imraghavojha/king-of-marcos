// One recording to its end: do all fingerprints match, and per act for how many seconds somebody counts as outside, how many riders of `hunt` came. Args: <file> <index>
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { Player } from '../../src/lab/session.ts'; import { levelFor } from './level.ts';
const [file, n] = process.argv.slice(2), r = JSON.parse(gunzipSync(readFileSync(file)).toString()).results[Number(n)];
const rec = typeof r.recording === 'string' ? JSON.parse(r.recording) : r.recording, p = new Player(rec, (await levelFor(r.job.mission))()), g: any = p.session.game;
const acts: Record<string, { s: number; out: number; far: number; hunts: number }> = {}; let last = 0;
while (!p.done) {
  p.next(); const m = g.s.acts; if (!m || p.session.tick % 30) continue;
  const a = (acts[g.mission.acts[g.s.step]?.id ?? '?'] ??= { s: 0, out: 0, far: 0, hunts: 0 });
  for (const q of g.s.players) if (q.health > 0) { a.s++; if (m.outside[q.id] !== undefined) a.out++; if (g.s.time - (m.outside[q.id] ?? g.s.time) >= 120) a.far++; }
  if (m.hunts > last) a.hunts += m.hunts - last; last = m.hunts;
}
console.log(JSON.stringify({ mission: r.job.mission, who: r.job.who, seed: r.job.seed, crew: rec.recipe.players.length, ticks: rec.ticks, marks: rec.marks.length, apart: p.apart, acts }));
