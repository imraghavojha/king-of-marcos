// What became of whom, by act and group: do they get to him at all? One game.
//   node --experimental-strip-types --no-warnings tools/lab/zz-men.ts <mission id> <crew> <seed> [act]
// For everybody who was awake within 60 m of a player: `men`, how near they came (median, metres, with the height), `dead` before any blow, how many `struck`,
// blows, hits, how long after the act began the first and the last of them was awake, and how long he lived awake (median, s).
import { UNITS } from '../../src/shared/constants.ts';
import { play } from './curve.ts';
import { levelFor } from './level.ts';

const [mission, crew, seed, only] = [process.argv[2], +process.argv[3], +(process.argv[4] ?? 1), process.argv[5]];
interface Man { act: string; group: string; unit: string; near: number; up: number; at: number; till: number; blows: number; hits: number; end: string }
const men = new Map<number, Man>(), falls: string[] = [], hits: string[] = [];
let act = '', began = 0;
/** Groups a mission has sent for (`send`): how long until nobody looked and they could begin, how far from the place it named, and from the nearest player. */
const asked = new Map<any, { act: string; group: string; at: number; from: number[]; n: number }>(), sent: string[] = [];
const c = play({ mission, crew, seed, minutes: 25 } as any, await levelFor(mission), 2000, (g: any, events: readonly any[]) => {
  const s = g.s, a = s.army, v = a.view, t = s.time, id = g.mission.acts?.[s.step]?.id ?? 'end';
  if (id !== act) { act = id; began = t; }
  for (const e of events) {
    if (e.type === 'soldierDeath') { const m = men.get(e.soldier); if (m) m.end = 'dead ' + e.cause; }
    if (e.type !== 'playerHurt' && e.type !== 'playerDowned') continue;
    const p = s.players.find((q: any) => q.id === e.player);
    let who = 'nobody', d = 2.5;
    if (e.from) for (let i = 0; i < v.count; i++) { const q = Math.hypot(v.x[i] - e.from[0], v.z[i] - e.from[2]); if (q < d) { d = q; who = `${UNITS[v.unit[i]]} of ${a.groups[a.group[i]]}`; const m = men.get(v.id[i]); if (m && e.type === 'playerHurt') m.hits++; } }
    (e.type === 'playerDowned' ? falls : hits).push(`${act} ${Math.round((t - began) / 30)} s: ${e.type === 'playerDowned' ? 'DOWN' : e.amount} ${e.player} at ${p.position.map((x: number) => Math.round(x))} health ${Math.round(p.health)} by ${who}`);
  }
  for (const x of s.acts.sends) if (!asked.has(x)) asked.set(x, { act, group: x.group, at: x.at, from: x.from, n: x.units.length });
  for (const [x, q] of asked) if (!s.acts.sends.includes(x)) {
    asked.delete(x);
    const k = a.groups.indexOf(q.group);
    // The youngest of them.
    let i = 0; for (let j = 0; j < v.count; j++) if (a.group[j] === k && (a.group[i] !== k || v.id[j] > v.id[i])) i = j;
    const d = Math.min(...s.players.filter((p: any) => p.health > 0).map((p: any) => Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2])));
    if (k >= 0 && a.group[i] === k) sent.push(`${q.act} | ${q.group} (${q.n}): after ${((t - q.at) / 30).toFixed(1)} s, ${Math.round(Math.hypot(v.x[i] - q.from[0], v.z[i] - q.from[2]))} m from its place, ${Math.round(d)} m from the nearest player`);
  }
  if (t % 3) return;
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || v.pose[i] || a.passive[i] || v.engine[i]) continue;
    let d = 1e9, h = 0;
    for (const p of s.players) if (p.health > 0) { const q = Math.hypot(v.x[i] - p.position[0], v.y[i] - p.position[1], v.z[i] - p.position[2]); if (q < d) { d = q; h = v.y[i] - p.position[1]; } }
    if (d > 60) continue;
    let m = men.get(v.id[i]);
    if (!m) men.set(v.id[i], (m = { act, group: a.groups[a.group[i]] ?? '?', unit: UNITS[v.unit[i]], near: 1e9, up: 0, at: t - began, till: 0, blows: 0, hits: 0, end: '', }));
    if (d < m.near) { m.near = d; m.up = h; }
    m.till += 3;
    if (a.wind[i] > 0) { if (!(m as any).on) m.blows++; (m as any).on = true; } else (m as any).on = false;
  }
});
const mid = (x: number[]) => { const y = [...x].sort((p, q) => p - q); return y[y.length >> 1] ?? 0; }, by = new Map<string, Man[]>();
for (const m of men.values()) if (!only || m.act === only) { const k = m.act + ' | ' + m.group; by.set(k, [...(by.get(k) ?? []), m]); }
console.log(`${mission} ${crew} seed ${seed}: ${c.seconds} s, fell ${c.fell}`);
for (const [k, x] of by) {
  const n = x.length, dead = x.filter((m) => m.end && !m.blows).length;
  console.log(k.padEnd(28), `men ${n}`, `| near ${mid(x.map((m) => m.near)).toFixed(1)} (height ${mid(x.map((m) => m.up)).toFixed(1)})`, `| dead before a blow ${dead}, dead ${x.filter((m) => m.end).length}, struck ${x.filter((m) => m.blows).length}`, `| blows ${x.reduce((q, m) => q + m.blows, 0)} hits ${x.reduce((q, m) => q + m.hits, 0)}`, `| awake at ${Math.round(Math.min(...x.map((m) => m.at)) / 30)} to ${Math.round(Math.max(...x.map((m) => m.at)) / 30)} s, for ${Math.round(mid(x.map((m) => m.till)) / 30)} s`);
}
for (const q of asked.values()) sent.push(`${q.act} | ${q.group} (${q.n}): never`);
for (const f of [...sent.filter((x) => !only || x.startsWith(only)), ...falls, ...(only ? hits.filter((h) => h.startsWith(only)) : [])]) console.log(f);
