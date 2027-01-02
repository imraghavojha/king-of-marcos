import { easeGap, easeTell } from './ease.ts';
import { hideByCar } from './car-cover.ts';
import { freePosition } from '../shared/movement.ts';
import { watched } from './entrance.ts';
import { backOff, balk, recover, separate } from './recovery.ts';
import { pose, poses, changeRole, bossIndex } from './roles.ts';
import { BOSSES, HOUSES_OF, bossLook, packLook, stageForDay } from '../shared/look.ts';
import { teams, utility, tactics, specialStrike } from './specialists.ts';
import { TICK_DT as dt, UNITS } from '../shared/constants.ts';
import type { PlayerState, Vec3 } from '../shared/types.ts';
import { anim as A, unit as U, ACTIVE, engines, counter } from './state.ts';
import type { Spawn } from './mission.ts';
import type { Game } from './index.ts';
import { slot } from './slots.ts';
import { explode, hurt, launch, wound } from './combat.ts';
import { HOLD, hold, nerveTick, restless, ringing, shelter, standing } from './nerve.ts';
import { shove, spareHim } from './jostle.ts';
import { overEdge, past } from './stray.ts';
import { draws, lands, ridden, through } from './lance.ts';
import { flying, shy, topple } from './kick.ts';
import { heeding } from './heed.ts';
import { dazed } from './toss.ts';
import { lureTick } from './lure.ts';
import { called, phoneTick } from './phone.ts';
import { aside, flanked } from './truck.ts';
import { hauling, hookTick } from './hook.ts';
import { AT, behind, CRY, crowdIn, crowdTick, dares, guardOf, knock, pressing, pushed, rules, station, unstack, unstackPosed, warned } from './pressure.ts';
import { apart, clinging, dropping, hurl, mayHurl, slabTick, FALLS, STARTS } from './slabs.ts';
import { crewFactor } from './difficulty.ts';
import { bandAims, bandErrand, bandPlace, bandStrikes, bandTick } from './bands.ts';
import { controlTick, mayControl, netsLeft, reach as reachFor, resting, spared, took } from './control.ts';
import { herdTick } from './herd.ts';
import { inHand, legsHeld } from './hand.ts';
import { dress } from './armour.ts';
import { lookoutTick } from './lookout.ts';
import { merciful, mercyTick } from './mercy.ts';
import { chase, runsFrom, strikeOnTheRun } from './chase.ts';
import { GONE, HAND, KNEE, kneeling, LEGS, legsLeft, rearm, rising, shoved, sway } from './body.ts';
import { spaceTick } from './space.ts';
import { conduct, mannered, mannerTick, nerveless, offAgain, TEAM, teamOf, type Conduct } from './manner.ts';
import { onHisWay } from './rank.ts';
import { flankPlace, follow, secondTick, warnLine } from './second.ts';
import { askew, glide, slid, slideTrunk } from './slide.ts';
import { roundTrunks, THICK } from '../shared/trunks.ts';
import { witsTick } from './wits.ts';
import { squadMove, weave } from './squad.ts';
import { wallTick } from './walls.ts';
import { driveTick, goRound } from './drive.ts';
import { campOf, frontTick, holdBack, inFront, leanOf, Mood, narrow } from './front.ts';
import { breakIn, flank as wayRound, waysTick } from './ways.ts';
import { besideCar } from './horse-car.ts';
import { fit, heed, horsey, storm, stretch, nudge } from '../shared/stride.ts';
import { gait } from '../shared/gait.ts';
import { carryOn, face, gear, keep, legs, nearing, uphill, went } from './legs.ts';

// HP, pace, reach, telegraph ticks and damage. A new wire id must specify all five.
const profiles: Record<(typeof UNITS)[number], [number, number, number, number, number]> = {
  levy: [80, 3.65, 1.68, 19, 17],
  manAtArms: [100, 2.35, 1.87, 21, 21],
  spearman: [90, 3.1, 3.45, 18, 25],
  crossbowman: [80, 2.7, 55, 29, 34],
  longbowman: [75, 2.6, 68, 36, 21],
  knight: [112, 3.05, 2.18, 25, 34],
  penitent: [92, 5.55, 1.9, 13, 18],
  cavalry: [145, 9.4, 4, 15, 40],
  sapper: [88, 3.5, 2.2, 43, 82],
  firePot: [78, 3, 21, 28, 38],
  dog: [48, 6.35, 1.45, 13, 12],
  drummer: [78, 2.35, 1.4, 24, 12],
  priest: [76, 2.2, 1.6, 26, 10],
  bearer: [84, 2.6, 1.6, 23, 14],
  sergeant: [105, 3.25, 2, 18, 23],
  engineer: [82, 2.5, 1.7, 22, 16],
  boss: [340, 3.8, 2.5, 22, 36],
  pavise: [85, 2.4, 50, 33, 34],
  hookman: [89, 3.45, 12, 25, 11],
  netter: [72, 3.9, 14, 22, 11],
  falconer: [71, 3.6, 1.6, 16, 12],
  siphoneer: [82, 2.85, 8, 29, 17],
  climber: [76, 4.4, 2.1, 15, 19],
  hornblower: [72, 3.4, 1.5, 16, 12],
  censer: [76, 3.6, 1.5, 18, 11],
  duelist: [106, 4, 2.4, 17, 27],
  lantern: [73, 3.8, 14, 23, 10],
  porter: [109, 1.95, 17, 34, 38],
  surgeon: [70, 3.6, 1.6, 18, 10],
  looter: [70, 5, 1.6, 21, 13],
};
const column = (k: number) => UNITS.map((id) => profiles[id][k]);
const hp = column(0),
  speed = column(1),
  reach = column(2),
  wind = column(3),
  damage = column(4);
/** Health of each kind of man. */
export const strength: readonly number[] = hp;
/** Cosine from which on his way is no retreat, and how much faster one runs who goes by himself. See `storm`. */
const TOWARDS = -0.4,
  MORE = 1.35;
/** A rider whose band sends him through strikes in passing. His horse does not stop for it. */
function rideOn(g: Game, i: number) {
  const b = g.s.army.view,
    to = bandPlace(g, i);
  if (!to || !to.pace) return;
  const dx = to.x - b.x[i],
    dz = to.z - b.z[i],
    d = Math.max(0.01, Math.hypot(dx, dz)),
    fast = fit(Math.min(9.5, to.pace));
  legs(g, i, (dx / d) * fast, (dz / d) * fast);
  const k = Math.min(1, (Math.hypot(went.x, went.z) * dt) / d),
    X = b.x[i] + dx * k,
    Z = b.z[i] + dz * k,
    Y = g.world.groundHeight(X, Z, b.y[i] + 0.41);
  if (Math.abs(Y - b.y[i]) > 0.42 || g.world.blocked(X, Y, Z, 0.42, 2.3)) return;
  keep(g, i, (X - b.x[i]) / dt, (Z - b.z[i]) / dt);
  b.x[i] = X;
  b.y[i] = Y;
  b.z[i] = Z;
}
/** Metres within which a thief is as good as caught. */
const COLLAR = 2.6;
function range(g: Game, i: number) {
  const a = g.s.army,
    b = a.view,
    u = b.unit[i];
  if (b.flags[i] & 8) return reach[U.cavalry];
  if (b.engine[i]) return engineReach[b.engine[i]];
  // What he had in his hand lies on the ground.
  if (a.maimed[i] & HAND) return 1.3;
  // A thief whom somebody has by the collar uses his club, not the gun in his sack.
  if (u === U.looter && a.loot[i] && g.crowd.distance[i] >= COLLAR && (g.mission.armedLooters ?? (g.mission.day ?? 0) >= 8)) return 38;
  // His door is a wall he pushes with. He never throws it: 25 kg do not sail across a hall.
  if (u === U.porter) return 2.4;
  if (u === U.lantern && a.deployed[i]) return 1.9;
  // Out of nets he has a club.
  if (u === U.netter && !netsLeft(g)) return 1.7;
  if (u === U.siphoneer && a.disabled[i]) return 1.7;
  return reach[u];
}
const engineReach = [0, 125, 92, 3.2, 2, 2],
  engineHealth = [0, 310, 235, 360, 520, 260];

/** A slope, a kerb, a flight of steps: so far from the written height he may be put down. More than that is the foot of a wall. */
const LEVEL = 1.3;
/** Where the soles of a man are who is put down. The height of the middle of his group is only where to look for the floor: on a slope
 * everybody else used to hang in the air. Whoever would stand beyond an edge comes back towards the middle. A place written far
 * above every floor we know stays as it is: he hangs on a ladder, stands on something that is only drawn, or is about to fall. */
function soles(g: Game, spec: Spawn, i: number, x: number, y: number, z: number) {
  const v = g.s.army.view,
    w = g.world,
    X = v.x[i],
    Z = v.z[i],
    floor = w.groundHeight(X, Z, y + 0.41);
  // The deck of a boat and the depth of a diver are given, and deep water carries.
  if (spec.held || spec.deck || spec.diver || spec.submerged || floor >= y || w.waterHeight(X, Z) > floor + w.swimDepth(X, Z)) return Math.max(y, floor);
  // From the sky: on the topmost floor there is.
  if (y > 1e5) return floor;
  const middle = w.groundHeight(x, z, y + 0.41);
  if (y - middle > LEVEL) return y;
  if (floor > middle - LEVEL) return floor;
  const far = Math.hypot(X - x, Z - z);
  for (let d = far - 0.49; d > 0; d -= 0.49) {
    const px = x + ((X - x) * d) / far,
      pz = z + ((Z - z) * d) / far,
      h = w.groundHeight(px, pz, y + 0.41);
    if (h <= middle - LEVEL || w.blocked(px, h, pz, 0.28, 1.66)) continue;
    v.x[i] = px;
    v.z[i] = pz;
    return h;
  }
  return y;
}
/** From man to man where they stand on guard, metres: a heater shield and the elbow that holds it. Nearer, each stands in the next one's shield. */ export const ROOM = 0.8;
const GUARD = poses.indexOf('guard');
const ON_FEET = new Set<string>(['guard', 'talk', 'spectate', 'flee', 'patrol']);
export function spawn(g: Game, spec: Spawn) {
  const s = g.s,
    a = s.army,
    v = a.view,
    engine = engines.indexOf(spec.unit as (typeof engines)[number]) + 1;
  if (spec.boss) {
    const existing = bossIndex(g, spec.boss);
    if (existing >= 0) {
      // Successive mounted passes share a rider. Turn onto the new
      // bearing in place rather than snapping the horse back to its mark.
      if (spec.role === 'mounted' && v.flags[existing] & 8) {
        g.runtime.act({ turnBoss: spec.boss, toward: spec.at, charge: true });
      } else changeRole(g, existing, spec.role ?? 'foot', spec.at);
      if (spec.pose) pose(g, existing, spec.pose);
      return;
    }
  }
  const u = engine ? U.engineer : U[spec.unit as keyof typeof U];
  const count = Math.round(
    (spec.count ?? 1) * (spec.fixed || engine || u === U.boss ? 1 : g.mission.acts ? crewFactor(s.players.length) : 1 + 0.55 * Math.max(0, s.players.length - 1)),
  );
  const [x, y, z] = g.point(spec.at),
    yaw = spec.yaw ?? 0;
  const spacing = engine ? 3 : u === U.cavalry ? 1.9 : 0.98;
  let group = a.groups.indexOf(spec.group ?? '');
  if (group < 0) group = a.groups.push(spec.group!) - 1;
  const contingent = spec.contingent ?? g.mission.contingent;
  const houses = contingent ? HOUSES_OF[contingent] : null;
  const house = houses ? houses[(group || s.seed) % houses.length] : 0;
  const width = Math.min(32, Math.ceil(Math.sqrt(count * 2)));
  for (let n = 0; n < count && (v.count < v.id.length || a.run); n++) {
    const i = slot(g),
      side = ((n % width) - (Math.min(width, count) - 1) * 0.5) * spacing,
      row = Math.floor(n / width) * spacing;
    v.unit[i] = u;
    v.engine[i] = engine;
    v.yaw[i] = yaw;
    const seed = g.random() & 65535;
    v.look[i] =
      spec.boss === 'champion'
        ? bossLook(stageForDay(g.mission.day ?? 0), 'champion', spec.role !== 'mounted')
        : contingent || spec.boss || g.mission.day !== undefined
          ? packLook(stageForDay(g.mission.day ?? 0), house, spec.boss ? BOSSES.indexOf(spec.boss) : seed)
          : seed;
    v.x[i] = x + side * Math.cos(yaw) + row * Math.sin(yaw);
    v.z[i] = z + row * Math.cos(yaw) - side * Math.sin(yaw);
    v.y[i] = soles(g, spec, i, x, y, z);
    // On a cart, a bench or a plank that the world does not know: his scene holds him up there as long as he keeps his pose (authority.ts).
    if (spec.pose && !spec.deck && v.y[i] - g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.41) > 0.45) g.s.counters[`props/${v.id[i]}`] = 1;
    if (!engine && !spec.deck && !spec.diver && !spec.boss) {
      // Rows can straddle a wall even when their authored centre is clear, and two groups can
      // be given the same place. Resolve only on admission, before an actor has been seen.
      const ox = v.x[i],
        oz = v.z[i],
        oy = v.y[i],
        // Blocks written side by side used to stand in each other like two combs. Who talks, sits or looks on may stand nearer.
        rank = spec.pose === 'guard',
        free = (x: number, y: number, z: number, elbows = rank) => {
          for (let j = 0; j < v.count; j++)
            if (j !== i && a.hp[j] > 0 && Math.abs(v.y[j] - y) < 1.2 && (v.x[j] - x) ** 2 + (v.z[j] - z) ** 2 < (elbows && v.pose[j] === GUARD ? (ROOM - 0.03) ** 2 : 0.3)) return false;
          return true;
        },
        // Somebody in a pose stands where he was written, also right at a wall. But not in the kerb he hung over until now, and
        // nobody who is on his feet in the middle of a column. Who sits, eats or works may well have a chair or a bench round him.
        room = !spec.pose || oy < y - 0.1 ? 0.28 : ON_FEET.has(spec.pose) ? 0.12 : 0,
        walled = room > 0 ? g.world.blocked(ox, oy, oz, room, 1.66) :
          // Not in the middle of a column, a parked car or a piece that has come down, though: a chair is furniture.
          g.world.blocked(ox, oy + 0.15, oz, 0.05, 0.9) && !(g.world.stopped >= 0 && g.world.boxes[g.world.stopped].panel.furnishing);
      const settle = (x: number, y: number, z: number, elbows: boolean, step: number, ways: number, rise: number) => {
        for (let n = 0; n < (2.4 / step) * ways; n++) {
          const radius = step * (1 + Math.floor(n / ways)),
            angle = ((n % ways) * 2 * Math.PI) / ways;
          const nx = x + radius * Math.sin(angle),
            nz = z + radius * Math.cos(angle),
            ny = g.world.groundHeight(nx, nz, y + 0.41);
          if (Math.abs(ny - y) > rise || !free(nx, ny, nz, elbows) || g.world.blocked(nx, ny, nz, 0.28, 1.66)) continue;
          v.x[i] = nx;
          v.z[i] = nz;
          v.y[i] = ny;
          return;
        }
      };
      // First out of the wall or out of somebody, as always: a scene counts on that place.
      if (walled || !free(ox, oy, oz, false)) settle(ox, oy, oz, false, 0.48, 8, 0.65);
      // Then, in a rank, aside from his neighbour by as little as will do, and never up a step for it. Where there is no room within two and a half metres he stands closer.
      if (rank && !free(v.x[i], v.y[i], v.z[i])) settle(v.x[i], v.y[i], v.z[i], true, 0.2, 12, 0.3);
    }
    v.shield[i] = u === U.manAtArms || u === U.porter || engine === 5 ? 15 : 0;
    v.flags[i] =
      (v.shield[i] ? 1 : 0) |
      (u === U.cavalry ? 8 : 0) |
      (teams.indexOf(spec.contingent ?? g.mission.contingent ?? '') << 5);
    dress(g, i);
    a.group[i] = group;
    a.rank[i] = side;
    a.passive[i] = spec.passive ? 1 : 0;
    a.hp[i] = a.max[i] = engine ? engineHealth[engine] : hp[u];
    a.morale[i] = u === U.levy ? 38 : u === U.knight ? 90 : 62;
    a.delay[i] = v.look[i] % 12;
    a.aimAfter[i] = 0;
    if (s.director.recovering && s.players.length === 1 && (u === U.firePot || u === U.longbowman)) a.delay[i] += 150;
    if (spec.boss) a.boss[i] = BOSSES.indexOf(spec.boss) + 1;
    if (spec.role) changeRole(g, i, spec.role);
    if (spec.pose) pose(g, i, spec.pose);
    if (spec.diver || spec.submerged) a.diver[i] = spec.submerged ? 2 : 1;
    if (spec.deck) {
      const boat = s.vehicles.find((v) => v.tag === spec.deck);
      if (boat) {
        a.deck[i] = boat.id + 1;
        v.y[i] = boat.position[1] + 0.45;
      }
    }
  }
}

/** A posed man who has had enough: away from the nearest player, and along whatever is in the way. Every fourth tick. */
/** Is somebody up there already, or on his way to the same spot? Then this one waits. */
function taken(g: Game, i: number, x: number, y: number, z: number) {
  const a = g.s.army,
    b = a.view;
  for (let j = 0; j < b.count; j++) {
    if (j === i || !(a.hp[j] > 0)) continue;
    const X = a.climb[j] ? a.aimX[j] : b.x[j],
      Z = a.climb[j] ? a.aimZ[j] : b.z[j],
      Y = a.climb[j] ? a.aimY[j] : b.y[j];
    if ((X - x) ** 2 + (Z - z) ** 2 < 0.2 && Math.abs(Y - y) < 1) return true;
  }
  return false;
}
const conducted: Conduct = { x: 0, z: 0, pace: 0 };
const ASIDE = [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1];
/** So far down does somebody go in one step who runs for his life. */
const DROP = 1.2, DEADLY = 4;
/** Metres in four ticks. */
const STRIDE = 0.59;
/** Who is so near that a step may end in him: where he stands, or where his own step takes him. */
const beside: number[] = [];
function besides(g: Game, i: number, x: number, y: number, z: number) {
  const a = g.s.army,
    b = a.view;
  beside.length = 0;
  for (let j = 0; j < b.count; j++) {
    const dx = b.x[j] - x,
      dz = b.z[j] - z;
    if (dx > 1.7 || dx < -1.7 || dz > 1.7 || dz < -1.7 || j === i || !(a.hp[j] > 0) || Math.abs(b.y[j] - y) > 1.5) continue;
    const left = b.pose[j] === 7 && !a.herd[j] ? a.coast[j] : 0;
    beside.push(b.x[j] + a.glideX[j] * left, b.z[j] + a.glideZ[j] * left);
  }
}
/** The top of a rail or of a thin wall: it goes down on both sides, and nobody stands there. `low`: whatever is no higher than that is a floor. */
function thinTop(w: Game['world'], x: number, from: number, z: number, low: number) {
  const top = w.groundHeight(x, z, from);
  return top > low && [[0.22, 0], [0.16, 0.16], [0, 0.22], [-0.16, 0.16]].some(([u, v]) => w.groundHeight(x + u, z + v, top + 0.1) < top - 0.35 && w.groundHeight(x - u, z - v, top + 0.1) < top - 0.35);
}
/** Beyond the rail is a fall that kills, or a strip narrower than he is: the rail on its one side, and on the other the floor ends. Men fled over the railing of the new road in 2 and stood in it, on fourteen centimetres of planks nine metres up. */
function noRoom(w: Game['world'], x: number, top: number, z: number) {
  const floor = w.groundHeight(x, z, top + 0.1);
  if (floor < top - DEADLY) return true;
  // Across him, along four lines: how far it is to one side and to the other.
  for (const [u, v] of [[1, 0], [0, 1], [0.7, 0.7], [0.7, -0.7]]) {
    let wide = 0, drops = false;
    for (const side of [1, -1]) for (let m = 0.07; m < 0.56; m += 0.07) {
      const X = x + u * m * side, Z = z + v * m * side, falls = w.groundHeight(X, Z, floor + 0.41) < floor - DROP;
      drops ||= falls;
      if (falls || w.blocked(X, floor, Z, 0.03, 1.66)) break;
      wide += 0.07;
    }
    if (drops && wide < 0.5) return true;
  }
  return false;
}
/** No floor under him. Whoever stands at the very edge has one: his way there was added up in four parts, and may end a hair beyond it. */
function hangs(g: Game, x: number, y: number, z: number) {
  for (const [dx, dz] of [[0, 0], [0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1]]) if (g.world.groundHeight(x + dx, z + dz, y + 0.41) >= y - DROP) return false;
  return true;
}
/** Somebody stands there already. Only who gets further away from him by it may still go: else two who are in each other stay so. */
function full(x: number, z: number, X: number, Z: number) {
  for (let k = 0; k < beside.length; k += 2) {
    const then = (beside[k] - X) ** 2 + (beside[k + 1] - Z) ** 2;
    if (then < 0.2 && then <= (beside[k] - x) ** 2 + (beside[k + 1] - z) ** 2 + 1e-4) return true;
  }
  return false;
}
/** So often does he find no way, or only the one he came from, before he gives up; and so many steps long does he then stay down at least. Counted in `attempt`, which only those who fight need otherwise. */
const TRIES = 3,
  DOWN = 15;
const bearing = (p: number, q: number) => Math.abs(Math.atan2(Math.sin(p - q), Math.cos(p - q)));
/** There is no way out: he makes himself small and stays, instead of running to and fro between two walls. */
function giveUp(a: Game['s']['army'], i: number) {
  if (a.attempt[i] < TRIES && ++a.attempt[i] < TRIES) return;
  a.view.anim[i] = A.cower;
  a.view.phase[i] = 0.5;
}
function runFrom(g: Game, i: number) {
  const a = g.s.army,
    v = a.view,
    x = v.x[i],
    z = v.z[i];
  let best = Infinity,
    from = g.s.players[0].position;
  for (const { position } of g.s.players) {
    const d = (position[0] - x) ** 2 + (position[2] - z) ** 2;
    if (d < best) [best, from] = [d, position];
  }
  const away = Math.atan2(x - from[0], z - from[2]),
    ran = a.glideX[i] || a.glideZ[i] ? Math.atan2(a.glideX[i], a.glideZ[i]) : NaN,
    // Where it goes neither on nor back he keeps to the side he is already going to.
    side = bearing(ran, away) > 0.2 ? Math.sign(Math.sin(ran - away)) || 1 : i & 1 ? 1 : -1;
  // Nobody runs over an edge. Only a man whose own floor is gone comes down wherever there is one.
  const lowest = hangs(g, x, v.y[i], z) ? -Infinity : v.y[i] - DROP;
  // On the very rim he could not turn round any more.
  const toes = (angle: number, X: number, Z: number) => lowest === -Infinity || g.world.groundHeight(X + Math.sin(angle) * 0.25, Z + Math.cos(angle) * 0.25, v.y[i] + 0.41) >= lowest;
  besides(g, i, x, v.y[i], z);
  const down = a.attempt[i] >= TRIES;
  if (down && lowest > -Infinity && !full(x, z, x, z) && !g.world.blocked(x, v.y[i], z, 0.06, 1.6)) {
    v.phase[i] = 0.5;
    if (a.attempt[i] < TRIES + DOWN) return void a.attempt[i]++;
    // He gets up again only for a way that leads somewhere: three steps of it, away from the player or past him. Whoever was only in the way of others for a moment does not stay down for good.
    if (!ASIDE.slice(0, 5).some((turn) => [1, 2, 3].every((n) => {
      const X = x + Math.sin(away + turn * side) * STRIDE * n, Z = z + Math.cos(away + turn * side) * STRIDE * n, y = g.world.groundHeight(X, Z, v.y[i] + 0.41);
      return y >= lowest && toes(away + turn * side, X, Z) && !full(x, z, X, Z) && !g.world.blocked(X, y, Z, 0.25, 1.6);
    }))) return;
    // The next time it goes no further he is down at once.
    a.attempt[i] = TRIES - 1;
    v.anim[i] = A.flee;
  }
  // Where there is room, and a short step rather than none. Only somebody who was placed in the middle of a tent wall, with no way out of it, walks through it.
  for (const step of [STRIDE, STRIDE / 2, 0]) {
    if (!step && !g.world.blocked(x, v.y[i], z, 0.06, 1.6)) return giveUp(a, i);
    for (const turn of ASIDE) {
      const angle = away + turn * side,
        far = step || STRIDE,
        X = x + Math.sin(angle) * far,
        Z = z + Math.cos(angle) * far,
        y = g.world.groundHeight(X, Z, v.y[i] + 0.41);
      if (y < lowest || (step && !toes(angle, X, Z)) || (step && (full(x, z, X, Z) || g.world.blocked(X, y, Z, 0.25, 1.6)))) continue;
      if (step && bearing(angle, ran) > Math.PI / 2) {
        // Back again. Once or twice he tries that, then he sees that he is caught.
        giveUp(a, i);
        if (a.attempt[i] >= TRIES && !full(x, z, x, z)) return;
      }
      // In four parts, one a tick: all at once it was 18 metres a second, and then he stood for three.
      a.glideX[i] = (X - x) / 4;
      a.glideY[i] = (y - v.y[i]) / 4;
      a.glideZ[i] = (Z - z) / 4;
      a.coast[i] = 4;
      return;
    }
  }
}
function select(g: Game) {
  const s = g.s,
    a = s.army,
    v = a.view,
    c = g.crowd;
  c.bins.fill(0);
  if (v.count > ACTIVE) c.density.fill(0);
  c.buckets.fill(-1);
  c.attacks.fill(0);
  c.arrows.fill(0);
  c.ram.fill(0);
  c.count = 0;
  for (let i = 0; i < v.count; i++) {
    if (!a.hp[i]) {
      if (a.pile[i]) a.pile[i]--;
      v.phase[i] = Math.min(1, v.phase[i] + dt);
      continue;
    }
    // Whoever is in the air or on his back belongs to flying(), also if his mission has posed him again.
    if ((v.pose[i] && !a.thrown[i]) || a.diver[i] === 2) {
      const flees = v.pose[i] === 7 && !a.herd[i] && !inHand(g, i);
      // What was left of his own run is over when the mission takes him.
      if (!flees && v.pose[i] === 7 && !a.herd[i]) a.coast[i] = 0;
      if ((s.time + i) % 4 === 0) {
        v.phase[i] = (v.phase[i] + 0.08) % 1;
        if (flees) a.coast[i] = 0;
        if (flees && s.players.length) runFrom(g, i);
      }
      if (flees && a.coast[i]) {
        a.coast[i]--;
        v.x[i] += a.glideX[i];
        v.y[i] += a.glideY[i];
        v.z[i] += a.glideZ[i];
        // He turns while he runs, and not in one step.
        if (a.glideX[i] || a.glideZ[i]) {
          const turn = Math.atan2(a.glideX[i], a.glideZ[i]) + Math.PI - v.yaw[i];
          v.yaw[i] += Math.max(-0.6, Math.min(0.6, Math.atan2(Math.sin(turn), Math.cos(turn))));
        }
      }
      continue;
    }
    // In full battles spread the expensive route comparisons across four
    // ticks. Distance, combat and lost-target checks still run every tick.
    const preferred = a.preference[i] - 1;
    const keep =
      v.count > ACTIVE &&
      s.players.length > 1 &&
      (g.world.boxes.length || g.world.lot) &&
      (i + s.time) % 4 !== 0 &&
      s.players[preferred]?.health &&
      !v.engine[i];
    let d = Infinity,
      score = Infinity,
      id = 0;
    for (let k = 0; k < s.players.length; k++) {
      const p = s.players[k];
      if (p.health <= 0 || (keep && k !== preferred)) continue;
      const q = p.position,
        r = (v.x[i] - q[0]) ** 2 + (v.z[i] - q[2]) ** 2 + (v.y[i] - q[1]) ** 2;
      if (v.engine[i] === 3 && r < 1600) c.ram[k] = 1;
      if (r >= score) continue;
      let estimate = r;
      if (!keep && s.players.length > 1 && r < 1024 && g.world.boxes.length) {
        const travel = c.routeCost(g.world, k, q, v.x[i], v.y[i], v.z[i]);
        estimate = Number.isFinite(travel) ? travel * travel : 1e6 + r;
      }
      if (estimate < score) {
        score = estimate;
        d = r;
        id = k;
      }
    }
    if (s.duel?.accepted && s.duel.soldier === v.id[i]) {
      const challenged = g.playerIndex(s.duel.player);
      if (challenged >= 0) {
        id = challenged;
        const q = s.players[id].position;
        d = (v.x[i] - q[0]) ** 2 + (v.z[i] - q[2]) ** 2 + (v.y[i] - q[1]) ** 2;
      }
    }
    // A plan may mean somebody else than the closest.
    const meant = a.band[i] ? bandAims(g, i) : -1;
    if (meant >= 0 && meant !== id) {
      id = meant;
      const q = s.players[id].position;
      d = (v.x[i] - q[0]) ** 2 + (v.z[i] - q[2]) ** 2 + (v.y[i] - q[1]) ** 2;
    }
    a.preference[i] = id + 1;
    c.near[i] = id;
    c.distance[i] = Math.sqrt(d);
    const bin = Math.min(511, Math.floor(c.distance[i] * 2));
    c.bins[bin]++;
    if (a.wind[i]) {
      const k = g.playerIndex(a.target[i]);
      if (k >= 0) (range(g, i) >= 8 || a.hurl[i] ? c.arrows : c.attacks)[k]++;
    }
  }
  let sum = 0;
  for (let i = 0; i < c.bins.length; i++) {
    const n = c.bins[i];
    c.bins[i] = sum;
    sum += n;
  }
  for (let i = 0; i < v.count; i++)
    if (a.hp[i] && (!v.pose[i] || a.thrown[i]) && a.diver[i] !== 2) {
      const slot = c.bins[Math.min(511, Math.floor(c.distance[i] * 2))]++;
      c.index[slot] = i;
      if (v.count > ACTIVE) c.density[c.cell(v.x[i], v.z[i])]++;
      if (slot < ACTIVE) c.insert(i, v.x[i], v.z[i]);
    }
  c.count = Math.min(ACTIVE, sum);
  return sum;
}

/** The pause between two shots. Whoever runs across the open is out there for longer, and is shot at as often on the way as ever. */
const between = (ticks: number, p: PlayerState) => (gait.on && p.velocity[0] ** 2 + p.velocity[2] ** 2 > 6 ? Math.round(stretch(ticks)) : ticks);

function strike(g: Game, i: number, p: PlayerState) {
  const a = g.s.army,
    b = a.view,
    u = b.flags[i] & 8 ? U.cavalry : b.unit[i],
    e = b.engine[i],
    x = b.x[i],
    y = b.y[i],
    z = b.z[i];
  // What flies goes past whoever hangs over an edge. Fire and boulders fall where they fall, and a blow from near is a blow.
  if (overEdge(p) && u !== U.firePot && e !== 1 && (a.hurl[i] || e === 2 || (!e && !a.clubs[i] && range(g, i) >= 8))) {
    const [ox, oz] = past(g, p, x, z, b.id[i]);
    a.aimX[i] = p.position[0] + ox;
    a.aimZ[i] = p.position[2] + oz;
  }
  const o: Vec3 = [x, y + 1.42, z],
    dx = a.aimX[i] - x,
    dz = a.aimZ[i] - z;
  const d = Math.sqrt(dx * dx + dz * dz);
  if (u === U.cavalry && p.vehicle !== null && !besideCar(g.s.vehicles[p.vehicle], x, y, z, b.yaw[i])) return;
  if (a.hurl[i]) return hurl(g, i, o);
  // He began with his club: he ends with it, however far the other one has gone meanwhile.
  const r = a.clubs[i] ? reach[u] : range(g, i);
  if (u >= U.pavise && !a.clubs[i] && specialStrike(g, i, p, o)) return;
  if (e === 1 || e === 2 || r >= 8) {
    const arc = u === U.longbowman || e === 1 || u === U.firePot;
    const t = arc ? Math.max(0.95, d / 23) : Math.max(0.12, d / 47);
    const vy = (a.aimY[i] - o[1]) / t + 4.905 * t;
    launch(
      g,
      e === 1 ? 'boulder' : u === U.firePot ? 'firePot' : arc ? 'arrow' : 'bolt',
      o,
      [dx / t, vy, dz / t],
      true,
      e === 1 ? 245 : e === 2 ? 72 : damage[u],
      9.81,
      e === 1 ? 'boulder' : u === U.firePot ? 'firePot' : undefined,
      e === 1 ? 6 : 3.8,
      210,
      b.id[i],
    );
  } else if (e === 3 || e === 4) {
    const j = g.world.ray(x, y + 1, z, dx / Math.max(0.01, d), 0, dz / Math.max(0.01, d), 3.5);
    if (j >= 0) g.world.damage(g, j, e === 3 ? 330 : 140, [dx, 1, dz], g.world.boxes[j].panel.center);
    else if (d < 3) hurt(g, p, 28, o);
  } else if (u === U.sapper) {
    explode(g, o, 4, 'dynamite', 145);
  } else {
    if (resting(g, p)) return;
    const q = p.position;
    if (
      (q[0] - x) ** 2 + (q[2] - z) ** 2 > (r + 0.22) ** 2 ||
      Math.abs(y - q[1]) > 1.8
    )
      return;
    // He swings where the player stood when he drew back. A step aside is enough
    // against a point, a longer one against an edge. Throwing yourself down always is.
    const px = q[0] - x,
      pz = q[2] - z,
      far = Math.hypot(px, pz),
      point = u === U.spearman || u === U.cavalry,
      along = d > 0.05 ? (px * dx + pz * dz) / d : far;
    if (far > 0.6 && (point ? along < 0 || Math.abs(px * dz - pz * dx) / Math.max(0.05, d) > 0.85 : along < far * 0.55)) return;
    if (p.motion?.ticks && (p.motion.action === 'dive' || p.motion.action === 'roll')) return;
    if (g.world.covered(...o, q[0], q[1] + 1, q[2])) return;
    if (u === U.cavalry && through(g, i, p)) return;
    const fists = a.maimed[i] & HAND || (u === U.porter && b.shield[i]) ? 0.4 : 1;
    hurt(g, p, e ? 28 : damage[u] * fists, o, u === U.cavalry, true);
    // A dog hangs on to his leg for a moment. A spear only pushes.
    if (u === U.dog && mayControl(g, p, i)) {
      took(g, p);
      p.velocity[0] = p.velocity[2] = 0;
      if (p.motion) p.motion.ticks = 0;
    }
    if (u === U.cavalry) {
      pushed(g, p);
      if (ridden(g, i, p)) return;
    }
    // A stationary rider can strike, but only a charge can lift a man.
    if (u === U.dog) return;
    if (gait.on) { shove(g, p, i, px, pz); return; }
    const power = damage[u] > 30 ? 13 : damage[u] > 20 ? 9 : 6;
    if (u === U.cavalry) knock(p, dx, dz, 9, 2.6);
    else knock(p, px, pz, nudge(power));
    shoved(g, p, i, px, pz, power, false);
  }
}

/** Metres down that nobody runs over as if there were floor. Less than that he jumps. */
const DEPTH = 2.2,
  /** Ticks at an edge after which he has found no other way and goes down after all. */
  PATIENCE = 75;
/**
 * The next step has nothing under it. He pulls up, arms out, and looks for the stairs. One in five of those who come at a full run is too fast: he goes over, screams
 * and stays down. Whoever finds no other way goes over the edge in the end, or a mission would wait for him. He used to run on, on air, and land below in his stride.
 * 0: he is falling already or it is no edge. 1: he stands. 2: over he goes.
 */
function brim(g: Game, i: number, X: number, Z: number, y: number, deep: number, speed2: number) {
  const a = g.s.army,
    b = a.view,
    w = g.world,
    x = b.x[i],
    z = b.z[i];
  // Water catches him, and whoever has no floor under him now is no longer at an edge.
  if (w.waterHeight(X, Z) > y - deep + 0.5 || w.groundHeight(x, z, y + 0.41) < y - 0.42) return 0;
  const l = Math.max(0.001, Math.hypot(X - x, Z - z)),
    dx = (X - x) / l,
    dz = (Z - z) / l;
  a.edge[i] = Math.min(250, a.edge[i] + 2);
  const falls = a.edge[i] <= 2 && speed2 > 10 && b.look[i] % 5 === 0 && deep > 2.5;
  if (falls || a.edge[i] > PATIENCE * 2) {
    const own = !falls;
    if (topple(g, i, dx, dz, own ? 1.6 : 3)) {
      if (falls) a.doomed[i] = 1;
      a.edge[i] = 0;
      counter(g.s, falls ? 'sim/overEdge' : 'sim/downEdge');
      return 2;
    }
    return 0;
  }
  // As if a wall stood there: recovery.ts looks for a way round.
  a.jam[i] = a.edge[i] >> 1;
  a.coast[i] = 0;
  b.yaw[i] = Math.atan2(-dx, -dz);
  // A step back with his weight, then he looks round for the way down.
  b.anim[i] = a.edge[i] < 16 ? A.stagger : A.brace;
  b.phase[i] = Math.min(0.9, a.edge[i] / 24);
  counter(g.s, 'sim/atEdge');
  return 1;
}

function rally(g: Game, i: number) {
  const a = g.s.army,
    v = a.view;
  for (let j = 0; j < v.count; j++)
    if (a.hp[j] && (v.x[i] - v.x[j]) ** 2 + (v.z[i] - v.z[j]) ** 2 < 144) {
      a.morale[j] = Math.min(90, a.morale[j] + (v.unit[i] === U.priest ? 22 : 11));
      if (a.morale[j] > 38) a.panic[j] = 0;
    }
}

export function armyTick(g: Game) {
  const s = g.s,
    a = s.army,
    b = a.view,
    c = g.crowd,
    w = g.world;
  controlTick(g);
  witsTick(g);
  herdTick(g);
  nerveTick(g);
  if (g.s.lures.length) lureTick(g);
  if (g.s.phones.length) phoneTick(g);
  if (g.s.hook) hookTick(g);
  const total = select(g);
  crowdTick(g);
  bandTick(g);
  mercyTick(g);
  mannerTick(g);
  frontTick(g);
  driveTick(g);
  secondTick(g);
  wallTick(g);
  waysTick(g);
  slabTick(g);
  c.probes = 0;
  c.replanned = false;
  const flat = !w.ground && !w.boxes.length && !s.vehicles.length && !w.lot && !w.course && !w.trees;
  if (!s.players.length) return;
  for (let slot = 0; slot < total; slot++) {
    const i = c.index[slot],
      k = c.near[i],
      p = s.players[k],
      q = p.position;
    if (!a.hp[i] || a.flinch[i]) continue;
    if (
      !flat &&
      !a.deck[i] &&
      !a.climb[i] &&
      !a.passive[i] &&
      (a.jam[i] === 5 || (a.jam[i] > 5 && (s.time + i) % 30 === 0))
    ) {
      const spot: Vec3 = [b.x[i], b.y[i], b.z[i]];
      if (b.flags[i] & 8 ? freePosition(w, spot, 0.42, 2.5) : freePosition(w, spot, 0.28, 1.66)) {
        // In front of somebody nobody is somewhere else all at once: he used to be, up to eleven metres. Whom something solid has closed in has not survived it.
        // Whoever only sticks to it goes on trying: the engine moves him clear.
        const far = a.boss[i] || b.engine[i] ? 0 : Math.hypot(spot[0] - b.x[i], spot[2] - b.z[i]), seen = far > 0.6 && (watched(g, b.x[i], b.y[i], b.z[i]) || watched(g, ...spot));
        if (seen && w.blocked(b.x[i], b.y[i] + 0.4, b.z[i], 0.05, 1)) {
          wound(g, i, a.hp[i], [0, -2, 0], 'crush');
          counter(s, 'sim/buried');
          continue;
        }
        if (seen) counter(s, 'sim/wedged');
        else {
          b.x[i] = spot[0];
          b.y[i] = spot[1];
          b.z[i] = spot[2];
          a.detour[i] = 0;
          a.paths.delete(i);
        }
      }
    }
    const u = b.flags[i] & 8 ? U.cavalry : b.unit[i],
      e = b.engine[i],
      x = b.x[i],
      y = b.y[i],
      z = b.z[i],
      d = c.distance[i];
    if (a.burn[i]) {
      if (!--a.burn[i]) b.flags[i] &= ~4;
      if (s.time % 10 === 0) wound(g, i, 14, [0, 0, 0], 'fire');
      if (!a.hp[i]) continue;
    }
    if (flying(g, i) || dazed(g, i) || (s.vehicles.length && flanked(g, i)) || heeding(g, i)) continue;
    // His mission walks him: what he had planned for the next steps is void.
    const held = legsHeld(g, i);
    if (held) a.coast[i] = 0;
    if (b.flags[i] & 16) {
      if (a.delay[i]) a.delay[i]--;
      b.anim[i] = A.operate;
      b.phase[i] = 1 - a.delay[i] / 110;
      continue;
    }
    if (a.coast[i]) {
      a.coast[i]--;
      if (!a.wind[i] && !a.stun[i] && !a.press[i] && !a.special[i] && !a.climb[i] && !a.cast[i] && !a.hold[i] && !a.rail[i] && !s.duel) {
        b.x[i] = x + a.glideX[i];
        b.y[i] = y + a.glideY[i];
        b.z[i] = z + a.glideZ[i];
        b.phase[i] = (b.phase[i] + dt * (0.65 + 6.6 * Math.hypot(a.glideX[i], a.glideZ[i]))) % 1;
        if (a.delay[i]) a.delay[i]--;
        if (a.rage[i]) a.rage[i]--;
        if (a.recoil[i]) a.recoil[i]--;
        if (a.panic[i] > 1) a.panic[i]--;
        continue;
      }
      a.coast[i] = 0;
    }
    // Whoever falls falls, whatever he was about to do.
    // Also if the floor goes from under him while he draws or swings: aiming held a crossbowman in the air for more than a second.
    if ((a.vy[i] <= FALLS || (a.wind[i] && b.unit[i] !== U.cavalry)) && !a.stun[i] && !a.passive[i] && !a.aboard[i] && dropping(g, i, k)) continue;
    if (s.duel?.accepted) a.passive[i] = 0;
    if (a.passive[i]) {
      // A passive quest actor can be approached and guided through a
      // group without changing allegiance or being shoved off the mark.
      if (p.markedTicks || d < Math.max(a.boss[i] ? 0 : b.flags[i] >> 5 === 5 ? 1.5 : 3, a.startle[i] || a.calm[i] ? 0 : s.noise) || a.hp[i] < a.max[i])
        a.passive[i] = 0;
      else {
        // A stationary actor still needs a floor. A scripted crossing
        // supplies its own walking pose and foot position.
        if (a.boss[i] && !a.deck[i] && b.anim[i] !== A.walk) {
          const floor = flat ? 0 : w.groundHeight(x, z, y + 0.41);
          if (floor < y - 0.39) {
            a.vy[i] -= 0.6;
            b.y[i] = Math.max(floor, y + a.vy[i] * dt);
          } else if (a.vy[i] < 0) {
            a.vy[i] = 0;
            b.y[i] = floor;
          }
        }
        continue;
      }
    }
    if (!Number.isFinite(d)) {
      // Do not resume a half-finished swing into a just-revived solo player.
      if (a.wind[i] || a.special[i]) {
        a.wind[i] = a.special[i] = 0;
        a.delay[i] = 25 + (i % 15);
      }
      b.anim[i] = A.idle;
      continue;
    }
    if (slot >= ACTIVE) {
      if (s.duel?.accepted) continue;
      a.wind[i] = 0;
      if (held || (s.time + i) % 8 !== 0 || d < 12) continue;
      const advance = Math.min(0.78, fit(speed[u]) * 8 * dt) / d;
      const fx = (q[0] - x) * advance,
        fz = (q[2] - z) * advance;
      // A reserve rank gets one cheap sideways option, alternating sides
      // between files. Crowded files brace until there is room to move.
      const side = i & 1 ? 1 : -1;
      b.anim[i] = A.brace;
      for (let attempt = 0; attempt < 2; attempt++) {
        const X = x + (attempt ? fz * side : fx),
          Z = z + (attempt ? -fx * side : fz);
        const Y = flat ? 0 : w.groundHeight(X, Z, y + 0.41);
        if (
          !flat &&
          (Y > y + 0.4 ||
            Y < y - 0.75 ||
            w.blocked(X, Y, Z, 0.29, 1.7) ||
            w.blocked((x + X) * 0.5, (y + Y) * 0.5, (z + Z) * 0.5, 0.29, 1.7))
        )
          continue;
        if (!c.reserve(x, z, X, Z)) continue;
        b.x[i] = X;
        b.z[i] = Z;
        b.y[i] = Y;
        b.yaw[i] = Math.atan2(x - X, z - Z);
        b.anim[i] = A.walk;
        b.phase[i] = (b.phase[i] + 0.4) % 1;
        break;
      }
      continue;
    }
    if (a.rage[i]) a.rage[i]--;
    if (a.delay[i]) --a.delay[i];
    if (a.stun[i] || a.wind[i] || a.special[i] || a.climb[i]) a.progress[i] = a.detour[i] = a.sentry[i] = 0;
    if (a.stun[i]) {
      a.pressKind[i] = a.press[i] = a.gap[i] = a.rising[i] = 0;
      a.special[i] = 0;
      a.climb[i] = 0;
      if (sway(g, i)) continue;
      b.anim[i] = a.stun[i] > 8 ? A.knockdown : A.stagger;
      b.phase[i] = 1 - a.stun[i] / 15;
      a.stun[i]--;
      const X = x + a.vx[i] * dt,
        Z = z + a.vz[i] * dt;
      if (!w.blocked(X, y, Z, 0.28, 1.65)) {
        b.x[i] = X;
        b.z[i] = Z;
      } else if (w.stopped >= 0 && glide(w, w.stopped, x, y, z, X, Z, 0.28, 1.65)) {
        // Pushed slantwise into a wall he goes on along it. Until 31 December he stood there as if nobody had touched him.
        b.x[i] = slid[0];
        b.z[i] = slid[1];
      }
      a.vx[i] *= 0.79;
      a.vz[i] *= 0.79;
      a.vy[i] -= 0.6;
      const under = w.groundHeight(b.x[i], b.z[i], y + 0.41);
      const to = y + a.vy[i] * dt;
      b.y[i] = Math.max(under, to);
      // On the ground he does not go on falling, or getting up after a second would kill him.
      if (to <= under) {
        const hard = a.vy[i] < -12;
        a.vy[i] = 0;
        if (hard) wound(g, i, 150, [0, -4, 0], 'fall');
      }
      continue;
    }
    if (a.rising[i] && rising(g, i)) continue;
    // Whoever draws was asked above already: twice in one tick would be a real fall for a man a mission holds.
    if (w.course && !a.aboard[i] && !(a.wind[i] && u !== U.cavalry) && dropping(g, i, k)) continue;
    if ((a.maimed[i] & GONE || s.mercy.slot === i || s.mercy.friend === i) && merciful(g, i, p, d)) continue;
    if (a.deaf[i] > s.time && u !== U.cavalry && ringing(g, i)) continue;
    if (!a.climb[i] && !e && u !== U.cavalry && w.columns && a.vy[i] === 0) {
      const lip = w.climbExit(x, y, z, q[0] - x, q[2] - z);
      if (lip && !taken(g, i, lip[0], lip[1], lip[2])) {
        a.wind[i] = a.special[i] = a.detour[i] = a.jam[i] = 0;
        a.paths.delete(i);
        a.climb[i] = 18;
        a.aimX[i] = lip[0];
        a.aimY[i] = lip[1];
        a.aimZ[i] = lip[2];
      }
    }
    if (a.climb[i]) {
      const ticks = a.climb[i]--;
      b.anim[i] = A.climb;
      // Long ladders repeat the pull on the rungs before the usual mantle.
      b.phase[i] = ticks > 18 ? (18 - ticks % 18) % 18 / 18 : 1 - ticks / 18;
      if (ticks > 7) b.y[i] += (a.aimY[i] - y) / (ticks - 7);
      else {
        const nx = x + (a.aimX[i] - x) / ticks,
          nz = z + (a.aimZ[i] - z) / ticks;
        // Something is in the way up there: he comes down again. Letting go only, he stood at that height with nothing under him and fought on.
        if (w.blocked(nx, y, nz, 0.28, 1.66)) { a.climb[i] = 0; if (w.groundHeight(x, z, y + 0.41) < y - 0.42) a.vy[i] = FALLS; }
        else {
          b.x[i] = nx;
          b.z[i] = nz;
        }
      }
      continue;
    }
    if (s.hook && hauling(g, i)) continue;
    if (s.vehicles.length && aside(g, i)) continue;
    if (a.call[i] && called(g, i)) continue;
    if (a.hold[i] && standing(g, i, d)) continue;
    if (a.maimed[i] && rearm(g, i, p, d)) continue;
    if (a.pressKind[i] && pressing(g, i)) continue;
    if (a.cling[i] && clinging(g, i, k, p, d)) continue;
    if ((u === U.drummer || u === U.bearer || u === U.priest || u === U.sergeant) && (s.time + i) % 30 === 0)
      rally(g, i);
    const watching = s.duel?.accepted && s.duel.soldier !== i + 1;
    if (!watching && u >= U.pavise && utility(g, i, p, d)) continue;
    const courage = watching || a.rage[i] || e || u === U.penitent || u === U.boss || u === U.dog;
    if (!courage && !a.panic[i] && a.morale[i] < nerveless(g, i) && b.flags[i] >> 5 === 1 && mannered(g, i)) {
      // A pilgrim who has had enough does not run. He goes down on his knees, and gets up again.
      a.morale[i] = 44;
      a.cast[i] = 0;
      hold(g, i, HOLD.pray, 90 + (b.look[i] % 70));
      continue;
    }
    if (!courage && a.morale[i] < nerveless(g, i) && !a.panic[i]) {
      a.panic[i] = 100 + (b.look[i] % 70);
      a.wind[i] = 0;
    }
    if (a.panic[i] && !--a.panic[i]) {
      a.morale[i] = 46;
      a.steady[i] = s.time + 60;
      if (b.look[i] % 3 === 0) hold(g, i, HOLD.shout, 22);
    }
    const panic = a.panic[i] > 0;
    // One in six has no legs left, and prays.
    if (panic && b.look[i] % 6 === 1 && d > 3) {
      b.anim[i] = A.kneel;
      continue;
    }
    const r = range(g, i),
      ranged = r >= 8;
    const prep = (a.hurl[i] || a.second[i]) && a.wind[i] ? a.windup[i] : Math.round(warned(g, e ? (e <= 2 ? 54 : 32) : wind[u]) * (e ? 1 : easeTell(g, p)));
    if (watching) a.wind[i] = 0;
    if (a.wind[i]) {
      // Behind a player's back he cries out first, and only then draws back his arm.
      const crying = !ranged && a.wind[i] > prep;
      if (a.wind[i] === prep && a.windup[i] > prep) b.anim[i] = u === U.spearman ? A.thrust : A.attackHigh;
      b.phase[i] = crying ? 1 - (a.wind[i] - prep) / CRY : 1 - a.wind[i] / prep;
      const target = g.playerIndex(a.target[i]);
      if (target < 0) {
        a.wind[i] = 0;
        continue;
      }
      // He went down meanwhile. Nobody strikes, shoots or throws at somebody who lies there.
      if (s.players[target].health <= 0) {
        a.wind[i] = 0;
        a.delay[i] = 20 + (b.look[i] % 14);
        continue;
      }
      const locked = s.players[target];
      if (u === U.cavalry && a.band[i]) rideOn(g, i);
      else if (!e && (ranged || !strikeOnTheRun(g, i, locked)))
        carryOn(g, i, locked.position, u === U.cavalry ? 2 : 1.05, u === U.cavalry ? fit(speed[u]) : 0, locked.velocity);
      if (a.second[i]) follow(g, i, locked);
      else if (a.ahead[i] && !a.hurl[i]) follow(g, i, locked, a.ahead);
      if (u === U.cavalry && !lands(g, i, s.players[target], prep)) continue;
      if (!--a.wind[i]) {
        a.second[i] = a.ahead[i] = 0;
        if (!ranged && !e) guardOf(g, s.players[target]).ended = s.time;
        strike(g, i, s.players[target]);
        if (u === U.lantern) a.deployed[i] = 1;
        if (u === U.pavise) s.abilities[u]++;
        if (u === U.cavalry && !a.boss[i]) {
          // A horse does not stop to fence. Through, out the other side, and round again.
          const far = Math.max(0.1, Math.hypot(a.aimX[i] - x, a.aimZ[i] - z));
          a.orders[i] = 2;
          a.turnX[i] = x + ((a.aimX[i] - x) / far) * 15;
          a.turnZ[i] = z + ((a.aimZ[i] - z) / far) * 15;
          // He has struck in passing, so on is where he rides.
          const now = Math.sqrt(a.goX[i] * a.goX[i] + a.goZ[i] * a.goZ[i]);
          if (gait.on && now > 3) {
            // Past somebody who stands there he wheels as soon as he can.
            const v = s.players[target].velocity,
              on = v[0] * v[0] + v[2] * v[2] > 9 ? 11 : 6;
            a.turnX[i] = x + (a.goX[i] / now) * on;
            a.turnZ[i] = z + (a.goZ[i] / now) * on;
          }
        }
        // A longer warning takes nothing from the fight: he pauses for less.
        a.delay[i] = Math.max(
          5,
          (e
            ? 130
            : u === U.netter
              ? 150
              : u === U.crossbowman
                ? between(93, s.players[target])
                : ranged
                  ? between(67, s.players[target])
                  : u === U.penitent
                    ? 15
                    : 29 + (b.look[i] % 14)) - heed(),
        );
        // He does not wind up where he has just been seen to shoot: behind something, or a few steps aside, and back in time for the next call.
        if ((u === U.crossbowman || u === U.firePot) && !e && a.delay[i] > 40 && !a.band[i] && !a.deck[i] && !a.rail[i] && !a.boss[i] && !a.orders[i] && teamOf(g, i) !== TEAM.pilgrims && !(a.maimed[i] & LEGS)) {
          a.sourceX[i] = s.players[target].position[0];
          a.sourceZ[i] = s.players[target].position[2];
          if (shelter(g, i, a.delay[i] - 14)) counter(s, 'sim/aside');
        }
      }
      continue;
    }
    if (a.sentry[i]) {
      const approach = d < 15 && Math.abs(y - q[1]) < 2 && !w.covered(x, y + 1, z, q[0], q[1] + 1, q[2]);
      if (!approach && --a.sentry[i]) {
        // There is no way to the player, and he sees him. He throws what he has, or goes behind something, and shouts and points in between. He used to sway on the spot, four of them together for half a minute.
        const beat = (s.time + b.look[i] * 41) % 150;
        if (beat === 0 && d < 26 && p.health > 0 && !a.boss[i] && !a.deck[i] && !a.rail[i] && !e && u !== U.cavalry && !w.covered(x, y + 1.6, z, q[0], q[1] + 1.4, q[2])) {
          if (mayHurl(g, i, k, p, d)) continue;
          a.sourceX[i] = q[0];
          a.sourceZ[i] = q[2];
          if (!(a.maimed[i] & LEGS) && shelter(g, i, 60)) {
            a.sentry[i] = 0;
            continue;
          }
        }
        b.anim[i] = d < 26 && beat > 50 && beat < 86 ? A.cheer : d < 26 && beat > 100 && beat < 130 ? A.point : A.brace;
        b.yaw[i] = Math.atan2(x - q[0], z - q[2]) + 0.35 * Math.sin((s.time + i) * 0.09);
        b.phase[i] = (b.phase[i] + dt) % 1;
        continue;
      }
      a.sentry[i] = 0;
      a.progress[i] = 0;
    }
    const attacks = ranged ? c.arrows : c.attacks,
      rule = rules(g),
      guard = guardOf(g, p);
    // Foot soldiers move into peripheral vision before a blind-side swing.
    // Keep pressing down a narrow hall if both shoulders are obstructed.
    const blindSide =
      !ranged &&
      !e &&
      !watching &&
      !panic &&
      u !== U.cavalry &&
      d < 4 &&
      d > 0.75 &&
      (x - q[0]) * Math.sin(p.yaw) + (z - q[2]) * Math.cos(p.yaw) > d * 0.38;
    const flankSign = i & 1 ? 1 : -1;
    const flankX = Math.cos(p.yaw) * flankSign,
      flankZ = -Math.sin(p.yaw) * flankSign;
    const circle =
      blindSide &&
      Math.abs(y - q[1]) < 0.55 &&
      // One in three stays where he is, and shouts before he strikes.
      b.look[i] % 3 !== 0 &&
      !w.blocked(x + flankX * 0.6, y, z + flankZ * 0.6, 0.28, 1.66) &&
      !a.jam[i];
    // On a solo retry stagger the next wave to leave a path to retreat.
    const regroup = s.director.recovering && s.players.length === 1;
    // How long he has been within arm's length with nothing begun.
    const foot = !ranged && !e && u !== U.cavalry && u !== U.dog;
    if (!foot || d > AT + 0.5 || p.health <= 0 || Math.abs(y - q[1]) > 1) a.eager[i] = 0;
    else if (d < Math.max(AT, r) && !a.delay[i] && a.eager[i] < 250) a.eager[i]++;
    const now = foot && dares(g, guard, p, a.eager[i], attacks[k]);
    const can =
      !watching &&
      !(regroup && ranged && s.time < s.director.nextVolley) &&
      (!circle || a.eager[i] > 10) &&
      !panic &&
      // Out on the other side first, and round again.
      !(gait.on && u === U.cavalry && a.orders[i] === 2) &&
      !(u === U.duelist && s.duel && s.duel.soldier !== i + 1) &&
      !a.delay[i] && s.time >= a.aimAfter[i] &&
      // Down from a breastwork first, then the shot.
      a.vy[i] >= STARTS &&
      d <= (u === U.cavalry ? draws(g, i, p, r, prep) : r) &&
      (ranged || e > 0 || !spareHim(g, p)) &&
      attacks[k] < (ranged ? rule.ranged : regroup ? 1 : rule.melee) &&
      (e > 0 || now || s.time >= (ranged ? guard.shot : Math.max(guard.strike, guard.still ?? 0))) &&
      e !== 5 &&
      (u !== U.longbowman || a.band[i] > 0 || s.time % 108 < 10) &&
      (!a.band[i] || a.cast[i] > 0 || bandStrikes(g, i));
    const blocked = can && u !== U.longbowman && e !== 1 && w.stops(x, y + 1.45, z, q[0], q[1] + 1, q[2], -1, -1, THICK);
    // Every four seconds, each in his own time, and four ticks long because those far off have their turn every fourth. Not whoever has a post up there, a plan or an errand.
    if ((u === U.crossbowman || u === U.firePot || u === U.pavise) && (s.time + b.look[i] * 41) % 120 < 4 && !can && !a.delay[i] && !watching && !panic && !regroup && d > 4 && d <= r && p.health > 0 &&
      !a.band[i] && !a.cast[i] && !a.deck[i] && !a.rail[i] && !a.boss[i] && !a.orders[i] && !a.rage[i] && !e && !(a.maimed[i] & LEGS) && a.flank[i] <= s.time && a.slotUntil[i] <= s.time && a.coverUntil[i] <= s.time &&
      !(a.glance[i] & 1)) restless(g, i, q, d);
    const guild = b.flags[i] >> 5 === 4;
    const breach = u === U.sapper || e === 3 || e === 4 || (guild && (u === U.engineer || u === U.siphoneer));
    let thinCover = false;
    if (blocked && (u === U.crossbowman || e === 2)) {
      const j = w.ray(x, y + 1.45, z, (q[0] - x) / d, (q[1] - y - 0.45) / d, (q[2] - z) / d, d);
      const surface = w.boxes[j]?.panel.surface;
      thinCover = surface === 'wood' || surface === 'glass' || surface === 'drywall';
    }
    // Net, hook and mirror lamp: only when nobody else is at him, and not again for a while.
    const seizes = u === U.hookman || (u === U.netter && netsLeft(g)) || (u === U.lantern && !a.deployed[i]);
    if (can && (seizes ? !mayControl(g, p, i) : spared(g, p, i))) {
      // He holds back, and looks for a better place meanwhile.
    } else if (can && (!blocked || (breach && u !== U.siphoneer && u !== U.engineer) || thinCover)) {
      attacks[k]++;
      a.eager[i] = 0;
      a.clubs[i] = u === U.looter && a.loot[i] && !ranged ? 1 : 0;
      if (regroup && ranged && s.director.recovering >= 2)
        s.director.nextVolley = s.time + Math.min(450, s.director.recovering * 150);
      const cry = !ranged && !e && u !== U.cavalry && behind(p, x, z);
      a.hurl[i] = a.second[i] = 0;
      a.wind[i] = a.windup[i] = cry ? prep + CRY : prep;
      if (!ranged) guard.strike = guard.turn = s.time + Math.round(rule.gap * easeGap(g, p) * (s.squads[p.id]?.rush ? 0.5 : 1 - 0.35 * leanOf(k)));
      else if (!e) guard.shot = s.time + Math.round(between(rule.shots, p) * easeGap(g, p) * (1 - 0.3 * leanOf(k) - 0.25 * campOf(k)));
      if (ranged || cry)
        g.events.push({
          type: 'rangedWarning',
          soldier: b.id[i],
          player: p.id,
          unit: UNITS[u],
          position: [x, y + 1.4, z],
          ticks: a.wind[i],
        });
      if (!e && (u === U.crossbowman || u === U.pavise)) warnLine(g, i, p);
      a.target[i] = p.id;
      if (seizes) reachFor(g, p, i, a.wind[i]);
      const error = u === U.longbowman ? ((b.look[i] % 7) - 3) * 0.3 : 0;
      a.aimX[i] = q[0] + error;
      a.aimY[i] = q[1] + 1;
      a.aimZ[i] = q[2] - error;
      b.yaw[i] = Math.atan2(x - q[0], z - q[2]);
      // Whoever jogs straight on was never hit: the bolt went to where he had been a second before. Every other one now goes where he is running, and whoever
      // changes his way after the call is as safe as ever. Not on easy, not for somebody who struggles, and not out of a formation, which shoots all at once.
      a.ahead[i] = u === U.crossbowman && !e && !a.band[i] && !a.boss[i] && s.difficulty !== 'easy' && easeTell(g, p) <= 1 && p.vehicle === null && !p.swimming && !p.stunt &&
        (s.difficulty === 'hard' || ((s.time >> 2) + b.look[i]) & 1) ? 1 : 0;
      if (a.ahead[i]) counter(s, 'sim/ahead');
      b.anim[i] = e
        ? A.operate
        : u === U.firePot
          ? A.throw
          : ranged
            ? A.shoot
            : u === U.spearman || u === U.cavalry
              ? A.thrust
              : u === U.dog
                ? A.attackLow
                : A.attackHigh;
      if (u === U.hookman) b.anim[i] = A.thrust;
      if (u === U.netter) b.anim[i] = A.throw;
      if (u === U.porter && b.shield[i]) b.anim[i] = A.shove;
      if (u === U.lantern || u === U.siphoneer) b.anim[i] = A.operate;
      if (cry) b.anim[i] = A.cheer;
      b.phase[i] = 0;
      // His arm goes up in the middle of his run, and the run goes on.
      if (!ranged && !e) carryOn(g, i, q, u === U.cavalry ? 2 : 1.05, u === U.cavalry ? fit(speed[u]) : 0, p.velocity);
      continue;
    }
    if (a.cling[i]) continue;
    if (a.maimed[i] & KNEE && kneeling(g, i, k, p, d)) continue;
    // Right under or over somebody, for two seconds, and no way there: back a few steps, where he can at least throw.
    const beside = Math.hypot(x - q[0], z - q[2]);
    if (beside < 2.6 && Math.abs(y - q[1]) > 1.1 && !a.climb[i] && !ranged) {
      if (++a.under[i] > 60) {
        a.under[i] = 0;
        c.flows[k].update(w, ...q);
        // Without a map of the storeys the way looks short, and yet he has been here for two seconds.
        if (c.flows[k].distance(x, y, z) < 4) a.aloof[i] = s.time + 260;
      }
    } else if (a.under[i]) a.under[i]--;
    const aloof = a.aloof[i] > s.time && Math.abs(y - q[1]) > 1;
    if (aloof && !panic && backOff(g, i, q, beside)) continue;
    if (!ranged && !e && !panic && !watching && (aloof || apart(g, i, k))) {
      // Air between them. He throws what he has, shakes his shield, and waits for the ground to do something.
      if (mayHurl(g, i, k, p, d)) continue;
      b.yaw[i] = Math.atan2(x - q[0], z - q[2]);
      const beat = (s.time + b.look[i] * 13) % 170;
      b.anim[i] = beat < 40 ? A.cheer : beat < 95 && q[1] - y > 2 ? A.point : b.shield[i] ? A.shieldWall : A.brace;
      b.phase[i] = (b.phase[i] + 0.025) % 1;
      continue;
    }
    const shield = b.shield[i] !== 0,
      support = u === U.priest || u === U.bearer || u === U.drummer;
    let pace = e ? (e === 4 ? 0.93 : 1.36) : speed[u];
    // Meet a running man where he will be. Those who only follow never arrive.
    const ahead = !ranged && !e && d > 3 && p.vehicle === null ? Math.min(1.3, d / (pace + 5)) : 0;
    let dx = q[0] + p.velocity[0] * ahead - x,
      dz = q[2] + p.velocity[2] * ahead - z;
    const facing = Math.atan2(x - q[0], z - q[2]);
    const flanker = a.round[i] > 0 || u === U.dog || u === U.cavalry || u === U.penitent || (!shield && !ranged && !support && !e && (b.look[i] >> 2) % 3 === 0),
      flank = flanker && d > 5 && d < 30;
    const offset = flank
      ? Math.min(8, d * 0.55) * (i % 2 ? 1 : -1)
      : shield || u === U.spearman
        ? Math.max(-5, Math.min(5, a.rank[i])) * Math.min(1, d / 10)
        : 0;
    if (a.round[i] && d < 30 && goRound(g, i, p, d, g.steering)) {
      const { x: X, z: Z } = g.steering;
      if (!flat && (s.time + i) % 4 === 2) a.curve[i] = w.covered(x, y + 0.6, z, x + X, y + 0.6, z + Z) ? 1 : 0;
      if (flat || !(a.jam[i] || a.curve[i] || a.glance[i] & 2)) {
        dx = X;
        dz = Z;
      }
    } else if (offset) {
      const u = dx + offset * Math.cos(facing),
        v = dz - offset * Math.sin(facing),
        far = Math.max(0.1, Math.hypot(u, v)) / Math.min(4, d);
      // Curve only over open ground. Round anything solid the flow field knows better.
      if (!flat && (s.time + i) % 4 === 2)
        a.curve[i] = w.covered(x, y + 0.6, z, x + u / far, y + 0.6, z + v / far) ? 1 : 0;
      if (flat || !(a.jam[i] || a.curve[i] || a.glance[i] & 2)) {
        dx = u;
        dz = v;
      }
    }
    if (panic) {
      const X = a.fleeX[i] - x,
        Z = a.fleeZ[i] - z,
        off = Math.hypot(X, Z);
      // Run into a corner. He turns round and gives up for a few seconds, and only then he tries another way.
      if (a.jam[i] > 45 && !e && !a.boss[i]) {
        a.panic[i] = a.jam[i] = a.fleeX[i] = 0;
        hold(g, i, HOLD.yield, 80 + (b.look[i] % 60));
        counter(s, 'sim/cornered');
        continue;
      }
      if (a.fleeX[i] && off < 0.6 && d > 9) {
        // Out of sight behind something. He waits there until he has himself in hand again.
        b.anim[i] = b.look[i] & 1 ? A.kneel : A.brace;
        b.yaw[i] = facing;
        b.phase[i] = (b.phase[i] + 0.02) % 1;
        continue;
      }
      if (a.fleeX[i] && off < 40 && a.jam[i] < 40) {
        dx = X;
        dz = Z;
        // Round the corner he wants to hide behind, not against it.
        if ((a.jam[i] > 3 || a.detour[i]) && recover(g, i, [a.fleeX[i], y, a.fleeZ[i]], true)) {
          dx = a.wayX[i] - x;
          dz = a.wayZ[i] - z;
        }
      } else {
        a.fleeX[i] = 0;
        dx = -dx;
        dz = -dz;
      }
      pace = 4.8;
    } else if (
      !blocked &&
      // Bows with a plan do not loose over a house. They come on until they see him.
      !(u === U.longbowman && a.band[i] && a.glance[i] & 1) &&
      // The crossbow and its shield must also clear low cover before
      // stopping at range. Otherwise only the swordsman rounds the corner.
      !((u === U.crossbowman || u === U.pavise) && a.band[i] && (a.glance[i] & 3)) &&
      (d < (support ? 8 : ranged ? r * 0.71 : r * 0.79) || (!ranged && d < 2.3 && attacks[k] >= 3))
    )
      pace = 0;
    // A player walks backwards faster than a man in mail walks forwards. So they come in
    // rushes: two or three seconds of running, each man in his own time, then breath.
    if (!panic && !e && !ranged && !support && d > 3.4 && d < 24 && u < U.pavise && u !== U.cavalry && u !== U.dog && u !== U.penitent && (s.time + b.look[i] * 7) % 200 < 95)
      pace = Math.max(pace, Math.min(6.4, pace * (shield ? 1.75 : 1.65) * (1 + 0.12 * leanOf(k))));
    if (u === U.cavalry && a.delay[i] > 8 && d < 11) {
      dx = -dx;
      dz = -dz;
      pace = 7;
    }
    if (shield && d < 12) pace *= 0.76;
    if (!panic && (u >= U.pavise || watching || a.rage[i] || b.flags[i] >= 32)) {
      const steer = g.steering;
      steer.x = dx;
      steer.z = dz;
      steer.pace = pace;
      tactics(g, i, p, d, steer);
      dx = steer.x;
      dz = steer.z;
      pace = steer.pace;
    }
    const sheltering = !panic && !watching && !a.rage[i] && a.coverUntil[i] > s.time;
    // He looks four ticks apart. Only the moment of an attack asks again.
    if (w.boxes.length || w.lot) {
      if (!a.glance[i] || (s.time + i) % (d < 20 ? 4 : 8) === 0)
        a.glance[i] =
          8 |
          (w.covered(x, y + 1.6, z, q[0], q[1] + 1.4, q[2]) ? 1 : 0) |
          (d > 1.5 && d < 31 && w.covered(x, y + 0.5, z, q[0], q[1] + 0.5, q[2]) ? 2 : 0);
    } else a.glance[i] = 8;
    const unseen = (a.glance[i] & 1) > 0;
    // Level ground, no wall between them, and not his turn: he is part of the ring.
    const waiting =
      !sheltering &&
      !ranged &&
      !e &&
      !support &&
      !watching &&
      !panic &&
      !a.orders[i] &&
      !a.boss[i] &&
      u !== U.cavalry &&
      u !== U.sapper &&
      u !== U.looter &&
      u !== U.surgeon &&
      u !== U.censer &&
      d < 6.5 &&
      // Men of a wall that has fallen back go with it.
      (a.cast[i] > 0 || s.time - a.slotUntil[i] > 200 || a.slotUntil[i] === 0) &&
      p.vehicle === null &&
      Math.abs(y - q[1]) < 1 &&
      (a.delay[i] > 0 || circle || attacks[k] >= (regroup ? 1 : rule.melee) || (s.time < guard.strike && !now)) &&
      !unseen;
    // Not one of those who have come out to fight, and the player is not among them.
    const front =
      !a.cast[i] &&
      !sheltering &&
      !waiting &&
      !watching &&
      !panic &&
      !a.rage[i] &&
      !a.orders[i] &&
      !a.boss[i] &&
      !a.deck[i] &&
      !e &&
      inFront(u) &&
      (d > 5 || (a.slotUntil[i] > 0 && s.time - a.slotUntil[i] < 200)) &&
      d < 60 &&
      p.vehicle === null &&
      p.health > 0;
    const lined = !sheltering && a.slotUntil[i] > s.time && !panic && !watching && !a.rage[i] && !e;
    if (waiting && !lined && !circle) {
      const steer = g.steering,
        off = offAgain(g, i, d);
      station(g, i, k, q, steer);
      dx = off ? x - q[0] : steer.x;
      dz = off ? z - q[2] : steer.z;
      pace = off || steer.pace;
    }
    if (waiting && crowdIn(g, i, p, d)) continue;
    let mood = -1;
    if (lined) {
      dx = a.slotX[i] - x;
      dz = a.slotZ[i] - z;
      const far = Math.hypot(dx, dz);
      pace = far < 0.12 ? 0 : Math.min(3.6, 0.9 + far * 2.2);
    }
    if (sheltering) {
      dx = a.coverX[i] - x;
      dz = a.coverZ[i] - z;
      pace = dx * dx + dz * dz < 0.12 || a.jam[i] > 6 ? 0 : 4.3;
    }
    if (u === U.climber && q[1] - y > 1.8 && q[1] - y < 10 && d < 14 && !watching && !panic) {
      const h = Math.max(0.01, Math.hypot(q[0] - x, q[2] - z));
      if (h < 3.5) {
        const tx = x + (q[0] - x) * Math.min(1, 1.5 / h),
          tz = z + (q[2] - z) * Math.min(1, 1.5 / h);
        const top = w.groundHeight(tx, tz, q[1] + 0.43);
        if (top > y + 1.8 && !w.blocked(tx, top, tz, 0.28, 1.66) && !taken(g, i, tx, top, tz)) {
          a.climb[i] = 18;
          a.aimX[i] = tx;
          a.aimZ[i] = tz;
          a.aimY[i] = top;
          b.anim[i] = A.climb;
          b.phase[i] = 0;
          s.abilities[u]++;
          continue;
        }
      }
    }
    if (gait.on && u === U.cavalry && a.orders[i] === 2 && !panic) {
      // On past him. It is over as soon as that spot lies behind the horse: from there it swings round in a bend.
      const tx = a.turnX[i] - x,
        tz = a.turnZ[i] - z;
      if (a.jam[i] > 24 || tx * tx + tz * tz < 4 || tx * a.goX[i] + tz * a.goZ[i] <= 0) a.orders[i] = 0;
      else {
        dx = tx;
        dz = tz;
        pace = speed[u];
      }
    } else if (a.orders[i] && !panic) {
      if (a.jam[i] > 24) a.orders[i] = 0;
      const tx = a.turnX[i] - x,
        tz = a.turnZ[i] - z,
        desired = Math.atan2(-tx, -tz);
      const angle = Math.atan2(Math.sin(desired - b.yaw[i]), Math.cos(desired - b.yaw[i]));
      if (Math.abs(angle) > 0.14) {
        b.yaw[i] += Math.sign(angle) * 0.14;
        b.anim[i] = u === U.cavalry ? A.mounted : A.walk;
        continue;
      }
      b.yaw[i] = desired;
      if (a.orders[i] === 1 || tx * tx + tz * tz < 1) {
        a.orders[i] = 0;
        continue;
      }
      dx = tx;
      dz = tz;
      pace = speed[u];
    }
    // He belongs to a band with a plan. Out of sight he comes on like the others.
    const place = a.band[i] && !waiting && !panic && !watching && !a.rage[i] && !e && !sheltering && (!unseen || bandErrand(g, i)) && p.health > 0 ? bandPlace(g, i) : a.flank[i] > s.time && !waiting && !panic && !watching && !a.rage[i] && !sheltering && !unseen ? flankPlace(g, i, p, d) : null;
    if (place) {
      dx = place.x - x;
      dz = place.z - z;
      pace = dx * dx + dz * dz < 0.06 ? 0 : Math.min(9.5, place.pace, 0.8 + Math.hypot(dx, dz) * 4);
      mood = Mood.stand;
      // A horse has its own way of getting round things.
      const way = pace && u !== U.cavalry ? onHisWay(g, i, place) : 'straight';
      if (way === 'nowhere') pace = 0;
      else if (way === 'round') {
        dx = a.wayX[i] - x;
        dz = a.wayZ[i] - z;
      }
    }
    // Round a corner or on another floor he comes on by the ordinary way, until he is near enough.
    // His contingent has a way of its own. See MANNERS.md.
    let own: Conduct | null = null;
    if (!place && !a.cast[i] && !lined && !sheltering && !panic && !watching && !a.rage[i] && !e && !ranged && d < 60 && p.vehicle === null && p.health > 0 && Math.abs(y - q[1]) < 3 && mannered(g, i) && !narrow(g, i)) {
      const team = teamOf(g, i);
      if (!waiting || team === TEAM.household || team === TEAM.redBoar) own = conduct(g, i, k, p, d, unseen, conducted);
      // It has made him throw something.
      if (a.wind[i]) continue;
    }
    if (own) {
      dx = own.x;
      dz = own.z;
      pace = own.pace;
      mood = Mood.stand;
    }
    if (!place && !own && front && !lined && Math.abs(y - q[1]) < 3 && !narrow(g, i) && ((d < (u === U.cavalry ? 26 : 13) && s.casts[p.id].indoors) || !unseen)) {
      const steer = g.steering;
      if (s.squads[p.id] && u !== U.cavalry && !support) {
        squadMove(g, i, p, d, unseen, steer);
        mood = Mood.come;
      } else mood = holdBack(g, i, k, q, d, steer);
      dx = steer.x;
      dz = steer.z;
      pace = steer.pace;
    }
    if (circle && !a.orders[i] && !lined && mood < 0) {
      const side = Math.min(1.7, r * 0.9);
      dx = q[0] + side * flankX - x;
      dz = q[2] + side * flankZ - z;
      pace = speed[u];
    }
    if (b.water[i] && b.water[i] !== 4) pace *= 0.52;
    if (a.deck[i] && p.deck !== a.deck[i] - 1) pace = 0;
    // One of a few who go in together keeps up with the others, shield or not.
    if (a.cast[i] && ((a.sent[i] && !runsFrom(g, i, p)) || s.squads[p.id]?.rush) && pace > 0 && d > 2.6 && !waiting) pace = Math.max(pace, 4.7);
    const dodge = a.cast[i] && !waiting && !lined && !unseen ? weave(g, i, p, d) : 0;
    if (dodge) {
      const far = Math.max(0.1, Math.hypot(dx, dz)),
        u0 = dx / far,
        v0 = dz / far;
      dx = u0 * 0.75 + v0 * dodge;
      dz = v0 * 0.75 - u0 * dodge;
      pace = Math.max(pace, 4.9);
    }
    const route = c.flows[k];
    const charge =
      !!w.lot &&
      !e &&
      !panic &&
      (u === U.penitent || u === U.climber || a.rage[i] > 0) &&
      d > 0.1 &&
      d < 16 &&
      (!!w.lot.ray(x, y + 0.65, z, (q[0] - x) / d, 0, (q[2] - z) / d, d) ||
        // On the roof already. The field knows only the way he came up.
        (gait.on && y - q[1] > 0.4 && !!w.lot.overlap(x, y - 0.4, z, 0.28, 0.3)));
    const hiding =
      !!w.lot &&
      !watching &&
      !panic &&
      d > 6 &&
      !e &&
      (u === U.crossbowman || u === U.longbowman || u === U.firePot) &&
      hideByCar(g, i, q);
    if (hiding) {
      dx = a.hideX[i] - x;
      dz = a.hideZ[i] - z;
      if (dx * dx + dz * dz < 0.055) continue;
      pace = 3.6;
    }
    if (!pace && !sheltering && !lined && mood < 0 && Math.abs(y - q[1]) > 1.7 && w.columns && !ranged) pace = speed[u];
    if (
      !breach &&
      !charge &&
      !hiding &&
      !sheltering &&
      !lined &&
      !waiting &&
      (mood < 0 || mood === Mood.come) &&
      u !== U.climber &&
      !watching &&
      !panic &&
      pace &&
      (w.boxes.length || w.lot) &&
      d < 31 &&
      (Math.abs(y - q[1]) > 0.9 ||
        a.jam[i] ||
        // He can see over a bonnet or a fence and still not walk through it.
        (a.glance[i] & 3) > 0)
    ) {
      route.update(w, ...q);
      const cost = route.distance(x, y, z),
        steer = g.steering;
      // Low enough to see over is low enough to climb, if the way round is long.
      const over =
        (cost < 0 || cost > d + 5) &&
        a.jam[i] < 20 &&
        Math.abs(y - q[1]) < 0.9 &&
        !unseen;
      if (over) a.gap[i] = 0;
      else if (!ranged && !support && u !== U.cavalry && !a.boss[i] && (!a.jam[i] || a.gap[i]) && breakIn(g, i, p, cost, steer)) {
        if (!steer.pace) continue;
        dx = steer.x;
        dz = steer.z;
        pace = steer.pace;
      } else {
        const round = flanker && d > 5 ? wayRound(g, i, k, p, cost) : -1,
          field = round >= 0 ? c.flanks[k] : route,
          m = round >= 0 ? round : route.next(x, z, w, y);
        if (m >= 0) {
          field.toward(m, x, z);
          dx = field.turnX - x;
          dz = field.turnZ - z;
        }
      }
    } else a.gap[i] = 0;
    const anchored = u === U.pavise && a.deployed[i] && b.shield[i] && !watching && !panic;
    if (!hiding && !sheltering && !lined && !waiting && !a.gap[i] && (mood < 0 || mood === Mood.come) && !watching && !panic && !e && !a.deck[i] && (d > 2.5 || a.jam[i] > 15 || a.detour[i])) {
      const stranded = !pace && d > r && !support;
      const pursuing = pace > 0 || stranded || a.jam[i] > 18 || a.detour[i] > 0;
      if ((!anchored || blocked) && recover(g, i, q, pursuing)) {
        // On rails recovery.ts has already moved him.
        if (a.rail[i]) continue;
        dx = a.wayX[i] - x;
        dz = a.wayZ[i] - z;
        pace = Math.max(2.8, pace);
      }
    }
    if (g.land && a.jam[i] > 24 && !(place && a.detour[i]) && (waiting || (mood >= 0 && mood !== Mood.come))) {
      // He is only waiting for his turn. If he cannot get to his spot, this one will do.
      a.sentry[i] = 60 + (b.look[i] % 60);
      a.jam[i] = 0;
      b.anim[i] = A.brace;
      continue;
    }
    const length = Math.max(0.05, Math.sqrt(dx * dx + dz * dz));
    if (pace && !place && !lined && !sheltering && !panic && !e && !ranged && !watching && dx * (q[0] - x) + dz * (q[2] - z) > 0) pace = chase(g, i, p, d, pace);
    const lame = a.maimed[i] & LEGS ? legsLeft(a.maimed[i]) : 1;
    if (!gait.on) pace *= lame;
    // Beside a car a horse gives what it has. Beside somebody on foot everything is measured by him.
    let gone = u !== U.cavalry ? fit(pace) : horsey(p.vehicle !== null ? pace : fit(pace));
    const away = ((q[0] - x) * p.velocity[0] + (q[2] - z) * p.velocity[2]) / Math.max(0.1, d);
    if (gait.on && !panic && u !== U.cavalry && dx * (q[0] - x) + dz * (q[2] - z) > TOWARDS * length * d) gone = storm(pace, away, gear(a, i), lined || place ? 1 : MORE);
    if (gait.on) gone *= lame;
    if (gait.on && gone && !e && !a.detour[i]) {
      // He slows down before he is there: at a spot of his own, or within arm's reach of somebody who may be running from him.
      if (place || own || lined || sheltering || hiding || waiting || (mood >= 0 && mood !== Mood.come)) {
        // Whoever waits for his turn beside somebody who goes on has a spot that goes on as well.
        const along = waiting && !place && !lined && d < 12 ? Math.max(0, (dx * p.velocity[0] + dz * p.velocity[2]) / length) : 0;
        gone = Math.min(gone, along + nearing(g, i, gone, length));
      } else if (!ranged && !panic && !watching && u !== U.cavalry && d < 12 && dx * (q[0] - x) + dz * (q[2] - z) > 0) gone = Math.min(gone, Math.max(0, away) + nearing(g, i, gone, d - r * 0.79) + 0.4);
    }
    if (!e) gone = uphill(g, i, dx / length, dz / length, gone);
    c.avoid(a, i, x, z, place || (own && b.flags[i] >> 5 === 6) ? 0.72 : mood >= 0 ? 1.35 : 0.86);
    // At a jammed corner an adjacent rank can cancel every step of a
    // detour. Give the turning actor priority until it clears the corner.
    const avoid = a.detour[i] && a.jam[i] > 15 ? 0.15 : 1;
    if (e) {
      went.x = (dx * gone) / length;
      went.z = (dz * gone) / length;
    } else if (anchored && !a.detour[i]) went.x = went.z = 0;
    else {
      // Round a trunk he goes in a wide curve, which begins long before the bark.
      if (w.trees && gone) {
        const mounted = u === U.cavalry, to = roundTrunks(w.trees, x, y, z, dx, dz, mounted ? 0.72 : 0.44, mounted ? 0.5 : 0.31, Math.min(length, Math.max(1.5, gone * (mounted ? 0.9 : 1.1))), b.id[i]);
        dx = to.x;
        dz = to.z;
      }
      legs(g, i, (dx * gone) / length, (dz * gone) / length);
    }
    // Only his legs have weight. Making room for others happens at once, or a ring of men would swing itself apart.
    const push = anchored && !a.detour[i] ? 0 : avoid,
      legX = went.x,
      legZ = went.z,
      vx = legX + push * Math.max(-3, Math.min(3, c.dx * 5)),
      vz = legZ + push * Math.max(-3, Math.min(3, c.dz * 5));
    const was = b.yaw[i],
      // Whoever runs looks where his legs take him, round the bend as well.
      runs = gait.on && !e && legX * legX + legZ * legZ > 5,
      onward = runs ? Math.atan2(-legX - (dx * gone) / length, -legZ - (dz * gone) / length) : Math.atan2(-dx, -dz);
    let X = x + vx * dt,
      Z = z + vz * dt;
    if (a.wary[i]) {
      const back = shy(g, i, x, z, X, Z);
      X -= back * Math.sin(a.lipYaw[i]);
      Z -= back * Math.cos(a.lipYaw[i]);
    }
    if (held) { X = x; Z = z; }
    // In the ring, in the line and stepping behind something, his eyes stay on the danger.
    b.yaw[i] = lined
      ? d < 2.6
        ? facing
        : a.slotYaw[i]
      : pace && !waiting && (mood < 0 || (mood === Mood.come && pace > 2)) && !(sheltering && dx * dx + dz * dz < 12)
        ? onward
        : facing;
    if (place) b.yaw[i] = place.yaw ?? facing;
    else if (own) b.yaw[i] = own.yaw ?? onward;
    b.yaw[i] = face(g, i, was, b.yaw[i]);
    b.anim[i] = panic
      ? A.flee
      : e
        ? A.operate
        : u === U.cavalry
          ? pace > 7
            ? A.mountedCharge
            : A.mounted
          : shield && d < 12
            ? A.shieldWall
            : u === U.spearman && d < 6
              ? A.brace
              : pace > 3
                ? A.run
                : pace
                  ? A.walk
                  : ranged && a.delay[i]
                    ? A.reload
                    : support
                      ? A.cheer
                      : A.idle;
    if (watching && !pace) b.anim[i] = A.brace;
    if (place?.anim !== undefined) b.anim[i] = place.anim;
    else if (own?.anim !== undefined) b.anim[i] = own.anim;
    else if (place && pace > 3) b.anim[i] = u === U.cavalry ? A.mountedCharge : A.run;
    else if (mood === Mood.shout && u !== U.cavalry && u !== U.dog) b.anim[i] = A.cheer;
    else if (mood >= 0 && mood !== Mood.come && shield) b.anim[i] = A.shieldWall;
    if (u === U.looter && a.loot[i] && pace) b.anim[i] = A.carry;
    b.phase[i] = (b.phase[i] + dt * (pace ? 0.65 + pace * 0.22 : 0.8)) % 1;
    let floor = flat ? 0 : w.groundHeight(X, Z, y + 0.42);
    // A man on a horse is no good in a doorway.
    const wide = u === U.cavalry ? 0.42 : 0.28,
      tall = u === U.cavalry ? 2.5 : 1.66;
    if (!flat && (w.blocked(X, Math.max(y, floor), Z, wide, tall) || floor > y + 0.42)) {
      a.jam[i]++;
      const wall = w.stopped,
        post = w.post;
      const car = w.lot?.overlap(X, y, Z, 0.28, 1.66);
      if (
        !e &&
        u !== U.cavalry &&
        !breach &&
        (!car || (charge && !car.state.burn)) &&
        (a.jam[i] === 1 || a.jam[i] % 8 === 0)
      ) {
        // The actor's centre is still a capsule radius away from the obstacle.
        const heightLimit = car ? 1.96 : 1.65;
        // Whoever comes at a rail aslant is not over it after 0.84 m but on top of it: he stood on ten centimetres of iron, a metre above
        // the floor, for up to five seconds. A little further, then, and if that does not do either he tries again from the next step.
        const over = [0.84, 1.06, 1.28].find((m) => !thinTop(w, x + (dx / length) * m, y + heightLimit, z + (dz / length) * m, y + 0.39)) ?? 0.84,
          tx = x + (dx / length) * over,
          tz = z + (dz / length) * over;
        let top = y;
        for (let step = 3; step <= 8; step++) {
          const t = step * 0.125;
          top = Math.max(top, w.groundHeight(x + (tx - x) * t, z + (tz - z) * t, y + heightLimit));
        }
        if (
          top > y + 0.39 &&
          top <= y + heightLimit &&
          !w.blocked(tx, top, tz, 0.28, 1.66) &&
          !w.blocked(x, top, z, 0.28, 1.66) &&
          // And the way over there, in the steps he takes it in: what stands on the edge of it stops him in the air.
          ![1, 2, 3, 4, 5, 6].some((n) => w.blocked(x + ((tx - x) * n) / 7, top, z + ((tz - z) * n) / 7, 0.28, 1.66)) &&
          !taken(g, i, tx, top, tz) &&
          !thinTop(w, tx, y + heightLimit, tz, y + 0.39) &&
          !noRoom(w, tx, top, tz)
        ) {
          a.climb[i] = 18;
          if (car) counter(s, 'sim/carClimb');
          a.aimX[i] = tx;
          a.aimY[i] = top;
          a.aimZ[i] = tz;
          b.anim[i] = A.climb;
          b.phase[i] = 0;
          continue;
        }
      }
      if ((breach || u === U.engineer) && a.jam[i] % 30 === 0) {
        if (e === 4) {
          // Unload the tower onto the nearest accessible upper floor.
          const tx = x + (dx / length) * 2,
            tz = z + (dz / length) * 2;
          const deck = w.groundHeight(tx, tz, y + 6.5);
          if (deck > y + 1.8 && !w.blocked(tx, deck, tz, 0.34, 1.72) && !a.deployed[i]) {
            spawn(g, { unit: 'manAtArms', at: [tx, deck, tz], count: 4, fixed: true, yaw: b.yaw[i] });
            a.deployed[i] = 1;
          }
        }
        const j = w.ray(x, y + 1, z, dx / length, 0, dz / length, 2.5);
        if (j >= 0) {
          const point = w.boxes[j].panel.center;
          w.damage(g, j, e === 3 ? 330 : 115, [dx / length, 0, dz / length], point);
          if (u === U.sapper) explode(g, [x, y + 1, z], 3.6, 'dynamite', 130);
        }
      }
      const xFloor = w.groundHeight(X, z, y + 0.42),
        zFloor = w.groundHeight(x, Z, y + 0.42);
      if (wall >= 0 && glide(w, wall, x, y, z, X, Z, wide, tall)) {
        X = slid[0];
        Z = slid[1];
        floor = slid[2];
      } else if (post >= 0 && slideTrunk(w, post, x, y, z, X, Z, wide, tall)) {
        X = slid[0];
        Z = slid[1];
        floor = slid[2];
      } else if (Math.abs(X - x) > 0.001 && xFloor <= y + 0.42 && !w.blocked(X, Math.max(y, xFloor), z, wide, tall)) {
        Z = z;
        floor = xFloor;
      } else if (zFloor <= y + 0.42 && !w.blocked(x, Math.max(y, zFloor), Z, wide, tall)) {
        X = x;
        floor = zFloor;
      } else if (askew(w, x, y, z, X, Z, wide, tall)) {
        X = slid[0];
        Z = slid[1];
        floor = slid[2];
      } else {
        keep(g, i, 0, 0);
        continue;
      }
    } else a.jam[i] = 0;
    // A successful wall slide is travel, not an obstructed tick.
    if (a.jam[i] && (X - x) ** 2 + (Z - z) ** 2 > 0.0009) a.jam[i] = 0;
    if (total > ACTIVE && !c.reserve(x, z, X, Z)) {
      X = x;
      Z = z;
      floor = flat ? 0 : w.groundHeight(x, z, y + 0.42);
      if (!panic) b.anim[i] = shield ? A.shieldWall : A.brace;
    }
    // An edge counts, though not for whoever is falling already. See brim() below.
    if (!flat && !e && a.edge[i] && floor >= y - 0.42) a.edge[i]--;
    if (floor < y - DEPTH && a.vy[i] === 0 && !e && !flat && u !== U.cavalry && !a.deck[i] && !b.water[i]) {
      const over = brim(g, i, X, Z, y, y - floor, went.x * went.x + went.z * went.z);
      if (over) {
        if (over === 1) keep(g, i, 0, 0);
        continue;
      }
    }
    b.x[i] = X;
    b.z[i] = Z;
    if (floor < y - 0.42) {
      a.vy[i] -= 0.6;
      b.y[i] = Math.max(floor, y + a.vy[i] * dt);
    } else {
      if (a.vy[i] < -12) wound(g, i, 150, [0, -4, 0], 'fall');
      b.y[i] = floor;
      a.vy[i] = 0;
      // Out of arm's reach nobody has to think thirty times a second. If the way is
      // clear for all of them, he does the next few steps without looking up.
      const every = a.cast[i] || a.jam[i] || a.detour[i] || a.rail[i] || e || a.deck[i] || b.water[i] ? 1 : d > 38 ? 8 : d > 13.5 ? 4 : 1;
      if (every > 1) {
        const n = every - 1 - ((s.time + i) % every),
          gx = X - x,
          gz = Z - z,
          still = Math.abs(gx) + Math.abs(gz) < 0.004;
        if (n > 0 && !held) {
          const far = still || flat ? floor : w.groundHeight(X + gx * n, Z + gz * n, floor + 0.42);
          if (still || (Math.abs(far - floor) < 0.42 && (flat || (!w.blocked(X + gx * n, Math.max(floor, far), Z + gz * n, wide, tall) && !w.trees?.crosses(X, floor, Z, X + gx * n, Z + gz * n, wide))))) {
            a.coast[i] = n;
            a.glideX[i] = still ? 0 : gx;
            a.glideZ[i] = still ? 0 : gz;
            a.glideY[i] = (far - floor) / n;
          }
        }
      }
    }
    if (!e) {
      // What a wall has taken of his way is gone from his run as well.
      const gx = (X - x) / dt,
        gz = (Z - z) / dt,
        had = vx * vx + vz * vz,
        // Held by his mission he loses nothing of it: whoever it only corrects would begin his run anew every half second.
        kept = held ? 1 : had > 0.01 ? Math.max(0, Math.min(1, (gx * vx + gz * vz) / had)) : 1;
      keep(g, i, legX * kept, legZ * kept, a.coast[i]);
    }
  }
  unstack(g);
  unstackPosed(g);
  spaceTick(g);
  separate(g);
  balk(g);
  lookoutTick(g);
}
