import type { Game } from '../index.ts';
import type { Vec3 } from '../../shared/types.ts';
import type { Band, GroupId } from './types.ts';
import { list, card } from './list.ts';
import { bandOf, banded, bands, begin, dismiss, groupsHear, clearOrders, muster, quarry, say, shake, shatter, state, type Kind } from './core.ts';
import { pose } from '../roles.ts';
import { book } from './control.ts';
import { wall } from './wall.ts';
import { drum } from './drum.ts';
import { riders } from './riders.ts';
import { engineers, worksTick } from './engineers.ts';
import { hookmen } from './hookmen.ts';
import { archers } from './archers.ts';
import { falcon } from './falcon.ts';
import { smoke } from './smoke.ts';

// See README.md.

// A function, because these files import each other in a circle and a table would be read too early.
const kindOf = (id: GroupId): Kind => {
  switch (id) {
    case 'shieldWall': return wall;
    case 'drumOfficer': return drum;
    case 'ridersFoot': return riders;
    case 'engineers': return engineers;
    case 'hookmen': return hookmen;
    case 'archersFoot': return archers;
    case 'falconDogs': return falcon;
    case 'smokeRush': return smoke;
  }
};

/** These men of the army, one after the other from `first`, are one group from now on. */
export function enrol(g: Game, id: GroupId, first: number, count: number) {
  const men: number[] = [];
  for (let i = first; i < first + count; i++) men.push(i);
  return join(g, id, men);
}
function join(g: Game, id: GroupId, men: number[]) {
  const a = g.s.army,
    v = a.view,
    own = bandOf(g),
    kind = kindOf(id);
  men = men.filter((i) => a.hp[i] > 0 && !own[i] && !v.engine[i] && !a.boss[i]);
  if (men.length < 2) return null;
  const s = state(g);
  let x = 0,
    y = 0,
    z = 0;
  for (const i of men) {
    x += v.x[i] / men.length;
    y += v.y[i] / men.length;
    z += v.z[i] / men.length;
  }
  const b: Band = {
    id: (s.bandSerial = (s.bandSerial ?? 0) + 1),
    kind: id,
    name: a.groups[a.group[men[0]]] ?? '',
    state: 'forming',
    since: g.s.time,
    born: g.s.time,
    target: -1,
    x, y, z, yaw: v.yaw[men[0]],
    men,
    ids: men.map((i) => v.id[i]),
    parts: [],
    of: men.length,
    nerve: 100,
    strikes: 0,
    next: 0, n: 0, room: men.length, stuck: 0, wasX: x, wasZ: z, moved: g.s.time, atX: x, atZ: z, mark: 0,
  };
  for (const i of men) own[i] = b.id;
  kind.start(g, b);
  bands(g).push(b);
  return b;
}
/** Men who are there already, by the name of their group. */
export function form(g: Game, id: GroupId, name: string) {
  const a = g.s.army,
    group = a.groups.indexOf(name),
    men: number[] = [];
  if (group < 0) return null;
  for (let i = 0; i < a.view.count; i++) if (a.group[i] === group) men.push(i);
  return join(g, id, men);
}

/** Once a tick, before the army. */
export function groupsTick(g: Game) {
  const all = state(g).bands;
  begin(g);
  clearOrders();
  book(g);
  worksTick(g);
  if (!all?.length) return;
  const s = g.s,
    a = s.army,
    v = a.view;
  for (let n = all.length - 1; n >= 0; n--) {
    const b = all[n],
      kind = kindOf(b.kind);
    if (b.state === 'broken') {
      // Kept for a while, for whoever asks what became of it.
      if (s.time - b.since > 300) all.splice(n, 1);
      continue;
    }
    // On their way they walk as any troop does. The idea begins when they see somebody.
    const posed = b.state === 'forming' ? b.men.filter((i, m) => v.id[i] === b.ids[m] && a.hp[i] > 0 && v.pose[i]) : [];
    if (posed.length) {
      b.since = b.moved = s.time;
      // One of them has seen him. A moment later all of them are up.
      if (posed.length < b.men.length && (s.time + b.id) % 12 === 0) for (const i of posed) pose(g, i, 'join');
      const lead = b.men.find((i, m) => v.id[i] === b.ids[m] && a.hp[i] > 0);
      if (lead !== undefined) [b.x, b.y, b.z, b.yaw] = [v.x[lead], v.y[lead], v.z[lead], v.yaw[lead]];
      if (b.men.every((i, m) => v.id[i] !== b.ids[m] || a.hp[i] <= 0)) all.splice(n, 1);
      continue;
    }
    muster(g, b, (m) => kind.worth?.(g, b, m) ?? 1, !!kind.front);
    // They take heart again, but never more than there are men left to share it.
    const most = (100 * b.men.length) / b.of;
    if (b.nerve > 0 && b.nerve < most && b.state !== 'open') b.nerve = Math.min(most, b.nerve + 0.03);
    if (b.men.length < 2 || b.men.length < 0.45 * b.of) shake(g, b, 200, 'losses');
    const q = b.nerve > 0 ? quarry(g, b) : null;
    if (q) kind.tick(g, b, q);
    if (b.nerve <= 0) shatter(g, b, b.why ?? 'losses', ...(kind.after ?? []));
    if ((b.state as string) === 'broken') for (const i of b.men) dismiss(i);
  }
}

/** How well a place suits a group, for somebody who stands there: 0 not at all, 1 made for it. */
export function fits(g: Game, id: GroupId, at: Vec3, player = 0) {
  const { needs } = card(id),
    w = g.world,
    p = g.s.players[player];
  if (!p) return 0;
  const [x, y, z] = at,
    q = p.position,
    dx = q[0] - x,
    dz = q[2] - z,
    d = Math.hypot(dx, dz);
  if (Math.abs(q[1] - y) > needs.drop) return 0;
  if (g.land) {
    const k = g.land.near(at, 3);
    if (k < 0 || !needs.land.includes(g.land.kind(k))) return 0;
  }
  if (needs.sky && w.sheltered(q[0], q[1] + 1.9, q[2], q[1] + 40)) return 0;
  if (needs.calm && g.s.weather === 'storm') return 0;
  let score = 1;
  if (d < needs.range[0]) score *= d / needs.range[0];
  if (d > needs.range[1] * 2) score *= 0.6;
  // How wide is the ground halfway and at the start?
  const f = Math.max(0.1, d),
    rx = -dz / f,
    rz = dx / f;
  let wide = Infinity;
  for (const t of [0, 0.35, 0.7]) {
    let n = 0;
    for (const side of [-1, 1]) {
      let h = y + (q[1] - y) * t;
      for (let r = side < 0 ? 0 : 0.7; r <= needs.wide[1] / 2; r += 0.7) {
        const X = x + dx * t + rx * r * side,
          Z = z + dz * t + rz * r * side,
          Y = w.groundHeight(X, Z, h + 0.6);
        if (Math.abs(Y - h) > 0.7 || w.blocked(X, Y, Z, 0.25, 1.6) || w.waterHeight(X, Z) > Y + 0.4) break;
        h = Y;
        n += 0.7;
      }
    }
    wide = Math.min(wide, n);
  }
  if (wide < needs.wide[0]) return 0;
  score *= Math.min(1, 0.5 + (0.5 * wide) / needs.wide[1]);
  if (w.covered(x, y + 1.5, z, q[0], q[1] + 1.2, q[2])) score *= 0.75;
  return score;
}
export const running = (g: Game): readonly Band[] => state(g).bands ?? [];
export const groups = { list, card, fits, running, enrol, form };
export { banded, groupsHear, say };
