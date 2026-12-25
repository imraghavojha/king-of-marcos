// zz-off.ts <crew> <seed>: who stands on the stage in `death`, and where they go. u right, v towards the seats.
import { actOf, led } from '../../src/lab/adapter.ts';
import { Session, type Recipe } from '../../src/lab/session.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { levelFor } from '../lab/level.ts';
import { person } from '../lab/person.ts';
import { across, STAGE } from '../../content/missions/08-command-performance/machines.ts';
const mission = '08-command-performance', [crew, seed] = process.argv.slice(2).map(Number), who = CHARACTERS.slice(0, crew).map((character: any, id: number) => ({ id, character, name: '' }));
const session = new Session({ mission, seed, act: 'swords', players: who } as Recipe, (await levelFor(mission))()), g = session.game as any, people = who.map((_: any, i: number) => person(g, seed + i * 31, i));
let s: any = { tick: 0, players: g.s.players, soldiers: g.s.army.view, vehicles: g.s.vehicles, objective: g.s.objective, props: g.s.props, people: g.s.people, pickups: g.s.pickups }, was = '', at = 0;
const heard: string[] = [], track = new Map<number, string[]>();
while (session.tick < 30 * 330) {
  const to = led(g, s), frames = people.map((p: any) => p.play(to));
  ({ snapshot: s } = session.step(frames, ...people.map((p: any) => p.look)) as any);
  const id = actOf(s); if (id !== 'swords' && id !== 'death') break;
  if (id !== 'death') continue;
  at ||= session.tick; const t = session.tick - at, step = g.s.acts.big ? g.mission.acts[g.s.step]?.big?.steps[g.s.acts.big.step]?.id : '';
  if (step !== was) { was = step; heard.push(`${(t / 30).toFixed(1)} ${step}`); }
  if (t % 15) continue;
  const a = g.s.army, v = a.view;
  for (let i = 0; i < v.count; i++) {
    const q = a.groups[a.group[i]] ?? '?', [u, w] = across(v.x[i], v.z[i]);
    if (!(a.hp[i] > 0) || a.boss[i] || /^(seats|life\/|inspector)/.test(q) || Math.abs(v.y[i] - STAGE) > 2.2 || Math.hypot(u, w) > 14) continue;
    const k = v.id[i]; if (!track.has(k)) track.set(k, [q]);
    track.get(k)!.push(`${(t / 30).toFixed(1)}:${u.toFixed(1)},${w.toFixed(1)},${(v.y[i] - STAGE).toFixed(1)}/${v.pose[i]}`);
  }
}
console.log(`== crew ${crew} seed ${seed}`, heard.join(' | '), 'end', (session.tick / 30).toFixed(0));
for (const [k, [q, ...r]] of track) { const few = r.length > 14 ? [...r.slice(0, 9), '..', ...r.slice(-3)] : r; console.log(k, q, r.length / 2 + ' s', few.join(' ')); }
