import type { Game } from '../index.ts';
import type { Vec3 } from '../../shared/types.ts';
import { registerPlan, type Band, type Plan, type Role } from '../bands.ts';
import { spared } from '../control.ts';
import { pose } from '../roles.ts';
import { GROUPS, type Group, type GroupId } from './types.ts';
import { list, card } from './list.ts';
import { away, banded, begin, commanded, dismiss, hear, muster, quarry, shake, shatter, type Kind } from './core.ts';
import { wall } from './wall.ts';
import { drum } from './drum.ts';
import { riders } from './riders.ts';
import { engineers, worksTick } from './engineers.ts';
import { hookmen } from './hookmen.ts';
import { archers } from './archers.ts';
import { falcon } from './falcon.ts';
import { smoke } from './smoke.ts';

// One plan of ../bands.ts for every kind of group. See ../BANDS.md for the frame and README.md for these.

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

// Everybody who fits is taken, whoever he is. What he is there for each file says itself.
const ROLES: Role[] = [{ id: 'man', units: [...new Set(list.flatMap((c) => [1, 2, 3, 4].flatMap((p) => [...c.units(p, 'easy'), ...c.units(p, 'hard')])))] }];

function start(c: Band, id: GroupId): Group {
  const { g } = c,
    a = g.s.army,
    v = a.view,
    men = c.men.filter((i) => !v.engine[i] && !a.boss[i]),
    [x, y, z] = c.centre(men);
  for (const i of c.men) if (!men.includes(i)) a.band[i] = 0;
  const b: Group = {
    id: c.data.id,
    kind: id,
    name: a.groups[a.group[men[0]]] ?? '',
    state: 'forming',
    since: g.s.time,
    born: g.s.time,
    target: -1,
    x, y, z, yaw: v.yaw[men[0]] ?? 0,
    men,
    ids: men.map((i) => v.id[i]),
    parts: [],
    of: men.length,
    nerve: 100,
    strikes: 0,
    next: 0, n: 0, room: men.length, stuck: 0, wasX: x, wasZ: z, moved: g.s.time, atX: x, atZ: z, mark: 0,
    home: [x, y, z],
    post: null,
    astray: 0,
    clumsy: c.data.clumsy,
  };
  kindOf(id).start(g, b);
  return b;
}
function tick(c: Band, b: Group) {
  const { g } = c,
    s = g.s,
    a = s.army,
    v = a.view,
    kind = kindOf(b.kind);
  begin(g);
  for (const i of b.men) dismiss(i);
  if (b.state === 'broken') return;
  // On their way they walk as any troop does. The idea begins when they see somebody.
  const posed = b.state === 'forming' ? b.men.filter((i, m) => v.id[i] === b.ids[m] && a.hp[i] > 0 && v.pose[i]) : [];
  if (posed.length) {
    b.since = b.moved = s.time;
    // Most of them have seen him. A moment later all of them are up.
    if ((s.time + b.id) % 12 === 0) for (const i of posed) pose(g, i, 'join');
    const lead = b.men.find((i, m) => v.id[i] === b.ids[m] && a.hp[i] > 0);
    if (lead !== undefined) [b.x, b.y, b.z, b.yaw] = [v.x[lead], v.y[lead], v.z[lead], v.yaw[lead]];
    return;
  }
  // Anything but going for the player: they go where the thing is, and hold that place against whoever comes near.
  b.post = c.goal === 'kill' || c.goal === 'leave' ? null : c.data.about ? (c.about()?.slice() as Vec3 | undefined) ?? null : b.home;
  if (b.post && Math.hypot(b.post[0] - b.x, b.post[2] - b.z) < 1) {
    b.stuck = 0;
    b.moved = s.time;
  }
  muster(g, b, (m) => kind.worth?.(g, b, m) ?? 1, !!kind.front);
  // They take heart again, but never more than there are men left to share it.
  const most = (100 * b.men.length) / b.of;
  if (b.nerve > 0 && b.nerve < most && b.state !== 'open') b.nerve = Math.min(most, b.nerve + 0.03);
  if (b.men.length < 2 || b.men.length < 0.45 * b.of) shake(g, b, 200, 'losses');
  const q = b.nerve > 0 ? quarry(g, b) : null;
  // Somebody has hold of him, or is about to. They wait, and give him a second afterwards.
  if (q && b.state === 'coming' && spared(g, q.p, b.men[0])) b.next = Math.max(b.next, s.time + 30);
  if (q) kind.tick(g, b, q);
  // In rooms and on stairs a formation falls apart by itself. Ten seconds of that, and they are what they look like.
  if (b.state === 'coming') {
    b.astray = b.men.filter((i) => away(g, i)).length * 2 > b.men.length ? b.astray + 1 : Math.max(0, b.astray - 2);
    if (b.astray > 300) return shatter(g, b, 'ground');
  }
  if (b.nerve <= 0) shatter(g, b, b.why ?? 'losses', ...(kind.after ?? []));
  if ((b.state as string) === 'broken') for (const i of b.men) dismiss(i);
}
/** What hooks/bands.patch adds to a plan. Without it these men are ordinary soldiers, and nothing else changes. */
interface March extends Plan<Group> {
  tick(c: Band, b: Group): void;
  moves(g: Game, i: number): boolean;
}
for (const id of GROUPS) {
  const plan: March = {
    id,
    roles: ROLES,
    begin: (c) => start(c, id),
    think() {},
    tick,
    moves: banded,
    // Whoever is not in the formation finds his way to it, or to the player, as he always does.
    place: () => false,
    strikes: (_c, i) => !commanded(i),
    broken: (_c, b) => b.state === 'broken',
    // shatter() has already done it, each of them in his own way.
    after: 'hold',
  };
  registerPlan(plan);
}

/** The last thing in every tick, whether there is a group or not. */
export function groupsTick(g: Game) {
  worksTick(g);
  if (g.s.bands.length) hear(g);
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
  if (needs.calm && (g.s.weather === 'storm' || g.s.weather === 'rain')) return 0;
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
/** All that have formed and are not broken. */
export const running = (g: Game): readonly Group[] => g.s.bands.filter((o) => o.state && (GROUPS as readonly string[]).includes(o.plan)).map((o) => o.state as Group).filter((b) => b.state !== 'broken');
export const groups = { list, card, fits, running };
