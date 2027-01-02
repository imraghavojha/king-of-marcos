import type { Game } from '../../../src/sim/index.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { hidden } from '../../../src/sim/director.ts';
import type { MissionContext } from '../../../src/sim/mission.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { walk } from '../06-home-court/walkers.ts';
import { inside } from '../../../src/sim/region.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import { areas, barAt, DOME, held, RETURN, SILL, toSnow, waitingLeaf } from './places.ts';
import { flat, say } from './trial.ts';
import { lines } from './lines.ts';
import { gotAway } from './life.ts';
import { early } from './market.ts';
import { key } from './captain.ts';

/** Her room is over this one. */
const HARVERS = 2;
// The court, and who waits behind its wooden door. All memory is in the saved counters.
type C = MissionContext;

/** The waiting room is open: somebody opened the door, or there is no door any more, or somebody stands inside. */
export function door(c: C) {
  if (c.counters.opened !== undefined) return;
  const { world } = host(c);
  // The door itself, the boards at the east door, or the pews. What is over the door is no way in.
  const broken = [[130012, 0], [130010, 0], [130010, 2], [130010, 3], [130010, 4]].some(([b, k]) => { const base = world.panelBase(b); return base !== undefined && world.hp[base + k] <= 0; });
  if (!c.used('waiting') && !broken && !c.players.some((p) => !early(c) && p.health > 0 && p.position[1] > -25.9 && inside(areas.waiting, ...p.position) && p.position[2] > 717.4 && p.position[0] < -165)) return;
  mark(c, 'opened');
  c.act({ setProp: 'waitingShut', active: false });
  c.act({ piece: waitingLeaf.id, do: 'start' });
  c.act({ signal: 'court/door' });
  held.forEach((_, i) => c.act({ person: 'held' + i, mode: 'hide' }));
  c.act({ checkpoint: true });
}
export const opened = (c: C) => c.counters.opened !== undefined;

/** They knock, and stop, and knock again, louder when somebody is near. */
export function knock(c: C) {
  if (opened(c) || c.tick % 30) return;
  const near = c.near(SILL, 24), age = since(c, 'knock');
  if (age >= 0 && age < (near ? 5 : 11)) return;
  c.counters.knock = c.tick;
  c.act({ signal: near ? 'court/knock' : 'court/knocks' });
  if (near && c.near(SILL, 12)) say(c, 'knock', lines.knock);
}

/**
 * He stands still from now on. Not inside somebody else: then he takes one step first. The engine wakes everybody who
 * poses and has a wound, in every tick, so what he has left is all he ever had.
 */
function calm(g: Game, i: number) {
  const a = g.s.army, v = a.view, w = g.world;
  const free = (x: number, y: number, z: number) => { for (let j = 0; j < v.count; j++) if (j !== i && a.hp[j] > 0 && Math.abs(v.x[j] - x) < 0.6 && Math.abs(v.z[j] - z) < 0.6 && Math.abs(v.y[j] - y) < 1.5) return false; return true; };
  if (!free(v.x[i], v.y[i], v.z[i])) {
    for (let k = 0; k < 8; k++) {
      const x = v.x[i] + 0.15 * Math.sin(k * 0.785 + i), z = v.z[i] + 0.15 * Math.cos(k * 0.785 + i), y = w.groundHeight(x, z, v.y[i] + 0.4);
      if (Math.abs(y - v.y[i]) > 0.3 || w.blocked(x, y, z, 0.28, 1.6)) continue;
      const near = (px: number, pz: number) => { let d = 9; for (let j = 0; j < v.count; j++) if (j !== i && a.hp[j] > 0 && Math.abs(v.y[j] - y) < 1.5) d = Math.min(d, Math.hypot(v.x[j] - px, v.z[j] - pz)); return d; };
      if (near(x, z) <= near(v.x[i], v.z[i])) continue;
      [v.x[i], v.y[i], v.z[i]] = [x, y, z];
      break;
    }
    return false;
  }
  pose(g, i, 'patrol');
  a.max[i] = a.hp[i];
  return true;
}

/** Riders come for whoever leaves the ground. A horse does not go into a courthouse: when nobody is out there any more, they ride home,
 *  down the street they came from, and once nobody can see them they are gone. */
const HOME: Vec3[] = [[-268, -24.5, 694], [-103, -27.5, 674]];
export function riders(c: C) {
  const g = host(c), { s } = g, a = s.army, v = a.view, group = a.groups.indexOf('hunt');
  if (group < 1 || Object.keys(s.acts.outside).length) return;
  for (let i = 0; i < v.count; i++) {
    if (a.hp[i] <= 0 || a.group[i] !== group) continue;
    const far = Math.min(...c.players.map((p) => flat(p.position, [v.x[i], 0, v.z[i]])));
    if (v.pose[i] !== 8 || a.calm[i] !== 1) { pose(g, i, 'patrol'); a.calm[i] = 1; a.steady[i] = 4e9; a.fleeX[i] = 0; }
    if (c.tick % 15 === i % 15) {
      if (far > 32 && hidden(g, v.x[i], v.y[i], v.z[i])) { g.runtime.retire(v.id[i]); continue; }
      const to = HOME.reduce((p, q) => (flat(q, [v.x[i], 0, v.z[i]]) < flat(p, [v.x[i], 0, v.z[i]]) ? q : p)), from = g.land.near([v.x[i], v.y[i], v.z[i]], 5), goal = from < 0 ? -1 : g.land.near(to, 8, g.land.part[from]);
      if (goal >= 0) { g.land.spread(from, 400, goal); const way = g.land.route(goal); if (way) [a.fleeX[i], a.fleeZ[i]] = [way[way.length > 3 ? 3 : 0], way[way.length > 3 ? 5 : 2]]; }
      // At the end of the street, and somebody still looks: on into the dark.
      if (flat(to, [v.x[i], 0, v.z[i]]) < 6) a.fleeX[i] = 0;
    }
    if (!a.fleeX[i]) { if (far > 32) g.runtime.retire(v.id[i]); continue; }
    const dx = a.fleeX[i] - v.x[i], dz = a.fleeZ[i] - v.z[i], d = Math.hypot(dx, dz), k = Math.min(1, 0.2 / Math.max(d, 0.01)), X = v.x[i] + dx * k, Z = v.z[i] + dz * k;
    [v.x[i], v.y[i], v.z[i]] = [X, g.world.groundHeight(X, Z, v.y[i] + 0.6), Z];
    v.yaw[i] += Math.max(-0.12, Math.min(0.12, Math.atan2(Math.sin(Math.atan2(-dx, -dz) - v.yaw[i]), Math.cos(Math.atan2(-dx, -dz) - v.yaw[i]))));
    v.anim[i] = anim.mounted;
  }
}
/**
 * Whoever ran after them stops here. It is a court: those who are in already go down on their knees and wait for him to
 * finish, the others stay outside the door. Hurt one, and he gets up.
 */
export function hold(c: C) {
  if (c.id !== 'court' && c.id !== 'star') return;
  const g = host(c), a = g.s.army;
  for (const e of g.events) if (e.type === 'soldierHit' && inside(areas.court, ...e.position) && !a.boss[a.view.id.indexOf(e.soldier)]) c.counters['court/hit'] = c.tick;
  if (since(c, 'court/hit') > 12) delete c.counters['court/hit'];
  if (c.tick % 10) return;
  const v = a.view, up = c.players.filter((p) => p.health > 0);
  if (!up.length || !up.every((p) => inside(areas.court, ...p.position))) return;
  for (let i = 0; i < v.count; i++) {
    if (a.hp[i] <= 0 || a.boss[i] || v.engine[i] || a.stun[i] || a.climb[i] || a.groups[a.group[i]] === 'hunt') continue;
    const within = inside(areas.court, v.x[i], v.y[i], v.z[i]);
    if (!v.pose[i] && !a.wind[i] && (within || flat([v.x[i], 0, v.z[i]], DOME) < 45) && since(c, 'court/hit') === -1 && calm(g, i)) a.steady[i] = c.tick + 90;
    if (v.pose[i] === 8) v.anim[i] = within ? anim.kneel : anim.brace;
  }
}
/** It is over, and everybody who is left knows it. */
export function peace(c: C) {
  if (c.tick % 10) return;
  const g = host(c), a = g.s.army, v = a.view;
  // Nobody goes to look what that noise was, either.
  g.s.lures.length = 0;
  // Whoever is still in her house goes home. Six of them stood still between her and her stairs, and she came to the court half a minute late.
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && v.pose[i] !== 7 && !a.exiting[i] && !a.boss[i] && !a.climb[i] && !a.stun[i] && barAt([v.x[i], v.y[i], v.z[i]]) === HARVERS) g.runtime.retire(v.id[i]);
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && (!v.pose[i] || v.pose[i] === 3) && !a.boss[i] && !v.engine[i] && !a.climb[i] && !a.stun[i] && calm(g, i)) [v.anim[i], a.steady[i], a.calm[i]] = [anim.brace, 4e9, 1];
  g.s.missiles = g.s.missiles.filter((m) => !m.enemy);
}

/** Ten of them walk out through the hall. The others are behind them. */
export function out(c: C) {
  if (!opened(c) || !key(c)) return;
  mark(c, 'court/won');
  const t = Math.min(since(c, 'opened'), since(c, 'mo/done'), since(c, 'court/won'));
  if (t > 1.2) say(c, 'over', lines.over);
  if (t > 2.6) say(c, 'no', lines.no);
  if (t > 1.6) walk(c, 'snow', toSnow, 0.8);
}

/** Seconds from the first name until she reaches for the bulb, until the whole string is lit, and until it is over. */
const BULB = 12.6, STRING = 14.2, OVER = 17;
/** She reads them out herself. People answer. One name gets no answer. */
export function reading(c: C) {
  const h = c.person('okafor');
  if (c.counters.reading === undefined) {
    // She begins when somebody has come out to hear it. If nobody does, or something keeps her, the list is read all the same.
    const table = RETURN[RETURN.length - 1], ready = h && flat(h.position, table) < 1.6 && c.near(table, 13) && !c.inside('court');
    if (c.elapsed < 4 || (!ready && c.elapsed < 45 && c.counters.asks === undefined)) return;
    if (mark(c, 'asks') && ready) c.act(lines.page);
    if (since(c, 'asks') < 2.4) return;
    mark(c, 'reading');
    c.act({ signal: 'film/names' });
    c.act({ signal: 'names/read' });
  }
  const t = since(c, 'reading');
  lines.reading.forEach(([at, line], i) => { if (t >= at) say(c, 'name' + i, line); });
  // One of them would not be here to answer, and somebody in the crew knows it.
  if (t >= 11.6 && gotAway(c)) say(c, 'away', lines.away);
  if (t >= BULB && mark(c, 'names/bulb')) c.act({ signal: 'names/bulb' });
  if (t >= STRING && mark(c, 'string')) c.act({ signal: 'freed/square' });
}
export const read = (c: C) => since(c, 'reading') > OVER;
