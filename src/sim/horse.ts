import type { VehicleState } from '../shared/types.ts';
import type { Game } from './index.ts';
import { withinVehicle } from '../shared/vehicle.ts';
import { outside } from './continuity.ts';
import { poses } from './roles.ts';
import { anim } from './state.ts';
import { LIGHT } from './ram.ts';
import type { World } from './world.ts';

// A horse is two and a half metres long, and whoever moves a rider asks only for the place where the rider sits.
// So after everybody has moved, the whole horse is looked at: head, saddle and croup, against walls, parked cars and other horses.
// It takes the wider bend, turns where it stands, or backs up, and it never turns faster than half a ton can.
// Only riders pay for it, and those out in the open next to nothing.

const RIDER = 8,
  FLEES = poses.indexOf('flee'),
  HEAD = 1.32,
  CROUP = 1.12,
  WIDE = 0.3,
  /** Between the middle lines of two horses, metres. */
  BESIDE = 0.72,
  /** Bends it tries, radians a tick at a trot, and how far ahead it looks along each of them, metres. */
  BENDS = [0, 0.07, -0.07, 0.14, -0.14, 0.2, -0.2],
  LOOKS = [0.5, 1.1, 1.8],
  /** The same bend all along, or a step to the side: out, back again and on. With bends alone it stood before a column that it would have passed 25 cm further over, backed, and came the same way again. */
  WAYS = [[1, 1, 1], [1, -1, 0]],
  /** Radians in a tick, half round in half a second, and the part of a turn it makes in one tick. */
  FASTEST = 0.2,
  EASE = 0.4,
  /** Metres a tick backwards, and for how many ticks at least. */
  BACK = 0.07,
  BACKS = 8,
  /** Ticks he is held before he squeezes through, and for how long. */
  PATIENT = 60,
  /** Ticks at a wall after which the horse finds its own way off it. */
  STUCK = 45,
  /** Radians a tick on the spot. */
  PIVOT = 0.13,
  SQUEEZE = 24,
  /** After squeezing: ticks in which it has to get GONE metres further. If it does not, it goes back to where it stood free, and squeezes no more for a while. */
  TRIAL = 90,
  WAIT = 600,
  GONE = 5,
  /** So far a horse that is led turns off its way, radians. */
  LEANS = 0.7,
  /** Further than this in a tick somebody has put him there. */
  PUT = 1.5;

/** World.blocked leaves held and manned cars to the contact solver. A horse needs both before it turns. */
const car = (w: World, x: number, y: number, z: number, wide: number) => w.boats?.some((v) => v.kind !== 'horse' && Math.abs(v.position[1] - y) < 1.6 && withinVehicle(v, x, z, wide)) ?? false;
/** Above a kerb or a low step, under the ears. `firm`: against those cars as well. */
const solid = (w: World, x: number, y: number, z: number, own?: VehicleState) => w.blocked(x, Math.max(y, w.groundHeight(x, z, y + 0.5)) + 0.3, z, WIDE, 1.5, false, false, own) || car(w, x, y, z, WIDE);
/** No room for the saddle and whoever sits on it. */
const shut = (w: World, x: number, y: number, z: number, firm: boolean) => w.blocked(x, y + 0.4, z, 0.42, 2.2) || (firm && car(w, x, y, z, 0.42));
/**
 * Between head and croup: breast, saddle, flank, and the man on top, who is broader than his horse. As wide as they are in the engine (bodies.ts) less a finger, so that what it has set it beside is not
 * in it. Only head and croup were asked for, but in a mission with `firmHorses`, and with 30 cm: at a tree by its flank, or 40 cm beside the end of a wall, the rules said go and the engine
 * said no, for as long as anybody watched, and nobody counted that as being held.
 */
const FLANK = [0.7, 0, -0.7], BROAD = 0.31, /** In the engine 56 cm round a point 8 cm behind the middle. This lies inside that whichever way it turns: with 52 one that only turned had a wall in it which the engine had left it beside. */ MAN = 0.48, /** Metres above the ground: his elbows, and how high from there. */ ELBOWS = 1.85, UP = 0.4;
const middle = (w: World, x: number, y: number, z: number, yaw: number, own?: VehicleState) =>
  FLANK.some((f) => {
    const X = x - Math.sin(yaw) * f, Z = z - Math.cos(yaw) * f;
    return w.blocked(X, Math.max(y, w.groundHeight(X, Z, y + 0.5)) + 0.35, Z, BROAD, 1.15, false, false, own) || car(w, X, y, Z, BROAD);
  }) || w.blocked(x, y + ELBOWS, z, MAN, UP, false, false, own);
/**
 * solid() asks each end at the height of the ground under it. Where the bed of a river rises to a low wall, that ground lies inside the wall: its top was no more
 * than a step above it, and the horse stood with its legs in the wall for as long as it liked (Mission 7, the wall along the bed, 0.9 m high). So where the ground
 * rises, the way from the saddle to that end is asked from the height it stands on, with a hand's breadth for the slope and its kerb.
 */
const RISES = 0.15, ALONG = [0.45, 0.8, 1.1];
const through = (w: World, x: number, y: number, z: number, sin: number, cos: number, end: number, own?: VehicleState) => {
  if (w.groundHeight(x + sin * end, z + cos * end, y + 0.5) <= y + RISES) return false;
  const side = Math.sign(end);
  return ALONG.some((d) => w.blocked(x + sin * side * d, y + RISES + 0.25, z + cos * side * d, 0.1, 0.9, false, false, own));
};
/** Is there room for the whole horse and for whoever sits on it? */
export const fits = (w: World, x: number, y: number, z: number, yaw: number, own?: VehicleState) =>
  !solid(w, x - Math.sin(yaw) * HEAD, y, z - Math.cos(yaw) * HEAD, own) && !solid(w, x + Math.sin(yaw) * CROUP, y, z + Math.cos(yaw) * CROUP, own) &&
  !through(w, x, y, z, Math.sin(yaw), Math.cos(yaw), -HEAD, own) && !through(w, x, y, z, Math.sin(yaw), Math.cos(yaw), CROUP, own) && !middle(w, x, y, z, yaw, own);
const between = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** Ticks a light fence holds half a ton, and what counts as one: what a lance or two would break as well. */
const LEANS_ON = 6;
/** A hurdle in its way goes down. It stood in the fence with its breast for as long as he wanted to get through. */
function breaks(g: Game, x: number, y: number, z: number, yaw: number) {
  const w = g.world, sin = Math.sin(yaw), cos = Math.cos(yaw);
  for (const f of [HEAD, 0.66, 0, -0.56, -CROUP]) {
    const X = x - sin * f, Z = z - cos * f;
    if (!w.blocked(X, Math.max(y, w.groundHeight(X, Z, y + 0.5)) + 0.3, Z, WIDE + 0.1, 1.5) || w.stopped < 0) continue;
    const own = w.boxes[w.stopped].owner, { panel } = w.boxes[own];
    if (panel.kind !== 'rail' || panel.surface !== 'wood' || panel.health > LIGHT || !(w.hp[own] > 0)) continue;
    w.damage(g, own, 999, [-sin * 3, 1.2, -cos * 3], [X, y + 0.9, Z]);
  }
}
/** Metres a second for each second gathering way and pulling up, how hard it can lean into a bend, and how fast it wheels where it stands, radians a tick. */
const GATHERS = 9 / 900, PULLS = 14 / 900, GRIPS = 12 / 900, WHEELS = 0.095, /** Metres a tick with its quarry behind it: a walk, until its head is round. */ WALKS = 0.045;
/** Metres a tick a blow moves it. */
const ROCKS = 0.03;
/** Ticks it waits where it has no room, before it goes by the way its rider was put. */
const HELD = 24;
/** Radians off its way from which it has to turn round. */
const ROUND = 1.2;
/**
 * Half a ton. Whoever moves its rider says where he would be: it goes there head first, in a bend, and never sideways or backwards.
 * An order to be where he is already means stand: it pulls up, and then it turns to where he looks. `stride` below nothing: ticks without room.
 */
function weigh(g: Game, i: number, X: number, Z: number, was: number) {
  const a = g.s.army, b = a.view, w = g.world, dx = b.x[i] - X, dz = b.z[i] - Z, far = Math.hypot(dx, dz), last = Math.max(0, a.stride[i]), held = Math.max(0, -a.stride[i]);
  const stands = far < 0.02 || (a.turnX[i] === b.x[i] && a.turnZ[i] === b.z[i]), to = stands ? (last > WALKS ? was : b.yaw[i]) : Math.atan2(-dx, -dz), off = between(was, to),
    most = Math.min(WHEELS, GRIPS / Math.max(last, 0.01)), eased = Math.max(-most, Math.min(most, off * 0.35)), y = b.y[i], walls = w.boxes.length > 0 || !!w.lot || !!w.boats?.length;
  const side = Math.sign(off) || 1, free = !walls || fits(w, X, y, Z, was),
    /** What he wants lies behind it. Bending away from that is no way out: it nodded from side to side in a corner for eight seconds. It backs out, a few steps at once, until its head comes round. */
    round = free && !stands && Math.abs(off) > ROUND;
  const back = () => [side * 0.035, 0, -side * 0.035].some((r) => {
    const x = X + Math.sin(was + r) * BACK, z = Z + Math.cos(was + r) * BACK, floor = w.groundHeight(x, z, y + 0.42);
    if (Math.abs(floor - y) > 0.42 || !fits(w, x, y, z, was + r)) return false;
    [b.x[i], b.y[i], b.z[i], b.yaw[i], a.stride[i]] = [x, floor, z, was + r, -held - 1];
    return true;
  });
  if (round && held && held < BACKS && back()) return;
  for (const bend of round ? [eased, most * side] : [eased, most * side, -most * side]) {
    const yaw = was + bend, left = Math.abs(between(yaw, to)), wish = stands ? 0 : left < 0.5 ? far : Math.max(Math.min(far, WALKS), far * Math.cos(left)),
      go = Math.max(last - PULLS, Math.min(last + GATHERS, wish)), step = go < 0.004 ? 0 : go, x = X - Math.sin(yaw) * step, z = Z - Math.cos(yaw) * step, floor = w.groundHeight(x, z, y + 0.42);
    if ((step || (bend && free)) && walls && !fits(w, x, y, z, yaw) || step && Math.abs(floor - y) > 0.42) continue;
    [b.x[i], b.y[i], b.z[i], b.yaw[i], a.stride[i]] = [x, floor, z, yaw, step];
    return;
  }
  if (round && back()) return;
  // No room that way. It stands and wheels, and after a while it goes where he was going to be put, at a walk.
  a.stride[i] = -held - 1;
  const k = held < HELD ? 0 : Math.min(1, WALKS / (far || 1));
  b.x[i] = X + dx * k;
  b.z[i] = Z + dz * k;
  const yaw = was + Math.max(-WHEELS, Math.min(WHEELS, off * 0.35));
  b.yaw[i] = free && !k && !fits(w, X, y, Z, yaw) ? was : yaw;
}
/** Everybody who sits on a horse, in this tick. */
const riders: number[] = [];
/** From its nose to its tail. Only head and neck were asked for: beside another one it swung its croup into it when it turned. */
const SPINE = [HEAD * 0.8, HEAD * 0.4, 0, -CROUP * 0.5, -CROUP];
/** How deep it is in another horse, metres. Whoever has the lower number goes first, and the other one waits for him; `all`: but he, too, looks round before he wheels where he stands. */
function crowded(g: Game, i: number, x: number, z: number, yaw: number, all = false) {
  const a = g.s.army,
    b = a.view;
  let deep = 0;
  for (const j of riders) {
    if (j === i) continue;
    if (j > i && !all) break;
    if (Math.abs(b.y[j] - b.y[i]) > 1.5 || (b.x[j] - x) ** 2 + (b.z[j] - z) ** 2 > 7) continue;
    const s = Math.sin(b.yaw[j]),
      c = Math.cos(b.yaw[j]);
    for (const far of SPINE) {
      const dx = x - Math.sin(yaw) * far - b.x[j],
        dz = z - Math.cos(yaw) * far - b.z[j],
        along = Math.max(-CROUP, Math.min(HEAD, -dx * s - dz * c));
      deep = Math.max(deep, BESIDE - Math.hypot(dx + s * along, dz + c * along));
    }
  }
  return deep;
}

/** The least turn from `was` with which it stands free here, radians, or nothing. */
function clears(w: World, x: number, y: number, z: number, was: number) {
  for (let k = 0; k <= 12; k++)
    for (const side of k ? [1, -1] : [1]) if (fits(w, x, y, z, was + side * k * 0.13)) return side * k * 0.13;
}

/** A place further along the way to whoever he is after, with room for the whole horse, if nobody sees him here or there. */
function further(g: Game, i: number): [x: number, y: number, z: number, yaw: number] | undefined {
  const { land, world: w, crowd } = g, { x, y, z, yaw } = g.s.army.view, at = [x[i], y[i], z[i]] as const;
  if (!land || !outside(g, ...at)) return;
  const from = land.near([...at], 2);
  if (from < 0) return;
  for (const k of (crowd.flows[crowd.near[i]]?.field?.way(from, 26) ?? []).slice(4)) {
    const p = land.point(k), turn = clears(w, ...p, yaw[i]);
    if (turn !== undefined && !shut(w, ...p, true) && outside(g, ...p)) return [...p, yaw[i] + turn];
  }
  return;
}

/** Once a tick, after everybody who moves riders. In a mission with `firmHorses` a horse never squeezes through: it goes back, or on where nobody sees it. */
export function stable(g: Game) {
  const a = g.s.army,
    b = a.view,
    w = g.world,
    firm = !!g.mission.firmHorses,
    heavy = !!g.mission.heavyHorses,
    walls = w.boxes.length > 0 || !!w.lot || !!w.trees || !!w.boats?.length;
  riders.length = 0;
  for (let i = 0; i < b.count; i++) if (b.flags[i] & RIDER && a.hp[i] > 0) riders.push(i);
  for (const i of riders) {
    if (a.thrown[i] || a.stun[i]) {
      // A blow rocks a commander in his saddle. It does not send his horse sideways across the ground like a man on foot.
      if (heavy && a.boss[i] && a.rein[i]) {
        const dx = b.x[i] - a.reinX[i], dz = b.z[i] - a.reinZ[i], k = Math.min(1, ROCKS / (Math.hypot(dx, dz) || 1));
        a.reinX[i] = b.x[i] = a.reinX[i] + dx * k;
        a.reinZ[i] = b.z[i] = a.reinZ[i] + dz * k;
        b.y[i] = w.groundHeight(b.x[i], b.z[i], b.y[i] + 0.42);
        b.yaw[i] = a.rein[i];
        if (b.anim[i] === anim.knockdown) b.anim[i] = anim.stagger;
        a.stride[i] = 0;
        continue;
      }
      // Nor into a wall: whoever was knocked against the rail of the bowl stood with half a horse in it for up to a minute. It stops where it still has room.
      if (walls && !a.thrown[i]) {
        const x = b.x[i], y = b.y[i], z = b.z[i], yaw = b.yaw[i];
        if (fits(w, x, y, z, yaw)) [a.reinX[i], a.reinZ[i]] = [x, z];
        else if ((x - a.reinX[i]) ** 2 + (z - a.reinZ[i]) ** 2 < 1 && fits(w, a.reinX[i], y, a.reinZ[i], yaw)) [b.x[i], b.z[i]] = [a.reinX[i], a.reinZ[i]];
      }
      a.rein[i] = a.stride[i] = 0;
      continue;
    }
    // Put somewhere, or since the last tick.
    if (heavy && !a.climb[i]) {
      if (a.rein[i] && (b.x[i] - a.reinX[i]) ** 2 + (b.z[i] - a.reinZ[i]) ** 2 < PUT * PUT) weigh(g, i, a.reinX[i], a.reinZ[i], a.rein[i]);
      else a.stride[i] = 0;
    }
    // A commander, a patrol, whoever the story leads: somebody else knows his way and counts on him being there. He is never held, only his horse turns out of the wall.
    // The exit path is shared with men on foot. A retreating rider
    // still needs room to turn round columns and follow the horse ahead.
    const leaving = firm && b.pose[i] === FLEES && (!a.herd[i] || a.exiting[i]);
    if (a.boss[i] || ((a.herd[i] || b.pose[i]) && !leaving)) {
      if (walls && !fits(w, b.x[i], b.y[i], b.z[i], b.yaw[i])) {
        const t = clears(w, b.x[i], b.y[i], b.z[i], b.yaw[i]);
        if (t !== undefined && Math.abs(t) < LEANS) b.yaw[i] = between(0, b.yaw[i] + t);
      }
      a.pinned[i] = a.backs[i] = a.tight[i] = 0;
      a.rein[i] = heavy ? b.yaw[i] || 1e-6 : 0;
      a.reinX[i] = b.x[i];
      a.reinZ[i] = b.z[i];
      continue;
    }
    const x = b.x[i],
      y = b.y[i],
      z = b.z[i],
      wants = b.yaw[i],
      put = !a.rein[i] || (x - a.reinX[i]) ** 2 + (z - a.reinZ[i]) ** 2 > PUT * PUT,
      was = put ? wants : a.rein[i],
      X = put ? x : a.reinX[i],
      Z = put ? z : a.reinZ[i],
      far = Math.hypot(x - X, z - Z),
      first = riders[0] === i,
      // Already in another one, he may get out again.
      deep = first ? 0 : crowded(g, i, X, Z, was),
      room = (px: number, pz: number, yaw: number) => !walls || fits(w, px, y, pz, yaw),
      free = (px: number, pz: number, yaw: number) => first || crowded(g, i, px, pz, yaw) <= Math.max(0, deep),
      floor = (px: number, pz: number) => Math.abs(w.groundHeight(px, pz, y + 0.42) - y) < 0.42;
    const turn = between(was, wants),
      eased = heavy || Math.abs(turn) < 0.02 ? wants : was + Math.max(-FASTEST, Math.min(FASTEST, turn * EASE));
    let px = x,
      pz = z,
      yaw = eased,
      held = false;
    // Whoever moves him has got nowhere for a while.
    const stuck = far < 0.012 && a.jam[i] > STUCK,
      hx = a.freeX[i] - X,
      hz = a.freeZ[i] - Z,
      home = Math.hypot(hx, hz);
    if (put || home > 12) a.tight[i] = 0;
    if (!firm && a.tight[i] > WAIT && home > GONE) a.tight[i] = 0;
    if (a.tight[i]) a.tight[i]--;
    if (a.tight[i] > WAIT - 60 && a.tight[i] <= WAIT && home > 0.12) {
      // It was a dead end. Back the way it came.
      [px, pz] = [X + (hx / home) * 0.1, Z + (hz / home) * 0.1];
      const t = clears(w, px, y, pz, was) ?? 0;
      yaw = was + Math.max(-FASTEST, Math.min(FASTEST, t));
      if (firm && !room(px, pz, yaw) && room(X, Z, was)) [px, pz, yaw] = [X, Z, was];
      a.backs[i] = 0;
    }
    // Out in the open nothing changes for him.
    // Whoever was held a moment ago looks ahead before he goes on: he backed off, rode straight at the same column and backed off again.
    else if ((firm || a.pinned[i] < PATIENT) && (a.backs[i] || stuck || (a.pinned[i] && far > 0.012) || !room(x, z, eased) || !free(x, z, eased))) {
      const stood = room(X, Z, was);
      if (!stood) {
        // It was put into something, or something was put on it. Out again, whichever way he goes.
        a.backs[i] = 0;
        const here = clears(w, x, y, z, was),
          turn = here ?? clears(w, X, y, Z, was);
        if (turn !== undefined) {
          yaw = was + Math.max(-FASTEST, Math.min(FASTEST, turn));
          if (here === undefined) [px, pz] = [X, Z];
        } else {
          // Not by turning alone: to the nearest place that has air for it, and always looked for in the same order, so that it stays with it.
          out: for (const d of firm ? [0.5, 1, 1.6, 2.4] : [0.5, 1, 1.6])
            for (let k = 0; k < 8; k++) {
              const ex = Math.sin((k * Math.PI) / 4),
                ez = Math.cos((k * Math.PI) / 4),
                sx = X + ex * d,
                sz = Z + ez * d;
              if (shut(w, sx, y, sz, firm) || w.blocked(X + ex * 0.08, y + 0.4, Z + ez * 0.08, 0.42, 2) || !floor(sx, sz)) continue;
              const t = clears(w, sx, y, sz, was);
              if (t === undefined) continue;
              [px, pz, yaw] = [X + ex * 0.08, Z + ez * 0.08, was + Math.max(-FASTEST, Math.min(FASTEST, t))];
              break out;
            }
        }
      } else if (far < 0.012 && !stuck && (Math.abs(turn) < 0.1 || room(X, Z, eased))) {
        [px, pz] = [X, Z];
        yaw = room(X, Z, eased) && free(X, Z, eased) ? eased : was;
      } else {
        // Where he wants to go, and which bend gets it there with head and croup.
        // Whoever only turns is about to go there, and there is no room to turn: he goes a little already.
        const turns = far < 0.012,
          to = turns ? wants : Math.atan2(X - x, Z - z);
        let best = Infinity,
          bend = 0;
        if (!a.backs[i])
          for (const way of WAYS) for (const r of BENDS) {
            if (!r && way !== WAYS[0]) continue;
            let qx = X,
              qz = Z,
              q = was,
              clear = 0,
              last = 0;
            for (let k = 0; k < LOOKS.length; k++) {
              const d = LOOKS[k] - last, turns = (r * way[k] * d) / 0.13;
              last = LOOKS[k];
              q += turns;
              // Along the middle of this piece of the bend.
              qx -= Math.sin(q - turns / 2) * d;
              qz -= Math.cos(q - turns / 2) * d;
              if (!room(qx, qz, q) || shut(w, qx, y, qz, firm)) break;
              clear++;
            }
            if (!clear) continue;
            const cost = Math.abs(between(q, to)) + (LOOKS.length - clear) * 1.1 + Math.abs(r - a.bend[i]) * 1.5;
            if (cost < best) [best, bend] = [cost, r];
          }
        const pace = turns ? 0.05 : Math.min(far, 0.3),
          ahead = was + bend * Math.min(FASTEST / Math.abs(bend || 1), pace / 0.13),
          ax = X - Math.sin(ahead) * pace,
          az = Z - Math.cos(ahead) * pace;
        if (best < Infinity && room(ax, az, ahead) && free(ax, az, ahead) && floor(ax, az)) {
          [px, pz, yaw] = [ax, az, ahead];
          a.bend[i] = bend;
          held = best > 2.6;
        } else {
          // No room in front. Back, and with its head already round to where he wants to go.
          held = true;
          const side = Math.sign(between(was, to)) || 1,
            back = [side * 0.035, 0, -side * 0.035].find((r) => {
              const bx = X + Math.sin(was + r) * BACK,
                bz = Z + Math.cos(was + r) * BACK;
              return room(bx, bz, was + r) && floor(bx, bz) && !shut(w, bx, y, bz, firm);
            });
          // Or it turns where it stands, if it can, to that side or right round the other way.
          const round = a.backs[i] ? undefined : [side, -side].map((q) => q * PIVOT).find((r) => Math.abs(between(was, to)) > 0.2 && r * a.bend[i] >= 0 && room(X, Z, was + r) && crowded(g, i, X, Z, was + r, true) <= Math.max(0, crowded(g, i, X, Z, was, true)));
          [px, pz, yaw] = [X, Z, was];
          if (round !== undefined) {
            yaw = was + round;
            a.bend[i] = round;
          } else {
            // Behind another horse he waits. From anything else he backs off.
            if (!a.backs[i] && (best === Infinity || free(ax, az, ahead))) a.backs[i] = BACKS;
            if (back !== undefined && a.backs[i]) [px, pz, yaw] = [X + Math.sin(was + back) * BACK, Z + Math.cos(was + back) * BACK, was + back];
            a.backs[i] = back === undefined ? 0 : Math.max(0, a.backs[i] - 1);
            a.bend[i] = 0;
          }
        }
      }
    }
    // Squeezing through, it still keeps its head where there is air.
    else if (!firm && a.pinned[i] >= PATIENT && walls) {
      const t = clears(w, x, y, z, was);
      if (t !== undefined) yaw = was + Math.max(-FASTEST, Math.min(FASTEST, Math.abs(t) < 0.01 && fits(w, x, y, z, eased) ? eased - was : t));
    }
    // A narrow turn on the way out can put a column beside its flank:
    // neither end can swing round until it takes a short step to the side.
    if (leaving && a.exiting[i] && held && px === X && pz === Z && yaw === was && far > 0.01) {
      for (const side of [0.06, -0.06]) {
        const sx = X + Math.cos(was) * side, sz = Z - Math.sin(was) * side;
        if (!room(sx, sz, was) || !room(sx, sz, eased) || !free(sx, sz, eased) || !floor(sx, sz)) continue;
        [px, pz, yaw] = [sx, sz, eased];
        break;
      }
    }
    if (px !== x || pz !== z) {
      b.x[i] = px;
      b.z[i] = pz;
      // Turning the reins can move him beyond a ledge. Let armyTick
      // continue the fall instead of snapping him to the lower floor.
      const ground = w.groundHeight(px, pz, y + 0.42);
      if (ground >= y - 0.42) b.y[i] = ground;
    }
    b.yaw[i] = yaw = between(0, yaw);
    a.rein[i] = yaw || 1e-6;
    if (walls && a.pinned[i] >= LEANS_ON && a.pinned[i] % LEANS_ON === 0) breaks(g, px, y, pz, yaw);
    a.reinX[i] = px;
    a.reinZ[i] = pz;
    if (firm) {
      // It never goes through. Held for too long he gives this way up, goes back and looks for another one; and if nobody sees him, he has already found it.
      a.pinned[i] = held ? Math.min(a.pinned[i] + 1, a.tight[i] ? PATIENT - 1 : PATIENT) : Math.max(0, a.pinned[i] - 1);
      const tired = a.pinned[i] >= PATIENT;
      if (tired || (a.pinned[i] >= PATIENT - 1 && (g.s.time + i) % 30 === 0)) {
        const to = a.exiting[i] ? undefined : further(g, i);
        if (to) {
          [b.x[i], b.y[i], b.z[i], b.yaw[i]] = to;
          a.rein[i] = a.jam[i] = a.tight[i] = a.pinned[i] = 0;
          continue;
        }
        if (tired) [a.pinned[i], a.tight[i], a.jam[i]] = [0, WAIT, 60];
      }
    }
    // Held for too long he squeezes through: better a nose in a hedge for a moment than a rider who stands there for good.
    else if (a.pinned[i] >= PATIENT) {
      a.pinned[i] = a.pinned[i] >= PATIENT + SQUEEZE || far < 0.012 ? 0 : a.pinned[i] + 1;
      if (!a.pinned[i]) a.tight[i] = WAIT + TRIAL;
    } else a.pinned[i] = held ? Math.min(a.pinned[i] + 1, a.tight[i] ? PATIENT - 1 : PATIENT) : Math.max(0, a.pinned[i] - 1);
    if (put || (!a.pinned[i] && !a.tight[i] && !held)) {
      a.freeX[i] = px;
      a.freeZ[i] = pz;
    }
    // And he looks for another way, like everybody who gets no further (recovery.ts).
    if (a.pinned[i] > 16) a.jam[i] = Math.max(a.jam[i], Math.min(60, a.pinned[i]));
  }
}
