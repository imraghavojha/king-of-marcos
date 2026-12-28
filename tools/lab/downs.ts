// What puts players on the ground, and what the director sent meanwhile. One game, one GAME line, then a line for each down.
//
//   node --experimental-strip-types --no-warnings tools/lab/downs.ts 02-toll-road --seed 1 --crew 2 --minutes 5 --level hard
//   ... | node --experimental-strip-types --no-warnings tools/lab/downs.ts sum        Adds up any number of games, by level and crew.
//
// About half a minute for five minutes of play. Bots play, so the numbers compare two versions. They don't say what people will feel.
// --act <id> starts there, --blows 30 prints every wound of 30 and more with all who stand round him.
// FILE: men who run one behind the other, four and more. WAIT: men in sight within 25 m who neither went nor struck for five seconds. SIDE: warned shots from the side, bolts that lead a runner.
// KIND: who is within 25 m and in sight, by unit: seconds, blows and tricks begun, different men.
// "unseen": from behind, by somebody he had not had in view for a second and a half.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { ANIMS, UNITS, CHARACTERS } from '../../src/shared/constants.ts';
import type { Snapshot } from '../../src/shared/types.ts';
import { led } from '../../src/lab/adapter.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from './level.ts';
import { ammunition } from './ammunition.ts';
import { person } from './person.ts';

const DEATH = ANIMS.indexOf('death');
/** What keeps him where he is, as far as one can tell from outside. */
const held = (a: any, i: number, d: number, up: number, now: number) =>
  a.deck[i] ? 'deck' : a.rail[i] ? 'rail' : Math.abs(up) >= 4 ? 'high' : a.hold?.[i] ? `hold${a.hold[i]}` : a.sentry[i] ? 'sentry' : a.flank[i] > now ? 'flank' : a.jam[i] > 5 ? 'jam' : a.maimed[i] ? 'lame' : a.delay[i] > 0 ? 'pause' : d < 9 ? 'near' : 'turn';
interface Blow { tick: number; amount: number; unseen: boolean; by: string; sent: boolean }
export async function downs(mission: string, { seed = 1, crew = 1, minutes = 5, level = 'regular' as 'easy' | 'regular' | 'hard', act = '', blows: blow = 0 } = {}) {
  const players = CHARACTERS.slice(0, crew).map((character, id) => ({ id, character, name: '' }));
  const session = new Session({ mission, seed, players, difficulty: level, ...(act && { act }) }, (await levelFor(mission))()), { game } = session;
  const people = players.map((_, i) => person(game, seed + i * 31, i)), seen = players.map(() => new Map<number, number>()), blows: Blow[][] = players.map(() => []);
  const out: string[] = [], sentences: string[][] = [];
  let hurt = 0, unseen = 0, count = 0, stopped = '';
  // What the men do whom he can see within 25 m, in men-samples of half a second: about to strike, on their way, or standing. "waits": standing for four seconds and more.
  // WAIT: who they are, act by act, once five seconds are over: [half seconds, men, an example "second x,y,z"].
  const waiting: Record<string, [number, number, string]> = {}, told = new Map<number, string>();
  // FILE: four and more who run one behind the other in front of a player: [half seconds, the longest, an example].
  const files = { runs: 0, men: 0, at: {} as Record<string, [number, number, string]> };
  // KIND: who is near and in sight, by unit: seconds, blows and tricks begun, how many different men.
  const kinds: Record<string, [number, number, Set<number>]> = {}, busy = new Set<number>();
  const men = { seen: 0, strike: 0, walk: 0, stand: 0, waits: 0 }, stood = new Map<number, { x: number; z: number; t: number }>(), from = { front: 0, side: 0, back: 0 };
  // How long somebody stays within 5 m of one place, and how many wounds he gets there after the first 20 s.
  const spots = players.map(() => ({ x: 0, z: 0, t: 0 })), camp = { seconds: 0, hurt: 0 }, moods: Record<string, number> = {},
    // By act: seconds, wounds, men seen and about to strike (in half seconds), men who hunt him, and whether groups may come.
    byAct: Record<string, { s: number; hurt: number; seen: number; strike: number; waves: number }> = {};
  const first = game.s, ammo = ammunition(game);
  let s = { tick: 0, players: first.players, soldiers: first.army.view, vehicles: first.vehicles, objective: first.objective, props: first.props, people: first.people, pickups: first.pickups } as Snapshot;
  while (session.tick < minutes * 1800 && game.s.objective) {
    let events;
    try { ({ snapshot: s, events } = session.step(people.map((p) => p.play(led(game, s))), ...people.map((p) => p.look))); } catch (error) { stopped = String(error).slice(0, 160); break; }
    ammo.sample(events);
    // A restart puts a new state in place of the old one.
    const g = game.s, a = g.army, v = a.view, t = session.tick;
    const ahead = (p: (typeof g.players)[number], x: number, z: number) => { const dx = x - p.position[0], dz = z - p.position[2], d = Math.hypot(dx, dz); return [d, d ? (-dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw)) / d : 1]; };
    if (t % 5 === 0) for (const p of g.players) for (let i = 0; i < v.count; i++) {
      if (!(a.hp[i] > 0)) continue;
      const [d, front] = ahead(p, v.x[i], v.z[i]);
      if (d < 40 && front > 0.5 && !game.world.covered(p.position[0], p.position[1] + 1.6, p.position[2], v.x[i], v.y[i] + 1.4, v.z[i])) seen[p.id].set(v.id[i], t);
    }
    if (t % 15 === 0) {
      const act = (byAct[game.runtime.id] ??= { s: 0, hurt: 0, seen: 0, strike: 0, waves: 0 }), seenBefore = men.seen, strikeBefore = men.strike;
      act.s += 0.5;
      if (g.director.enabled) act.waves += 0.5;
      moods[g.acts.mood] = (moods[g.acts.mood] ?? 0) + 0.5;
      for (let i = 0; i < v.count; i++) {
        if (!(a.hp[i] > 0) || v.pose[i] || a.passive[i] || a.panic[i] || a.exiting[i] || v.engine[i] || v.anim[i] === DEATH) { stood.delete(v.id[i]); continue; }
        const was = stood.get(v.id[i]);
        if (!was || Math.hypot(v.x[i] - was.x, v.z[i] - was.z) > 0.5) stood.set(v.id[i], { x: v.x[i], z: v.z[i], t });
        const still = t - stood.get(v.id[i])!.t;
        let met = false;
        for (const p of g.players) {
          const [d] = ahead(p, v.x[i], v.z[i]);
          if (p.health <= 0 || d > 25 || Math.abs(v.y[i] - p.position[1]) > 6 || game.world.covered(p.position[0], p.position[1] + 1.6, p.position[2], v.x[i], v.y[i] + 1.4, v.z[i])) continue;
          men.seen++;
          if (!met) { met = true; (kinds[UNITS[v.unit[i]]] ??= [0, 0, new Set()])[0]++; kinds[UNITS[v.unit[i]]][2].add(v.id[i]); if (a.wind[i] || a.press[i] || a.special[i]) { if (!busy.has(v.id[i])) kinds[UNITS[v.unit[i]]][1]++; busy.add(v.id[i]); } else busy.delete(v.id[i]); }
          if (a.wind[i] || a.press[i]) { men.strike++; stood.set(v.id[i], { x: v.x[i], z: v.z[i], t }); }
          else if (still < 15) men.walk++;
          else {
            men.stand++;
            if (still >= 120) men.waits++;
            if (still >= 150) {
              const why = [game.runtime.id, a.groups[a.group[i]] ?? '-', UNITS[v.unit[i]], a.band[i] ? 'plan' : a.orders[i] ? 'orders' : a.coverUntil[i] > g.time ? 'cover' : a.slotUntil[i] > g.time ? 'line' : a.cast[i] ? 'cast' : a.calm[i] ? 'calm' : a.boss[i] ? 'boss' : 'free', ANIMS[v.anim[i]], held(a, i, d, v.y[i] - p.position[1], g.time)].join('/'),
                at = (waiting[why] ??= [0, 0, `${(t / 30) | 0}s ${v.x[i].toFixed(0)},${v.y[i].toFixed(0)},${v.z[i].toFixed(0)}`]);
              at[0]++;
              if (told.get(v.id[i]) !== why) { told.set(v.id[i], why); at[1]++; }
            }
          }
          break;
        }
      }
      // Those who run and have somebody right before them on the same way. Four of them one behind the other are a file.
      const runs: number[] = [], before = new Map<number, number>();
      for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !a.passive[i] && !v.engine[i] && Math.hypot(a.goX[i], a.goZ[i]) > 2.5 && g.players.some((p) => { const [d, front] = ahead(p, v.x[i], v.z[i]); return d < 40 && front > 0.5; })) runs.push(i);
      for (const i of runs) {
        const pace = Math.hypot(a.goX[i], a.goZ[i]), X = a.goX[i] / pace, Z = a.goZ[i] / pace;
        let least = 2.6;
        for (const j of runs) {
          const dx = v.x[j] - v.x[i], dz = v.z[j] - v.z[i], on = dx * X + dz * Z;
          if (j !== i && on > 0.4 && on < least && Math.abs(dx * Z - dz * X) < 0.45 && a.goX[j] * X + a.goZ[j] * Z > 2 && Math.abs(v.y[j] - v.y[i]) < 1.5) { least = on; before.set(i, j); }
        }
      }
      files.runs += runs.length;
      const led = new Set(before.values());
      for (const last of runs) if (!led.has(last)) {
        const file = [last];
        for (let j = before.get(last); j !== undefined && !file.includes(j); j = before.get(j)) file.push(j);
        if (file.length < 4) continue;
        const why = `${game.runtime.id}/${a.groups[a.group[last]] ?? '-'}/${UNITS[v.unit[last]]}${a.panic[last] ? '/panic' : a.band[last] ? '/plan' : ''}`,
          at = (files.at[why] ??= [0, 0, `${(t / 30) | 0}s ${v.x[last].toFixed(0)},${v.y[last].toFixed(0)},${v.z[last].toFixed(0)}`]);
        files.men += file.length;
        at[0]++;
        at[1] = Math.max(at[1], file.length);
      }
      act.seen += men.seen - seenBefore;
      act.strike += men.strike - strikeBefore;
      g.players.forEach((p, k) => {
        const at = spots[k];
        if (Math.hypot(p.position[0] - at.x, p.position[2] - at.z) > 5) Object.assign(at, { x: p.position[0], z: p.position[2], t });
        else if (t - at.t > 600) camp.seconds += 0.5;
      });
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
        if (blow && e.amount >= blow) {
          const men: string[] = [];
          for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 9) men.push(`${UNITS[v.unit[i]]}@${v.x[i].toFixed(1)},${v.y[i].toFixed(1)},${v.z[i].toFixed(1)}:${ANIMS[v.anim[i]]}${a.wind[i] ? '!' : ''}`);
          const near = g.vehicles.filter((w) => Math.hypot(w.position[0] - p.position[0], w.position[2] - p.position[2]) < 9).map((w) => `${w.kind}#${w.id}@${w.position.map((n) => n.toFixed(1))} v${Math.hypot(w.velocity[0], w.velocity[2]).toFixed(1)}`);
          const course = game.world.course, hits = course && course.overlap(...p.position, 0.31, 1.29, false) > 0.05 ? course.found : -1, on = course ? course.under(p.position, course.now) : -1;
          console.log(`  BLOW ${(t / 30).toFixed(1)}s p${p.id} ${game.runtime.id} ${Math.round(e.amount)} left ${Math.round(p.health)} at ${p.position.map((n) => n.toFixed(1))} ${p.stance}${p.stunt ? ' stunt' : ''}${p.vehicle !== null ? ` in ${p.vehicle}` : ''} from ${e.from.map((n) => n.toFixed(1))} by ${by < 0 ? '-' : UNITS[v.unit[by]]} | ${men.slice(0, 6).join(' ')} | ${near.slice(0, 4).join(' ')}${hits >= 0 || on >= 0 ? ` | in ${course!.def.pieces?.[hits]?.id ?? '-'} on ${course!.def.pieces?.[on]?.id ?? '-'}` : ''}`);
        }
        if (byAct[game.runtime.id]) byAct[game.runtime.id].hurt += e.amount;
        if (d > 0.5) from[front > 0.6 ? 'front' : front > -0.4 ? 'side' : 'back'] += e.amount;
        const at = spots[g.players.indexOf(p)];
        if (t - at.t > 600) camp.hurt += e.amount;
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
  console.log(`GAME ${JSON.stringify({ mission, level, crew, seed, minutes: +played.toFixed(1), downs: count, downsPerTen: +(10 * count / played).toFixed(2), ended: !game.s.objective, at: game.s.objective?.id, ammo: ammo.report(), encounters: sentences.filter((x) => x[1] !== 'leave').length, pauses: sentences.filter((x) => x[1] === 'leave').length, sameGroup: again(0), sameGoal: again(1), hurt: Math.round(hurt), unseen: Math.round(unseen), men, from: { front: Math.round(from.front), side: Math.round(from.side), back: Math.round(from.back) }, camp, moods, ...(stopped && { stopped }) })}`);
  for (const [why, [n, who, at]] of Object.entries(waiting).sort((x, y) => y[1][0] - x[1][0]).slice(0, 12)) console.log(`  WAIT ${(n / 2) | 0}s ${who} men ${why} (${at})`);
  console.log(`  FILES ${Math.round((100 * files.men) / Math.max(1, files.runs))}% of those who run`);
  for (const [why, [n, long, at]] of Object.entries(files.at).sort((x, y) => y[1][0] * y[1][1] - x[1][0] * x[1][1]).slice(0, 8)) console.log(`  FILE ${n / 2}s up to ${long} men ${why} (${at})`);
  const c = game.s.counters;
  console.log(`  SIDE ${['shot', 'thrown', 'heeded', 'round'].map((k) => `${k} ${c[`second/${k}`] ?? 0}`).join(' ')} | bolts ahead ${c['sim/ahead'] ?? 0} heeded ${c['sim/heeded'] ?? 0} aside ${c['sim/aside'] ?? 0} | feed ${c['feed/sent'] ?? 0} pairs ${c['feed/pairs'] ?? 0}`);
  console.log('  KIND ' + Object.entries(kinds).sort((x, y) => y[1][0] - x[1][0]).map(([u, [n, k, who]]) => `${u} ${(n / 2) | 0}s ${k}x ${who.size}`).join(', '));
  for (const [id, a] of Object.entries(byAct)) console.log(`  ACT ${id} ${a.s | 0}s hurt ${a.hurt | 0} seen ${a.seen} strike ${a.strike} waves ${a.waves | 0}s`);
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
  else await downs(args[0], { seed: +option('seed', '1'), crew: +option('crew', '1'), minutes: +option('minutes', '5'), level: option('level', 'regular') as 'regular', act: option('act', ''), blows: +option('blows', '0') });
}
