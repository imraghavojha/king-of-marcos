// node --experimental-strip-types tools/lab/manners.ts 01 [02 ...] [--seeds 3] [--seconds 300]
// How the lab's own player (person.ts) behaves, and how far he gets: one line of JSON for each game. After a change to him, run it on two copies of the
// same game that differ only in person.ts and players.ts (old-new.sh). What moves between the two is what older numbers have to be read with:
//   node --experimental-strip-types tools/lab/manners.ts --compare <file with the lines> [...]
import { readFileSync } from 'node:fs';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import type { SimEvent, Snapshot } from '../../src/shared/types.ts';
import { actOf, isComplete, led } from '../../src/lab/adapter.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from './level.ts';
import { person } from './person.ts';

interface Row { player: 'old' | 'new'; mission: string; seed: number; seconds: number; done: boolean; stillInFight: { longest: number; all: number }; backwards: { longest: number; all: number }; kills: number; wounds: number; downs: number; acts: [string, number][] }
/** The same games played by both, mission by mission and all together. The way is timed to the last place that both of a pair have reached. */
export function compare(rows: Row[]): string {
  const pairs = rows.filter((r) => r.player === 'old').flatMap((a) => { const b = rows.find((r) => r.player === 'new' && r.mission === a.mission && r.seed === a.seed); return b ? [{ old: a, new: b }] : []; });
  const line = (name: string, list: typeof pairs) => {
    const of = (who: 'old' | 'new') => {
      const mine = list.map((p) => p[who]), minutes = mine.reduce((n, r) => n + r.seconds, 0) / 60, sum = (f: (r: Row) => number) => mine.reduce((n, r) => n + f(r), 0);
      const way = list.reduce((n, p) => {
        if (p.old.done && p.new.done) return n + p[who].seconds;
        const both = p.old.acts.filter(([id]) => p.new.acts.some(([other]) => other === id)).at(-1)?.[0];
        return n + (p[who].acts.find(([id]) => id === both)?.[1] ?? 0);
      }, 0);
      return { kills: sum((r) => r.kills) / minutes, health: sum((r) => r.wounds) / minutes, downs: (sum((r) => r.downs) / minutes) * 10, way: way / 60, done: sum((r) => +r.done), still: sum((r) => r.stillInFight.all) / minutes, back: sum((r) => r.backwards.all) / minutes };
    };
    const a = of('old'), b = of('new'), show = (k: keyof typeof a, digits = 1) => `${a[k].toFixed(digits)} > ${b[k].toFixed(digits)}${a[k] ? ` (${b[k] >= a[k] ? '+' : ''}${Math.round((b[k] / a[k] - 1) * 100)}%)` : ''}`;
    return `${name}, ${list.length} pairs: kills a minute ${show('kills')}, health lost a minute ${show('health', 0)}, downs in ten minutes ${show('downs')}, minutes for the same way ${show('way')}, finished ${a.done} > ${b.done}, seconds a minute standing in a fight ${show('still')}, backwards ${show('back')}`;
  };
  const names = [...new Set(pairs.map((p) => p.old.mission))].sort();
  return [...names.map((m) => line(m, pairs.filter((p) => p.old.mission === m))), line('all', pairs)].join('\n');
}
if (process.argv[2] === '--compare') {
  console.log(compare(process.argv.slice(3).flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{"player"')).map((l) => JSON.parse(l) as Row))));
  process.exit(0);
}

const DEATH = ANIMS.indexOf('death'), FLEE = ANIMS.indexOf('flee'), args = process.argv.slice(2), option = (name: string, or: number) => { const i = args.indexOf(`--${name}`); return i < 0 ? or : Number(args[i + 1]); };
const names = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--')), round = (n: number) => +n.toFixed(1);
for (const mission of CAMPAIGN.filter((id) => names.some((n) => id.startsWith(`${n.padStart(2, '0')}-`)))) {
  const level = await levelFor(mission);
  for (let seed = 1; seed <= option('seeds', 3); seed++) {
    const session = new Session({ mission, seed, players: [{ id: 0, character: 'raghav', name: '' }] }, level()), { game } = session, g = game.s, who = person(game, seed);
    let s = { tick: 0, players: g.players, soldiers: g.army.view, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups } as Snapshot, events: SimEvent[] = [], was = [...g.players[0].position], hurt = -999, done = false;
    const acts: [string, number][] = [], run = { fight: 0, any: 0, back: 0 }, most = { fight: 0, any: 0, back: 0 }, sum = { fight: 0, any: 0, back: 0 }, LEAST = { fight: 30, any: 90, back: 15 }, n = { shots: 0, kills: 0, wounds: 0, downs: 0 };
    const count = (k: keyof typeof run, on: boolean) => { if (on) { run[k]++; return; } if (run[k] > LEAST[k]) { sum[k] += run[k]; most[k] = Math.max(most[k], run[k]); } run[k] = 0; };
    while (session.tick < option('seconds', 300) * 30 && !done) {
      const frame = who.play(led(game, s));
      ({ snapshot: s, events } = session.step([frame], who.look));
      const t = session.tick, p = s.players[0], v = s.soldiers, x = p.position[0] - was[0], z = p.position[2] - was[2], speed = Math.hypot(x, z) * 30;
      was = [...p.position];
      for (const e of events) {
        if (e.type === 'brought') who.brought(e.yaw); else if (e.type === 'playerHurt') { hurt = t; n.wounds += e.amount; } else if (e.type === 'shot' && e.shooter === p.id) n.shots++;
        else if (e.type === 'soldierDeath') n.kills++; else if (e.type === 'playerDowned') n.downs++;
      }
      let near = t - hurt < 150;
      for (let j = 0; j < v.count && !near; j++) near = v.anim[j] !== DEATH && v.anim[j] !== FLEE && !v.pose?.[j] && (v.x[j] - was[0]) ** 2 + (v.z[j] - was[2]) ** 2 < 900;
      const free = p.health > 0 && p.vehicle === null && !p.stunt && !p.play && p.use !== 'work', turn = Math.atan2(-x, -z) - who.look[0];
      count('fight', free && near && speed < 0.4 && !p.aiming && !p.reloading); count('any', free && speed < 0.4); count('back', free && speed > 1 && speed < 12 && Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) > 1.75);
      const act = actOf(s);
      if (act && acts.at(-1)?.[0] !== act) acts.push([act, Math.round(t / 30)]);
      done = isComplete(events);
    }
    for (const k of ['fight', 'any', 'back'] as const) count(k, false);
    console.log(JSON.stringify({ mission, seed, seconds: Math.round(session.tick / 30), done, stillInFight: { longest: round(most.fight / 30), all: round(sum.fight / 30) }, stillOver3: { longest: round(most.any / 30), all: round(sum.any / 30) }, backwards: { longest: round(most.back / 30), all: round(sum.back / 30) }, ...n, wounds: Math.round(n.wounds), acts }));
  }
}
