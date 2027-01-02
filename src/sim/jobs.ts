import type { Game } from './index.ts';
import { inHand } from './hand.ts';
import type { PlayerState, Vec3 } from '../shared/types.ts';
import type { Goal, Sentence } from './choice.ts';
import { tellGoal } from './crew.ts';
import { hidden } from './director.ts';
import { along, spot, wake, type Squad } from './population.ts';
import { ignite } from './combat.ts';
import { anim, counter, type State } from './state.ts';
import { fit } from '../shared/stride.ts';
import { onWay, type Walk } from './legs.ts';

// What ordinary men do who were not sent for the players: set fire to a car, carry off a crate, bar a door, free their
// own man. Groups with a plan do it their own way, see groups/. Whatever these do can be seen from across the street,
// takes them some seconds, and one shot ends it.

interface Job extends Walk {
  goal: Goal;
  first: number;
  ids: number[];
  stage: 'go' | 'work' | 'away';
  until: number;
  to: Vec3;
  ticks: number;
  /** Vehicle id. */
  car?: number;
  /** What they carry away. */
  loot?: State['pickups'][number];
}
/** Made the first time somebody asks. Plain data in g.s, so it is saved and restored with everything else. */
export function jobs(g: Game): Job[] {
  const s = g.s as State & { jobs?: Job[] };
  return (s.jobs ??= []);
}
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** The last square under the open sky on the way in to him, and the same at another side of the house. */
function doors(g: Game, p: PlayerState): Vec3[] {
  const { land, s } = g,
    k = s.players.indexOf(p),
    field = g.crowd.far(land, k, s.acts.wide[k] ?? -1),
    out: Vec3[] = [];
  for (let n = 0; n < Math.min(field.count, 1800); n += 3) {
    const i = field.seen[n];
    if (field.cost[i] < 5 || land.kind(i) === 'room') continue;
    if (field.cost[i] > 32) break;
    const at = land.point(i);
    if (out.length && flat(at, out[0]) < 9) continue;
    out.push(at);
    if (out.length > 1) break;
  }
  return out;
}
/** A crate that somebody could carry off, neither at his feet nor out of sight. */
export function crate(g: Game, p: PlayerState): Vec3 | undefined {
  return g.s.pickups.find((o) => {
    const d = Math.min(...g.s.players.map((q) => (q.health > 0 ? flat(o.position, q.position) : Infinity)));
    return (o.reward === 'ammo' || o.reward === 'heal') && d > 7 && flat(o.position, p.position) < 45 && g.land.near(o.position, 2) >= 0;
  })?.position;
}
/** What is being done already, or has been done often enough: nobody burns every car, and a man is freed only once. */
export const enough = (g: Game, goal: Goal) => jobs(g).some((j) => j.goal === goal) || (g.s.counters[`goal/${goal}/done`] ?? 0) >= (goal === 'free' ? 1 : goal === 'burn' ? 3 : Infinity);
/** A car nobody sits in, with its place: the one an author has named, or any that stands about. */
export function torchable(g: Game, p: PlayerState, tagged: boolean) {
  return g.s.vehicles
    .filter((c) => c.health > 0 && !c.occupants.length && c.kind !== 'horse' && c.kind !== 'glassBoat' && (c.tag || !tagged) && flat(c.position, p.position) < 45 && g.land.near(c.position, 4) >= 0)
    .sort((a, b) => flat(a.position, p.position) - flat(b.position, p.position))[0];
}
/** Straight after muster(), for a group without a plan. If there is no way there they are soldiers like the others. */
export function begin(g: Game, q: Squad, { goal, about, target }: Sentence) {
  const s = g.s,
    v = s.army.view,
    p = s.players.find((o) => o.id === target);
  let to: Vec3 | undefined,
    job: Partial<Job> = {};
  if (goal === 'burn' && about) {
    const car = s.vehicles.find((o) => ('car' in about ? o.tag === about.car : 'at' in about && flat(o.position, about.at) < 3));
    if (car && !car.occupants.length) [to, job] = [car.position, { car: car.id, ticks: 150 }];
  } else if (goal === 'steal' && about && 'at' in about) [to, job] = [about.at, { ticks: 45 }];
  else if (goal === 'free' && about) [to, job] = ['at' in about ? about.at : 'person' in about ? s.people.find((h) => h.id === about.person)?.position : undefined, { ticks: 180 }];
  else if (goal === 'door' && p) [to, job] = [about && 'at' in about ? about.at : doors(g, p)[0], { ticks: 660 }];
  const way = to && route(g, [v.x[q.first], v.y[q.first], v.z[q.first]], to);
  if (!to || !way) return;
  q.going = undefined;
  q.calm = true;
  s.army.calm.fill(1, q.first, q.first + q.count);
  jobs(g).push({ ticks: 60, ...job, goal, to: [...to], first: q.first, ids: Array.from(v.id.subarray(q.first, q.first + q.count)), way, done: 0, stage: 'go', until: s.time + 1500 });
}
const mine = (g: Game, first: number, id: number) => g.s.army.view.id[first] === id;
const RUN = 3.6;
function route(g: Game, from: Vec3, to: Vec3) {
  const start = g.land.near(from, 3),
    goal = g.land.near(to, 5);
  if (start < 0 || goal < 0) return;
  g.land.spread(start, 420, goal);
  const way = g.land.route(goal);
  return way && way.length >= 6 ? way : undefined;
}
/** goal/<goal>/work, done, stopped or gone. Missions can also ask ctx.counters for them. */
function say(g: Game, job: Job, what: string) {
  counter(g.s, `goal/${job.goal}/${what}`);
  g.events.push({ type: 'mission', id: g.mission.id, phase: `goal/${job.goal}/${what}`, at: [...job.to] });
}
/** They run to what they want, do it in plain sight, and go. Any wound ends it: then all of them turn round. */
export function jobTick(g: Game) {
  const s = g.s,
    list = jobs(g),
    a = s.army,
    v = a.view;
  for (let n = list.length - 1; n >= 0; n--) {
    const job = list[n],
      q = s.acts.squads.find((o) => o.first === job.first && mine(g, o.first, job.ids[0])),
      men = job.ids.map((_, k) => job.first + k).filter((i, k) => mine(g, i, job.ids[k]) && !a.exiting[i] && a.hp[i] > 0);
    // Somebody drove it away under their hands, or was quicker.
    const car = s.vehicles.find((o) => o.id === job.car),
      crates = () => s.pickups.findIndex((o) => Math.hypot(o.position[0] - job.to[0], o.position[2] - job.to[2]) < 1.5),
      lost = job.goal === 'burn' ? !car || Math.hypot(car.position[0] - job.to[0], car.position[2] - job.to[2]) > 4 : job.goal === 'steal' && job.stage !== 'away' && crates() < 0;
    const stop = () => {
      // What he had under his arm lies where he fell.
      if (job.loot) {
        const i = men[0] ?? job.first;
        s.pickups.push({ ...job.loot, position: [v.x[i], v.y[i], v.z[i]] });
      }
      if (q && !q.awake && men.length) wake(g, q);
      say(g, job, 'stopped');
      list.splice(n, 1);
    };
    if (!q || q.awake || lost || !men.length || men.some((i) => !v.pose[i])) {
      stop();
      continue;
    }
    q.pause = s.time + 30;
    if (job.stage === 'work') {
      for (const i of men) {
        v.anim[i] = job.goal === 'door' ? anim.brace : anim.operate;
        v.phase[i] = (v.phase[i] + 0.03) % 1;
        v.yaw[i] = Math.atan2(v.x[i] - job.to[0], v.z[i] - job.to[2]) + (job.goal === 'door' ? Math.PI * 0.5 * (i & 1 ? 1 : -1) : 0);
      }
      const close = s.players.some((p) => p.health > 0 && Math.hypot(p.position[0] - job.to[0], p.position[2] - job.to[2]) < 3);
      if (job.goal === 'door' ? !close && s.time < job.until : s.time < job.until) continue;
      say(g, job, 'done');
      if (job.goal === 'burn' && car) {
        // It burns where they put the torch. It still drives, and it is not worth staying in.
        ignite(g, [v.x[men[0]], v.y[men[0]], v.z[men[0]]], 1.7);
        car.health = Math.max(1, car.health * 0.6);
      }
      if (job.goal === 'steal') {
        [job.loot] = s.pickups.splice(crates(), 1);
        const back: number[] = [];
        for (let k = job.way.length - 3; k >= 0; k -= 3) back.push(job.way[k], job.way[k + 1], job.way[k + 2]);
        Object.assign(job, { way: back, done: 0, ...(job.v !== undefined && { at: 0, v: 0 }), stage: 'away', until: s.time + 1500 });
        continue;
      }
      wake(g, q);
      list.splice(n, 1);
      continue;
    }
    const at = onWay(job, RUN, undefined, { x: v.x[men[0]], z: v.z[men[0]] }),
      there = at === null || !along(job.way, at) || s.time > job.until,
      gone = at ?? job.done;
    // A horse is longer than a man.
    const blocked = men.some((i, rank) => {
      if (inHand(g, i)) return;
      if (!along(job.way, Math.max(0, gone - rank * (v.flags[i] & 8 ? 3.2 : 1.25)))) return;
      const dx = spot[0] - v.x[i],
        dz = spot[2] - v.z[i],
        d = Math.hypot(dx, dz);
      if (d < 0.02) return;
      const step = Math.min(1, (fit(RUN) / 30 * 1.4) / d);
      // The route can be on the other side of a stairwell. Find the
      // next tread from his own feet, and abandon the job at a broken span.
      const x = v.x[i] + dx * step, z = v.z[i] + dz * step;
      const y = g.world.groundHeight(x, z, v.y[i] + 0.6);
      if (Math.abs(y - v.y[i]) > 0.6 || Math.abs(y - spot[1]) > 1.2) return true;
      v.x[i] = x;
      v.z[i] = z;
      v.y[i] = y;
      v.yaw[i] = Math.atan2(-dx, -dz);
      v.anim[i] = job.stage === 'away' ? anim.carry : anim.run;
      v.phase[i] = (v.phase[i] + 0.043) % 1;
    });
    if (blocked) { stop(); continue; }
    if (job.stage === 'away') {
      // Out of sight they are gone, and so is what they took.
      if ((there || s.time % 15 === 0) && men.every((i) => hidden(g, v.x[i], v.y[i], v.z[i]) && (there || s.players.every((p) => Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) > 22)))) {
        for (const i of men) g.runtime.retire(v.id[i]);
        say(g, job, 'gone');
        list.splice(n, 1);
      } else if (there) {
        s.pickups.push({ ...job.loot!, position: [v.x[men[0]], v.y[men[0]], v.z[men[0]]] });
        delete job.loot;
        // Still in sight at the end of their way: they put it down and fight.
        say(g, job, 'stopped');
        wake(g, q);
        list.splice(n, 1);
      }
      continue;
    }
    if (!there) continue;
    job.stage = 'work';
    job.until = s.time + job.ticks;
    say(g, job, 'work');
    tellGoal(g, job.goal);
    // Everybody hears a torch being lit, or somebody pulling at a lock.
    if (job.goal === 'burn') g.events.push({ type: 'mission', id: g.mission.id, phase: 'special/fuse', at: [...job.to] });
  }
}
