// zz-groups.ts <mission> <act> <crew> <seed> [seconds]: every group that is sent in one act: when ordered, where it appears, how near it comes, what it does.
import { actOf, led } from '../../src/lab/adapter.ts';
import { Session, type Recipe } from '../../src/lab/session.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { levelFor } from './level.ts';
import { person } from './person.ts';
const [mission, act, crewText, seedText, secs = '110'] = process.argv.slice(2), crew = +crewText, seed = +seedText;
const who = CHARACTERS.slice(0, crew).map((character: any, id: number) => ({ id, character, name: '' }));
const session = new Session({ mission, seed, act, players: who } as Recipe, (await levelFor(mission))()), g = session.game as any, people = who.map((_: any, i: number) => person(g, seed + i * 31, i));
const inHall = mission.startsWith('06') ? (await import('../../content/missions/06-home-court/places.ts')).inHall : (p: any) => p;
const r = (p: any) => inHall(p).map((n: number) => +n.toFixed(0)).join('/');
interface Row { ordered?: number; room?: string; put?: number; men: number; at?: string; far?: number; near: number[]; best: number; why: Record<string, number>; strikes: number; hits: number; last?: string; dead: number }
const rows: Record<string, Row> = {}, row = (n: string) => (rows[n] ??= { men: 0, near: [], best: 999, why: {}, strikes: 0, hits: 0, dead: 0 });
let s: any = { tick: 0, players: g.s.players, soldiers: g.s.army.view, vehicles: g.s.vehicles, objective: g.s.objective, props: g.s.props, people: g.s.people, pickups: g.s.pickups }, events: any[] = [], hurt = 0, downs = 0;
const health = who.map(() => 100), track: string[] = [], wind = new Map<number, number>();
while (session.tick < +secs * 30) {
  const to = led(g, s), frames = people.map((p: any) => p.play(to));
  ({ snapshot: s, events } = session.step(frames, ...people.map((p: any) => p.look)) as any);
  const t = session.tick, a = g.s.army, v = a.view, sec = +(t / 30).toFixed(1);
  for (const e of events) if (e.type === 'playerDowned') downs++;
  s.players.forEach((p: any, k: number) => { if (p.health < health[k]) hurt += health[k] - p.health; health[k] = p.health; });
  for (const x of g.s.acts.sends) { const o = row(x.group); o.ordered ??= sec; o.room = `waits: calm ${g.s.time < g.s.acts.calmUntil}`; }
  const seen = new Map<string, number[]>();
  for (let i = 0; i < v.count; i++) { const n = a.groups[a.group[i]]; if (!n) continue; const o = row(n); if (o.put === undefined) { o.put = sec; o.men = 0; o.at = r([v.x[i], v.y[i], v.z[i]]); } if (a.hp[i] > 0) (seen.get(n) ?? seen.set(n, []).get(n)!).push(i); }
  for (const [n, list] of seen) {
    const o = rows[n]; o.men = Math.max(o.men, list.length); o.dead = o.men - list.length;
    let best = 999, who2 = -1;
    for (const i of list) {
      for (const p of s.players) { const d = Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2], (v.y[i] - p.position[1])); if (d < best) { best = d; who2 = i; } }
      if (a.wind[i] > 0 && !(wind.get(i)! > 0)) o.strikes++;
      wind.set(i, a.wind[i]);
      if (t % 30 === 0) { const w = v.pose[i] ? 'pose ' + v.pose[i] : a.passive[i] ? 'passive' : a.deaf[i] > g.s.time ? 'deaf' : a.hold[i] || a.call[i] ? 'gesture' : a.climb[i] ? 'climbs' : a.stun[i] ? 'stunned' : a.band[i] ? 'plan' : a.orders[i] ? 'orders' : 'free'; o.why[w] = (o.why[w] ?? 0) + 1; }
    }
    o.far ??= +best.toFixed(0); o.best = Math.min(o.best, +best.toFixed(1));
    if (t % 150 === 0) o.near.push(Math.round(best));
    o.last = r([v.x[who2], v.y[who2], v.z[who2]]);
  }
  if (t % 150 === 0) track.push(s.players.map((p: any) => r(p.position)).join(' '));
  if (actOf(s) !== act) { track.push('act over at ' + sec); break; }
}
console.log(JSON.stringify({ mission, act, crew, seed, hurt: Math.round(hurt), downs, players: track }));
for (const [n, o] of Object.entries(rows).sort((x, y) => (x[1].ordered ?? x[1].put ?? 0) - (y[1].ordered ?? y[1].put ?? 0))) console.log(n.padEnd(10), `ordered ${o.ordered ?? '-'} put ${o.put ?? 'NEVER'} men ${o.men} at ${o.at} (${o.far} m) nearest ${o.best} each 5 s [${o.near.join(' ')}] strikes ${o.strikes} dead ${o.dead} last ${o.last}`, JSON.stringify(o.why));
