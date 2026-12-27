import { TICK_DT as dt } from './constants.ts';
import { along, type Course } from './course.ts';
import { Button, type PlayerState, type Vec3 } from './types.ts';

type Rail = ReturnType<Course['line']>;
type Crew = readonly (Pick<PlayerState, 'id' | 'health' | 'stunt'> & { position?: Vec3 })[] | undefined;
const clamp = (v: number, max = 1) => Math.max(0, Math.min(max, v));
const g = 9.81;
export const LOCK = 10, RELEASE = LOCK + 24;

/**
 * The objective is beyond the crossing. From the roof it is the lip you need
 * to see. After grabbing the seam, look down it, then past the landing.
 */
export function belayMarker(course: Course | undefined, p: PlayerState, goal: Vec3 | null): Vec3 | null {
  if (!goal || !course?.def.lines) return goal;
  for (const line of course.def.lines) {
    const here = line.belay?.approach;
    if (!here || !course.open(line)) continue;
    const end = line.points[line.points.length - 1];
    if (Math.abs(goal[1] - end[1]) > 1 || Math.hypot(goal[0] - end[0], goal[2] - end[2]) > 12) continue;
    if (p.stunt?.kind === 'belay' && course.def.lines[p.stunt.on] === line) return end;
    if (p.position[1] > end[1] + 1) return here;
  }
  return goal;
}

// A rendezvous matters only after reaching the lower marker, while a friend
// is still on the way. This is a request to wait, never a lock on movement.
export function waitingAtBelay(course: Course | undefined, p: PlayerState, goal: Vec3 | null, crew: readonly PlayerState[]) {
  if (!goal || !course || p.stunt || !p.health || Math.abs(p.position[1] - goal[1]) > 0.6 ||
      Math.hypot(p.position[0] - goal[0], p.position[2] - goal[2]) > 2.3) return false;
  // Drop the request as soon as the last boots arrive, or a rescue takes priority.
  if (crew.some(q => q.stance === 'downed')) return false;
  return crew.some(q => q.id !== p.id && q.health > 0 &&
    (q.stunt?.kind === 'belay' ? Math.abs(q.stunt.n) <= RELEASE : q.position[1] > goal[1] + 1) &&
    belayMarker(course, q, goal) !== goal);
}

/** The deployed seam is straight between mesh vertices. The station at a bend belongs to
 * the incoming panel, so the first interval beyond the bend has two different normals. */
export function seam(l: Rail, u: number, side: number, lift: number, subdivision = 0.15): Vec3 {
  const { points, along: marks } = l;
  u = clamp(u, l.length);
  let k = 1;
  while (k + 1 < marks.length && marks[k] < u) k++;
  const span = marks[k] - marks[k - 1], step = span / Math.ceil(span / subdivision);
  const p = along(points, marks, u).at;
  p[1] += lift;
  const offset = (i: number, amount: number) => {
    const dx = points[i][0] - points[i - 1][0], dz = points[i][2] - points[i - 1][2];
    const scale = side * amount / (Math.hypot(dx, dz) || 1);
    p[0] += dz * scale; p[2] -= dx * scale;
  };
  const share = k > 1 && step > 0 ? clamp((u - marks[k - 1]) / step) : 1;
  offset(k, share);
  if (share < 1) offset(k - 1, 1 - share);
  return p;
}

/** Stunt.n carries the signed side and the count since the last braking grab.
 * u is the hip station. While the forearms brake they feed the hem through both fists. */
export function holdAt(u: number, hand: number) {
  // Even before he gets moving the trailing hand needs its own fold.
  return Math.max(0, u - 0.59) + (hand === 1 ? 0 : 0.12 + 0.12 * clamp(u - 0.59));
}
export function droppedHand(u: number, taut: number) {
  const x = clamp((u - taut) / 1.65);
  return x === 1 ? 0 : Math.sin(Math.PI * x) ** 2;
}

function occupied(crew: Crew, id: number, on: number) {
  return crew?.some(q => q.id !== id && q.health > 0 && q.stunt?.kind === 'belay' && q.stunt.on === on && q.stunt.u < 2.7);
}

/** Leave room at the lip before reaching. Lose only the part of the
 * approach velocity that would carry him through the next person's back. */
export function waitForGrip(p: PlayerState, course: Course, crew: readonly Pick<PlayerState, 'id' | 'position' | 'health' | 'vehicle' | 'stunt'>[]) {
  const [x, y, z] = p.position, v = p.velocity;
  if (crew.length < 2 || !(v[0] || v[2])) return;
  for (const line of course.def.lines ?? []) {
    if (!line.belay || !course.open(line)) continue;
    const [a, b] = line.points, dx = x - a[0], dz = z - a[2];
    const range = dx * dx + dz * dz;
    if (range > 16 || Math.abs(y - a[1]) > 0.6 || v[0] * (b[0] - a[0]) + v[2] * (b[2] - a[2]) <= 0) continue;
    // Someone on the opposite seam can still occupy the first bend.
    // Stop a walking approach at the lip, keeping the sidestep and retreat.
    const tx = b[0] - a[0], tz = b[2] - a[2], length = Math.hypot(tx, tz) || 1;
    const forward = (tx * dx + tz * dz) / length;
    if (forward > -0.75 && Math.abs(dx * tz - dz * tx) < (line.belay.half + 0.92) * length &&
        occupied(crew, p.id, course.def.lines!.indexOf(line))) {
      const brake = Math.max(0, (tx * v[0] + tz * v[2]) / length - Math.max(0, -forward - 0.16) * 9);
      v[0] -= brake * tx / length;
      v[2] -= brake * tz / length;
    }
    for (const q of crew) {
      if (q.id === p.id || !q.health || q.vehicle !== null || Math.abs(q.position[1] - y) > 0.55) continue;
      const X = q.position[0] - a[0], Z = q.position[2] - a[2];
      if (X * X + Z * Z >= range) continue;
      const d = Math.hypot(X - dx, Z - dz);
      if (d >= 1.65 || d < 0.001) continue;
      const nx = (X - dx) / d, nz = (Z - dz) / d;
      const close = v[0] * nx + v[2] * nz;
      const brake = Math.max(0, close - Math.max(0, d - 1.32) * 9);
      v[0] -= brake * nx;
      v[2] -= brake * nz;
    }
  }
}

/** Reach from the brink. The boots can still push on the solid floor until the first
 * steep panel. A second body must wait its turn before coming off the lip. */
export function catchSeam(p: PlayerState, course: Course, on: number, crew: Crew) {
  const def = course.def.lines![on], grip = def.belay!;
  const l = course.line(on), [a, b] = l.points;
  const x = p.position[0] - a[0], z = p.position[2] - a[2];
  const dx = b[0] - a[0], dz = b[2] - a[2], h = Math.hypot(dx, dz) || 1;
  const across = (x * dz - z * dx) / h, forward = (x * dx + z * dz) / h;
  // First palm when he folds at the waist and reaches down. Test the actual hem,
  // not a box around the entire width of the banner. A falling man may only take
  // the edge level with him, never climb back to the anchor from underneath.
  const high = a[1] + grip.lift - p.position[1];
  const side = across < 0 ? -1 : 1;
  const u = clamp(forward + 0.1, h);
  const hand = holdAt(u, 1);
  const reach = Math.hypot(Math.max(0, Math.abs(Math.abs(across) - grip.half) - 0.32), Math.max(0, Math.abs(forward - hand) - 0.34), high + (b[1] - a[1]) * hand / h - 0.52);
  if (reach > 0.75 || forward > h || high > 0.55 || p.velocity[1] > 1 || p.velocity[1] < -3 || !p.health) return false;
  if (occupied(crew, p.id, on)) return false;
  const face = Math.atan2(-dx, -dz);
  p.stunt = { kind: 'belay', on, u, t: 0, n: side, face };
  return true;
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Smooth the normal over the length supported by the hips and back. */
export function incline(l: Rail, u: number) {
  const a = along(l.points, l.along, u - 0.48).at, b = along(l.points, l.along, u + 0.48).at;
  return Math.atan2(a[1] - b[1], Math.hypot(b[0] - a[0], b[2] - a[2]));
}

export function descend(p: PlayerState, buttons: number, course: Course, crew: Crew,
  floor?: (x: number, z: number, high: number) => number) {
  const s = p.stunt!, def = course.def.lines?.[s.on], spec = def?.belay;
  const v = p.velocity, pos = p.position, phase = Math.abs(s.n), side = Math.sign(s.n);
  if (!spec || !course.open(def!) || !p.health || (phase < RELEASE && buttons & Button.crouch)) {
    delete p.stunt; p.stance = 'air'; return false;
  }
  p.aiming = false;
  if (phase >= RELEASE) {
    // The line has gone. Retain the velocity at release until his boots find ground.
    if (p.stance === 'air') {
      pos[1] += v[1] * dt - 0.5 * g * dt * dt; v[1] -= g * dt;
      pos[0] += v[0] * dt; pos[2] += v[2] * dt;
      const y = floor?.(pos[0], pos[2], pos[1] - v[1] * dt + 0.03) ?? -Infinity;
      if (pos[1] > y) {
        if (v[1] < -7) delete p.stunt;
        return true;
      }
      pos[1] = y; p.stance = 'crouch'; v.fill(0);
    }
    s.n += side;
    if (phase >= RELEASE + 18 || (phase >= RELEASE + 8 && buttons & (Button.jump | Button.sprint))) {
      delete p.stunt; p.stance = 'stand';
    }
    return true;
  }
  const line = course.line(s.on), end = line.length - spec.tail;
  const angle = incline(line, s.u), tear = droppedHand(s.u, spec.taut);
  // Resolve the old velocity on the slope. Static push with the boots only at take-off.
  const { dir } = along(line.points, line.along, s.u);
  const old = Math.max(0, dir[0] * v[0] + dir[1] * v[1] + dir[2] * v[2]);
  const traction = (0.18 + 0.06 * Math.sin(2.3 * s.u) + (buttons & Button.aim ? 0.11 : 0)) * (1 - 0.55 * tear);
  const push = s.u < spec.push && s.t >= 9 && old < 3.1 ? 8 : 0;
  // The loose hand returns a little downhill. For the next arm's length
  // both arms take the strain and pay out less cloth, even on a steep run.
  const brake = clamp((s.u - spec.taut - 1.45) / 1.6);
  const squeeze = Math.min(old * 2, 12) * Math.sin(Math.PI * brake);
  const accel = push - squeeze + g * (Math.sin(angle) - traction * Math.cos(angle)) - 0.023 * old * old;
  // Braking distance under the load that two arms can take. Keep the length of
  // another body clear, including while its boots go over the far lip.
  let stop = end, follow = Infinity;
  for (const q of crew ?? []) {
    const a = q.stunt;
    if (!q.health || a?.kind !== 'belay' || a.on !== s.on || a.u <= s.u || Math.abs(a.n) > RELEASE + 12) continue;
    // Feed out the cloth behind him. Waiting to brake at two metres
    // strands the last rider motionless halfway down the slope.
    stop = Math.min(stop, a.u - 1.75);
    follow = Math.min(follow, Math.max(0, (stop - s.u) / 0.77));
  }
  const left = Math.max(0, stop - s.u);
  const speed = Math.min(follow, Math.sqrt(2 * 10 * left), Math.max(0, old + accel * dt));
  if (s.t >= 9) s.u += Math.min(left, speed * dt);
  const at = along(line.points, line.along, s.u).at;
  const tangent = along(line.points, line.along, s.u).dir;
  const turn = wrap(Math.atan2(-tangent[0], -tangent[2]) - s.face);
  s.face += 0.22 * turn;
  // The pelvis cuts the corner while the fingers follow the actual folded edge.
  const inside = side * Math.max(0, spec.half - 0.27);
  at[0] -= inside * Math.cos(s.face);
  at[1] += spec.lift;
  at[2] += inside * Math.sin(s.face);
  p.stance = 'slide';
  // Close a short reach over several steps, without snapping sideways to the seam.
  const take = 1 / Math.max(1, 10 - s.t);
  for (let k = 0; k < 3; k++) {
    v[k] = (at[k] - pos[k]) * take / dt;
    pos[k] += v[k] * dt;
  }
  // Curvature changes the direction of motion, never its kinetic energy.
  if (s.t >= 9) for (let k = 0; k < 3; k++) v[k] = tangent[k] * Math.min(speed, left / dt);
  if (s.u >= end - 1e-6) {
    s.n += side;
    if (phase >= LOCK) {
      // If a friend is still at the foot of the drop, give him up to
      // another three quarters of a second to move before kicking off.
      if (phase + 1 < RELEASE && crew?.some(q => q.id !== p.id && q.health && q.position &&
          Math.abs(q.position[1] - pos[1]) < 1 &&
          Math.hypot(q.position[0] - pos[0], q.position[2] - pos[2]) < 1.6)) return true;
      s.n = side * RELEASE;
      // Kick off the sheet with both boots. Clear the lip before planting
      // the feet, so the next man doesn't land on the same spot.
      p.stance = 'air';
      const sn = Math.sin(s.face), cs = Math.cos(s.face);
      // When a friend is still under this seam, swing out to the free side.
      const busy = crew?.some(q => q.id !== p.id && q.health && q.position &&
        Math.abs(q.position[1] - pos[1]) < 1.2 &&
        Math.hypot(q.position[0] - pos[0] + sn * 1.2, q.position[2] - pos[2] + cs * 1.2) < 1.45);
      // Look to both sides before choosing a landing. Someone else may
      // have stepped past the lip and be coming back along the near edge.
      const room = (across: number) => {
        let free = 1.45;
        for (const q of crew ?? []) {
          if (q.id === p.id || !q.health || !q.position || Math.abs(q.position[1] - pos[1]) > 1.2) continue;
          free = Math.min(free, Math.hypot(q.position[0] - pos[0] + sn * 1.2 + cs * across,
            q.position[2] - pos[2] + cs * 1.2 - sn * across));
        }
        return free;
      };
      const direction = busy && room(-side * 1.4) > room(side * 1.4) ? -side : side;
      const out = busy ? direction * 4.2 : 0;
      v[0] -= sn * 3.6 + cs * out;
      v[2] -= cs * 3.6 - sn * out;
    }
  }
  return true;
}
