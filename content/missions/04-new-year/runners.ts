import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Stream } from '../../../src/shared/stream.ts';
import type { PlayerState, Snapshot, Vec3 } from '../../../src/shared/types.ts';
import { RISE } from './camp.ts';
import { bowl, local } from './places.ts';

// This part of the crowd is close enough to touch. Both tiers and the host evaluate it from the
// same signal tick and player positions. No camera coordinates, random numbers or frame history.
export const RUN_IN = bowl(-40.1, 45.8, 0.25);
export const FLOOD: Vec3[] = [
  RUN_IN, bowl(-38.9, 46.1, 0.6), bowl(-37.2, 46.4, 1.75), bowl(-35.3, 46.6, 0.6), bowl(-33.6, 46.7, 0.25),
  bowl(-18, 46.4, 0.25), bowl(-4, 46.4, 0.25), bowl(12, 45.2, 0.25), bowl(24, 42.4, 0.25), bowl(29.8, 41.8, 0.25), bowl(33, 43.2, 0.25),
  // Finish turning before the concrete walls start at x=40. The last stretch
  // follows the same ramp as the collision panels, in centimetres above turf.
  bowl(38, 46), ...RISE.filter(([x]) => x <= 58).map(([x, up]) => bowl(x, 46, up / 100)),
];
export const WITH_YOU = 130;
// Only changes to a runner's stride are replicated. One slot is [id + 1, metres aside, stagger].
// With four players moving across the files, the same runner may pass more than one of them.
export const SHOULDERS = Array.from({ length: 16 }, (_, i) => 'shoulder' + i);
type Props = NonNullable<Snapshot['props']>;
const path = [bowl(-54, 47, 6.83), bowl(-44.6, 45.6, 2.37), bowl(-40.85, 45.8, 1.38), ...FLOOD];
const stretches = path.slice(1).map((end, i) => {
  const start = path[i], x = end[0] - start[0], z = end[2] - start[2], length = Math.hypot(x, z);
  return { start, length, dx: x / length, dz: z / length, dy: (end[1] - start[1]) / length };
});
const prefix = stretches.slice(0, 3).reduce((sum, segment) => sum + segment.length, 0);
// Blend the transverse direction through a corner. Otherwise the outside file skips a metre at the bend.
const sides = path.map((_, k) => {
  const a = stretches[Math.max(0, k - 1)], b = stretches[Math.min(k, stretches.length - 1)];
  const d = Math.hypot(a.dx + b.dx, a.dz + b.dz);
  return { x: -(a.dz + b.dz) / d, z: (a.dx + b.dx) / d };
});
const clamp = (k: number) => Math.min(1, Math.max(0, k));
const fade = (k: number) => k * k * (3 - 2 * k);
export interface Runner {
  id: number;
  x: number; y: number; z: number;
  vx: number; vz: number;
  near: boolean;
  stagger: number;
  bend: number;
}
type Body = Pick<PlayerState, 'position' | 'velocity' | 'health' | 'vehicle' | 'id'>;

// Seven abreast, with a gap between waves. Each file keeps its own pace. The last ones reach
// the tunnel and stay gone. A runner cannot come round again and land another blow.
const files = Array.from({ length: WITH_YOU }, (_, id) => {
  const lane = id % 7, row = Math.floor(id / 7);
  return { lane, speed: 5.25 + ((lane * 11) % 7) * 0.18, lead: prefix + 8 - row * 2.35 - Math.floor(row / 5) * 1.5 - ((id * 13) % 17) * 0.065 };
});

const pathPoint = { x: 0, y: 0, z: 0, dx: 0, dz: 0, sideX: 0, sideZ: 0, offset: 0, room: 0 };
function sample(id: number, seconds: number, out: typeof pathPoint) {
  const { lane, lead, speed } = files[id];
  let along = lead + speed * seconds;
  if (along < 0) return false;
  let k = 0;
  while (k < stretches.length && along >= stretches[k].length) along -= stretches[k++].length;
  if (k === stretches.length) return false;
  const { start, dx, dz, dy } = stretches[k], y = start[1] + dy * along;
  const mx = start[0] + dx * along, mz = start[2] + dz * along;
  const [across] = local([mx, y, mz]);
  const narrow = fade(clamp((across - 21) / 8)), tunnel = fade(clamp((across - 31) / 8));
  const offset = (lane - 3) * (0.91 - 0.34 * narrow - 0.22 * tunnel) + (1 - narrow) * 0.10 * Math.sin(seconds * 2.7 + id);
  // At the mouth the walls are 1.46 m either side. Leave room for a shoulder
  // even when the player makes an outside file sidestep towards the wall.
  out.offset = offset;
  out.room = 4 - 2.9 * tunnel;
  const u = along / stretches[k].length;
  const x = mx + (sides[k].x * (1 - u) + sides[k + 1].x * u) * offset;
  const z = mz + (sides[k].z * (1 - u) + sides[k + 1].z * u) * offset;
  out.x = x; out.y = y; out.z = z;
  out.dx = dx; out.dz = dz;
  out.sideX = sides[k].x * (1 - u) + sides[k + 1].x * u;
  out.sideZ = sides[k].z * (1 - u) + sides[k + 1].z * u;
  return true;
}

// The engine announces the stream twelve ticks ahead. Start the field one announcement after
// the first runner appears, using the same clock for the front, the gaps and the last file.
const LEAD = 12 / 30;
export const BEFORE = 4;
export const rush: Stream = {
  id: 'rush', kind: 'crowd', speed: 1, force: 0.43, rough: 0,
  field(x, y, z, t, out) {
    const seconds = t - BEFORE + LEAD;
    let vx = 0, vz = 0, weight = 0;
    for (let i = 0; i < files.length; i++) {
      if (!sample(i, seconds, pathPoint)) continue;
      const dx = x - pathPoint.x, dz = z - pathPoint.z, dy = y - pathPoint.y;
      if (dy < -0.3 || dy > 1.95) continue;
      const w = 1 - (dx * dx + dz * dz) / 2.25;
      if (w <= 0) continue;
      weight += w;
      vx += files[i].speed * pathPoint.dx * w;
      vz += files[i].speed * pathPoint.dz * w;
    }
    if (!weight) return false;
    // Thin at the edges. No lift, no force drawing him back into the middle.
    const scale = 1 / Math.max(1.65, weight);
    out[0] = vx * scale; out[1] = 0; out[2] = vz * scale;
    return true;
  },
};

/** Pass a scratch result per caller. On the host only bodies within six metres need any more work. */
export function runners(seconds: number, players: readonly Body[], props: Props, list: Runner[], simulate: boolean) {
  const first = props.findIndex((p) => p.id === SHOULDERS[0]);
  if (first < 0) return 0;
  let used = 0;
  let count = 0;
  for (let id = 0; id < files.length; id++) {
    if (!sample(id, seconds, pathPoint)) continue;
    const { x, y, z, dx, dz, sideX, sideZ, offset, room } = pathPoint, speed = files[id].speed;
    let near = false, bend = 0, stagger = 0;
    let slot = -1, free = -1;
    for (let j = first; j < first + SHOULDERS.length; j++) {
      const key = props[j].position[0];
      if (key === id + 1) { slot = j; break; }
      if (!key && free < 0) free = j;
    }
    for (const p of players) {
      const rx = x - p.position[0], rz = z - p.position[2];
      if (rx * rx + rz * rz > 36 || Math.abs(y - p.position[1]) > 1.15 || p.health <= 0 || p.vehicle !== null) continue;
      near = true;
      const forward = dx * rx + dz * rz, side = dx * rz - dz * rx;
      if (!simulate || forward < -3 || forward > 2 || Math.abs(side) > 2.9) continue;
      // He starts making room three metres out. A shoulder still brushes by at about half a metre.
      const turn = fade(clamp((forward + 3) / 2.8)) * fade(clamp((2 - forward) / 1.9));
      const closing = speed - dx * p.velocity[0] - dz * p.velocity[2];
      const across = dz * p.velocity[0] - dx * p.velocity[2];
      // Choose the side on which he will pass, accounting for a player cutting across his file.
      const closest = Math.min(0.52, Math.max(-0.35, -(forward * closing + side * across) / Math.max(1, closing * closing + across * across)));
      const pass = side + closest * across;
      const outward = (slot >= 0 && Math.sign(props[slot].position[1])) || Math.sign(pass) || ((id + p.id) % 2 ? 1 : -1);
      const avoid = outward * Math.max(0, Math.min(0.8, 0.54 * Math.hypot(1, across / Math.max(3, closing)) - outward * pass)) * turn;
      if (Math.abs(avoid) > Math.abs(bend) && Math.abs(pass) < 0.95) bend = avoid;
      stagger = Math.max(stagger, clamp(closing / 5) * clamp((0.8 - Math.abs(side)) / 0.5) * fade(clamp((forward + 0.42) / 0.55)) * fade(clamp((2 - forward) / 1.3)));
    }
    if (!near && simulate && slot < 0) continue;
    // A player who steps across him cannot switch him from one side to the other in one tick.
    // The host owns this short sidestep. The client uses the exact same response, even on a late join.
    if (simulate && slot < 0 && (bend || stagger)) slot = free;
    if (slot >= 0) {
      const state = props[slot].position;
      if (simulate) {
        bend = state[1] + Math.min(0.075, Math.max(-0.075, bend - state[1]));
        stagger = state[2] + Math.min(0.24, Math.max(-0.125, stagger - state[2]));
        if (bend || stagger) {
          props[slot].position = [id + 1, bend, stagger]; // placed: nobody. The hidden prop keeps his number, bend and stagger for the clients.
          used |= 1 << (slot - first);
        }
      } else {
        bend = state[1];
        stagger = state[2];
      }
    } else bend = stagger = 0;
    if (!near && simulate) continue;
    bend = Math.max(-room - offset, Math.min(room - offset, bend));
    const r = list[count] ??= {} as Runner;
    r.id = id; r.near = near; r.stagger = stagger; r.bend = bend;
    r.x = x + sideX * bend - dx * stagger * 0.18;
    r.y = y;
    r.z = z + sideZ * bend - dz * stagger * 0.18;
    r.vx = dx * speed; r.vz = dz * speed;
    count++;
  }
  if (simulate) for (let j = first; j < first + SHOULDERS.length; j++) {
    if (!(used & (1 << (j - first))) && props[j].position[0]) props[j].position = [0, 0, 0]; // placed: nobody. The hidden prop keeps his number, bend and stagger for the clients.
  }
  return count;
}

// Only the approaching shoulder can deliver a knock. Give each player time to recover between
// contacts and test the radius again at impact, so a sidestep still beats the oncoming man.
const nearby: Runner[] = [];
export function shoulders(ctx: MissionContext, seconds: number, props: Props) {
  const n = runners(seconds, ctx.players, props, nearby, true);
  for (const p of ctx.players) {
    const key = 'tm/brush/' + p.id;
    if (p.vehicle !== null || p.floored || p.stunt || p.health <= 0 || ctx.tick < (ctx.counters[key] ?? 0)) continue;
    for (let i = 0; i < n; i++) {
      const r = nearby[i];
      const rx = p.position[0] - r.x, rz = p.position[2] - r.z, dy = p.position[1] - r.y;
      if (rx * rx + rz * rz + dy * dy > 0.65 ** 2) continue;
      const speed = Math.hypot(r.vx, r.vz), dx = r.vx / speed, dz = r.vz / speed;
      const closing = speed - dx * p.velocity[0] - dz * p.velocity[2];
      if (closing < 1.6 || rx * dx + rz * dz < 0) continue;
      const side = rz * dx - rx * dz;
      // A glancing collision, 68–88 kg against the player's 80. The free arm turns him away.
      const hand = Math.sign(side) || -Math.sign(r.bend) || (r.id % 2 ? 1 : -1);
      const mass = 68 + (r.id * 11) % 21, gain = Math.min(2.85, closing * mass / (mass + 80));
      ctx.act({ throw: [(dx * 0.8 - dz * hand * 0.6) * gain, 0, (dz * 0.8 + dx * hand * 0.6) * gain],
        near: [r.x, r.y, r.z], radius: 0.65, player: p.id, stands: true, now: true });
      ctx.counters[key] = ctx.tick + 20 + (r.id % 8);
      break;
    }
  }
}
