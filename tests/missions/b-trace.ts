// Plays one mission without a window and prints what happens, for the author.
//   node --experimental-strip-types --no-warnings tests/missions/b-trace.ts 08 [player] [seed] [minutes] [act] [every seconds]
// player: control (default) or any name from tools/lab/players.ts, optionally followed by the finisher after 3 minutes.
import { levelFor } from '../../tools/lab/level.ts';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { Session } from '../../src/lab/session.ts';
import { disobey, seeker, type Name } from '../../tools/lab/players.ts';
import { ANIMS, UNITS } from '../../src/shared/constants.ts';
import type { Snapshot } from '../../src/shared/types.ts';

const [which = '08', who = 'control', seed = '1', minutes = '8', act = '', every = '20'] = process.argv.slice(2);
const mission = CAMPAIGN.find((id) => id.startsWith(which))!, level = await levelFor(mission), men = Number(process.env.MEN ?? 1);
const session = new Session({ mission, seed: Number(seed), act: act || undefined, ...(process.env.HEAVY && { weapons: ['grenadeLauncher', 'dynamite', 'battleRifle', 'knife'] as const as never }), players: Array.from({ length: men }, (_, id) => ({ id, character: (['raghav', 'aadin', 'dhruv', 'mohit'] as const)[id], name: '' })) }, level());
const g = session.game, keen = seeker(g, Number(seed)), bad = who === 'control' ? null : disobey(who as Name, g, Number(seed));
let snapshot = { tick: 0, players: g.s.players, soldiers: g.s.army.view, vehicles: g.s.vehicles, objective: g.s.objective, props: g.s.props, people: g.s.people, pickups: g.s.pickups } as unknown as Snapshot;
const v0 = g.s.army.view, still = new Map<number, [number, number, number]>(), stack = new Map<string, number>(), told = new Set<string>();
const name = (i: number) => `${UNITS[v0.unit[i]]}#${v0.id[i]} group ${g.s.army.groups[g.s.army.group[i]]} pose ${v0.pose[i]} anim ${ANIMS[v0.anim[i]]} at ${v0.x[i].toFixed(1)},${v0.y[i].toFixed(1)},${v0.z[i].toFixed(1)}`;
/** Names the men that the lab only counts. */
function odd() {
  if (session.tick % 10) return;
  for (let i = 0; i < v0.count; i++) {
    if (!(g.s.army.hp[i] > 0)) continue;
    const walks = !v0.pose[i] && (v0.anim[i] === ANIMS.indexOf('walk') || v0.anim[i] === ANIMS.indexOf('run')), was = still.get(v0.id[i]);
    if (!was || !walks || Math.hypot(v0.x[i] - was[0], v0.z[i] - was[1]) > 0.4) still.set(v0.id[i], [v0.x[i], v0.z[i], session.tick]);
    else if (session.tick - was[2] === 300) console.log(clock(), '  FROZEN', name(i));
    for (let j = i + 1; j < v0.count; j++) {
      if (!(g.s.army.hp[j] > 0)) continue;
      const key = i + '-' + j;
      if (Math.hypot(v0.x[i] - v0.x[j], v0.z[i] - v0.z[j]) > 0.22 || Math.abs(v0.y[i] - v0.y[j]) > 0.5) { stack.delete(key); continue; }
      const n = (stack.get(key) ?? 0) + 1;
      stack.set(key, n);
      if (n === 10 && !told.has(key)) { told.add(key); console.log(clock(), '  STACKED', name(i), '|', name(j)); }
    }
  }
}
const quiet = /^(encounter|director|special|playerHurt)/, clock = () => `${Math.floor(session.tick / 1800)}:${String(Math.floor(session.tick / 30) % 60).padStart(2, '0')}`;
const round = (p: readonly number[]) => p.map((v) => v.toFixed(0)).join(',');
session.do({ do: 'ammo', on: true });
if (process.env.GOD !== '0') session.do({ do: 'god', on: true });
let last = '';
for (let n = 0; n < Number(minutes) * 1800; n++) {
  const bot = bad && n < 3 * 1800 ? bad : keen, out = session.step(g.s.players.map((_, i) => bot.play(snapshot, i)));
  snapshot = out.snapshot;
  if (process.env.ODD) odd();
  for (const e of out.events) {
    const text = e.type === 'line' ? `  ${e.speaker}: ${e.id}` : e.type === 'mission' && !quiet.test(e.phase) ? `  * ${e.phase}` : '';
    if (text && text !== last) console.log(clock(), (last = text));
  }
  if (!snapshot.objective) { console.log(clock(), 'COMPLETE'); break; }
  if (n % (30 * Number(every)) === 0) {
    const v = snapshot.soldiers, p = snapshot.players[0].position;
    let near = 0, awake = 0, all = 0;
    for (let i = 0; i < v.count; i++) if (v.anim[i] !== ANIMS.indexOf('death')) { all++; if (!v.pose?.[i]) awake++; if (Math.hypot(v.x[i] - p[0], v.z[i] - p[2]) < 25) near++; }
    console.log(clock(), snapshot.objective.id, 'to', snapshot.objective.target ? round(snapshot.objective.target) : '', process.env.H ? 'h ' + [g.s.counters['h/x'], g.s.counters['h/z']].map((v) => v?.toFixed(1)) : '', 'me', snapshot.players.map((q) => round(q.position) + ' hp' + Math.round(q.health)).join(' | '), `men ${near}/${awake}/${all}`, (snapshot.people ?? []).map((h) => `${h.id}:${h.mode}@${round(h.position)}`).join(' '));
  }
}
