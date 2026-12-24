// node --experimental-strip-types tools/lab/verify.ts <report> [...]   Replays saved reports without a screen and says whether they still match.
// A report from another build is refused, because it would run apart and prove nothing.   --anyway plays it: does my change to the code leave the game as it was?
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { otherGame } from '../../src/lab/build.ts';
import { Player, type Recording } from '../../src/lab/session.ts';
import { REPORTS } from '../../server/lab.ts';
import { levelFor, simBuild } from './level.ts';

const args = process.argv.slice(2), anyway = args.includes('--anyway'), here = simBuild();
for (const id of args.filter((a) => a !== '--anyway')) {
  const rec = JSON.parse(readFileSync(join(REPORTS, id, 'recording.json'), 'utf8')) as Recording, other = otherGame(rec.build, here);
  if (other && !anyway) { console.log(`${id} not played. ${other} --anyway plays it all the same.`); process.exitCode = 1; continue; }
  const player = new Player(rec, (await levelFor(rec.recipe.mission, rec.recipe.campaign))()), began = performance.now();
  while (!player.done) player.next();
  console.log(id, `${(rec.ticks / 30).toFixed(1)} s in ${Math.round(performance.now() - began)} ms,`, player.apart === null ? `identical at all ${rec.marks.length} marks.` : `different since ${(player.apart / 30).toFixed(0)} s.`,
    other ?? (player.apart === null ? '' : 'Same code and same city: something in the simulation depends on time, order or the machine. That is a fault.'));
  if (player.apart !== null) process.exitCode = 1;
}
