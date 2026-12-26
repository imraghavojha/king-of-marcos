// How well does the lab's player shoot? Hits per shot, by distance.
//   node --experimental-strip-types --no-warnings tools/lab/hits.ts 01 [--seeds 6 or 1,3] [--who ordinary] [--minutes 25] [--lanes 2]
// Alone only: with more players a hit cannot be given to its shot. A shot counts if it was meant for somebody (the man nearest to its line is within
// about 14 degrees) or if it hit. Its distance is to that man. Grenades, knives and poles do not count.
import { fileURLToPath } from 'node:url';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import type { SimEvent } from '../../src/shared/types.ts';
import type { Mission, SimOptions } from '../../src/sim/index.ts';
import { play, type Turn } from './curve.ts';
import { levelFor } from './level.ts';
import { pool, worker } from './pool.ts';

const DEATH = ANIMS.indexOf('death'), NOT_GUNS = /knife|poleaxe|propane|grenade|dynamite|firework/i;
/** Metres up to which a shot is near, and up to which it is middle. */
export const BINS = [10, 30];
export interface Aim { mission: string; seed: number; seconds: number; shots: number[]; hits: number[] }

export function hits(turn: Turn, level: () => SimOptions & { mission: Mission }): Aim {
  const r: Aim = { mission: turn.mission, seed: turn.seed, seconds: 0, shots: [0, 0, 0], hits: [0, 0, 0] };
  const c = play(turn, level, 1500, (g, events) => {
    const v = g.s.army.view;
    let shot: Extract<SimEvent, { type: 'shot' }> | null = null, hit = false;
    const close = () => {
      if (!shot) return;
      let best = 9, far = 0;
      const o = shot.origin, l = shot.direction;
      for (let i = 0; i < v.count; i++) {
        if (v.anim[i] === DEATH && !hit) continue;
        const x = v.x[i] - o[0], y = v.y[i] + 1.15 - o[1], z = v.z[i] - o[2], t = x * l[0] + y * l[1] + z * l[2];
        if (t < 0.5) continue;
        const a = Math.max(0, Math.hypot(x - l[0] * t, y - l[1] * t, z - l[2] * t) - 0.3) / t;
        if (a < best) { best = a; far = t; }
      }
      if (best < 0.25 || hit) { const b = far <= BINS[0] ? 0 : far <= BINS[1] ? 1 : 2; r.shots[b]++; if (hit) r.hits[b]++; }
      shot = null; hit = false;
    };
    for (const e of events) {
      if (e.type === 'shot') { close(); shot = NOT_GUNS.test(e.weapon) ? null : e; }
      else if (e.type === 'soldierHit' && shot) hit = true;
    }
    close();
  });
  r.seconds = c.seconds;
  return r;
}

/** Plays the games beside each other, each in a process of its own. */
export async function measure(turns: readonly Turn[], lanes = 2): Promise<Aim[]> {
  const games: Aim[] = [];
  await pool<Turn, Aim>(fileURLToPath(import.meta.url), turns, '', (_, g) => games.push(g), false, lanes);
  return games.sort((a, b) => a.seed - b.seed);
}

const sum = (l: readonly number[]) => l.reduce((a, b) => a + b, 0), part = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(1)} %` : '-');
/** Shares of all games together: up to 10 m, 10 to 30 m, beyond, and in all. */
export function shares(games: readonly Aim[]): number[] {
  const hit = [0, 1, 2].map((k) => sum(games.map((g) => g.hits[k]))), shot = [0, 1, 2].map((k) => sum(games.map((g) => g.shots[k])));
  return [...hit.map((h, k) => h / shot[k]), sum(hit) / sum(shot)];
}
export function line(games: readonly Aim[]): string {
  const shot = [0, 1, 2].map((k) => sum(games.map((g) => g.shots[k]))), s = shares(games);
  return `HITS ${games[0].mission}, ${games.length} games (seed ${games.map((g) => g.seed).join(', ')}): in all ${part(s[3], 1)} of ${sum(shot)} shots; up to 10 m ${part(s[0], 1)} of ${shot[0]}, 10 to 30 m ${part(s[1], 1)} of ${shot[1]}, beyond ${part(s[2], 1)} of ${shot[2]}`;
}

async function main(args: string[]) {
  const option = (name: string, or: string) => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1]; }, mission = CAMPAIGN.find((id) => id.startsWith(`${args[0].padStart(2, '0')}`))!;
  const list = option('seeds', '6'), seeds = list.includes(',') ? list.split(',').map(Number) : Array.from({ length: Number(list) }, (_, i) => i + 1);
  const who = option('who', '') === 'ordinary' ? ('ordinary' as const) : undefined;
  console.log(line(await measure(seeds.map((seed) => ({ mission, seed, crew: 1, minutes: Number(option('minutes', '25')), who })), Number(option('lanes', '2')))));
}
worker<Turn, Aim>(import.meta.url, async (t) => hits(t, await levelFor(t.mission)));
if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[2] && !process.send) await main(process.argv.slice(2));
