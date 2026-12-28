// Who stands in a fight with nothing left to shoot, for how long, and where the next rounds lie then. The player is the ordinary one (person.ts).
//
//   node --experimental-strip-types --no-warnings tools/lab/dry.ts 12-quiet-floor --seed 1 --crew 1 --minutes 22     one game: a RUN line, and a DRY line for every stretch over 6 s
//   ... tools/lab/dry.ts all --seeds 1,2 --crew 1 [--jobs 4] [--only 12-quiet-floor,16-first-day]                    many games, one process each
//   cat runs.txt | ... tools/lab/dry.ts tab                                                                         one row per mission, then the worst acts
//
// A fight: he is on foot, up, has a gun, weapons are not lowered, and somebody who means him harm is within 25 m and 6 m up or down.
// Dry: no round in any gun, in the bag either (rounds() in src/sim/ease.ts). A pause of the fight of under 3 s does not end a stretch.
// near: the nearest rounds when the stretch begins, along the floor. ahead: the way to the goal does not get longer over them by more than a quarter. sight: he can see them from there.
import { execFile } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ANIMS, CHARACTERS } from '../../src/shared/constants.ts';
import { carries } from '../../src/shared/supplies.ts';
import type { Snapshot, WeaponId } from '../../src/shared/types.ts';
import { WEAPON_STATS } from '../../src/shared/weapons.ts';
import { led } from '../../src/lab/adapter.ts';
import { Session } from '../../src/lab/session.ts';
import { rounds } from '../../src/sim/ease.ts';
import type { Game } from '../../src/sim/index.ts';
import { levelFor } from './level.ts';
import { person } from './person.ts';

const DEATH = ANIMS.indexOf('death'), FLEE = ANIMS.indexOf('flee');
const NEAR = 25, UP = 6, PAUSE = 90, LONG = 180;
interface Stretch { at: number; act: string; ticks: number; idle: number; from: number[]; moved: number; near: number; ahead: boolean; sight: boolean; by: number; last: number[] }
interface Act { fight: number; dry: number; longest: number; over: number; low: number; full: number }

/** How far the nearest rounds are along the floor, whether they lie on his way and whether he sees them. */
function nearest(g: Game, i: number) {
  const p = g.s.players[i], { land, world } = g, out = { near: -1, ahead: false, sight: false };
  if (!land) return out;
  const start = land.near(p.position, 3), goal = g.s.objective?.target;
  if (start < 0) return out;
  const n = land.spread(start, 90), lies = g.s.pickups.filter((q) => q.reward === 'ammo' && !q.had?.includes(p.id) || (q.reward in WEAPON_STATS && WEAPON_STATS[q.reward as WeaponId].reload.length && q.owner === undefined));
  let best = -1, cost = Infinity;
  lies.forEach((q, k) => { const c = land.near(q.position, 3), d = c < 0 ? -1 : land.cost(c); if (d >= 0 && d < cost) [best, cost] = [k, d]; });
  if (best < 0 || !n) return out;
  const q = lies[best].position, straight = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[2] - b[2]);
  out.near = cost;
  out.sight = !world.covered(p.position[0], p.position[1] + 1.6, p.position[2], q[0], q[1] + 0.3, q[2]);
  out.ahead = !!goal && straight(p.position, q) + straight(q, goal) < 1.25 * straight(p.position, goal) + 4;
  return out;
}

export async function dry(mission: string, { seed = 1, crew = 1, minutes = 22, level = 'regular' as 'easy' | 'regular' | 'hard', act: begin = '', trace = '' } = {}) {
  const players = CHARACTERS.slice(0, crew).map((character, id) => ({ id, character, name: '' }));
  const session = new Session({ mission, seed, players, difficulty: level, ...(begin && { act: begin }) }, (await levelFor(mission))()), { game } = session;
  const people = players.map((_, i) => person(game, seed + i * 31, i, 'ordinary')), acts: Record<string, Act> = {}, open: (Stretch | null)[] = players.map(() => null), done: Stretch[] = [];
  const from = { box: 0, given: 0, guns: 0, fired: 0, downs: 0 }, first = game.s;
  let stopped = '';
  let s = { tick: 0, players: first.players, soldiers: first.army.view, vehicles: first.vehicles, objective: first.objective, props: first.props, people: first.people, pickups: first.pickups } as Snapshot;
  while (session.tick < minutes * 1800 && game.s.objective) {
    let events;
    try { ({ snapshot: s, events } = session.step(people.map((p) => p.play(led(game, s))), ...people.map((p) => p.look))); } catch (error) { stopped = String(error).slice(0, 160); break; }
    const g = game.s, a = g.army, v = a.view, t = session.tick, id = game.runtime.id, act = (acts[id] ??= { fight: 0, dry: 0, longest: 0, over: 0, low: 0, full: 0 });
    for (const e of events) {
      if (e.type === 'supply' && e.reward === 'ammo') { from.box++; from.given += e.amount; }
      if (e.type === 'pickup' && WEAPON_STATS[e.weapon].reload.length) from.guns++;
      if (e.type === 'shot' && WEAPON_STATS[e.weapon].reload.length) from.fired++;
      if (e.type === 'playerDowned') from.downs++;
      if (trace && e.type === 'supply') console.log(`  ${(t / 30).toFixed(1)}s ${JSON.stringify(e)}`);
    }
    for (let i = 0; i < g.players.length; i++) {
      const p = g.players[i], { left, full } = rounds(game, i), k = g.kit[i];
      if (trace && t % 30 === 0) console.log(`  ${t / 30}s p${i} ${id} left ${left} hp ${Math.round(p.health)} ${p.weapon} ${p.position.map((n) => n.toFixed(1))}`);
      const end = () => { const o = open[i]; if (o && o.ticks) { done.push(o); acts[o.act].longest = Math.max(acts[o.act].longest, o.ticks); if (o.ticks > 240) acts[o.act].over++; } open[i] = null; };
      if (p.health <= 0 || p.vehicle !== null || !full || g.weaponsLowered || p.unarmed || left) { end(); }
      let foe = false;
      for (let j = 0; j < v.count && !foe; j++) foe = a.hp[j] > 0 && !v.pose[j] && !a.passive[j] && !a.panic[j] && !a.calm[j] && v.anim[j] !== DEATH && v.anim[j] !== FLEE && Math.abs(v.y[j] - p.position[1]) < UP && Math.hypot(v.x[j] - p.position[0], v.z[j] - p.position[2]) < NEAR;
      if (p.health <= 0 || p.vehicle !== null || !full || g.weaponsLowered || p.unarmed) continue;
      if (foe) {
        act.fight++;
        const most = k.guns.reduce((n, w, j) => n + (WEAPON_STATS[w].reload.length && (j === k.slot || k.clips[j] >= 0) ? WEAPON_STATS[w].magazine + carries(w, game.mission.supplies) : 0), 0), share = Math.min(1, left / most);
        act.full += share;
        if (share < 0.4) act.low++;
      }
      if (left) continue;
      let o = open[i];
      if (foe) {
        act.dry++;
        if (!o) { const { near, ahead, sight } = nearest(game, i); o = open[i] = { at: t, act: id, ticks: 0, idle: 0, from: [...p.position], last: [...p.position], moved: 0, near, ahead, sight, by: i }; }
        o.ticks++;
        o.idle = 0;
      } else if (o && ++o.idle > PAUSE) end();
      if (o) { o.moved += Math.hypot(p.position[0] - o.last[0], p.position[2] - o.last[2]); o.last = [...p.position]; }
    }
  }
  open.forEach((o) => { if (o?.ticks) { done.push(o); acts[o.act].longest = Math.max(acts[o.act].longest, o.ticks); if (o.ticks > 240) acts[o.act].over++; } });
  console.log(`RUN ${JSON.stringify({ mission, seed, crew, level, minutes: +(session.tick / 1800).toFixed(1), ended: !game.s.objective, ...from, stretches: done.map((o) => +(o.ticks / 30).toFixed(1)), acts, ...(stopped && { stopped }) })}`);
  for (const o of done) if (o.ticks > LONG) console.log(`  DRY ${mission} s${seed} c${crew} ${(o.at / 30) | 0}s p${o.by} ${o.act} ${(o.ticks / 30).toFixed(1)}s at ${o.from.map((n) => n.toFixed(0))} moved ${o.moved | 0} m, rounds ${o.near < 0 ? 'none within 90' : `${o.near} m${o.ahead ? ' ahead' : ''}${o.sight ? ' in sight' : ''}`}`);
}

function tab(text: string) {
  const runs = text.split('\n').filter((l) => l.startsWith('RUN ')).map((l) => JSON.parse(l.slice(4))), rows = new Map<string, any[]>();
  for (const r of runs) for (const key of [`${r.mission} c${r.crew}`, `all c${r.crew}`]) rows.set(key, [...(rows.get(key) ?? []), r]);
  console.log(`${''.padEnd(28)}games  min  end  fight s  dry s  dry%  longest  over 8s  low%  full%  fired  given  downs`);
  for (const [key, list] of [...rows].sort((a, b) => a[0].localeCompare(b[0]))) {
    const acts = list.flatMap((r) => Object.values(r.acts) as Act[]), sum = (f: (a: Act) => number) => acts.reduce((n, a) => n + f(a), 0), n = (f: (r: any) => number) => list.reduce((x, r) => x + f(r), 0) / list.length, fight = sum((a) => a.fight) || 1, c = (x: number | string, w: number) => String(x).padStart(w);
    console.log(key.padEnd(28) + c(list.length, 5) + c(n((r) => r.minutes).toFixed(1), 5) + c(list.filter((r) => r.ended).length, 5) + c((fight / 30 / list.length) | 0, 9) + c((sum((a) => a.dry) / 30 / list.length).toFixed(0), 7) + c(Math.round((100 * sum((a) => a.dry)) / fight), 6) + c((Math.max(...acts.map((a) => a.longest)) / 30).toFixed(1), 9) + c((sum((a) => a.over) / list.length).toFixed(1), 9) + c(Math.round((100 * sum((a) => a.low)) / fight), 6) + c(Math.round((100 * sum((a) => a.full)) / fight), 7) + c(n((r) => r.fired) | 0, 7) + c(n((r) => r.given) | 0, 7) + c(n((r) => r.downs).toFixed(1), 7));
  }
  const worst: [string, Act][] = [];
  for (const [key, list] of rows) if (!key.startsWith('all')) { const by: Record<string, Act> = {}; for (const r of list) for (const [id, a] of Object.entries(r.acts) as [string, Act][]) { const b = (by[id] ??= { fight: 0, dry: 0, longest: 0, over: 0, low: 0, full: 0 }); b.fight += a.fight; b.dry += a.dry; b.over += a.over; b.longest = Math.max(b.longest, a.longest); } for (const [id, a] of Object.entries(by)) worst.push([`${key} ${id}`, a]); }
  for (const [id, a] of worst.filter(([, a]) => a.longest > 240).sort((x, y) => y[1].dry - x[1].dry).slice(0, 25)) console.log(`  ACT ${id.padEnd(44)} fight ${(a.fight / 30) | 0}s dry ${(a.dry / 30) | 0}s longest ${(a.longest / 30).toFixed(1)}s over ${a.over}`);
  for (const r of runs) if (r.stopped || !r.ended) console.log(`  ${r.mission} s${r.seed} c${r.crew}: ${r.stopped ?? `not over after ${r.minutes} min`}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2), option = (name: string, or: string) => { const i = args.indexOf('--' + name); return i < 0 ? or : args[i + 1]; }, crew = option('crew', '1'), minutes = option('minutes', '22'), level = option('level', 'regular');
  if (args[0] === 'tab') tab(readFileSync(0, 'utf8'));
  else if (args[0] !== 'all') await dry(args[0], { seed: +option('seed', '1'), crew: +crew, minutes: +minutes, level: level as 'regular', act: option('act', ''), trace: option('trace', '') });
  else {
    const only = option('only', ''), names = only ? only.split(',') : readdirSync(new URL('../../content/missions/', import.meta.url)).filter((n) => /^\d/.test(n));
    const todo = option('seeds', '1').split(',').flatMap((seed) => names.map((name) => [name, seed]));
    await Promise.all(Array.from({ length: +option('jobs', '1') }, async () => {
      for (let next = todo.shift(); next; next = todo.shift()) await new Promise<void>((go) => execFile(process.execPath, ['--experimental-strip-types', '--no-warnings', fileURLToPath(import.meta.url), next[0], '--seed', next[1], '--crew', crew, '--minutes', minutes, '--level', level], { maxBuffer: 1 << 26 }, (error, out, err) => { process.stdout.write(out || `FAILED ${next.join(' ')} ${String(err).slice(-300)}\n`); go(); }));
    }));
  }
}
