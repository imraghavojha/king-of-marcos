// tools/heavy.sh node --experimental-strip-types --no-warnings tests/missions/gladiator-runs.ts [habit,habit|all] [seeds] [trace]
// Plays Gladiator on the real city with players who do not do as they are told.
import { CHARACTERS } from '../../src/shared/constants.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { local } from '../../content/missions/04-new-year/places.ts';
import { gladiator, HABITS, type Habit } from './gladiator-pilot.ts';

const [which = 'all', seeds = '1', flag = ''] = process.argv.slice(2), level = await levelFor('04-new-year');
const parties: Habit[][] = which === 'all' ? HABITS.map((h) => [h]) : which === 'coop' ? [['fighter', 'saboteur'], ['fighter', 'driver', 'rescuer', 'climber']] : which.split(',').map((h) => h.split('+') as Habit[]);
let bad = 0;
for (const party of parties) for (let seed = 1; seed <= Number(seeds); seed++) {
  const g = new Game({ mission: '04-new-year', seed, players: party.map((_, id) => ({ id, character: CHARACTERS[id], name: '' })) }, level());
  const bots = party.map((h, i) => gladiator(h, seed + i, g.world));
  const log: string[] = [], t0 = performance.now();
  let out = g.tick(), quiet = 0, longest = 0, longestAt = '', retries = 0, downs = 0, slow = 0, end = 'TIMEOUT', kills = 0;
  while (out.snapshot.tick < 30 * 1500) {
    const s = out.snapshot;
    s.players.forEach((p, i) => g.input(p.id, bots[i](s, i)));
    const began = performance.now();
    out = g.tick();
    slow = Math.max(slow, performance.now() - began);
    const t = (g.s.time / 30).toFixed(0);
    let event = false;
    for (const e of out.events) {
      if (e.type === 'mission') { event = true; log.push(t + ' ' + e.phase); if (e.phase === 'restore') retries++; if (e.phase === 'complete') end = 'complete'; }
      if (e.type === 'line') { event = true; log.push(t + ' "' + e.id + '"'); }
      if (e.type === 'playerDowned') { downs++; log.push(t + ' DOWN'); }
      if (e.type === 'soldierDeath') { kills++; event = true; }
    }
    // The walk at the end is quiet on purpose.
    quiet = event || g.runtime.remaining() > 0 || s.objective?.id === 'The road' ? 0 : quiet + 1;
    if (quiet > longest) { longest = quiet; longestAt = t; }
    if (flag && g.s.time % 300 === 0) log.push(t + '    ' + s.players.map((p, i) => bots[i].note.goal + ' ' + local(p.position).map((n) => n.toFixed(0)).join() + ' hp' + p.health + ' ' + (p.unarmed ? 'bare' : p.weapon)).join(' | ') + ' foes ' + g.runtime.remaining() + ' fav ' + [0, 1, 2, 3, 4, 5, 6].map((k) => Math.round(g.s.counters['fav/' + k] ?? 0)).join());
    if (end === 'complete' || retries > 4) { if (retries > 4) end = 'STUCK DYING'; break; }
  }
  const c = g.s.counters, ok = end === 'complete' && longest < 30 * 25;
  if (!ok) bad++;
  console.log((ok ? 'ok  ' : 'BAD ') + party.join('+').padEnd(12), 'seed', seed, end, (g.s.time / 30).toFixed(0) + 's', 'rounds', c.round ?? 0, 'cause', ['breaker', 'show', 'box', 'prisoners', 'crowd', 'champion', 'left', 'mast', 'clock'][c.cause] ?? '-', 'kills', kills, 'downs', downs, 'retries', retries, 'quiet', (longest / 30).toFixed(0) + 's@' + longestAt, 'worst tick', slow.toFixed(1) + 'ms', 'men', g.s.army.view.count, 'real', ((performance.now() - t0) / 1000).toFixed(0) + 's');
  if (flag) console.log(log.join('\n'));
}
process.exitCode = bad ? 1 : 0;
