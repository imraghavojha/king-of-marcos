import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { before, scatter } from './crowd.ts';
import { ANSWER, DOCK, FLIGHT, JUDGE, NORTH_DOOR } from './places.ts';
import { answers, lines, list } from './lines.ts';

// The trial. It has no clock: the reader goes through his list until somebody stops him, and then through it again.
// It runs in every act before the last, because one can come from every side. All memory is in the saved counters.
type C = MissionContext;
/** Seconds from one name to the next. */
const TURN = 17;
export const AWNING = 1, SHOT_JUDGE = 2, SHOT = 3, WALKED = 4, BEHIND = 5, OPENED = 6, BIT = 7;
export const stopped = (c: C) => c.counters.how !== undefined;
/** People are still only standing about, whoever comes. See market.ts. */
const early = (c: C) => c.id === 'market';
/** Somebody has been set down somewhere else: their own machine closes its eyes over the jump, and they look at what matters there. */
export function brought(c: C, p: PlayerState, to?: Vec3) {
  const g = host(c);
  if (to) p.yaw = g.s.kit[g.s.players.indexOf(p)].frame.yaw = Math.atan2(p.position[0] - to[0], p.position[2] - to[2]);
  g.events.push({ type: 'brought', player: p.id, yaw: p.yaw });
}
export const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
export const slots = (c: C, name: string) => {
  const a = host(c).s.army, k = a.groups.indexOf(name), out: number[] = [];
  if (k > 0) for (let i = 0; i < a.view.count; i++) if (a.group[i] === k) out.push(i);
  return out;
};
export const say = (c: C, key: string, line: Action) => { if (mark(c, 'said/' + key)) c.act(line); };

/** Moves somebody along a way that is known to be clear, a little further each tick. True at its end. Whoever is held up is waited for, and after a second and a half
 *  he looks for a way of his own to the next point of it: the line used to go on without him, up the stairs, and he ran after it under the floor. */
export function go(c: C, id: string, key: string, way: readonly Vec3[], pace: number): boolean {
  const h = c.person(id), g = host(c), { counters } = c;
  if (!h) return false;
  // From where he stands, not from where his way begins: that would be a jump.
  if (counters[key] === undefined) [counters[key + '/x'], counters[key + '/y'], counters[key + '/z']] = h.position;
  way = [[counters[key + '/x'] ?? way[0][0], counters[key + '/y'] ?? way[0][1], counters[key + '/z'] ?? way[0][2]], ...way];
  const long = way.slice(1).map((p, i) => Math.max(0.01, flat(way[i], p)));
  const after = (d: number): { at: Vec3; next: number } => {
    for (let i = 1; i < way.length; i++) {
      if (d > long[i - 1]) { d -= long[i - 1]; continue; }
      const t = d / long[i - 1], a = way[i - 1], b = way[i], x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, y = a[1] + (b[1] - a[1]) * t, floor = g.world.groundHeight(x, z, y + 0.7);
      return { at: [x, Math.abs(floor - y) < 1.2 ? floor : y, z], next: i };
    }
    return { at: [...way[way.length - 1]], next: way.length };
  };
  let d = counters[key] ?? 0;
  const apart = (p: Vec3, m: number) => flat(h.position, p) > m || Math.abs(h.position[1] - p[1]) > 1.2, now = after(d), held = apart(now.at, 0.7) ? (counters[key + '/held'] ?? 0) + 1 : 0;
  counters[key + '/held'] = held;
  if (held > 45) {
    const next = way[Math.min(now.next, way.length - 1)];
    if (apart(next, 0.9)) { if ((held - 46) % 150 === 0) c.act({ person: id, to: next, pace: 'run' }); return false; }
    counters[key + '/held'] = 0;
    d = long.slice(0, now.next).reduce((a, b) => a + b, 0);
  } else if (!held) d += pace / 30;
  // From here on this moves him alone. The way round that he was sent on is over: left standing, it fetched him back down to where it ended.
  delete g.s.errands[id];
  counters[key] = d;
  h.mode = 'wait';
  const then = after(d);
  h.position = then.at;
  return then.next === way.length;
}

/** Inside, between the door and the dome. */
const HALL: Vec3 = [-181.1, -25.34, 713.4];
/** The list goes on. One is led out, answers, and is led back. */
function read(c: C) {
  const { counters } = c;
  if (counters.name === undefined) [counters.name, counters.nameAt] = [0, c.tick + 75];
  const n = counters.name, t = (c.tick - counters.nameAt) / 30, tick = Math.round(t * 30);
  if (tick === 0) {
    c.act({ speaker: 'reader', line: list[n % list.length] });
    c.act({ signal: 'trial/name' });
  }
  before(c, counters.nameAt);
  if (n === 0) {
    // She has been standing there the whole time.
    if (tick === 105) c.act(lines.asked);
    // The next one comes out of the hall to the door meanwhile. Nobody begins to exist on a doorstep.
    if (tick === 300 && !c.person('called')) { c.act({ person: 'called', kind: 'prisoner', at: HALL }); c.act({ person: 'called', to: NORTH_DOOR, pace: 'walk' }); }
    if (tick === 180) c.act(lines.invoice);
  } else {
    if (tick === 30) {
      if (!c.person('called')) c.act({ person: 'called', kind: 'prisoner', at: NORTH_DOOR });
      c.act({ person: 'called', to: ANSWER, pace: 'walk' });
    }
    if (tick === 285) c.act(answers[(n - 1) % answers.length]);
    if (tick === 345) {
      c.act(lines.next);
      c.act({ person: 'called', to: NORTH_DOOR, pace: 'walk' });
    }
  }
  if (tick === 240) c.act({ signal: 'crowd/cough' });
  if (t >= TURN) [counters.name, counters.nameAt] = [n + 1, c.tick + 1];
}

/** Everybody the four guards would have to answer for. */
function guards(c: C, at: ArrayLike<number>, run: boolean) {
  const g = host(c), a = g.s.army, v = a.view;
  for (const i of slots(c, 'guards')) {
    if (a.hp[i] <= 0 || !v.pose[i]) continue;
    const dx = at[0] - v.x[i], dz = at[2] - v.z[i], d = Math.hypot(dx, dz);
    v.yaw[i] = Math.atan2(-dx, -dz);
    if (!run || d < 1.4) { v.anim[i] = anim.brace; continue; }
    const x = v.x[i] + (dx / d) * 0.1, z = v.z[i] + (dz / d) * 0.1, y = g.world.groundHeight(x, z, v.y[i] + 0.4);
    if (g.world.blocked(x, y, z, 0.28, 1.6)) continue;
    [v.x[i], v.y[i], v.z[i]] = [x, y, z];
    v.anim[i] = anim.run;
    v.phase[i] = (v.phase[i] + 0.05) % 1;
  }
}

/** Ends it. `how` is one of the ways above, `from` is where the fright starts. */
export function stop(c: C, how: number, from: ArrayLike<number>) {
  if (stopped(c)) return;
  c.counters.how = how;
  mark(c, 'stopped');
  c.act({ signal: 'trial/ends' });
  c.act({ signal: 'trial/' + ['', 'awning', 'judge', 'shot', 'walked', 'behind', 'opened', 'bit'][how] });
  c.act({ setProp: 'awning', active: false });
  c.act({ weaponsLowered: false });
  scatter(c, from);
  // Whatever happens to those who did it, it stays done.
  c.act({ checkpoint: true });
}
/** Whoever has done it by standing there has a moment. Nobody up there has thought of this. */
export const close = (c: C) => c.counters.how === WALKED || c.counters.how === BEHIND || c.counters.how === BIT;
/** What happens on the stage in the ten seconds after. */
function after(c: C) {
  const { how } = c.counters, t = since(c, 'stopped');
  // She does not wait for anybody. In the last act she comes back.
  if (c.counters['hers/runs'] !== undefined && c.id !== 'names' && c.counters['hers/there'] === undefined && go(c, 'okafor', 'hers/way', FLIGHT.slice(1), 4.6)) mark(c, 'hers/there');
  if (t > 12) return;
  const taken = c.counters['hear/taken'] !== undefined, runs = how === BIT ? 0.2 : how === SHOT ? (taken ? 1 : 4.2) : how === AWNING ? 0.5 : how === OPENED ? 3 : 1.4;
  const free = c.counters['hers/runs'] !== undefined;
  if (how === AWNING) {
    if (mark(c, 'canvas')) {
      // Canvas and a foot of snow. It buries, it does not kill.
      const g = host(c);
      for (const i of slots(c, 'guards')) if (g.s.army.hp[i] > 0) { pose(g, i, 'patrol'); g.s.army.view.anim[i] = anim.kneel; }
      c.act({ signal: 'awning/fall' });
      c.act({ heroSets: { courthouse: { awning: false } } });
    }
    if (t > 1.6) say(c, 'canvas', lines.canvas);
  }
  if (how === SHOT_JUDGE && t > 1.1) say(c, 'judge', c.players.some((p) => p.position[1] > -20) ? lines.roof : lines.there);
  if (how === SHOT) {
    if (t > 0.8 && !taken) say(c, 'inside', lines.inside);
    if (!free && t > 0.9) {
      // They drag her towards the door, and get as far as the end of the stage.
      const h = c.person('okafor');
      if (h && t < runs - 0.4) {
        const d = Math.max(0.1, flat(NORTH_DOOR, h.position)), g = host(c), x = h.position[0] + ((NORTH_DOOR[0] - h.position[0]) / d) * 0.05, z = h.position[2] + ((NORTH_DOOR[2] - h.position[2]) / d) * 0.05;
        h.position = [x, g.world.groundHeight(x, z, h.position[1] + 0.5), z];
      }
      guards(c, h?.position ?? DOCK, true);
    }
    if (t > runs - 0.3) say(c, 'bit', lines.bit);
  }
  if (how === BIT) say(c, 'bit', lines.bit);
  if (how === WALKED && t > 1.3) say(c, 'who', lines.who);
  if (how === BEHIND && t > 0.4) say(c, 'you', lines.you);
  if (t >= runs && mark(c, 'hers/runs')) {
    c.act({ signal: 'okafor/runs' });
    c.act({ person: 'called', to: NORTH_DOOR, pace: 'run' });
  }
  // From here on they are four men with halberds and a bad evening.
  if (t > runs + (how === AWNING || close(c) ? 3.6 : 1) && mark(c, 'guards/up')) c.act({ group: 'guards', pose: how === OPENED ? 'guard' : 'join' });
}

/** Watches for the five ways. */
function listen(c: C) {
  const g = host(c), judge = g.s.army.boss.findIndex((b, i) => b > 0 && g.s.army.hp[i] > 0), standing = c.players.filter((p) => p.health > 0);
  if (c.used('awning')) return stop(c, AWNING, DOCK);
  if (c.counters.opened !== undefined) return stop(c, OPENED, JUDGE);
  const { heard } = c.counters;
  // What it hit is known a moment after it was heard, and that decides.
  if (heard !== undefined && c.tick > heard + 1) return stop(c, SHOT, [c.counters['heard/x'], 0, c.counters['heard/z']]);
  for (const e of g.events) {
    if (e.type === 'soldierHit' && judge >= 0 && e.soldier === g.s.army.view.id[judge]) return stop(c, SHOT_JUDGE, JUDGE);
    if (e.type === 'soldierHit' && flat(e.position, DOCK) < 60) return stop(c, SHOT, e.position);
    if (e.type === 'explosion' && flat(e.position, DOCK) < 110) return stop(c, SHOT, e.position);
  }
  // A knife is quiet. Everything else is the loudest thing this Square has heard all evening.
  if (c.noise > 30) {
    // Three streets away it is only somebody else's trouble.
    for (const e of g.events) if (e.type === 'shot' && flat(e.origin, DOCK) < 95 && mark(c, 'heard')) [c.counters['heard/x'], c.counters['heard/z']] = [e.origin[0], e.origin[2]];
  }
  for (const p of standing) {
    const [x, y, z] = p.position;
    if (Math.abs(y - DOCK[1]) > 3) continue;
    const d = flat(p.position, DOCK), seat = flat(p.position, JUDGE);
    // Behind his chair, and he makes room before he looks.
    if (!early(c) && seat < 3.4 && z > JUDGE[2] - 0.6 && d > 3) {
      if (mark(c, 'chair')) { c.act({ signal: 'judge/chair' }); c.act(lines.sit); }
    } else if (!early(c) && d < 9.5 && d > 4 && z < 700 && g.s.army.view.count) say(c, 'row', lines.row);
    if (d < 3.1 && !early(c)) {
      say(c, 'took', lines.took);
      return stop(c, WALKED, [x, y, z]);
    }
  }
  // He dictates, and wants to hear it. Then it is quiet, and then he looks. Whoever gets up again before that is looked at at once.
  const sits = since(c, 'chair');
  lines.dictates.forEach(([at, line], i) => { if (sits >= at) say(c, 'clerk' + i, line); });
  if (sits > 13.6 || (sits > 2.6 && !standing.some((p) => flat(p.position, JUDGE) < 5))) return stop(c, BEHIND, JUDGE);
}

/**
 * Somebody has a place to do it from, and now it is her turn again. One can end it in any second of this. Nobody has to:
 * at the end of it he has her taken inside, the hoods come off, and if there is still nobody she sees to it herself.
 */
const VERDICT = 47, HOLDS = 7.5;
function hearing(c: C) {
  const { counters } = c;
  // He is busy with his clerk, and she waits.
  if (counters.chair !== undefined) return true;
  if (counters.hear === undefined) {
    // Whoever is being asked finishes first.
    if (c.elapsed < 1.5 || (counters.name && c.tick - counters.nameAt > 30 && c.tick - counters.nameAt < 345)) return false;
    mark(c, 'hear');
    c.act({ person: 'called', to: NORTH_DOOR, pace: 'walk' });
    [counters.name, counters.nameAt] = [list.length, c.tick];
    c.act({ speaker: 'reader', line: list[0] });
    c.act({ signal: 'trial/name' });
  }
  const t = since(c, 'hear');
  before(c, counters.hear);
  lines.hearing.forEach(([at, line], i) => { if (t >= at) say(c, 'hear' + i, line); });
  if (t > 21 && mark(c, 'hear/laugh')) c.act({ signal: 'trial/laugh' });
  if (t < VERDICT) return true;
  if (mark(c, 'hear/taken')) { c.act({ signal: 'trial/taken' }); c.act({ weaponsLowered: false }); }
  if (t > VERDICT + 0.9) { drag(c); say(c, 'now', lines.now); }
  if (t > VERDICT + HOLDS) stop(c, BIT, DOCK);
  return true;
}
/** Towards the door, against somebody who has carried ladders for nineteen years. */
function drag(c: C) {
  const h = c.person('okafor'), g = host(c);
  if (h) {
    const d = Math.max(0.1, flat(NORTH_DOOR, h.position)), x = h.position[0] + ((NORTH_DOOR[0] - h.position[0]) / d) * 0.012, z = h.position[2] + ((NORTH_DOOR[2] - h.position[2]) / d) * 0.012;
    h.position = [x, g.world.groundHeight(x, z, h.position[1] + 0.5), z];
  }
  guards(c, h?.position ?? DOCK, true);
}

export function trial(c: C) {
  if (stopped(c)) return after(c);
  listen(c);
  if (stopped(c)) return after(c);
  if ((c.id === 'shot' && hearing(c)) || c.counters.chair !== undefined) return;
  read(c);
  if ((c.counters.name ?? 0) >= 5 && since(c, 'said/five') < 0 && c.tick - c.counters.nameAt > 75) say(c, 'five', lines.five);
}
