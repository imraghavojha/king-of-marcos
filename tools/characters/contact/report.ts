// The table for people: by cause, worst first, before and after, out of the folders runs.ts leaves. Severe and light as in docs/CONTACT.md.
// node --experimental-strip-types --no-warnings tools/characters/contact/report.ts --before <folder> ... --after <folder> ...
import { readdirSync, readFileSync } from 'node:fs';
import { classOf, type Case } from './cases.ts';

interface Run { mission: string; cases: Case[]; ticks: number; looked: number; ends: string }
const arg = process.argv.slice(2), sides: Record<string, string[]> = { before: [], after: [] }; let side = 'before'; for (const a of arg) if (a.startsWith('--')) side = a.slice(2); else sides[side].push(a);
const read = (folders: string[]) => folders.flatMap((d) => readdirSync(d).filter((f) => /-\d+\.json$/.test(f)).map((f) => JSON.parse(readFileSync(`${d}/${f}`, 'utf8')) as Run));
/** One name for what has one cause, and whose it is. Players and soldiers are held by different code. */
export function causeOf(c: Case): string {
  const player = c.key.startsWith('p'), who = player ? 'Players' : 'Soldiers'; if (c.cause.endsWith('bodies too close')) return 'Bodies stand in each other, so the weapon does too';
  if (c.cause.includes('(dead)')) return `${who}: weapon or shield in a dead man`; if (c.cause === 'foot slides') return /h\d+$/.test(c.key) ? 'Horses: hoof slides' : `${who}: foot slides`; const [what, where] = c.cause.split(' in ');
  if (['gun', 'weapon'].includes(what) && where) return `${who}: weapon in ${['wall', 'furniture', 'piece', 'car'].includes(where) ? 'a wall, car or thing' : where === 'own body' ? 'the own body' : where === 'comrade' ? 'a comrade' : where === 'horse' ? 'a horse' : 'an enemy'}`;
  if (what === 'shield' && where) return `Soldiers: shield in ${where === 'comrade' || where === 'enemy' ? 'another man' : 'a wall, car or thing'}`; if (what === 'body') return `${who}: hand, elbow or head in ${where === 'car' ? 'a car' : 'a wall or thing'}`; if (what === 'pack') return `${who}: pack in a wall or car`; return `${who}: ${c.cause}`;
}
const all = { before: read(sides.before), after: read(sides.after) }, rows = new Map<string, Record<string, { s: Case[]; l: Case[] }>>();
for (const k of ['before', 'after'] as const) for (const r of all[k]) for (const c of r.cases) { const l = classOf(c); if (!l) continue; const n = causeOf(c), e = rows.get(n) ?? { before: { s: [], l: [] }, after: { s: [], l: [] } }; rows.set(n, e); e[k][l === 'severe' ? 's' : 'l'].push(c); }
const minutes = (l: Run[]) => (l.reduce((n, r) => n + r.ticks, 0) / 1800).toFixed(1), sum = (l: Case[]) => Math.round(l.reduce((n, c) => n + c.seen, 0)), both = all.after.length > 0;
console.log(`Before: ${all.before.length} games, ${minutes(all.before)} minutes, missions ${[...new Set(all.before.map((r) => r.mission.slice(0, 2)))].sort().join(' ')}.${both ? ` After: ${all.after.length} games, ${minutes(all.after)} minutes.` : ''}\n`);
console.log(`| Cause | Severe before |${both ? ' Severe after |' : ''} Light before |${both ? ' Light after |' : ''} Seconds in sight before | Middle depth, cm | Worst case |`); console.log(`|---|---|${both ? '---|' : ''}---|${both ? '---|' : ''}---|---|---|`);
for (const [n, e] of [...rows].sort((a, b) => b[1].before.s.length * 5 + b[1].before.l.length - a[1].before.s.length * 5 - a[1].before.l.length)) {
  const b = [...e.before.s, ...e.before.l], some = b.length ? b : [...e.after.s, ...e.after.l], d = some.map((c) => c.deep).sort((x, y) => x - y), w = some.reduce((x, c) => (c.deep > x.deep ? c : x));
  console.log(`| ${n} | ${e.before.s.length} |${both ? ` ${e.after.s.length} |` : ''} ${e.before.l.length} |${both ? ` ${e.after.l.length} |` : ''} ${sum(b)} | ${(d[d.length >> 1] * 100).toFixed(0)} | ${(w.deep * 100).toFixed(0)} cm, ${w.mission.slice(0, 2)} ${w.act}, ${w.who.trim()}, ${w.does}, ${(w.from / 30).toFixed(0)} s |`);
}
