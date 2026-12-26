// Uses the same pilot, seed, act and clock as tools/lab/film.ts. No picture or sound device.
import { mkdirSync, writeFileSync } from 'node:fs';
import { CAMPAIGN } from '../../../content/missions/index.ts';
import { bigActs } from '../../../src/lab/adapter.ts';
import { levelFor, simBuild } from '../../lab/level.ts';
import { plan, planMoment } from '../../lab/plan.ts';

export async function tape(name: string, args: Record<string, string>, out: string) {
  const id = CAMPAIGN.find((m) => m === name || m.startsWith(name.padStart(2, '0') + '-'));
  if (!id) throw Error('Unknown mission ' + name);
  const seed = Number(args.seed ?? 1), seconds = Number(args.seconds ?? 90);
  if (!Number.isInteger(seed) || seed < 1 || !(seconds > 0 && seconds <= 180)) throw Error('Expected a positive integer seed and up to 180 seconds');
  const level = await levelFor(id), build = simBuild(), act = args.act ?? '';
  const moment = args.moment ? planMoment(id, level, build, { seed, act }) : null;
  // Run the same pilot for longer when the warning and its aftermath take less than the requested time.
  const at = moment ? Math.max(0, Math.round((moment.from + moment.to - seconds * 30) / 2)) / 30 : Number(args.at ?? (args.moment ? 0 : -1));
  const where = moment?.recording.recipe.act ?? (act || (args.moment && !moment ? bigActs(level().mission)[0] : '')) ?? '';
  const p = plan(id, level, build, { seconds, seed, act: where, at });
  if (moment) {
    const end = Math.min(moment.to, p.to);
    if (moment.recording.marks.some(([tick, hash], i) => tick <= end && tick % 30 === 0 && p.recording.marks[i]?.[1] !== hash)) throw Error('Pilot departed from the moment');
    p.steps = moment.steps;
  }
  const { recording, ...film } = p, dir = out + '/' + id;
  mkdirSync(dir, { recursive: true });
  writeFileSync(dir + '/recording.json', JSON.stringify(recording));
  writeFileSync(dir + '/meta.json', JSON.stringify({ mission: id, film }));
  console.log(id, build, seed, where, film.from, film.to, film.acts.join(' '), film.steps?.map(s => s.id + '@' + ((s.from - film.from) / 30).toFixed(1)).join(' ') ?? 'no confirmed moment');
  return dir;
}
