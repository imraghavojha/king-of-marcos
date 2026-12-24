// What puts players on the ground, and what the director sent meanwhile. One game, one GAME line, then a line for each down.
//
//   node --experimental-strip-types --no-warnings tools/lab/downs.ts 02-toll-road --seed 1 --crew 2 --minutes 5 --level hard
//   ... | node --experimental-strip-types --no-warnings tools/lab/downs.ts sum        Adds up any number of games, by level and crew.
//
// About half a minute for five minutes of play. Bots play, so the numbers compare two versions. They don't say what people will feel.
// "unseen": from behind, by somebody he had not had in view for a second and a half.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { UNITS } from '../../src/shared/constants.ts';
import type { Snapshot } from '../../src/shared/types.ts';
import { led } from '../../src/lab/adapter.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from './level.ts';
import { person } from './person.ts';

interface Blow { tick: number; amount: number; unseen: boolean; by: string; sent: boolean }
export async function downs(mission: string, { seed = 1, crew = 1, minutes = 5, level = 'regular' as 'easy' | 'regular' | 'hard' } = {}) {
  const players = (['raghav', 'aadin', 'cooper', 'nikhil'] as const).slice(0, crew).map((character, id) => ({ id, character, name: '' }));
  const session = new Session({ mission, seed, players, difficulty: level } as ConstructorParameters<typeof Session>[0], (await levelFor(mission))()), { game } = session;
  const people = players.map((_, i) => person(game, seed + i * 31, i)), seen = players.map(() => new Map<number, number>()), blows: Blow[][] = players.map(() => []);
  const out: string[] = [], sentences: string[][] = [];
  let hurt = 0, unseen = 0, count = 0, stopped = '';
  const first = game.s;
  let s = { tick: 0, players: first.players, soldiers: first.army.view, vehicles: first.vehicles, objective: first.objective, props: first.props, people: first.people, pickups: first.pickups } as Snapshot;
  while (session.tick < minutes * 1800 && game.s.objective) {
    let events;
    try { ({ snapshot: s, events } = session.step(people.map((p) => p.play(led(game, s))), ...people.map((p) => p.look))); } catch (error) { stopped = String(error).slice(0, 160); break; }
    // A restart puts a new state in place of the old one.
    const g = game.s, a = g.army, v = a.view, t = session.tick;
    const ahead = (p: (typeof g.players)[number], x: number, z: number) => { const dx = x - p.position[0], dz = z - p.position[2], d = Math.hypot(dx, dz); return [d, d ? (-dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw)) / d : 1]; };
    if (t % 5 === 0) for (const p of g.players) for (let i = 0; i < v.count; i++) {
      if (!(a.hp[i] > 0)) continue;
      const [d, front] = ahead(p, v.x[i], v.z[i]);
      if (d < 40 && front > 0.5 && !game.world.covered(p.position[0], p.position[1] + 1.6, p.position[2], v.x[i], v.y[i] + 1.4, v.z[i])) seen[p.id].set(v.id[i], t);
    }
    for (const e of events) {
      if (e.type === 'mission' && e.phase.startsWith('encounter/')) sentences.push(e.phase.split('/').slice(1));
      if (e.type === 'playerHurt') {
        const p = g.players.find((p) => p.id === e.player);
        if (!p) continue;
        let by = -1, near = 3;
        for (let i = 0; i < v.count; i++) { const d = Math.hypot(v.x[i] - e.from[0], v.z[i] - e.from[2]); if (d < near) [near, by] = [d, i]; }
        const [d, front] = ahead(p, e.from[0], e.from[2]), dark = d > 0.5 && front < 0.1 && (by < 0 || t - (seen[p.id].get(v.id[by]) ?? -999) > 45);
        blows[p.id].push({ tick: t, amount: e.amount, unseen: dark, by: (by < 0 ? 'fire, blast or fall' : UNITS[v.unit[by]]) + (d > 6 ? ' from afar' : ''), sent: by >= 0 && a.groups[a.group[by]] === 'director' });
        hurt += e.amount;
        if (dark) unseen += e.amount;
      }
      if (e.type === 'playerDowned') {
        count++;
        const p = g.players.find((p) => p.id === e.player), last = blows[e.player].filter((b) => t - b.tick < 240), sum = (f: (b: Blow) => boolean) => last.filter(f).reduce((n, b) => n + b.amount, 0), all = sum(() => true) || 1, by: Record<string, number> = {};
        let close = 0;
        if (p) for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && ahead(p, v.x[i], v.z[i])[0] < 8) close++;
        for (const b of last) by[b.by] = (by[b.by] ?? 0) + b.amount;
        out.push(`  DOWN ${(t / 30) | 0}s ${game.runtime.id} mood ${g.acts?.mood} unseen ${Math.round((100 * sum((b) => b.unseen)) / all)}% director ${Math.round((100 * sum((b) => b.sent)) / all)}% within8m ${close} by ${Object.entries(by).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([who, n]) => `${who} ${Math.round(n)}`).join(', ')}`);
      }
    }
  }
  const played = Math.max(0.1, session.tick / 1800), again = (k: number) => sentences.filter((x, i) => sentences.slice(Math.max(0, i - 2), i).some((y) => y[k] === x[k])).length;
  console.log(`GAME ${JSON.stringify({ mission, level, crew, seed, minutes: +played.toFixed(1), downs: count, encounters: sentences.filter((x) => x[1] !== 'leave').length, pauses: sentences.filter((x) => x[1] === 'leave').length, sameGroup: again(0), sameGoal: again(1), hurt: Math.round(hurt), unseen: Math.round(unseen), ...(stopped && { stopped }) })}`);
  console.log('  SENT ' + sentences.map((x, i) => x.join('/') + (sentences.slice(Math.max(0, i - 2), i).some((y) => y[1] === x[1]) ? '!' : '')).join(' '));
  for (const line of out) console.log(line);
}
/** One row for each level and crew, and one for each mission. */
function sum(text: string) {
  const games = text.split('\n').filter((l) => l.startsWith('GAME ')).map((l) => JSON.parse(l.slice(5))), rows = new Map<string, any[]>();
  for (const g of games) for (const key of [`${g.level}, ${g.crew} player${g.crew > 1 ? 's' : ''}`, g.mission, 'all']) rows.set(key, [...(rows.get(key) ?? []), g]);
  console.log(`${''.padEnd(26)}games  downs/10 min/player  encounters/10 min  same group  same goal  hurt/min  unseen`);
  for (const [key, list] of [...rows].sort((a, b) => a[0].localeCompare(b[0]))) {
    const n = (f: (g: any) => number) => list.reduce((x, g) => x + f(g), 0), each = n((g) => g.minutes * g.crew), all = n((g) => g.encounters) || 1;
    console.log(key.padEnd(26) + String(list.length).padStart(5) + ((n((g) => g.downs) / each) * 10).toFixed(1).padStart(21) + ((n((g) => g.encounters) / n((g) => g.minutes)) * 10).toFixed(1).padStart(19) + `${Math.round((100 * n((g) => g.sameGroup)) / all)}%`.padStart(12) + `${Math.round((100 * n((g) => g.sameGoal)) / all)}%`.padStart(11) + (n((g) => g.hurt) / each).toFixed(0).padStart(10) + `${Math.round((100 * n((g) => g.unseen)) / Math.max(1, n((g) => g.hurt)))}%`.padStart(8));
  }
  for (const g of games.filter((g) => g.stopped)) console.log(`STOPPED ${g.mission} ${g.level} ${g.crew} seed ${g.seed}: ${g.stopped}`);
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2), option = (name: string, or: string) => { const i = args.indexOf('--' + name); return i < 0 ? or : args[i + 1]; };
  if (args[0] === 'sum') sum(readFileSync(0, 'utf8'));
  else await downs(args[0], { seed: +option('seed', '1'), crew: +option('crew', '1'), minutes: +option('minutes', '5'), level: option('level', 'regular') as 'regular' });
}
