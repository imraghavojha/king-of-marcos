// Scratch, not for the patch: one line per game that stands for every step of it, to set two trees beside each other.
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { play, type Turn } from './curve.ts';
import { levelFor } from './level.ts';
import { pool, worker } from './pool.ts';

worker<Turn, string>(import.meta.url, async (t) => {
  const h = createHash('sha256');
  let n = 0;
  const c = play(t, await levelFor(t.mission), 1500, (g, events) => {
    n++;
    h.update(new Float64Array(g.s.players.flatMap((p) => [...p.position, p.yaw, p.pitch, p.health, p.ammo, p.reserve])));
    h.update(new Float64Array(g.s.army.hp));
    h.update(JSON.stringify(events));
  });
  return `${t.mission} seed ${t.seed} crew ${t.crew}: ${n} steps, ${c.seconds} s, ${c.finished ? 'finished' : 'not finished'}, ${h.digest('hex').slice(0, 16)}`;
});
if (!process.send) {
  const turns = ['01', '06', '14'].flatMap((m) => [1, 2].map((seed) => ({ mission: CAMPAIGN.find((id) => id.startsWith(m))!, seed, crew: 1, minutes: 25 })));
  await pool<Turn, string>(fileURLToPath(import.meta.url), turns, '', (_, line) => console.log(line), false, 4);
}
