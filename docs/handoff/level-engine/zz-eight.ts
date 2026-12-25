// zz-eight.ts <crew> <seed>: who is awake near the players in the staged death of mission 8, step by step, when the act is reached by playing on from `swords`.
import { actOf, led } from '../../src/lab/adapter.ts';
import { Session, type Recipe } from '../../src/lab/session.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { levelFor } from '../lab/level.ts';
import { person } from '../lab/person.ts';
const mission = '08-command-performance', [crew, seed] = process.argv.slice(2).map(Number), who = CHARACTERS.slice(0, crew).map((character: any, id: number) => ({ id, character, name: '' }));
const session = new Session({ mission, seed, act: 'swords', players: who } as Recipe, (await levelFor(mission))()), g = session.game as any, people = who.map((_: any, i: number) => person(g, seed + i * 31, i));
let s: any = { tick: 0, players: g.s.players, soldiers: g.s.army.view, vehicles: g.s.vehicles, objective: g.s.objective, props: g.s.props, people: g.s.people, pickups: g.s.pickups }, was = '', next = 0;
const health = who.map(() => 100); let hurt = 0;
while (session.tick < 30 * 330) {
  const to = led(g, s), frames = people.map((p: any) => p.play(to));
  ({ snapshot: s } = session.step(frames, ...people.map((p: any) => p.look)) as any);
  s.players.forEach((p: any, k: number) => { if (p.health < health[k]) hurt += health[k] - p.health; health[k] = p.health; });
  const id = actOf(s), step = g.s.acts.big ? g.mission.acts[g.s.step]?.big?.steps[g.s.acts.big.step]?.id ?? (g.s.acts.big.over ? 'over' : 'waits') : '', key = id + '/' + step;
  if (key !== was) { was = key; next = session.tick + 45; if (id === 'death') hurt = 0; }
  if (id === 'death' && session.tick === next) {
    const a = g.s.army, v = a.view, near: Record<string, string[]> = {}; const posed: string[] = []; let far = 0;
    for (let i = 0; i < v.count; i++) { if (!(a.hp[i] > 0)) continue; const d = Math.min(...s.players.map((p: any) => Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]))); if (d > 14) { if (!v.pose[i]) far++; continue; } if (v.pose[i]) { const q = a.groups[a.group[i]] ?? '?'; if (!q.startsWith('seats')) posed.push(`${q} ${d.toFixed(0)}m pose ${v.pose[i]} ${v.anim[i]}`); continue; } (near[(a.groups[a.group[i]] ?? '?')] ??= []).push(`${d.toFixed(0)}m ${(v.y[i] - s.players[0].position[1]).toFixed(1)}${a.boss[i] ? ' boss' : ''}${a.passive[i] ? ' passive' : ''}${a.stun[i] ? ' stun' : ''}`); }
    console.log(`${(session.tick / 30).toFixed(0)} s ${key} hurt ${hurt.toFixed(0)} lowered ${g.s.weaponsLowered} aim ${frames.map((f: any) => f.buttons & 3).join('')} awake within 14 m:`, JSON.stringify(near), 'further', far, 'posed', posed.join(', '));
  }
  if (id !== 'swords' && id !== 'death') break;
}
console.log('end', was, (session.tick / 30).toFixed(0), 's');
