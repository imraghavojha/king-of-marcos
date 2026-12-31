import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Key, Piece } from '../../../src/shared/course.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { ANIMS } from '../../../src/shared/constants.ts';
import { pose } from '../../../src/sim/roles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { brought, flat } from './trial.ts';
import { mode, who } from './captain.ts';

// Forty candles on an iron ring under the dome. The army laid a bridge of planks across the well and hung the ring under it,
// on one chain, tied off on the gallery. It comes down once, and whoever is on it comes down with it: because somebody
// let go of the chain, or because something came through the dome. When, says moment.ts.
type C = MissionContext;
export const HUNG: Vec3 = [-178.5, -12.05, 727.8];
export const RADIUS = 2.45;
/** From the bridge down to the ring. */
export const DROP = 2.35;
/** Along the bridge, from the north side of the gallery to the south side. */
export const ALONG = -1.4317;
/** Half its width: six planks. */
export const WIDE = 1.1;
/** Half the beam over it. */
export const YOKE = 2.6;
/** The knot, on the railing halfway between its ends. One can see it from the floor on the other side. */
export const KNOT: Vec3 = [HUNG[0] - Math.sin(ALONG) * -3.1, -10.85, HUNG[2] - Math.cos(ALONG) * -3.1];
export const FLOOR = -25.34;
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
/** The planks go with the ring until it is down, and then the last two metres onto it. */
export const planks: Key[] = [...keys.slice(0, 4), { t: LANDS + 0.4, move: [0, -DOWN - DROP + 0.24, 0], turn: [0.12, 0, 0.03], ease: 'fall' }, { t: LANDS + 0.55, move: [0, -DOWN - DROP + 0.34, 0], turn: [0.13, 0, 0], ease: 'stop' }, { t: LANDS + 0.7, move: [0, -DOWN - DROP + 0.24, 0], turn: [0.13, 0, 0.03], ease: 'fall' }];
const EIGHTH = Math.PI / 4;
export const pieces: Piece[] = [
  {
    id: 'ring', at: HUNG, yaw: ALONG, keys,
    // Eight straight pieces make a circle that nobody will count.
    blocks: Array.from({ length: 8 }, (_, i) => ({ at: [Math.cos(i * EIGHTH) * RADIUS, -DROP, Math.sin(i * EIGHTH) * RADIUS] as Vec3, half: [0.11, 0.09, RADIUS * Math.tan(EIGHTH / 2)] as Vec3, yaw: -i * EIGHTH, surface: 'metal' as const, look: 'none' as const })),
    cues: [{ t: 0, what: 'crack', energy: 0.6 }, { t: 0.8, what: 'creak', energy: 0.8 }, { t: 1.35, what: 'crack', energy: 1 }, { t: LANDS, what: 'hit', at: [0, -DROP, 0], energy: 1 }],
  },
  {
    id: 'bridge', at: HUNG, yaw: ALONG, keys: planks,
    blocks: [
      { at: [0, 0, 0], half: [3.35, 0.05, WIDE], surface: 'wood', look: 'none' },
      // Somebody has nailed a board along each side. It is a long way down.
      ...[-1, 1].map((z) => ({ at: [0, 0.29, z * (WIDE + 0.03)] as Vec3, half: [3.35, 0.24, 0.03] as Vec3, surface: 'wood' as const, look: 'wood' as const })),
      // The yoke over it. The ring hangs from its ends.
      ...[-1, 1].map((z) => ({ at: [-0.6, 1.4, z * (WIDE - 0.08)] as Vec3, half: [0.07, 1.4, 0.07] as Vec3, surface: 'wood' as const, look: 'wood' as const })),
      { at: [-0.6, 2.85, 0], half: [0.09, 0.09, YOKE], surface: 'wood', look: 'wood' },
    ],
    cues: [{ t: LANDS + 0.4, what: 'hit', energy: 0.8 }],
  },
];
export const fallen = (c: C) => c.counters.ring !== undefined;
/** They sawed the railing out at both ends of their bridge. */
function saw(c: C) {
  const w = host(c).world, hit = new Map<number, number[]>();
  for (const q of w.boxes) {
    const [x, y, z] = q.panel.center;
    if (q.panel.kind !== 'rail' || Math.abs(y + 11.5) > 0.6) continue;
    const u = Math.abs((x - HUNG[0]) * Math.sin(ALONG) + (z - HUNG[2]) * Math.cos(ALONG));
    if (u < WIDE + 0.25 && flat([x, 0, z], HUNG) < 3.6) hit.set(q.b, [...(hit.get(q.b) ?? []), q.id]);
  }
  for (const [building, panels] of hit) c.act({ collapse: building, panels });
}
/** Nobody is under it who has a friend with a hand free. */
export function aside(c: C) {
  for (const p of c.players) {
    const d = flat(p.position, HUNG);
    if (Math.abs(p.position[1] - FLOOR) > 2 || d > RADIUS + 0.7) continue;
    const a = d > 0.2 ? Math.atan2(p.position[0] - HUNG[0], p.position[2] - HUNG[2]) : 0;
    p.position = [HUNG[0] + Math.sin(a) * (RADIUS + 1.1), FLOOR + 0.05, HUNG[2] + Math.cos(a) * (RADIUS + 1.1)];
    p.netTicks = 0;
    brought(c, p, HUNG);
  }
}
export function drop(c: C) {
  if (!mark(c, 'ring')) return;
  aside(c);
  c.act({ piece: 'ring', do: 'start' });
  c.act({ piece: 'bridge', do: 'start' });
  c.act({ signal: 'ring/falls' });
  c.act({ setProp: 'chain', active: false });
  c.act({ setProp: 'knot', active: false });
}
/** It lands: on him, if he is where he said he would be. */
export function ring(c: C) {
  const g = host(c), { counters } = c;
  if (mark(c, 'sawn')) saw(c);
  if (!fallen(c)) return;
  dodge(c);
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
  if (counters['ring/out'] === undefined && off > 3.6) {
    // Beside it, it only takes his feet away.
    counters['captain/knee'] = c.tick;
    counters['captain/long'] = 6;
    return;
  }
  // A thousand pounds of iron, and it catches him on his way out. He gets up again. Not at once.
  a.hp[boss] = Math.max(60, a.hp[boss] - 700);
  counters['captain/knee'] = c.tick;
  counters['captain/long'] = 8;
  c.act({ signal: 'captain/buried' });
}
/**
 * He sees it come and throws himself out from under it, and is on his knees beside it when it lands. He used to be set down there in the tick in
 * which it landed, three metres in one step. The planks reach further out than the ring does, and nobody kneels inside of them.
 */
const DODGE = 0.5;
function dodge(c: C) {
  const { counters } = c, left = LANDS + 0.4 - since(c, 'ring'), i = who(c);
  if (left > DODGE || left <= 0 || i < 0 || mode(c) < 3) return;
  const g = host(c), v = g.s.army.view, ox = v.x[i] - HUNG[0], oz = v.z[i] - HUNG[2], off = Math.hypot(ox, oz);
  if (counters['ring/out'] === undefined) {
    if (off > 3.6 || Math.abs(v.y[i] - FLOOR) > 1.5) return;
    const d = Math.max(0.1, off), dx = off < 0.1 ? 1 : ox / d, dz = oz / d, far = Math.abs(dx * Math.sin(ALONG) + dz * Math.cos(ALONG)) * 3.4 < WIDE + 0.5 ? 4.2 : 3.4;
    counters['ring/x'] = HUNG[0] + dx * far;
    counters['ring/z'] = HUNG[2] + dz * far;
    counters['ring/out'] = c.tick;
  }
  const x = counters['ring/x']!, z = counters['ring/z']!, dx = x - v.x[i], dz = z - v.z[i], d = Math.hypot(dx, dz), pace = Math.min(d, 9 / 30);
  if (d < 0.02) return;
  const X = v.x[i] + (dx / d) * pace, Z = v.z[i] + (dz / d) * pace;
  if (!g.world.blocked(X, FLOOR, Z, 0.3, 1.8)) [v.x[i], v.z[i]] = [X, Z];
  v.anim[i] = ANIMS.indexOf('run');
}
