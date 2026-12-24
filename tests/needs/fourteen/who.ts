// Who puts players on the ground in a mission, from where, in which act and by whose order. The games are those of tools/lab/numbers.ts,
// tick for tick, only more is written down. About fifty seconds for each game, three at a time.
//   node --experimental-strip-types --no-warnings tests/needs/fourteen/who.ts 14 --crew 2 --seeds 10 [--from 1] [--out who.json]
// For an older build or one with a patch: a second working copy, and the same file in it.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CAMPAIGN } from '../../../content/missions/index.ts';
import { CHARACTERS } from '../../../src/shared/constants.ts';
import type { PlayerState, SimEvent, Snapshot } from '../../../src/shared/types.ts';
import { actOf, led } from '../../../src/lab/adapter.ts';
import { Session } from '../../../src/lab/session.ts';
import { levelFor, simBuild } from '../../../tools/lab/level.ts';
import { Watch } from '../../../tools/lab/numbers.ts';
import { person } from '../../../tools/lab/person.ts';
import { pool, worker } from '../../../tools/lab/pool.ts';

interface Turn { mission: string; seed: number; crew: number }
interface Blow { at: number; amount: number; by: string; told: string; side: string; foot: boolean; group: string; order: string; }
interface Down { at: number; act: string; player: number; position: number[]; /** Metres to a friend who was down already. */ friend: number | null; /** Of the last twelve seconds. */ blows: Blow[] }
interface Game { crew: number; seed: number; minutes: number; finished: boolean; retries: number; acts: { id: string; seconds: number }[]; downs: Down[]; /** Health lost in the whole game, by what took it. */ hurt: Record<string, number> }

/** Those who have to come close. Closer than this it was a blow, further away something thrown. */
const FOOT = new Set(['levy', 'manAtArms', 'spearman', 'sergeant', 'knight', 'penitent', 'dog']), ARM = 4.5;

async function play({ mission, seed, crew }: Turn): Promise<Game> {
  const session = new Session({ mission, seed, difficulty: 'regular', players: CHARACTERS.slice(0, crew).map((character, id) => ({ id, character, name: '' })) }, (await levelFor(mission))());
  const g = session.game.s, people = g.players.map((_, i) => person(session.game, seed + i * 31, i)), watch = new Watch(session, seed), blows: Blow[][] = g.players.map(() => []), lies: boolean[] = [], downs: Down[] = [], hurt: Record<string, number> = {};
  let s: Snapshot = { tick: 0, players: g.players, soldiers: g.army.view, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups }, events: SimEvent[] = [];
  while (session.tick < 12 * 1800 && !watch.out.finished) {
    const to = led(session.game, s), frames = people.map((p) => p.play(to)), before = watch.out.blows.length;
    ({ snapshot: s, events } = session.step(frames, ...people.map((p) => p.look)));
    for (const e of events) if (e.type === 'brought') people[s.players.findIndex((p) => p.id === e.player)]?.brought(e.yaw);
    watch.after(s, events, frames);
    const told = watch.out.blows.slice(before), { army: a, players, bands, acts } = session.game.s, v = a.view, at = session.tick / 30, far = (p: PlayerState, q: readonly number[]) => Math.hypot(q[0] - p.position[0], q[2] - p.position[2]);
    let n = 0;
    for (const e of events) {
      if (e.type === 'mission' && e.phase === 'restore') { blows.forEach((b) => (b.length = 0)); lies.length = 0; }
      else if (e.type === 'playerRevived') lies[players.findIndex((p) => p.id === e.player)] = false;
      else if (e.type === 'playerHurt') {
        const k = players.findIndex((p) => p.id === e.player), p = players[k], w = told[n++];
        if (!p) continue;
        let j = -1, near = 2.5;
        for (let i = 0; i < v.count; i++) { const d = Math.abs(v.y[i] + 1.42 - e.from[1]) < 1.2 ? Math.hypot(v.x[i] - e.from[0], v.z[i] - e.from[2]) : 9; if (d < near) { near = d; j = i; } }
        const d = far(p, e.from), front = d ? (-(e.from[0] - p.position[0]) * Math.sin(p.yaw) - (e.from[2] - p.position[2]) * Math.cos(p.yaw)) / d : 1, by = w?.by ?? 'unknown', foot = FOOT.has(by) && d < ARM;
        const band = j >= 0 && a.band[j] ? bands.find((o) => o.id === a.band[j]) : undefined, group = j < 0 ? '' : a.groups[a.group[j]] ?? '', sent = group === 'director' || group === 'sent' || !!(j >= 0 && acts?.squads.find((q) => j >= q.first && j < q.first + q.count)?.hired);
        const kind = foot ? 'men on foot' : by.split(',')[0];
        hurt[kind] = (hurt[kind] ?? 0) + e.amount;
        blows[k].push({ at, amount: e.amount, by, told: w?.told ?? 'unclear', side: d < 0.5 ? 'on him' : front > 0.5 ? 'front' : front > -0.26 ? 'side' : 'back', foot, group, order: band ? `plan ${band.plan}` : j < 0 ? 'nobody' : sent ? 'sent, without a plan' : 'lives there' });
      } else if (e.type === 'playerDowned') {
        const k = players.findIndex((p) => p.id === e.player), friends = players.filter((_, i) => i !== k && lies[i]).map((q) => far(players[k], q.position));
        lies[k] = true;
        downs.push({ at, act: actOf(s), player: k, position: players[k].position.map((x) => +x.toFixed(1)), friend: friends.length ? +Math.min(...friends).toFixed(1) : null, blows: blows[k].filter((b) => b.at > at - 12) });
      }
    }
  }
  const { finished, retries, acts } = watch.end();
  return { crew, seed, minutes: session.tick / 1800, finished, retries, acts, downs, hurt };
}

function tell(games: Game[]) {
  const tens = games.reduce((n, g) => n + (g.minutes / 10) * g.crew, 0), downs = games.flatMap((g) => g.downs), each = games.map((g) => g.downs.length / ((g.minutes / 10) * g.crew)), mean = each.reduce((a, b) => a + b, 0) / each.length;
  const error = Math.sqrt(each.reduce((n, x) => n + (x - mean) ** 2, 0) / Math.max(1, each.length - 1) / each.length), per = (n: number) => (n / tens).toFixed(1);
  const share = (what: (b: Blow) => string) => { const all: Record<string, number> = {}; let sum = 0; for (const b of downs.flatMap((d) => d.blows)) { all[what(b)] = (all[what(b)] ?? 0) + b.amount; sum += b.amount; } return Object.entries(all).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([k, n]) => `${k} ${Math.round((100 * n) / sum)}%`).join(', '); };
  const count = (list: string[]) => Object.entries(list.reduce<Record<string, number>>((o, k) => ({ ...o, [k]: (o[k] ?? 0) + 1 }), {})).map(([k, n]) => `${k} ${per(n)}`).join(', '), hurt: Record<string, number> = {};
  for (const g of games) for (const [k, n] of Object.entries(g.hurt)) hurt[k] = (hurt[k] ?? 0) + n;
  console.log(`${games.length} games, ${games.filter((g) => g.finished).length} to the end, ${games.reduce((n, g) => n + g.retries, 0)} restarts
downs in ten minutes for each player   ${per(downs.length)}   (± ${error.toFixed(1)} between games: ${games.map((g) => g.downs.length).join(' ')})
the last blow was                      ${count(downs.map((d) => { const b = d.blows.at(-1); return b?.foot ? 'men on foot' : b?.by.split(',')[0] ?? 'unknown'; }))}
in the act                             ${count(downs.map((d) => d.act))}
a friend down already within 6 m       ${per(downs.filter((d) => d.friend !== null && d.friend < 6).length)}
what took the health before a down     ${share((b) => (b.foot ? `${b.by.split(',')[0]} (blow)` : b.by.split(',')[0]))}
from which side                        ${share((b) => b.side)}
with a tell                            ${share((b) => b.told)}
by whose order                         ${share((b) => b.order)}
their group                            ${share((b) => b.group || 'none')}
all health lost in ten minutes         ${Object.entries(hurt).sort((a, b) => b[1] - a[1]).slice(0, 9).map(([k, n]) => `${k} ${(n / tens).toFixed(0)}`).join(', ')}`);
}

worker<Turn, Game>(import.meta.url, (turn) => play(turn));
if (process.argv[2] !== '--worker' && process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), option = (name: string, or: string) => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1]; };
  if (args[0] === 'tell') tell(args.slice(1).flatMap((f) => JSON.parse(readFileSync(f, 'utf8')) as Game[]));
  else {
    const mission = CAMPAIGN.find((id) => id.startsWith(`${args[0]?.padStart(2, '0')}-`)), games: Game[] = [];
    if (!mission) throw new Error('Which mission? who.ts 14 --crew 2 --seeds 10');
    const crew = +option('crew', '2'), from = +option('from', '1');
    await pool<Turn, Game>(fileURLToPath(import.meta.url), Array.from({ length: +option('seeds', '10') }, (_, i) => ({ mission, crew, seed: from + i })), simBuild(), (_, game) => games.push(game));
    if (option('out', '')) writeFileSync(option('out', ''), JSON.stringify(games));
    tell(games);
  }
}
