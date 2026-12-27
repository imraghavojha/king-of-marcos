// Run on the simulation machines. Find a seed that reaches the set piece, then replay it long enough for a full 90 second interval.
import { writeFileSync } from 'node:fs';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { levelFor, simBuild } from '../lab/level.ts';
import { plan, planMoment } from '../lab/plan.ts';
const build = simBuild();
for (const m of process.argv.slice(2)) {
  const mission = CAMPAIGN.find(id => id.startsWith(m + '-')), level = await levelFor(mission);
  const hit = planMoment(mission, level, build);
  if (!hit) { console.log(m, 'No set piece reached'); continue; }
  const { act, seed } = hit.recording.recipe;
  const from = Math.max(0, Math.min(hit.from, Math.round((hit.from + hit.to - 2700) / 2)));
  const p = plan(mission, level, build, { seconds: 90, at: from / 30, act, seed });
  const id = 'hitches-' + m, meta = { mission, id, build, act, ticks: p.recording.ticks, film: { from: p.from, to: p.to, steps: hit.steps } };
  writeFileSync(process.env.OUT_DIR + '/' + id + '.json', JSON.stringify({ meta, recording: p.recording }));
  console.log(m, act, seed, p.from, p.to, hit.from, hit.to, hit.steps.map(s => s.id).join(', '), build);
}
