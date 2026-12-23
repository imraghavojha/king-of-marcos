// node --experimental-strip-types tools/lab/verify.ts <report> [...]   Replays saved reports without a screen and says whether they still match.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Player, type Recording } from '../../src/lab/session.ts';
import { REPORTS } from '../../server/lab.ts';
import { levelFor, simBuild } from './level.ts';

for (const id of process.argv.slice(2)) {
  const rec = JSON.parse(readFileSync(join(REPORTS, id, 'recording.json'), 'utf8')) as Recording;
  const player = new Player(rec, (await levelFor(rec.recipe.mission, rec.recipe.campaign))()), began = performance.now();
  while (!player.done) player.next();
  console.log(id, `${(rec.ticks / 30).toFixed(1)} s in ${Math.round(performance.now() - began)} ms,`, player.apart === null ? `identical at all ${rec.marks.length} marks` : `different since ${(player.apart / 30).toFixed(0)} s`, rec.build === simBuild() ? '' : `(recorded on build ${rec.build}, this is ${simBuild()})`);
  if (player.apart !== null) process.exitCode = 1;
}
