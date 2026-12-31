import { gait } from '../shared/gait.ts';
import type { PlayerState } from '../shared/types.ts';
import { contact } from './body.ts';
import type { Game } from './index.ts';
import { fell } from './felled.ts';
import { before, gives, jostle, massOf } from './jostle.ts';

// A horse and a player on foot. No horse runs through a man: it sees him, bends round him, and if there is no time for that it shies beside
// him. Whom it touches at more than 5 m/s it knocks aside, and with its chest it knocks him down. After horse.ts, when everybody stands where he will be seen.

const HEAD = 1.32, CROUP = 1.12,
  /** Half a horse and half a man. */
  WIDE = 0.82,
  /** Metres per second from which it is a blow, and metres in front of its head where it begins to bend away. */
  HARD = 5, SEES = 2.6,
  /** Metres a tick to the side: at a trot, from a gallop, which half a ton does not leave so quickly, and round somebody who lies there. */
  BENDS = 0.07, LEANS = 0.028, LEAPS = 0.12,
  /** The most it gives way in one tick, metres. */
  SHIES = 0.24,
  /** A horse that stands: metres a tick at which it makes him room when it turns into him. Whoever walks into it stops there. */
  ROOMS = 0.04,
  /** Metres per second into its flank from which one that walks sheds him, at most how fast, and from which one that stands does. */
  PRESSES = 0.8, SHEDS = 3.2, RUNS = 1.2,
  /** A soldier gives way sooner than he is touched, but not much: they ride through their own ranks. */
  ROOM = 0.55;

const out = (p: PlayerState) => p.vehicle !== null || p.deck !== undefined || p.draggedBy !== undefined || p.hooked !== undefined || !!p.swimming || !!p.stunt || p.stance === 'dead' || p.stance === 'mantle';

export function hoofTick(g: Game) {
  const s = g.s, a = s.army, b = a.view, w = g.world;
  const was = before(g);
  if (gait.on && was && !s.openingHold)
    for (let i = 0; i < b.count; i++) {
      if (!(b.flags[i] & 8) || !(a.hp[i] > 0) || a.thrown[i] || a.deck[i] || i >= was.count || was.id[i] !== b.id[i]) continue;
      const vx = (b.x[i] - was.x[i]) * 30, vz = (b.z[i] - was.z[i]) * 30, speed = Math.hypot(vx, vz);
      // Faster than that it was put there. One that stands is as solid as one that runs.
      if (speed > 16) continue;
      if (speed < 0.5 || a.stun[i]) { stands(g, i); continue; }
      // Whoever the story leads keeps his way (horse.ts). Then the man gives way, not the horse.
      // A commander too: his charge has its own warning and its own blow (bosses/ride.ts), but nobody stands in his horse.
      const led = a.herd[i] || b.pose[i] || a.boss[i], X = b.x[i], Z = b.z[i], fx = vx / speed, fz = vz / speed, hx = -Math.sin(b.yaw[i]), hz = -Math.cos(b.yaw[i]);
      for (const p of s.players) {
        const ox = p.position[0] - b.x[i], oz = p.position[2] - b.z[i];
        if (ox * ox + oz * oz > 25 || Math.abs(p.position[1] - b.y[i]) > 1.2 || out(p)) continue;
        const along = ox * hx + oz * hz, on = Math.max(-CROUP, Math.min(HEAD, along)), nx0 = ox - hx * on, nz0 = oz - hz * on, d = Math.hypot(nx0, nz0), side = ox * fz - oz * fx, right = Math.abs(side) < 0.02 ? (p.id & 1 ? 1 : -1) : Math.sign(side);
        if (d >= WIDE) {
          const ahead = ox * fx + oz * fz - HEAD;
          if (!led && ahead > 0 && ahead < SEES && Math.abs(side) < WIDE + 0.08 && speed > 2) move(g, i, -fz * right, fx * right, p.floored || p.health <= 0 ? LEAPS : speed > HARD ? LEANS : BENDS);
          continue;
        }
        const nx = d > 0.05 ? nx0 / d : fx, nz = d > 0.05 ? nz0 / d : fz, intoStride = Math.max(0, -(p.velocity[0] * nx + p.velocity[2] * nz)) / 30, rx = vx - p.velocity[0], rz = vz - p.velocity[2], meets = Math.hypot(rx, rz), at = rx * nx + rz * nz;
        // Not one whom it has passed already, and not one who runs into it himself.
        if (at > 0.4 && vx * nx + vz * nz > 0.3 && !p.floored && p.health > 0) {
          const by = b.id[i], chest = on === HEAD && nx * fx + nz * fz > 0.6, beside = [fz * right, -fx * right];
          // Whom a scene sends its riders over from behind never saw them: him they shoulder aside. In mission 1 that was two falls in every game, at the same spot.
          const unseen = led && ox * Math.sin(p.yaw) + oz * Math.cos(p.yaw) < 0;
          if (!(speed > HARD && meets > HARD && chest && !a.boss[i] && !unseen && fell(g, p, { x: fx * meets * 0.75 + beside[0] * 2.6, z: fz * meets * 0.75 + beside[1] * 2.6, up: 2.6, cause: 'body', by }, 'horse'))) {
            const k = gives(massOf(g, i), Math.max(at, meets > HARD ? 3.4 : 0)), rub = 0.35 * (meets - at);
            // With its chest it takes him out of its way, not along in front of it: there it would run through him the next moment.
            if (chest) jostle(g, p, { x: beside[0] * k * 0.85 + fx * k * 0.5, z: beside[1] * k * 0.85 + fz * k * 0.5, cause: 'body', by });
            else jostle(g, p, { x: nx * k + fx * rub, z: nz * k + fz * rub, cause: 'body', by });
          }
        } else if (!p.floored && p.health > 0) {
          // He runs into its flank himself. Half a ton that walks does not stop for him: he comes off it to the side, a step or two, and a little along with it. It costs him nothing.
          const into = -(p.velocity[0] * nx + p.velocity[2] * nz), k = Math.min(SHEDS, 1.7 + 0.4 * into), rub = Math.min(1, 0.3 * speed);
          if (into > 0) sheds(g, p, nx, nz, into, into > PRESSES ? nx * k + fx * rub : 0, into > PRESSES ? nz * k + fz * rub : 0, b.id[i]);
        }
        // Whatever becomes of him, they are not in the same place.
        const deep = Math.min(SHIES, WIDE - d);
        if (!led) {
          move(g, i, -nx, -nz, deep);
          if (nx * fx + nz * fz > 0.5) move(g, i, -fz * right, fx * right, LEAPS);
        }
        const qx = p.position[0] - b.x[i], qz = p.position[2] - b.z[i], q = Math.max(-CROUP, Math.min(HEAD, qx * hx + qz * hz)), left = WIDE - Math.hypot(qx - hx * q, qz - hz * q);
        if (left > 0.02 && (led || left > 0.05)) {
          // Reject the portion of his own stride into the horse before
          // allowing up to four centimetres of additional separation.
          const step = Math.min(p.floored ? SHIES : ROOMS + intoStride, left), tx = led && chestOn(nx, nz, fx, fz) ? fz * right : nx, tz = led && chestOn(nx, nz, fx, fz) ? -fx * right : nz, x = p.position[0] + tx * step, z = p.position[2] + tz * step, y = w.groundHeight(x, z, p.position[1] + 0.42);
          if (Math.abs(y - p.position[1]) < 0.5 && !w.blocked(x, Math.max(y, p.position[1]), z, 0.28, 1.5, true)) { p.position[0] = x; p.position[2] = z; }
        }
      }
      if (!led && speed > 1) parts(g, i, vx, vz, speed);
      if (b.x[i] !== X || b.z[i] !== Z) {
        b.y[i] = w.groundHeight(b.x[i], b.z[i], b.y[i] + 0.42);
        a.reinX[i] = b.x[i]; a.reinZ[i] = b.z[i]; a.coast[i] = 0;
      }
    }
}
/** What he ran into it with is gone, as against a wall, so he does not run on the spot, and then it pushes him off. */
function sheds(g: Game, p: PlayerState, nx: number, nz: number, into: number, x: number, z: number, by: number, light = false) {
  const v = p.velocity;
  v[0] += nx * into; v[2] += nz * into;
  if (x || z) jostle(g, p, { x, z, cause: 'body', by, light });
}
/** Nobody stands in it, from its nose to its tail: he goes no further than its flank, and where it turns round he makes room. If there is none for him it does. */
function stands(g: Game, i: number) {
  const s = g.s, b = s.army.view, w = g.world, hx = -Math.sin(b.yaw[i]), hz = -Math.cos(b.yaw[i]);
  for (const p of s.players) {
    const ox = p.position[0] - b.x[i], oz = p.position[2] - b.z[i];
    if (ox * ox + oz * oz > 9 || Math.abs(p.position[1] - b.y[i]) > 1.2 || out(p) || p.stance === 'downed' || p.floored) continue;
    const on = Math.max(-CROUP, Math.min(HEAD, ox * hx + oz * hz)), nx0 = ox - hx * on, nz0 = oz - hz * on, d = Math.hypot(nx0, nz0), deep = WIDE - d; if (deep < 0.02) continue;
    const side = ox * hz - oz * hx >= 0 ? 1 : -1, nx = d > 0.05 ? nx0 / d : hz * side, nz = d > 0.05 ? nz0 / d : -hx * side, into = Math.max(0, -(p.velocity[0] * nx + p.velocity[2] * nz)) / 30, step = Math.min(deep, into + ROOMS), x = p.position[0] + nx * step, z = p.position[2] + nz * step, y = w.groundHeight(x, z, p.position[1] + 0.42);
    // Whoever runs into it comes off it: it leans against him, and he takes a step to catch himself. Walking up to it he only stops.
    if (into > 0 && p.health > 0) { const k = into * 30 > RUNS ? 1 + 0.35 * into * 30 : 0; sheds(g, p, nx, nz, into * 30, nx * k, nz * k, b.id[i], true); }
    if (Math.abs(y - p.position[1]) < 0.5 && !w.blocked(x, Math.max(y, p.position[1]), z, 0.28, 1.5, true)) { p.position[0] = x; p.position[2] = z;
      if (deep > step && !s.army.herd[i] && !b.pose[i] && !s.army.boss[i]) move(g, i, -nx, -nz, Math.min(SHIES, deep - step));
    }
    else if (!s.army.herd[i] && !b.pose[i] && !s.army.boss[i]) move(g, i, -nx, -nz, ROOMS);
  }
}
/** His own men make room for it, those a mission has posed excepted. */
function parts(g: Game, i: number, vx: number, vz: number, speed: number) {
  const s = g.s, a = s.army, b = a.view, w = g.world, hx = -Math.sin(b.yaw[i]), hz = -Math.cos(b.yaw[i]);
  for (let j = 0; j < b.count; j++) {
    const ox = b.x[j] - b.x[i], oz = b.z[j] - b.z[i];
    if (ox > 2.1 || ox < -2.1 || oz > 2.1 || oz < -2.1 || j === i || !(a.hp[j] > 0) || b.flags[j] & 8 || b.engine[j] || a.boss[j] || b.pose[j] || a.herd[j] || a.climb[j] || a.deck[j] || a.drag[j] || a.thrown[j] || Math.abs(b.y[j] - b.y[i]) > 1) continue;
    const on = Math.max(-CROUP, Math.min(HEAD, ox * hx + oz * hz)), nx = ox - hx * on, nz = oz - hz * on, d = Math.hypot(nx, nz);
    if (d >= ROOM) continue;
    // To the side he is on, not along before it.
    const side = ox * vz - oz * vx, right = side === 0 ? (b.look[j] & 1 ? 1 : -1) : Math.sign(side), far = Math.min(SHIES, ROOM - d), x = b.x[j] + (vz / speed) * right * far, z = b.z[j] - (vx / speed) * right * far, y = w.groundHeight(x, z, b.y[j] + 0.41);
    if (Math.abs(y - b.y[j]) > 0.4 || w.blocked(x, Math.max(y, b.y[j]), z, 0.28, 1.6)) continue;
    b.x[j] = x; b.y[j] = y; b.z[j] = z; a.coast[j] = 0;
    const key = `hoof/${b.id[j]}`;
    if (speed < 3 || a.stun[j] || s.time - (s.counters[key] ?? -45) < 45) continue;
    s.counters[key] = s.time;
    contact(g, j, { what: 'shove', cause: 'body', by: b.id[i], push: [vx * 0.25 + (vz / speed) * right * 1.8, 0, vz * 0.25 - (vx / speed) * right * 1.8] });
  }
}
const chestOn = (nx: number, nz: number, fx: number, fz: number) => nx * fx + nz * fz > 0.5;
/** Sets the horse over, if there is air and ground for it. */
function move(g: Game, i: number, x: number, z: number, far: number) {
  const b = g.s.army.view, w = g.world, X = b.x[i] + x * far, Z = b.z[i] + z * far, y = b.y[i], floor = w.groundHeight(X, Z, y + 0.42);
  if (Math.abs(floor - y) > 0.42 || w.blocked(X, Math.max(y, floor), Z, 0.42, 2.3)) return;
  b.x[i] = X; b.z[i] = Z;
}
