import { roundTrunks } from '../shared/trunks.ts';
import { inHand } from './hand.ts';
import type { Game } from './index.ts';
import type { Vec3 } from '../shared/types.ts';
import { anim as A, counter } from './state.ts';
import { hidden } from './director.ts';
import { standoff } from './space.ts';
import { fit } from '../shared/stride.ts';

// Many men with one will. A stampede runs along a way and takes everybody with it who stands in it.
// A press pushes slowly in one direction, body against body, until nothing moves any more: the breach.
// They are in poses, so they cost next to nothing and do not fight. Whoever is hurt or roused leaves the herd.

export interface Herd {
  /** Index in army.groups. */
  group: number;
  press: boolean;
  /** x and z of every point of the way, the first where it begins. */
  way: number[];
  pace: number;
  width: number;
}
const FLEEING = 7,
  GUARD = 3,
  CELL = 0.8;
/** Radians beside his way he tries. In flight also straight to the side, or he would stay behind the post of a gate. */
const NARROW = [0, 0.5, -0.5, 1.1, -1.1], ROUND = [...NARROW, 1.65, -1.65];
const grid = new Uint8Array(65536);
/** No two of them nearer than this, metres, squared: shoulder to shoulder in the press, and closer when they run for their lives. */
const APART = 0.45 ** 2, FLIGHT = 0.38 ** 2;
/** Where each of them will have come to at the end of the step he is taking, and who shares his square: the first of it, and the next one. */
const first = new Int32Array(65536);
let next = new Int32Array(0), toX = new Float64Array(0), toZ = new Float64Array(0);
function stay(i: number) {
  const k = cell(toX[i], toZ[i]);
  next[i] = first[k];
  first[k] = i;
}
function leave(i: number) {
  const k = cell(toX[i], toZ[i]);
  if (first[k] === i) first[k] = next[i];
  else for (let j = first[k]; j >= 0; j = next[j]) if (next[j] === i) { next[j] = next[i]; break; }
}
/** Would he stand in somebody there? Away from whoever he is in already he may always go, but not on with him side by side. */
function shares(i: number, y: Float32Array | Float64Array, X: number, Z: number, apart: number) {
  for (let u = -1; u <= 1; u++)
    for (let v = -1; v <= 1; v++)
      for (let j = first[cell(X + u * CELL, Z + v * CELL)]; j >= 0; j = next[j]) {
        const d = (toX[j] - X) ** 2 + (toZ[j] - Z) ** 2;
        if (j !== i && d < apart && d < (toX[j] - toX[i]) ** 2 + (toZ[j] - toZ[i]) ** 2 + 0.01 && Math.abs(y[j] - y[i]) < 1.2) return true;
      }
  return false;
}
const cell = (x: number, z: number) => ((Math.floor(x / CELL) & 255) << 8) | (Math.floor(z / CELL) & 255);

/** How far from a player a pressing crowd closes in on him, in metres. */
const CLOSING = 4.6;
export function startHerd(g: Game, name: string, way: readonly Vec3[], opts: { press?: boolean; pace?: number; width?: number } = {}) {
  const { press = false, width = 5 } = opts,
    pace = opts.pace ?? (press ? 0.55 : 5);
  const s = g.s,
    a = s.army,
    b = a.view,
    group = a.groups.indexOf(name);
  stopHerd(g, name);
  if (group < 0 || way.length < 1) return;
  // From where they are to the first point, and on.
  let x = 0,
    z = 0,
    n = 0;
  for (let i = 0; i < b.count; i++)
    if (a.group[i] === group && a.hp[i] > 0) {
      x += b.x[i];
      z += b.z[i];
      n++;
    }
  if (!n) return;
  // Whoever had turned to look at something goes with the others now.
  s.lures = s.lures.filter((l) => a.group[l.slot] !== group);
  s.herds.push({ group, press, pace, width, way: [x / n, z / n, ...way.flatMap((p) => [p[0], p[2]])] });
  for (let i = 0; i < b.count; i++)
    if (a.group[i] === group && a.hp[i] > 0 && !a.boss[i] && !b.engine[i]) {
      b.pose[i] = press ? GUARD : FLEEING;
      // Placed a little too high by hand. He has to walk now.
      const floor = g.world.groundHeight(b.x[i], b.z[i], b.y[i] + 0.41);
      if (floor > b.y[i] - 3) b.y[i] = floor;
      a.herd[i] = 1;
      a.coast[i] = a.passive[i] = 0;
      a.wind[i] = a.hold[i] = a.cast[i] = 0;
    }
  counter(s, press ? 'herd/press' : 'herd/stampede');
}
export function stopHerd(g: Game, name: string) {
  const s = g.s,
    a = s.army,
    group = a.groups.indexOf(name);
  if (!s.herds.some((h) => h.group === group)) return;
  s.herds = s.herds.filter((h) => h.group !== group);
  for (let i = 0; i < a.view.count; i++) if (a.group[i] === group) a.herd[i] = 0;
}

// A stride is committed for five or twelve ticks at once. A bridge rail is
// only 10 cm thick, so even two clear footfalls can straddle the bars.
function crossesRail(w: Game['world'], x: number, y: number, z: number, X: number, Y: number, Z: number) {
  const ground = w.ground;
  if (!ground || (!ground.nearby(x, z).length && !ground.nearby(X, Z).length)) return false;
  const steps = Math.ceil(Math.hypot(X - x, Z - z) / 0.08);
  for (let i = 1; i < steps; i++) {
    const t = i / steps, feet = y + (Y - y) * t;
    if (w.railTop(x + (X - x) * t, feet, z + (Z - z) * t, 1.6) > feet + 0.39) {
      // A man pushed into the bars still has to be able to step out.
      return w.railTop(x, y, z, 1.6) <= y + 0.39;
    }
  }
  return false;
}

/** Somebody in the saddle, and the room round the place he makes for: as much as half his horse is long, less what it leans into the bend. */
const RIDES = 8, ROOM = 0.9;
export function herdTick(g: Game) {
  const s = g.s;
  if (!s.herds.length) return;
  const a = s.army,
    b = a.view,
    w = g.world,
    solid = !!(w.boxes.length || w.ground || w.lot || w.course);
  // Who stands where. Every few ticks is enough for people who shuffle.
  grid.fill(0);
  first.fill(-1);
  if (next.length < b.count) [next, toX, toZ] = [new Int32Array(b.id.length), new Float64Array(b.id.length), new Float64Array(b.id.length)];
  for (let i = 0; i < b.count; i++)
    if (a.herd[i] && a.hp[i] > 0) {
      grid[cell(b.x[i], b.z[i])]++;
      toX[i] = b.x[i] + a.glideX[i] * a.coast[i];
      toZ[i] = b.z[i] + a.glideZ[i] * a.coast[i];
      stay(i);
    }
  for (const h of s.herds) {
    const every = h.press ? 12 : 5,
      last = h.way.length / 2 - 1;
    for (let i = 0; i < b.count; i++) {
      if (!a.herd[i] || a.group[i] !== h.group) continue;
      if (!(a.hp[i] > 0) || b.pose[i] !== (h.press ? GUARD : FLEEING)) {
        // Dead, hurt, or up and fighting.
        a.herd[i] = 0;
        continue;
      }
      if (a.startle[i] || a.flinch[i] || a.stun[i]) continue;
      if (inHand(g, i)) { a.coast[i] = 0; continue; }
      if ((s.time + i) % every) {
        if (a.coast[i]) {
          a.coast[i]--;
          b.x[i] += a.glideX[i];
          b.y[i] += a.glideY[i];
          b.z[i] += a.glideZ[i];
        }
        b.phase[i] = (b.phase[i] + (h.press ? 0.022 : 0.058)) % 1;
        continue;
      }
      const x = b.x[i],
        z = b.z[i];
      let at = a.herd[i],
        dx = 0,
        dz = 0,
        beside = false;
      // Everyone keeps to his own lane across the width of the way.
      for (; at <= last; at++) {
        const ax = h.way[at * 2 - 2],
          az = h.way[at * 2 - 1],
          bx = h.way[at * 2],
          bz = h.way[at * 2 + 1],
          l = Math.max(0.1, Math.hypot(bx - ax, bz - az)),
          lane = (((b.look[i] * 37) % 101) / 100 - 0.5) * h.width;
        dx = bx - ((bz - az) / l) * lane - x;
        dz = bz + ((bx - ax) / l) * lane - z;
        // His lane may end in the wall beside the way: a horse turned along that wall into the next corner, and a man ran against the frame of a door.
        const rides = b.flags[i] & RIDES;
        for (let k = 0.5; solid && (rides || !h.press) && k >= 0; k -= 0.5) {
          if (!w.blocked(x + dx, w.groundHeight(x + dx, z + dz, b.y[i] + 0.8) + 0.4, z + dz, rides ? ROOM : 0.26, rides ? 1.4 : 1.2)) break;
          dx = bx - ((bz - az) / l) * lane * k - x;
          dz = bz + ((bx - ax) / l) * lane * k - z;
        }
        // Past the end of this stretch, or there.
        if (((bx - x) * (bx - ax) + (bz - z) * (bz - az)) / l > 0.6) break;
        // There, but beside it, and from here the next stretch runs into the frame of a door: right up to the point first, without his lane.
        if (!h.press && solid && at < last && Math.hypot(bx - x, bz - z) > 0.3 && !w.blocked(bx, w.groundHeight(bx, bz, b.y[i] + 0.45), bz, 0.26, 1.6)) {
          const nx = h.way[at * 2 + 2] - x, nz = h.way[at * 2 + 3] - z, far = Math.max(0.05, Math.hypot(nx, nz)), m = Math.min(0.6, far) / far;
          if (w.blocked(x + nx * m, w.groundHeight(x + nx * m, z + nz * m, b.y[i] + 0.45), z + nz * m, 0.26, 1.6)) {
            dx = bx - x;
            dz = bz - z;
            beside = true;
            break;
          }
        }
      }
      a.coast[i] = 0;
      if (at > last) {
        a.herd[i] = last;
        b.anim[i] = h.press ? A.brace : A.idle;
        // Out of the picture he is out of the game.
        if (!h.press && hidden(g, x, b.y[i], z)) g.runtime.retire(b.id[i]);
        continue;
      }
      a.herd[i] = at;
      // A gap that somebody shoots into a pressing crowd closes again: whoever is near him pushes in on him.
      // He stops where the others stop: at the edge of the room round that player (space.ts).
      let push = 1,
        close = false;
      if (h.press)
        for (let k = 0; k < s.players.length; k++) {
          const p = s.players[k],
            px = p.position[0] - x,
            pz = p.position[2] - z,
            d = Math.hypot(px, pz);
          if (p.health <= 0 || p.vehicle !== null || d > CLOSING || Math.abs(p.position[1] - b.y[i]) > 1.5) continue;
          dx = px;
          dz = pz;
          push = Math.max(1, 2 / h.pace);
          if (d < standoff(g, k, i, -px, -pz) + 0.2) close = true;
        }
      if (close) continue;
      if (w.trees) { const to = roundTrunks(w.trees, x, b.y[i], z, dx, dz, 0.42, 0.3, 4.5, b.id[i]); dx = to.x; dz = to.z; }
      const far = Math.max(0.05, Math.hypot(dx, dz)),
        stride = (fit(h.pace) * push * (0.88 + ((b.look[i] * 13) % 25) / 100) * every) / 30,
        pace = beside ? Math.min(stride, far) : stride,
        ux = dx / far,
        uz = dz / far,
        here = cell(x, z);
      let moved = false;
      for (const turn of h.press ? NARROW : ROUND) {
        const c = Math.cos(turn),
          q = Math.sin(turn),
          X = x + (ux * c - uz * q) * pace,
          Z = z + (ux * q + uz * c) * pace,
          there = cell(X, Z);
        if ((there !== here && grid[there] >= 2) || shares(i, b.y, X, Z, h.press ? APART : FLIGHT)) continue;
        // Round a player, not through him. There are enough who push him.
        if (s.players.some((p) => p.health > 0 && Math.abs(p.position[1] - b.y[i]) < 1.5 && (p.position[0] - X) ** 2 + (p.position[2] - Z) ** 2 < 0.3)) continue;
        const Y = solid ? w.groundHeight(X, Z, b.y[i] + 0.45) : b.y[i];
        if (Math.abs(Y - b.y[i]) > 0.8 || (solid && (w.blocked(X, Y, Z, 0.26, 1.6) || w.trees?.crosses(x, Y, z, X, Z, 0.26)))) continue;
        // At a run it is a metre to the next look, and only the end of it was asked: men went through walls of ten centimetres.
        if (solid && pace > 0.5) {
          const mx = (x + X) / 2, mz = (z + Z) / 2;
          if (w.blocked(mx, w.groundHeight(mx, mz, b.y[i] + 0.45), mz, 0.26, 1.6)) continue;
        }
        if (crossesRail(w, x, b.y[i], z, X, Y, Z)) continue;
        grid[here]--;
        grid[there]++;
        a.glideX[i] = (X - x) / every;
        a.glideY[i] = (Y - b.y[i]) / every;
        a.glideZ[i] = (Z - z) / every;
        b.x[i] += a.glideX[i];
        b.y[i] += a.glideY[i];
        b.z[i] += a.glideZ[i];
        a.coast[i] = every - 1;
        leave(i);
        [toX[i], toZ[i]] = [X, Z];
        stay(i);
        moved = true;
        break;
      }
      const yaw = Math.atan2(-ux, -uz);
      b.yaw[i] += Math.atan2(Math.sin(yaw - b.yaw[i]), Math.cos(yaw - b.yaw[i])) * 0.6;
      b.anim[i] = h.press ? (moved ? A.walk : b.look[i] % 7 === 0 ? A.cheer : b.shield[i] ? A.shieldWall : A.brace) : moved ? A.flee : A.stagger;
    }
  }
}
/** What the bodies of a herd do to the players: they close the ways, and take him along. */
export function herdBodies(g: Game, body: (k: number, dx: number, dz: number, d: number) => void) {
  const s = g.s,
    a = s.army,
    b = a.view;
  for (const p of s.players) delete p.swept;
  if (!s.herds.length) return;
  for (let k = 0; k < s.players.length; k++) {
    const p = s.players[k],
      q = p.position;
    if (p.health <= 0 || p.vehicle !== null || p.stunt || p.swimming) continue;
    let n = 0,
      vx = 0,
      vz = 0;
    for (let i = 0; i < b.count; i++) {
      if (!a.herd[i] || !(a.hp[i] > 0)) continue;
      const dx = b.x[i] - q[0],
        dz = b.z[i] - q[2];
      if (dx > 1.6 || dx < -1.6 || dz > 1.6 || dz < -1.6 || Math.abs(b.y[i] - q[1]) > 1.3) continue;
      const d = Math.hypot(dx, dz);
      if (d > 1.6) continue;
      n++;
      if (a.coast[i]) {
        vx += a.glideX[i] * 30;
        vz += a.glideZ[i] * 30;
      }
      if (d < 1.15) body(k, dx, dz, d);
    }
    if (n < 2 || p.motion?.ticks) continue;
    // Four of them, and his feet hardly touch the ground. They run beside each other, not in each other, so fewer push him, and each of them more. In eighths, so that every machine has the same number.
    const share = Math.min(1.1, n * 0.3) / n,
      x = Math.round(vx * share * 8) / 8,
      z = Math.round(vz * share * 8) / 8;
    if (x || z) p.swept = [x, z];
  }
}
