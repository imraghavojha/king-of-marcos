// Goes to tools/lab/zz-pushes.ts. Downs and finished games; once on cloud/evening as it is, once with pushes.patch. Same seeds, same kind of machine.
// node --experimental-strip-types --no-warnings tools/lab/zz-pushes.ts <mission id> <crew> <first seed> <last seed> [minutes 20]
import { play, type Job } from './balance.ts';
import { levelFor } from './level.ts';
import { existsSync } from 'node:fs';
const [mission, crew, from, to, minutes = '20'] = process.argv.slice(2), level = await levelFor(mission), variant = existsSync('src/sim/jostle.ts') ? 'pushes' : 'before';
for (let seed = +from; seed <= +to; seed++) {
  const r = play({ mission, who: 'person', crew: +crew, hardness: 'regular', seed } as Job, level, +minutes * 1800), ticks = r.parts.reduce((n, p) => n + p.ticks, 0), sum = (k: 'downs' | 'restarts' | 'hurt' | 'kills' | 'helped') => r.parts.reduce((n, p) => n + p[k], 0);
  console.log('ROW', JSON.stringify({ variant, mission, crew: +crew, seed, minutes: +(ticks / 1800).toFixed(1), downs: sum('downs'), helped: sum('helped'), restarts: sum('restarts'), hurt: Math.round(sum('hurt')), kills: sum('kills'), done: r.finished, crash: r.crash, cut: r.cut, acts: r.parts.map((p) => `${p.id} ${p.how} ${(p.ticks / 1800).toFixed(1)}m ${p.downs}d`) }));
}
process.stdout.write('', () => process.exit(0));
