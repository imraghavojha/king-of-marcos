// Mission 4, one player of the lab from the beginning, nothing made easier and nobody put anywhere: does he come home, and where does the time go?
//   node --experimental-strip-types --no-warnings tests/needs/road/alone.ts 1 28        Seed, and minutes at most. About 25 s.
import { CHARACTERS } from '../../../src/shared/constants.ts';
import { Session } from '../../../src/lab/session.ts';
import { levelFor } from '../../../tools/lab/level.ts';
import { led, isComplete } from '../../../src/lab/adapter.ts';
import { person } from '../../../tools/lab/person.ts';
import { local } from '../../../content/missions/04-new-year/places.ts';
const seed = Number(process.argv[2]), max = Number(process.argv[3] ?? 25), level = await levelFor('04-new-year');
const s0 = new Session({ mission: '04-new-year', seed, players: [{ id: 0, character: CHARACTERS[0], name: '' }] } as never, level()), g = s0.game, me = person(g, seed, 0);
let s: any = { tick: 0, players: g.s.players, soldiers: g.s.army.view, vehicles: g.s.vehicles, objective: g.s.objective, props: g.s.props, people: g.s.people, pickups: g.s.pickups }, events: any[] = [], act = '', key = '', done = false;
const out: string[] = [], T = () => { const t = s0.tick / 30; return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`; };
while (s0.tick < max * 1800 && !done) {
  ({ snapshot: s, events } = s0.step([me.play(led(g, s))], me.look));
  for (const e of events) { if (e.type === 'brought') me.brought(e.yaw); if (e.type === 'playerDowned') out.push(`${T()} down`); if (e.type === 'mission' && /restore/.test(e.phase)) out.push(`${T()} restore`); }
  if (g.runtime.id !== act) out.push(`${T()} ACT ${act = g.runtime.id}`);
  const c = g.s.counters, k = `round ${c.round} over ${Object.keys(c).filter((q) => q.startsWith('over/')).join()} r4 ${c.r4 !== undefined} broken ${c.broken !== undefined}`;
  if (k !== key) out.push(`${T()} ${key = k}`);
  if (s0.tick % 1350 === 0) { const a = g.s.army, n: Record<string, number> = {}; for (let i = 0; i < a.view.count; i++) if (a.hp[i] > 0 && !a.view.pose[i]) { const q = a.groups[a.group[i]] ?? '?'; n[q] = (n[q] ?? 0) + 1; } const L = (p: any) => local(p).map((v: number) => Math.round(v)).join(); out.push(`   ${T()} me ${L(g.s.players[0].position)} ${g.s.players[0].stance} hp ${Math.round(g.s.players[0].health)} goal ${g.s.objective?.target ? L(g.s.objective.target) : '-'} awake ${JSON.stringify(n)}`); }
  done = isComplete(events) || !g.s.objective;
}
console.log(`seed ${seed}: ${done ? 'HOME' : 'not home'} at ${T()}, in ${g.runtime.id}, brought ${g.s.counters['rd/brought'] ?? '-'}\n${out.join('\n')}`);
