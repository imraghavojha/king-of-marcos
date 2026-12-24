// Eight players with one habit each, their opposites, and one who changes his ways: section 8 of docs/DIRECTOR.md.
// The hands are those of choice-bot.ts. What differs is where somebody stands, what he shoots with, and at whom.
//   node --experimental-strip-types --no-warnings tests/sim/answers-bots.ts [habits=all] [seeds=16] [seconds=120] [first seed=1]
import { Button as B, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import { WEAPON_STATS } from '../../src/shared/weapons.ts';
import { unit as U } from '../../src/sim/state.ts';
import { ANSWERS, HABITS, army, explode, inside, taste, town, type Difficulty, type Game } from './choice-world.ts';
import { player, type Taste } from './choice-bot.ts';

export type Habit = (typeof HABITS)[number];
type Mind = { bot: (events: readonly SimEvent[]) => void; /** Ways through the town that he has finished. */ laps?: () => number };
const range = (g: Game, i: number, k = 0) => Math.hypot(g.s.army.view.x[i] - g.s.players[k].position[0], g.s.army.view.z[i] - g.s.players[k].position[2]);
const put = (g: Game, [x, y, z]: Vec3) => {
  g.s.players[0].position = [x, y, z];
  g.s.players[0].velocity = [0, 0, 0];
};
const go = (g: Game, x: number, z: number, yaw: number) => {
  const f = g.s.kit[0].frame,
    l = Math.max(0.01, Math.hypot(x, z));
  f.moveX = (Math.cos(yaw) * x - Math.sin(yaw) * z) / l;
  f.moveY = (-Math.sin(yaw) * x - Math.cos(yaw) * z) / l;
};
/** To and fro between two points, while the hands do their work. */
function pace(g: Game, a: Vec3, b: Vec3) {
  let to = b;
  return () => {
    const p = g.s.players[0].position;
    if (Math.hypot(p[0] - to[0], p[2] - to[2]) < 0.8) to = to === a ? b : a;
    go(g, to[0] - p[0], to[2] - p[2], g.s.kit[0].frame.yaw);
  };
}
/** How many of those around him have their faces turned to this man and not to the player. */
function looked(g: Game, i: number) {
  const v = g.s.army.view;
  let n = 0;
  for (let j = 0; j < v.count; j++) {
    const dx = v.x[j] - v.x[i],
      dz = v.z[j] - v.z[i],
      d = Math.hypot(dx, dz);
    if (j === i || !(g.s.army.hp[j] > 0) || v.pose[j] || d > 9 || d < 0.5) continue;
    if (Math.cos(v.yaw[j] - Math.atan2(dx, dz)) > 0.985 && Math.cos(v.yaw[j] - Math.atan2(v.x[j] - g.s.players[0].position[0], v.z[j] - g.s.players[0].position[2])) < 0.96) n++;
  }
  return n;
}
/** A real grenade every six seconds, at whoever has most men beside him. */
function grenades(g: Game, hands: Mind['bot']): Mind['bot'] {
  const v = g.s.army.view,
    { hp } = g.s.army;
  return (events) => {
    hands(events);
    if (g.s.time % 180) return;
    let best = -1,
      most = 0;
    const p = g.s.players[0].position;
    for (let i = 0; i < v.count; i++) {
      const d = range(g, i);
      if (!(hp[i] > 0) || v.pose[i] || d < 7 || d > 30 || g.world.covered(p[0], p[1] + 1.6, p[2], v.x[i], v.y[i] + 1.4, v.z[i])) continue;
      let n = 0;
      for (let j = 0; j < v.count; j++) if (hp[j] > 0 && Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) < 4) n++;
      if (n > most) [best, most] = [i, n];
    }
    if (best >= 0) inside(g, () => explode(g, [v.x[best], v.y[best] + 0.3, v.z[best]], GRENADE.radius, 'grenade' as never, GRENADE.damage));
  };
}
const GRENADE = { radius: 5, damage: WEAPON_STATS.grenade.damage };
const ROOF: [Vec3, Vec3] = [[-25, 3.25, 24.5], [-34, 3.25, 24.5]],
  STREET: Vec3 = [-15, 0.05, 15],
  ROOM: [Vec3, Vec3] = [[-33, 0.15, 29], [-27, 0.15, 33]],
  END: [Vec3, Vec3] = [[-17.5, 0.05, 46], [-12.5, 0.05, 46]];

/** On foot down the long street, again and again. `round` takes the next street when somebody stands in this one. */
function runner(g: Game, round: boolean): Mind {
  let laps = 0,
    lane = -15;
  const p = g.s.players[0],
    v = g.s.army.view;
  put(g, [-15, 0.05, 44]);
  return {
    laps: () => laps,
    bot() {
      const f = g.s.kit[0].frame,
        [x, , z] = p.position;
      if (z < -43) {
        laps++;
        lane = -15;
        put(g, [-15, 0.05, 44]);
        return;
      }
      if (round && lane === -15 && Math.abs(z - 15) < 2.5)
        // At the crossing he looks: is somebody standing in the street ahead?
        for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0 && Math.abs(v.x[i] - x) < 7 && v.z[i] < z - 3 && v.z[i] > z - 45) lane = 15;
      // He runs around whoever stands right before him.
      let dx = lane - x,
        dz = Math.abs(dx) > 4 ? 0 : -8;
      for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0 && v.z[i] < z && v.z[i] > z - 6 && Math.abs(v.x[i] - x) < 2) dx += v.x[i] > x ? -4 : 4;
      f.yaw = Math.atan2(-dx, -dz || 0.001);
      f.moveY = 1;
      f.moveX = 0;
      f.buttons = B.sprint;
    },
  };
}
/** The same street in a truck. */
function driver(g: Game): Mind {
  let laps = 0;
  const p = g.s.players[0];
  put(g, [-15, 0.05, 44]);
  g.runtime.act({ vehicle: 'pickup', at: [-15, 0, 41] });
  const truck = g.s.vehicles.at(-1)!;
  return {
    laps: () => laps,
    bot() {
      const f = g.s.kit[0].frame;
      f.buttons = p.vehicle === null && g.s.time % 10 === 0 ? B.use : 0;
      // A truck that has given up costs him ten seconds, as if he had gone down.
      truck.health = Math.max(truck.health, 1);
      if (p.vehicle === null) {
        if (Math.hypot(p.position[0] - truck.position[0], p.position[2] - truck.position[2]) > 3) put(g, [truck.position[0] + 1.8, 0.05, truck.position[2]]);
        return;
      }
      if (truck.position[2] < -40) {
        laps++;
        truck.position = [-15, truck.position[1], 41];
        truck.yaw = 0;
        truck.velocity = [0, 0, 0];
        truck.speed = 0;
        truck.health = 1e4;
      }
      f.yaw = 0;
      f.moveY = 1;
      f.moveX = Math.max(-1, Math.min(1, (-15 - truck.position[0]) * 0.15 + truck.yaw * 1.5));
    },
  };
}
const shooter = (g: Game, head: 'careful' | 'careless', more: Taste = {}) => player(g, 0, head, more);
/** The habit itself. */
export function habitual(g: Game, id: Habit): Mind {
  const from = (at: [Vec3, Vec3], more?: Taste): Mind => {
    put(g, at[0]);
    const hands = shooter(g, 'careless', more),
      legs = pace(g, ...at);
    return { bot: (e) => (hands(e), legs()) };
  };
  if (id === 'roof') return from(ROOF);
  if (id === 'indoors') return from(ROOM);
  // The far ones first. Whoever has come close he shoots all the same.
  if (id === 'far') return from(END, { reach: 90, rather: (i) => (range(g, i) > 32 ? 40 : 0) - planks(g, i) });
  if (id === 'run') return runner(g, false);
  if (id === 'wheels') return driver(g);
  put(g, STREET);
  if (id === 'blast') return { bot: grenades(g, shooter(g, 'careful', { peace: true })) };
  if (id === 'officer') return { bot: shooter(g, 'careful', { rather: (i) => (g.s.army.view.unit[i] === U.sergeant ? 30 : 0) }) };
  return { bot: shooter(g, 'careless') };
}
/** Nobody shoots at a wall if he can shoot at a man. */
const planks = (g: Game, i: number) => (g.s.army.view.engine[i] ? 200 : 0);
/** Around the planks, until he stands beside whoever walks behind them. */
function around(g: Game): Mind {
  const hands = shooter(g, 'careful', { rather: (i) => -planks(g, i) }),
    v = g.s.army.view;
  return {
    bot(e) {
      hands(e);
      const p = g.s.players[0].position,
        f = g.s.kit[0].frame;
      for (let i = 0; i < v.count; i++) {
        const d = range(g, i);
        if (v.engine[i] !== 5 || !(g.s.army.hp[i] > 0) || d > 32 || d < 5) continue;
        // Its face looks along its yaw. Beside it and a little behind.
        const [fx, fz] = [-Math.sin(v.yaw[i]), -Math.cos(v.yaw[i])],
          side = (p[0] - v.x[i]) * fz - (p[2] - v.z[i]) * fx > 0 ? 1 : -1,
          [x, z] = [v.x[i] + fz * side * 11 - fx * 4 - p[0], v.z[i] - fx * side * 11 - fz * 4 - p[2]],
          l = Math.hypot(x, z);
        if (l < 2 || g.world.blocked(p[0] + (x / l) * 2, p[1] + 0.1, p[2] + (z / l) * 2, 0.35, 1.7)) return;
        go(g, x, z, f.yaw);
        return;
      }
    },
  };
}
/** What the friend's line tells him to do instead. */
export function opposite(g: Game, id: Habit): Mind {
  if (id === 'run') return runner(g, true);
  put(g, id === 'far' ? END[0] : STREET);
  if (id === 'far') return { bot: grenades(g, shooter(g, 'careful', { rather: (i) => -planks(g, i) })) };
  // For the officer: the one the others look at.
  if (id === 'officer') {
    // He remembers whom he has seen them look at, two at once.
    const seen = new Set<number>(),
      ids = g.s.army.view.id;
    return {
      bot: shooter(g, 'careful', {
        rather: (i) => {
          if (looked(g, i) > 1) seen.add(ids[i]);
          return seen.has(ids[i]) ? 30 : 0;
        },
      }),
    };
  }
  return { bot: shooter(g, 'careful') };
}
export interface Score {
  /** What this way of playing is good for: men who fall or run for each minute of fighting, or ways through the town for each minute.
   * Not men per minute: that says how many the director sends. Whoever goes down loses ten seconds. */
  worth: number;
  harm: number;
  downs: number;
  /** Groups that carried the answer, of all that came. */
  came: number;
  /** Second at which he saw it for the first time. */
  seen?: number;
}
/**
 * `habit` and `opposite`: the army knows this habit, all the time, whatever he does. `stubborn` and `changer`: it has
 * heard of it, half as strong, as after a mission, and learns by itself from there. Both begin with the habit. One of them listens to his friends: when the answer
 * shows, he does the opposite until they give it up.
 */
export function play(id: Habit, who: 'habit' | 'opposite' | 'stubborn' | 'changer', answers: boolean, seed: number, seconds = 120, difficulty: Difficulty = 'regular'): Score {
  const g = town({
      seed,
      difficulty,
      start: STREET,
      stairs: true,
      habits: who === 'stubborn' || who === 'changer' ? [HABITS.map((h) => (h === id ? 50 : 0))] : [],
      mission: { weapons: ['carbine', 'knife'], ...((id === 'run' || id === 'wheels') && { areas: { town: { center: [0, 0, 0], radius: 72 }, gate: { center: [-15, 0, -46], radius: 3 } } }) },
      act: { pressure: { limit: 12, every: [10, 16], rest: [12, 18], specials: false, mobs: false, ...(process.env.PLANS && { bands: undefined }), answers } as never },
    }),
    p = g.s.players[0];
  let mind = (who === 'opposite' ? opposite : habitual)(g, id),
    seen: number | undefined,
    events: readonly SimEvent[] = [],
    health = 100,
    harm = 0,
    downs = 0,
    came = 0,
    busy = 0;
  const out = new Set<number>();
  const v = g.s.army.view;
  for (let t = 0; t < seconds * 30; t++) {
    if (who === 'habit' || who === 'opposite') taste(g, 0).share = HABITS.map((h) => (h === id ? 1 : 0));
    mind.bot(events);
    ({ events } = g.tick());
    for (const e of events) {
      if (e.type !== 'mission' || !e.phase.startsWith(`answer/${id}/`)) continue;
      const began = e.phase.endsWith('seen');
      if (began) seen ??= t / 30;
      if (who === 'changer') mind = (began ? opposite : habitual)(g, id);
    }
    if (events.some((e) => e.type === 'mission' && /^encounter\/(?!none)/.test(e.phase)) && army(g).row) came++;
    for (const e of events) if (e.type === 'playerHurt') [health, harm] = [health - e.amount, harm + e.amount];
    // Out of the fight: he has fallen or he runs. A wall of planks is not a man.
    for (let i = 0; i < v.count; i++) if (!v.engine[i] && !v.pose[i] && (g.s.army.hp[i] <= 0 || g.s.army.panic[i] > 0)) out.add(v.id[i]);
    for (const e of events) if (e.type === 'soldierDeath') for (let i = 0; i < v.count; i++) if (v.id[i] === e.soldier && !v.engine[i]) out.add(v.id[i]);
    for (let i = 0; i < v.count; i++)
      if (g.s.army.hp[i] > 0 && !v.pose[i] && range(g, i) < 45) {
        busy++;
        break;
      }
    if (health <= 0) [health, downs] = [100, downs + 1];
    health = Math.min(100, health + 1 / 30);
    p.health = 100;
  }
  const laps = mind.laps?.();
  return { worth: ((laps ?? out.size) * 60) / ((laps === undefined ? Math.max(10, busy / 30) : seconds) + downs * 10), harm: (harm * 60) / seconds, downs, came, seen };
}
export const mean = (all: Score[], k: keyof Score = 'worth') => all.reduce((n, r) => n + (r[k] ?? 0), 0) / all.length;
if (process.argv[1]?.endsWith('answers-bots.ts')) {
  const [ids = 'all', seeds = '16', seconds = '120', first = '1'] = process.argv.slice(2);
  if (process.env.LEARN) {
    for (const id of ids.split(',') as Habit[]) {
      const cell = (who: 'stubborn' | 'changer', on = true) => Array.from({ length: +seeds }, (_, i) => play(id, who, on, +first + i, +seconds)),
        [none, stubborn, changer] = [cell('stubborn', false), cell('stubborn'), cell('changer')],
        gap = changer.map((x, i) => x.worth - stubborn[i].worth),
        m = gap.reduce((a, b) => a + b, 0) / gap.length,
        se = Math.sqrt(gap.reduce((a, b) => a + (b - m) ** 2, 0) / (gap.length - 1) / gap.length),
        saw = stubborn.filter((x) => x.seen !== undefined);
      console.log(`${id.padEnd(8)} no answers ${mean(none).toFixed(1)}  stubborn ${mean(stubborn).toFixed(1)}  changer ${mean(changer).toFixed(1)} (+${m.toFixed(1)} ± ${se.toFixed(1)})  harm ${mean(stubborn, 'harm').toFixed(0)} / ${mean(changer, 'harm').toFixed(0)}  answered in ${saw.length} of ${seeds}, first after ${(mean(saw, 'seen') || 0).toFixed(0)} s`);
    }
    process.exit();
  }
  for (const id of ids === 'all' ? ANSWERS.map((a) => a.id) : (ids.split(',') as Habit[])) {
    const cell = (who: 'habit' | 'opposite', on: boolean) => Array.from({ length: +seeds }, (_, i) => play(id, who, on, +first + i, +seconds)),
      show = (who: 'habit' | 'opposite') => {
        const [off, on] = [cell(who, false), cell(who, true)],
          gap = on.map((r, i) => r.worth - off[i].worth),
          m = gap.reduce((a, b) => a + b, 0) / gap.length,
          se = Math.sqrt(gap.reduce((a, b) => a + (b - m) ** 2, 0) / (gap.length - 1) / gap.length),
          base = mean(off);
        return `${who.padEnd(8)} ${base.toFixed(2)} -> ${mean(on).toFixed(2)} (${((m / base) * 100).toFixed(0)} ± ${((se / base) * 100).toFixed(0)} %)  harm ${mean(off, 'harm').toFixed(0)} -> ${mean(on, 'harm').toFixed(0)}  downs ${mean(off, 'downs').toFixed(1)} -> ${mean(on, 'downs').toFixed(1)}  came ${mean(on, 'came').toFixed(1)}`;
      };
    console.log(`${id.padEnd(8)} ${show('habit')}\n         ${show('opposite')}`);
  }
}
