// Mission 4, "The road": how often the marker jumps, how often back to where it has been, and whether all of them get home.
//   node --experimental-strip-types --no-warnings tests/needs/road/marker.ts 1 4 Out plain log
// Seed, players, act to begin with (Out: from "The road" itself the lab begins inside the building), `plain` or `led` as numbers.ts does, and `log` for every jump.
import { writeFileSync } from 'node:fs';
import { CHARACTERS } from '../../../src/shared/constants.ts';
import { Session, type Recipe } from '../../../src/lab/session.ts';
import { levelFor } from '../../../tools/lab/level.ts';
import { led } from '../../../src/lab/adapter.ts';
import { person } from '../../../tools/lab/person.ts';
import { isComplete } from '../../../src/lab/adapter.ts';
import { front, members, brought } from '../../../content/missions/04-new-year/road.ts';
import { local } from '../../../content/missions/04-new-year/places.ts';
const [seed, crew, act, help, out] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4], process.argv[5] === 'led', process.argv[6]];
const level = await levelFor('04-new-year');
const s0 = new Session({ mission: '04-new-year', seed, players: CHARACTERS.slice(0, crew).map((character, id) => ({ id, character, name: '' })), act } as Recipe, level()), g = s0.game;
const people = g.s.players.map((_, i) => person(g, seed + i * 31, i));
let s: any = { tick: 0, players: g.s.players, soldiers: g.s.army.view, vehicles: g.s.vehicles, objective: g.s.objective, props: g.s.props, people: g.s.people, pickups: g.s.pickups }, events: any[] = [], was: number[] | null = null, from = -1, end = -1, jumps = 0, back = 0, enough = 0, downs = 0, tries = 0;
const flat = (a: any, b: any) => Math.hypot(a[0] - b[0], a[2] - b[2]), log: string[] = [], seenAt: { at: number[]; t: number }[] = [];
const L = (p: any) => { const [x, , z] = local(p); return `${x.toFixed(0)},${z.toFixed(0)}`; };
while (s0.tick < 30 * 60 * 9) {
  const to = help ? led(g, s) : s;
  const fr = people.map((p) => p.play(to));
  ({ snapshot: s, events } = s0.step(fr, ...people.map((p) => p.look)));
  for (const e of events) { if (e.type === 'brought') people[e.player]?.brought(e.yaw); if (e.type === 'playerDowned') downs++; if (e.type === 'line' && from >= 0) { if (String(e.id).includes('Leave it')) enough++; } if (e.type === 'mission' && /restore|checkpoint/.test(e.phase) && from >= 0) tries++; }
  if (from < 0 && g.runtime.id === 'The road') from = s0.tick;
  if (from < 0) continue;
  const t = (s0.tick - from) / 30, m = g.s.objective?.target ?? null, f = front(g.runtime), me = g.s.players[0];
  if (m && was && flat(m, was) > 6) { jumps++; if (seenAt.some((q) => flat(q.at, m) < 6)) back++; log.push(`${t.toFixed(0)}s ${L(was)} -> ${L(m)} me ${L(me.position)} they ${f ? L(f) : '-'} d ${f ? flat(f, me.position).toFixed(0) : '-'} waited ${(g.s.counters['rd/waited'] ?? 0).toFixed(0)}${g.s.counters['rd/alone'] !== undefined ? ' ALONE' : ''}`); seenAt.push({ at: [...was], t }); }
  if (m) was = [...m];
  if ((s0.tick - from) % 450 === 0) log.push(`   ${t.toFixed(0)}s me ${g.s.players.map((p) => L(p.position) + (p.stance === 'downed' ? '!' : '')).join(' ')} they ${f ? L(f) : '-'} marker ${m ? L(m) : '-'} n ${members(g.runtime).length} pace ${g.s.weaponsLowered} waited ${(g.s.counters['rd/waited'] ?? 0).toFixed(0)}`);
  if (isComplete(events) || !g.s.objective) { end = t; break; }
}
console.log(`seed ${seed} crew ${crew} from ${act}: ${end < 0 ? 'NOT HOME' : end.toFixed(0) + ' s'}, marker ${jumps} jumps, ${back} back, brought ${g.s.counters['rd/brought'] ?? '-'}, waited ${(g.s.counters['rd/waited'] ?? 0).toFixed(0)} s, "Leave it" ${enough}, downs ${downs}, restore ${tries}, fight ${g.s.counters['rd/fight'] !== undefined}`);
if (out === 'log') console.log(log.join('\n'));
