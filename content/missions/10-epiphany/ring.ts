import type { MissionContext } from '../../../src/sim/mission.ts';
import type { CourseDef, Key } from '../../../src/shared/course.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { pose } from '../../../src/sim/roles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { DOME } from './places.ts';
import { flat, stopped } from './trial.ts';
import { mode, who } from './captain.ts';

// Forty candles on an iron ring under the dome. The army laid a bridge of planks across the well and hung the ring under it,
// on one chain, tied off on the gallery. It comes down once, and whoever is on it comes down with it: because somebody
// let go of the chain, or because a stone went through the dome.
type C = MissionContext;
export const HUNG: Vec3 = [-178.5, -12.05, 727.8];
export const RADIUS = 2.45;
/** From the bridge down to the ring. */
export const DROP = 2.35;
/** Along the bridge, from the west side of the gallery to the east side. */
export const ALONG = -3.0025;
/** The knot, on the railing halfway between its ends. One can see it from the floor on the other side. */
export const KNOT: Vec3 = [HUNG[0] - Math.sin(ALONG) * -3.1, -10.85, HUNG[2] - Math.cos(ALONG) * -3.1];
const FLOOR = -25.34;
const DOWN = HUNG[1] - DROP - 0.14 - FLOOR;
/** One end goes first. It hangs there for a moment, jerks, and then nothing holds it any more. */
export const keys: Key[] = [
  { t: 0.45, move: [0, -0.7, 0], turn: [0, 0, 0.16], ease: 'fall' },
  { t: 0.8, move: [0, -0.62, 0], turn: [0, 0.05, 0.1] },
  { t: 1.35, move: [0, -1.5, 0], turn: [0, -0.06, -0.12] },
  { t: 2.85, move: [0, -DOWN, 0], turn: [0.12, 0, 0], ease: 'fall' },
  { t: 3.02, move: [0, -DOWN + 0.16, 0], turn: [0.13, 0.02, 0.03], ease: 'stop' },
  { t: 3.2, move: [0, -DOWN, 0], turn: [0.14, 0, 0], ease: 'fall' },
];
/** Seconds after its start until it hits the floor. */
export const LANDS = 2.85;
const EIGHTH = Math.PI / 4;
export const course: CourseDef = {
  pieces: [{
    id: 'ring', at: HUNG, yaw: ALONG, keys,
    blocks: [
      { at: [0, 0, 0], half: [3.75, 0.05, 0.62], surface: 'wood' },
      // Eight straight pieces make a circle that nobody will count.
      ...Array.from({ length: 8 }, (_, i) => ({ at: [Math.cos(i * EIGHTH) * RADIUS, -DROP, Math.sin(i * EIGHTH) * RADIUS] as Vec3, half: [0.11, 0.09, RADIUS * Math.tan(EIGHTH / 2)] as Vec3, yaw: -i * EIGHTH, surface: 'metal' as const })),
    ],
  }],
};
export const fallen = (c: C) => c.counters.ring !== undefined;
/** Where the stone comes through: the south side of the dome. */
const HIT: Vec3 = [-177.6, -4.4, 732.4];

/** They sawed the railing out at both ends of their bridge. */
function saw(c: C) {
  const w = host(c).world, hit = new Map<number, number[]>();
  for (const q of w.boxes) {
    const [x, y, z] = q.panel.center;
    if (q.panel.kind !== 'rail' || Math.abs(y + 11.5) > 0.6) continue;
    const u = Math.abs((x - HUNG[0]) * Math.sin(ALONG) + (z - HUNG[2]) * Math.cos(ALONG));
    if (u < 0.75 && flat([x, 0, z], HUNG) < 3.6) hit.set(q.b, [...(hit.get(q.b) ?? []), q.id]);
  }
  for (const [building, panels] of hit) c.act({ collapse: building, panels });
}
function drop(c: C) {
  if (!mark(c, 'ring')) return;
  c.act({ piece: 'ring', do: 'start' });
  c.act({ signal: 'ring/falls' });
  c.act({ setProp: 'chain', active: false });
  c.act({ setProp: 'knot', active: false });
}
export function ring(c: C) {
  const g = host(c), { counters } = c;
  if (mark(c, 'sawn')) saw(c);
  if (!fallen(c)) {
    if (c.used('chain') || c.used('knot')) return drop(c);
    if (!stopped(c)) return;
    // Light in the dome, and somebody at an engine who was told to shoot at light. It finds whoever is on the bridge, and
    // it ends a duel under it that has gone on for too long.
    const above = c.players.some((p) => p.health > 0 && Math.abs(p.position[1] - HUNG[1]) < 1.6 && flat(p.position, HUNG) < 3.6);
    counters['ring/on'] = above ? (counters['ring/on'] ?? 0) + 1 : 0;
    const long = c.id === 'court' && (counters['captain/fights'] ?? 0) > 34 * 30;
    if (counters['dome/hears'] === undefined && (counters['ring/on'] > 45 || long)) { mark(c, 'dome/hears'); c.act({ signal: 'dome/whistle' }); }
    if (since(c, 'dome/hears') > 1.7 && mark(c, 'dome/hit')) {
      c.act({ blast: HIT, radius: 3.6, kind: 'boulder', damage: 420 });
      c.act({ signal: 'dome/hit' });
    }
    if (since(c, 'dome/hit') > 0.35) drop(c);
    return;
  }
  // The start is announced 0.4 s ahead, so that every machine knows in time.
  if (since(c, 'ring') < LANDS + 0.4 || !mark(c, 'ring/down')) return;
  c.act({ signal: 'ring/lands' });
  const a = g.s.army, v = a.view, boss = who(c);
  for (let i = 0; i < v.count; i++) {
    if (a.hp[i] <= 0 || i === boss || Math.abs(v.y[i] - FLOOR) > 1.5 || Math.hypot(v.x[i] - HUNG[0], v.z[i] - HUNG[2]) > 3) continue;
    pose(g, i, 'join');
    a.stun[i] = 60;
  }
  if (boss < 0 || mode(c) < 3 || Math.abs(v.y[boss] - FLOOR) > 1.5) return;
  const off = Math.hypot(v.x[boss] - HUNG[0], v.z[boss] - HUNG[2]);
  if (off > 8) return;
  if (off > 3.6) {
    // Beside it, it only takes his feet away.
    counters['captain/knee'] = c.tick;
    counters['captain/long'] = 6;
    return;
  }
  // A thousand pounds of iron. He gets up again. Not at once.
  a.hp[boss] = Math.max(60, a.hp[boss] - 700);
  counters['captain/knee'] = c.tick;
  counters['captain/long'] = 11;
  const d = Math.max(0.1, flat([v.x[boss], 0, v.z[boss]], DOME)), x = DOME[0] + ((v.x[boss] - DOME[0]) / d) * 3.4, z = DOME[2] + ((v.z[boss] - DOME[2]) / d) * 3.4;
  if (!g.world.blocked(x, FLOOR, z, 0.3, 1.8)) [v.x[boss], v.z[boss]] = [x, z];
  c.act({ signal: 'captain/buried' });
}
