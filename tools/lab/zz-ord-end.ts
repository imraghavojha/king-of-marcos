// Scratch, not for the patch: how one game ends.
import { CAMPAIGN } from '../../content/missions/index.ts';
import { play } from './curve.ts';
import { levelFor } from './level.ts';

const [m, seed, crew] = process.argv.slice(2), mission = CAMPAIGN.find((id) => id.startsWith(m))!, began = process.cpuUsage();
let last = '';
const c = play({ mission, seed: Number(seed), crew: Number(crew), minutes: 25, who: 'ordinary' }, await levelFor(mission), 1500, (g) => {
  const at = `act ${g.mission.acts?.[g.s.step]?.id}, objective ${g.s.objective?.text ?? '-'} at ${g.s.objective?.target?.map((x) => Math.round(x))}, players ${g.s.players.map((p) => `${p.position.map((x) => Math.round(x))} hp ${Math.round(p.health)} ${p.stance}`).join('; ')}`;
  last = `${Math.round(g.s.time / 30)} s: ${at}`;
});
const used = process.cpuUsage(began);
console.log(`finished ${c.finished}, ${c.seconds} s, processor ${Math.round((used.user + used.system) / 1e6)} s, restarts ${c.restarts}, helped ${c.helped}\n${last}`);
