// npm run lab -- acts 11           Whole games, and what happens in each act of them. No picture, no graphics chip.
//   --seeds 3 (or 1,2,5)   --crews 1,4   --act wall (print only this act)   --minutes 25 (longest game)   --lanes 3   --out acts.json
//   --who ordinary: the ordinary player of person.ts instead of the good shot.   --more (on with --who): four columns more, per act:
//   restarts  the most in one game.   stay  longest time in one piece in which nobody of the crew got 4 m from where they were.
//   ammo      rounds left when the act ended, as a share of full guns (worst game, and the middle of all).   dry  share of the time with an enemy near and no round at all.
//
// Somebody who plays like a person (person.ts) plays, with real wounds, as in curve.ts. Whoever gets no further for two minutes is put at the goal; that
// is counted as help. For each act:
//   near      share of the time in which an enemy who takes part is within 25 m. Not counted: men of a scene, men who are calm, whoever runs away.
//   attacks   share of the time in which somebody within 40 m is striking, shooting or holding at just that moment.
//   quiet     longest time in one piece without an enemy near, a wound, a new sentence, a find or a new signal of the mission. No big moment either.
//   health    lost in a minute, for each player.   downs   in ten minutes, for each player.
// "near" and "attacks" follow the reasons in the scratch tool the acts were built with on 24 December (zz-wall.ts), so the numbers can be compared.
// These numbers say what happens. Whether it is fun they cannot say.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CAMPAIGN } from '../../content/missions/index.ts';
import type { SimEvent } from '../../src/shared/types.ts';
import { isRestore } from '../../src/lab/adapter.ts';
import type { Mission, SimOptions } from '../../src/sim/index.ts';
import type { Session } from '../../src/lab/session.ts';
import { rounds } from './balance.ts';
import { play } from './curve.ts';
import { levelFor } from './level.ts';
import { pool, worker } from './pool.ts';

type Game = Session['game'];
const NEAR = 25, REACH = 40, EVERY = 6, /** Signals that nobody sees or hears. */ SILENT = /^(director|habits|answer|encounter|goal\/.*\/gone|restore|special|ranks)/;
const SPECTATE = 6, FLEE = 7;

/** One act of one game. Samples are 0.2 s apart, and `alive` counts those of all players who are on their feet. */
export interface Row { act: string; seconds: number; alive: number; near: number; attacks: number; hurt: number; downs: number; /** Longest quiet stretch in seconds, and when it began. */ quiet: number; quietAt: number; restarts?: number; /** Longest time in one place, seconds. */ stay?: number; /** Share of full guns at the last step of the act. */ ammo?: number | null; /** Samples with an enemy near, and of those with no round at all. */ fought?: number; dry?: number }
export interface One { who?: 'ordinary'; mission: string; crew: number; seed: number; seconds: number; finished: boolean; /** Second and act in which somebody had to be put at the goal. */ helped: [number, string][]; restarts: number; downs: number; acts: Row[] }

/** What this man is to this player just now: he strikes, he takes part, he is there but held back by the scene, or he does not count. */
function does(g: Game, i: number, player: number, awake: Set<number>): 'strikes' | 'enemy' | 'held' | '' {
  const { s } = g, a = s.army, v = a.view, pose = v.pose[i];
  if (!pose && ((a.wind[i] > 0 && a.target[i] === player) || a.special[i] || a.press[i])) return 'strikes';
  if (pose === FLEE || a.panic[i]) return '';
  // Bosses are posed for everybody else and moved by their own file.
  if (pose && a.boss[i]) return a.press[i] ? 'strikes' : s.weaponsLowered ? 'held' : 'enemy';
  if (pose === SPECTATE) return '';
  if (pose) return awake.has(i) && !a.calm[i] ? 'enemy' : '';
  if (a.passive[i]) return a.startle[i] ? 'enemy' : '';
  if (s.weaponsLowered) return 'held';
  const big = g.mission.acts?.[s.step]?.big, b = s.acts.big;
  if (big && b && b.step >= 0 && !b.over && (big.steps[b.step].men ?? (b.step === big.steps.length - 1 ? 'busy' : 'fight')) !== 'fight') return 'held';
  return 'enemy';
}

/** Counts while a game is played. Give `each` to curve.ts. */
export class Acts {
  readonly rows: Row[] = [];
  private calm = 0;
  private heard = new Set<string>();
  private stood: (readonly [number, number])[] = [];
  private since = 0;
  each(g: Game, events: readonly SimEvent[]) {
    const { s } = g, a = s.army, v = a.view, id = g.mission.acts?.[s.step]?.id ?? 'end';
    let r = this.rows.find((x) => x.act === id);
    if (!r) { this.rows.push((r = { act: id, seconds: 0, alive: 0, near: 0, attacks: 0, hurt: 0, downs: 0, quiet: 0, quietAt: 0, restarts: 0, stay: 0, ammo: null, fought: 0, dry: 0 })); this.calm = 0; this.heard.clear(); this.stood = []; }
    r.seconds += 1 / 30;
    for (const e of events) {
      if (e.type === 'playerHurt') { r.hurt += e.amount; this.calm = 0; }
      if (e.type === 'playerDowned') r.downs++;
      const sign = e.type === 'line' ? `line ${e.id}` : e.type === 'mission' && !SILENT.test(e.phase) ? e.phase : '';
      if (e.type === 'pickup' || e.type === 'supply' || (sign && !this.heard.has(sign))) this.calm = 0;
      if (sign) this.heard.add(sign);
    }
    if (isRestore(events)) { r.restarts!++; this.stood = []; }
    if (s.time % EVERY) return;
    if (!this.stood.length || s.players.some((p, k) => Math.hypot(p.position[0] - this.stood[k][0], p.position[2] - this.stood[k][1]) > 4)) { this.stood = s.players.map((p) => [p.position[0], p.position[2]] as const); this.since = s.time; }
    r.stay = Math.max(r.stay!, (s.time - this.since) / 30);
    const full = s.players.map((_, i) => rounds(g, i)).filter(([, all]) => all > 0);
    r.ammo = full.length ? full.reduce((n, [have, all]) => n + Math.min(1, have / all), 0) / full.length : null;
    const awake = new Set<number>();
    for (const q of s.acts.squads) if (!q.calm) for (let i = q.first; i < q.first + q.count; i++) awake.add(i);
    let danger = !!s.acts.big && s.acts.big.step >= 0 && !s.acts.big.over;
    for (const p of s.players) {
      if (!(p.health > 0)) continue;
      r.alive++;
      let near = false, struck = false;
      for (let i = 0; i < v.count; i++) {
        if (!(a.hp[i] > 0) || v.engine[i]) continue;
        const d = Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]);
        if (d > REACH || Math.abs(v.y[i] - p.position[1]) > 8) continue;
        const what = does(g, i, p.id, awake);
        if (what === 'strikes') struck = danger = true;
        if (d > NEAR || !what) continue;
        near = true;
        if (what !== 'held') danger = true;
      }
      if (near) { r.near++; const [have, all] = rounds(g, s.players.indexOf(p)); if (all > 0) { r.fought!++; if (!have) r.dry!++; } }
      if (struck) r.attacks++;
    }
    if (danger) this.calm = 0;
    else { this.calm += EVERY; if (this.calm / 30 > r.quiet) { r.quiet = this.calm / 30; r.quietAt = (s.time - this.calm) / 30; } }
  }
}

export function one(turn: Turn, level: () => SimOptions & { mission: Mission }): One {
  const acts = new Acts(), c = play(turn, level, 1500, (g, events) => acts.each(g, events)), at = (t: number) => c.acts.filter(([from]) => from <= t).at(-1)?.[1] ?? '';
  return { ...(turn.who && { who: turn.who }), mission: turn.mission, crew: turn.crew, seed: turn.seed, seconds: c.seconds, finished: c.finished, helped: c.helped.map((t) => [t, at(t)]), restarts: c.restarts.length, downs: c.fell.reduce((x, y) => x + y, 0), acts: acts.rows };
}

// ---- In words ----

/** Downs in ten minutes for each player, alone and with four. The lead's bar of 24 December. */
export const BAR: Record<number, [number, number]> = { 1: [1, 2.5], 4: [2, 4.5] };
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, sum = (l: readonly number[]) => l.reduce((a, b) => a + b, 0), range = (l: readonly number[], f: (n: number) => string) => { const [a, b] = [Math.min(...l), Math.max(...l)].map(f); return a === b ? a : `${a} to ${b}`; };
export const downsOf = (games: readonly One[]) => sum(games.map((g) => g.downs)) / games[0].crew / (sum(games.map((g) => g.seconds)) / 600);
/** What is outside our own provisional limits for whole games. Nothing here looks at single acts: their bars come with the order. */
export function outside(games: readonly One[]): string[] {
  const out: string[] = [];
  for (const key of new Set(games.map((g) => `${g.mission}, ${g.crew}`))) {
    const mine = games.filter((g) => `${g.mission}, ${g.crew}` === key), bar = BAR[mine[0].crew], downs = downsOf(mine), quiet = Math.max(0, ...mine.flatMap((g) => g.acts.map((r) => r.quiet)));
    if (bar && (downs < bar[0] || downs > bar[1])) out.push(`${key}: downs ${downs.toFixed(1)}`);
    if (mine.some((g) => !g.finished)) out.push(`${key}: not finished`);
    if (mine.some((g) => g.helped.length)) out.push(`${key}: put at the goal`);
    if (quiet > 60) out.push(`${key}: quiet for ${quiet.toFixed(0)} s`);
  }
  return out;
}
/** The four columns of --more. */
function extra(rows: readonly Row[]): string {
  const left = rows.flatMap((r) => (r.ammo === null || r.ammo === undefined ? [] : [r.ammo])).sort((a, b) => a - b), fought = sum(rows.map((r) => r.fought ?? 0)), pc = (n: number) => `${Math.round(n * 100)}%`;
  return ` ${Math.max(0, ...rows.map((r) => r.restarts ?? 0))} | ${Math.max(0, ...rows.map((r) => r.stay ?? 0)).toFixed(0)} s | ${left.length ? `${pc(left[0])}, ${pc(left[left.length >> 1])}` : '-'} | ${fought ? pc(sum(rows.map((r) => r.dry ?? 0)) / fought) : '-'} |`;
}
export function table(games: readonly One[], only = '', more = false): string[] {
  const out: string[] = [];
  for (const mission of [...new Set(games.map((g) => g.mission))]) for (const crew of [...new Set(games.map((g) => g.crew))].sort()) {
    const mine = games.filter((g) => g.mission === mission && g.crew === crew);
    if (!mine.length) continue;
    const downs = downsOf(mine), bar = BAR[crew], quiet = mine.flatMap((g) => g.acts.map((r) => ({ ...r, seed: g.seed }))).sort((a, b) => b.quiet - a.quiet)[0];
    out.push('', `## ${mission}, ${crew === 1 ? 'alone' : `${crew} players`}, ${mine.length} game${mine.length > 1 ? 's' : ''} (seed ${mine.map((g) => g.seed).join(', ')})`,
      `finished ${mine.filter((g) => g.finished).length} of ${mine.length}; ${range(mine.map((g) => g.seconds), clock)} minutes; downs in ten minutes ${downs.toFixed(1)}${bar ? ` (bar ${bar[0]} to ${bar[1]}: ${downs < bar[0] ? 'TOO FEW' : downs > bar[1] ? 'TOO MANY' : 'ok'})` : ''}; longest quiet ${quiet ? `${quiet.quiet.toFixed(0)} s in ${quiet.act} at ${clock(quiet.quietAt)} (seed ${quiet.seed})` : '-'}; put at the goal ${sum(mine.map((g) => g.helped.length))}x${mine.some((g) => g.helped.length) ? `: ${mine.flatMap((g) => g.helped.map(([t, act]) => `${act} ${clock(t)} (seed ${g.seed})`)).join(', ')}` : ''}; restarts ${sum(mine.map((g) => g.restarts))}x${mine.some((g) => g.restarts) ? ` (${mine.filter((g) => g.restarts).map((g) => `seed ${g.seed}: ${g.restarts}`).join(', ')})` : ''}`,
      '', `| act | games | length | near | attacks | longest quiet | health a minute | downs in 10 min |${more ? ' restarts, most in one game | longest in one place | ammo left, worst and middle | dry |' : ''}`, `|---|---|---|---|---|---|---|---|${more ? '---|---|---|---|' : ''}`);
    for (const act of [...new Set(mine.flatMap((g) => g.acts.map((r) => r.act)))]) {
      if (act === 'end' || (only && act !== only)) continue;
      const rows = mine.flatMap((g) => g.acts.filter((r) => r.act === act).map((r) => ({ ...r, seed: g.seed }))), alive = sum(rows.map((r) => r.alive)) || 1, minutes = (sum(rows.map((r) => r.seconds)) * crew) / 60, worst = [...rows].sort((a, b) => b.quiet - a.quiet)[0];
      out.push(`| ${act} | ${rows.length} | ${range(rows.map((r) => r.seconds), clock)} | ${Math.round((sum(rows.map((r) => r.near)) / alive) * 100)}% | ${Math.round((sum(rows.map((r) => r.attacks)) / alive) * 100)}% | ${worst.quiet.toFixed(0)} s at ${clock(worst.quietAt)} (seed ${worst.seed}) | ${(sum(rows.map((r) => r.hurt)) / minutes).toFixed(0)} | ${((sum(rows.map((r) => r.downs)) / minutes) * 10).toFixed(1)} |${more ? extra(rows) : ''}`);
    }
  }
  return out;
}

interface Turn { mission: string; seed: number; crew: number; minutes: number; who?: 'ordinary' }
export async function acts(args: string[]): Promise<number> {
  const option = (name: string, or: string) => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1]; }, given = args.slice(0, args.findIndex((a) => a.startsWith('--')) < 0 ? args.length : args.findIndex((a) => a.startsWith('--')));
  const wanted = given.length && given[0] !== 'all' ? CAMPAIGN.filter((id) => given.some((a) => id === a || id.startsWith(`${a.padStart(2, '0')}-`))) : [...CAMPAIGN];
  if (!wanted.length || (given[0] !== 'all' && wanted.length < given.length)) { console.error(`Which mission? npm run lab -- acts 11   (given: ${given.join(' ')})`); return 2; }
  const list = option('seeds', '3'), seeds = list.includes(',') ? list.split(',').map(Number) : Array.from({ length: Number(list) }, (_, i) => i + 1), games: One[] = [], turns: Turn[] = [];
  const who = option('who', '') === 'ordinary' ? ('ordinary' as const) : undefined, more = !!who || args.includes('--more');
  if (option('who', '') && !who) { console.error('--who knows only ordinary. Without it the good shot plays.'); return 2; }
  // The long ones first, or the last of them runs alone at the end.
  for (const crew of option('crews', '1,4').split(',').map(Number).sort((a, b) => b - a)) for (const mission of wanted) for (const seed of seeds) turns.push({ mission, crew, seed, minutes: Number(option('minutes', '25')), ...(who && { who }) });
  await pool<Turn, One>(fileURLToPath(import.meta.url), turns, '', (_, g) => { games.push(g); console.error(`${g.mission}, ${g.crew}, seed ${g.seed}: ${clock(g.seconds)} ${g.finished ? 'finished' : 'NOT finished'}`); if (option('out', '')) writeFileSync(option('out', ''), JSON.stringify(games)); }, false, Number(option('lanes', '3')));
  console.log([...(who ? ['Player: ordinary.', ''] : []), ...table(games, option('act', ''), more)].join('\n').trim());
  return games.length && !outside(games).length ? 0 : 1;
}
worker<Turn, One>(import.meta.url, async (t) => one(t, await levelFor(t.mission)));
