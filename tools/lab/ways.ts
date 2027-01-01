// Who is sent through a shut door, and does the mark lead along a way one can walk? One list for all missions, no picture.
//   KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings tools/lab/ways.ts marks 06 [act ...]
//   tools/heavy.sh node --experimental-strip-types --no-warnings tools/lab/ways.ts people 06 [--seed 2] [--minutes 20] [--crew 1]
//
// marks:  every act begins, and sixteen places in it run at the mark as a player would who does nothing else: the game's own movement, keys forward and sprint, the eyes
//         on the mark, which is asked three times a second as in the game. Nobody jumps, nobody steers round anything. Who gets no nearer for four seconds stands.
//         What stands between him and the mark then is judged in the real world of that moment, not on the map.
// people: a whole game by the bot. Every order to somebody of the story: does the way he is given lead through a door, a wall or the like that stands there at that moment? Whoever is on the move is asked in every step whether his middle is in something solid, and how long his
//         way has waited for him; and once a second what each player on foot is shown.
import { missionFor } from '../../content/missions/campaign.ts';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { CHARACTERS } from '../../src/shared/constants.ts';
import type { PlayerState, Snapshot, Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import type { World } from '../../src/sim/world.ts';
import { stepMovement } from '../../src/shared/movement.ts';
import { Button as B } from '../../src/shared/types.ts';
import { tellWay, wayFrom } from '../../src/sim/way.ts';
import { actOf, isComplete, led, startAt } from '../../src/lab/adapter.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from './level.ts';

const THIN = 0.12, TALL = 1.5, PLACES = 16, /** Ticks he may take, and in which he has to get on by a metre and a half. */ LONGEST = 2700, PATIENCE = 120;
const args = process.argv.slice(2), option = (name: string, or: number) => { const i = args.indexOf('--' + name); return i < 0 ? or : Number(args[i + 1]); };
const words = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--')), [mode, number, ...only] = words;
const id = CAMPAIGN.find((m) => (typeof m === 'string' ? m : m.id).startsWith(number));
const mission = typeof id === 'string' ? id : id!.id;
const say = (p: ArrayLike<number>) => Array.from(p, (v) => v.toFixed(1)).join(' ');

/** What is solid here for a thin body, in a word, or nothing. */
function solid(w: World, x: number, y: number, z: number, r = THIN): string {
  const c = w.course;
  if (c && c.overlap(x, y, z, r, TALL) > 0.03) { const i = c.found, p = c.def.pieces![i]; return `${c.shuts(i) || p.hinge ? 'shut door' : 'piece'} ${p.id}`; }
  if (!w.blocked(x, y, z, r, TALL)) return '';
  if (w.post >= 0) return 'trunk or post';
  if (w.stopped < 0) return w.lot?.overlap(x, y, z, r, TALL) ? 'parked car' : w.boats?.length && !w.blocked(x, y, z, r, TALL, true) ? 'vehicle' : 'low wall of the ground';
  const { panel, b } = w.boxes[w.stopped];
  return `${panel.furnishing ? 'furniture' : panel.kind === 'door' ? 'door of a house' : panel.kind} ${b}/${w.boxes[w.stopped].id}`;
}
/** Straight from one place to the other. What stopped him, or nothing and where his feet are then. */
function walk(w: World, from: Vec3, to: Vec3): { why: string; at: Vec3 } {
  const d = Math.hypot(to[0] - from[0], to[2] - from[2]), n = Math.max(1, Math.ceil(d / 0.1));
  let y = from[1];
  for (let k = 1; k <= n; k++) {
    const x = from[0] + ((to[0] - from[0]) * k) / n, z = from[2] + ((to[2] - from[2]) * k) / n, h = w.groundHeight(x, z, y + 0.6);
    if (h < y - 1.2) return { why: 'edge', at: [x, y, z] };
    y = h;
    const why = solid(w, x, y, z);
    if (why) return { why, at: [x, y, z] };
  }
  return { why: '', at: [to[0], y, to[2]] };
}

interface Tally { n: number; first: string }
const tally = (list: Map<string, Tally>, key: string, where: string) => { const t = list.get(key); if (t) t.n++; else list.set(key, { n: 1, first: where }); };
const print = (head: string, list: Map<string, Tally>, most = 12) => { for (const [k, t] of [...list].sort((a, b) => b[1].n - a[1].n).slice(0, most)) console.log(`${head} ${String(t.n).padStart(5)} × ${k}   first ${t.first}`); };

async function marks() {
  const level = await levelFor(mission), acts = (await missionFor(mission)).acts ?? [], sum = { acts: 0, places: 0, arrive: 0, stand: 0, none: 0, late: 0 };
  for (const act of acts) {
    if (only.length && !only.includes(act.id)) continue;
    const g = new Game({ seed: 3, mission, players: [{ id: 0, name: '', character: 'raghav' }] }, level());
    try { startAt(g, act.id); for (let i = 0; i < 45; i++) { const p = g.s.players[0]; p.health = 100; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); } }
    catch (error) { console.log(mission, act.id, 'does not begin:', String(error).split('\n')[0]); continue; }
    const { land, world: w } = g, target = g.s.objective?.target, k = acts.indexOf(act), real = g.s.players[0];
    if (actOf(g.snapshot?.() ?? g.s as never) !== act.id && g.s.objective?.id !== act.id) { console.log(mission, act.id, 'is over at once'); continue; }
    if (!target) { console.log(mission, act.id, 'has no mark'); continue; }
    sum.acts++;
    // The world stands still here, and in it nobody steps aside: soldiers and people are no part of this question. Cars are.
    w.soldiers = w.people = w.crew = undefined;
    const list = land.of[k], bad = new Map<string, Tally>(), from: Vec3[] = [[...real.position]];
    for (let n = 0; n < PLACES - 1 && list.length; n++) { const i = list[Math.floor(((n + 0.5) / (PLACES - 1)) * list.length)]; if (!land.gone(i) && !solid(w, ...land.point(i))) from.push(land.point(i)); }
    let arrive = 0, none = 0, hit = 0, late = 0;
    for (const start of from) {
      let p = { ...structuredClone(real), position: [...start] as Vec3, velocity: [0, 0, 0] as Vec3, stance: 'stand', vehicle: null } as PlayerState, over = '', way: ReturnType<typeof wayFrom> = null, mark: Vec3 | undefined, was: Vec3 = [...start], t = 0;
      for (const key of ['swimming', 'deck', 'stunt', 'way', 'far', 'floored'] as const) delete (p as Partial<PlayerState>)[key];
      const nearer = () => Math.hypot(p.position[0] - target[0], p.position[2] - target[2]) < 3 && Math.abs(p.position[1] - target[1]) < 3.5;
      sum.places++;
      for (; t < LONGEST && !over; t++) {
        if (t % 10 === 0) {
          way = wayFrom(g, { ...p, ...(mark && { way: mark }) } as PlayerState, target);
          // Large towns are worked out in portions.
          for (let n = 0; !way && n < 60; n++) { tellWay(g); way = wayFrom(g, p, target); }
          mark = way?.at;
          if (way) p.far = way.far; else delete p.far;
        }
        const to = mark ?? target;
        p = stepMovement(p, { seq: t, moveX: 0, moveY: 1, yaw: Math.atan2(p.position[0] - to[0], p.position[2] - to[2]), pitch: 0, buttons: B.sprint, weaponSlot: 0 } as never, w);
        if (nearer()) over = 'there';
        else if (t % PATIENCE === PATIENCE - 1) {
          if (Math.hypot(p.position[0] - was[0], p.position[1] - was[1], p.position[2] - was[2]) < 1.5) {
            over = way ? 'stands' : 'none';
            const d = Math.hypot(to[0] - p.position[0], to[2] - p.position[2]) || 1, next: Vec3 = [p.position[0] + ((to[0] - p.position[0]) / d) * Math.min(d, 1.5), to[1], p.position[2] + ((to[2] - p.position[2]) / d) * Math.min(d, 1.5)], what = walk(w, p.position, next).why || solid(w, p.position[0] + ((to[0] - p.position[0]) / d) * 0.2, p.position[1], p.position[2] + ((to[2] - p.position[2]) / d) * 0.2, 0.32) || 'nothing I know';
            tally(bad, `${way ? 'stands at' : 'no way known, stands at'} ${what}`, `${say(start)} stands ${say(p.position)}, the mark ${say(to)}`);
          }
          was = [...p.position];
        }
      }
      if (over === 'there') arrive++; else if (over === 'stands') hit++; else if (over === 'none') none++; else { late++; tally(bad, 'still on his way after 90 s', `${say(start)} now ${say(p.position)}`); }
    }
    sum.arrive += arrive; sum.stand += hit; sum.none += none; sum.late += late;
    console.log(`${mission} ${act.id.padEnd(10)} mark ${say(target)}: of ${from.length} arrive ${arrive}, stand before something ${hit}, no way known ${none}, still on the way ${late}`);
    print('      ', bad, 5);
  }
  console.log('SUM', mission, JSON.stringify(sum));
}

async function people() {
  const { person } = await import('./person.ts'), crew = option('crew', 1), seed = option('seed', 1), who = CHARACTERS.slice(0, crew).map((character, n) => ({ id: n, character, name: '' }));
  const session = new Session({ mission, seed, players: who, ...(only[0] && { act: only[0] }) }, (await levelFor(mission))()), { game } = session, g = game.s, bots = who.map((_, i) => person(game, seed + i * 31, i));
  const through = new Map<string, Tally>(), waits = new Map<string, Tally>(), shown = new Map<string, Tally>(), last = new Map<string, Vec3>(), sent = new Map<string, Tally>(), orders = new Map<string, string>();
  let sends = 0, s: Snapshot = { tick: 0, players: g.players, soldiers: g.army.view, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups }, asked = 0, done = '', steps = 0;
  while (session.tick < option('minutes', 20) * 1800 && !done) {
    try {
      const to = led(game, s), { snapshot, events } = session.step(bots.map((p) => p.play(to)), ...bots.map((p) => [...p.look] as [number, number]));
      s = snapshot;
      for (const e of events) if (e.type === 'brought') bots[s.players.findIndex((p) => p.id === e.player)]?.brought(e.yaw);
      if (isComplete(events)) done = 'finished';
    } catch (error) { done = String((error as Error)?.stack ?? error).split('\n').slice(0, 2).join(' '); break; }
    const w = game.world, act = g.objective?.id ?? '', at = `${act} tick ${session.tick}`;
    for (const h of g.people) {
      const was = last.get(h.id), moved = was && Math.hypot(h.position[0] - was[0], h.position[2] - was[2]);
      last.set(h.id, [...h.position]);
      const e = g.errands[h.id];
      // Every order once, along the whole way he was given, in the world as it is at that moment. What he may step over or squeeze past is no wall: only doors, walls and what is as good as one.
      const order = e ? e.way.slice(-3).map((v) => v.toFixed(1)).join(' ') : '';
      if (e && orders.get(h.id) !== order) {
        sends++;
        let p: Vec3 = [e.way[0], e.way[1], e.way[2]], why = '';
        for (let k = 3; k < e.way.length && !why; k += 3) { const went = walk(w, p, [e.way[k], e.way[k + 1], e.way[k + 2]]); why = went.why; p = went.at; }
        if (why && Math.hypot(p[0] - h.position[0], p[2] - h.position[2]) > 0.3 && !/vehicle|parked/.test(why)) tally(sent, `${h.id} is sent through ${why}, ${act}`, `${at} ${say(h.position)} to ${order}, at ${say(p)}`);
      }
      orders.set(h.id, order);
      // Carried, seated and played by a scene he goes where others put him.
      if (h.mode === 'carry' || h.mode === 'drag' || !(h.health! > 0 || h.health === undefined)) continue;
      if (moved! > 0.01 && moved! < 0.5) { steps++; const why = solid(w, h.position[0], h.position[1] + 0.05, h.position[2], 0.05); if (why) tally(through, `${h.id} (${e ? 'sent' : h.mode}) in ${why}, ${act}`, `${at} ${say(h.position)}`); }
      if (e?.held && e.held > 30) tally(waits, `${h.id} waits on his way, ${act}`, `${at} ${say(h.position)} to ${say(e.way.slice(-3))}`);
    }
    if (session.tick % 30 === 0 && g.objective?.target) for (const p of g.players) {
      if (p.health <= 0 || p.vehicle !== null || p.stunt || p.swimming) continue;
      asked++;
      const to = p.way ?? g.objective.target, went = walk(w, p.position, to);
      if (went.why && Math.hypot(went.at[0] - to[0], went.at[2] - to[2]) > 1.5) tally(shown, `${p.far === undefined ? 'no way known, behind' : p.way ? 'the next place is behind' : 'the goal itself is behind'} ${went.why}, ${act}`, `${at} ${say(p.position)} to ${say(to)}`);
    }
  }
  const all = (list: Map<string, Tally>) => [...list.values()].reduce((n, t) => n + t.n, 0);
  console.log(`SUM ${mission} seed ${seed} ${crew} player(s), ${(session.tick / 1800).toFixed(1)} min, act ${g.objective?.id}, ${done || 'time is up'}: orders through something solid ${all(sent)} of ${sends}, ticks of people in something solid ${all(through)} of ${steps}, ticks of waiting ${all(waits)}, seconds of a mark behind something ${all(shown)} of ${asked}`);
  print('  sent   ', sent, 20); print('  through', through); print('  waits  ', waits); print('  mark   ', shown);
}
await (mode === 'people' ? people() : marks());
