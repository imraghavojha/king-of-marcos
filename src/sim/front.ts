import type { Game } from './index.ts';
import type { PlayerState, Vec3 } from '../shared/types.ts';
import { counter, unit as U } from './state.ts';
import { behind, guardOf, rules } from './pressure.ts';
import { squadTick } from './squad.ts';
import { smokeAt, smokeTick, type Growing } from './pots.ts';
import { GONE, HAND, KNEE } from './body.ts';
import { netsLeft } from './control.ts';
import { against, called, calledFrom, smokes } from './manner.ts';
import { hold, HOLD, shelter } from './nerve.ts';

// A host does not queue up to be shot. It stands in a loose mass, 40 to 60 m wide and
// 12 to 25 m away, shuffles, shouts, and steps back when somebody falls. A few leave it
// at a time. When one of those falls, the next takes a breath and comes.
// Numbers from docs/references/kingmakers.md.

export interface Cast {
  /** Not before this tick does the next man leave the front. */
  next: number;
  /** How many were out there in the last tick. */
  size: number;
  /** Under a roof they do not all crowd in after him. */
  indoors: boolean;
  /** Last tick in which he lost health. The longer ago, the more they lean in, from 0 to 1. */
  hurt: number;
  lean: number;
  /** He shoots from one spot, 0 to 1, and where that is. They find an answer to it. */
  camp: number;
  spot: [number, number];
  smoke: number;
  /** Smoke that is still growing. */
  growing?: Growing[];
  /** Men lost lately, and the direction they lay in. Too many, and the rest try another side. */
  toll: number;
  tollX: number;
  tollZ: number;
  side: number;
  sideUntil: number;
  /** Until this tick somebody at the head of an army waits for his turn to strike him. See turn(). */
  waits?: number;
}
/** Men who may be close to a player at a time, or to friends who stand together. */
export function castSize(g: Game, friends = 0) {
  return { easy: 2, regular: 3, hard: 5 }[g.s.difficulty] + friends;
}
/** Metres from a player within which somebody called out takes a place at him, and out to which he keeps it: at one edge only, a push
 * would take it from him and give it back. */
export const PLACE = 10;
const KEEPS = 12;
/** With one or two players a place is taken from the moment he sets off: alone, more of them at once is too much. By the number of
 * players in the game and not of those on their feet, or a fight would change because somebody goes down. */
export const byDistance = (g: Game) => g.s.players.length > 2;
/** Does he hold one of the places at his player? Near him, or while he strikes, from wherever that is. From three players on,
 * whoever is still on his way holds none: most of those are shot before they arrive, and meanwhile nobody who already stands there would be called. */
export function holds(g: Game, i: number) {
  const a = g.s.army;
  return a.place[i] > 0 || a.wind[i] > 0 || a.press[i] > 0;
}

// ---- One count for all blows from close by.
//
// Never more than two of them on their way to one player at once, whoever strikes, and beside them one shot or throw (RULES in pressure.ts;
// on hard three). A soldier is counted by army.ts from the moment his arm goes back. Whoever does not strike by its rules has to ask here:
// the head of an army on foot or on his horse, and a scripted man of an act. If there is no place he waits in his stance and asks again,
// and until he has got one no soldier takes the next free one. The other way round a soldier waits while he strikes. Nobody is ever stopped
// in a blow that has begun.
const most = (g: Game) => Math.max(2, rules(g).melee);
/** For a blow that is meant for a place and not for anybody. */
export const NOBODY = 255;
const shooters = new Set<number>([U.crossbowman, U.longbowman, U.firePot, U.pavise, U.hookman, U.netter, U.siphoneer, U.lantern, U.porter]);
/** Does he shoot or throw? The same as range() in army.ts from 8 m on. */
export function shoots(g: Game, i: number) {
  const a = g.s.army,
    b = a.view,
    u = b.unit[i];
  if (a.hurl[i]) return true;
  if (b.flags[i] & 8 || a.maimed[i] & HAND) return false;
  if (b.engine[i]) return b.engine[i] < 3;
  if (u === U.looter) return !!a.loot[i] && (g.mission.armedLooters ?? (g.mission.day ?? 0) >= 8);
  if (u === U.porter) return b.shield[i] > 0;
  if (u === U.lantern) return !a.deployed[i];
  if (u === U.netter) return netsLeft(g);
  if (u === U.siphoneer) return !a.disabled[i];
  return shooters.has(u);
}
/** Blows from close by on their way to this player now, without those of `but`. */
export function blowsAt(g: Game, id: number, but = -1) {
  const a = g.s.army,
    b = a.view;
  let n = 0;
  for (let i = 0; i < b.count; i++) if ((a.wind[i] || a.blow[i] > g.s.time) && i !== but && a.target[i] === id && a.hp[i] > 0 && (a.blow[i] > g.s.time || (!b.pose[i] && !shoots(g, i)))) n++;
  return n;
}
/** `i` strikes at this player for so many ticks from now on. For whoever has had his turn, and goes on. */
export function strikesAt(g: Game, i: number, p: PlayerState, ticks: number) {
  const a = g.s.army;
  a.target[i] = p.id;
  a.blow[i] = Math.max(a.blow[i], g.s.time + ticks);
}
/** May `i` begin a blow at this player? If so it is counted for `ticks`. If not he waits, and the next place is his. */
export function turn(g: Game, i: number, p: PlayerState, ticks: number) {
  if (blowsAt(g, p.id, i) < most(g)) {
    strikesAt(g, i, p, ticks);
    return true;
  }
  const cast = g.s.casts[p.id];
  if (cast) cast.waits = g.s.time + 2;
  return false;
}
/** Could he begin a blow in this tick? */
function ready(g: Game, i: number) {
  const a = g.s.army,
    d = g.crowd.distance[i],
    u = a.view.unit[i],
    reach = u === U.cavalry || a.view.flags[i] & 8 ? 4 : u === U.spearman ? 3.5 : 3.2;
  return d <= reach && a.hp[i] > 0 && !a.wind[i] && !a.passive[i] && !a.panic[i] && a.delay[i] < 2 && !a.stun[i] && !shoots(g, i) &&
    (a.view.engine[i] > 0 || g.s.time >= guardOf(g, g.s.players[g.crowd.near[i]]).strike);
}
/** Where the heads of the army and the soldiers together are as many as may strike at one player, no soldier begins. Only if one could, for
 * army.ts also asks this number who stands in the ring round him. */
function headsTick(g: Game) {
  const s = g.s,
    a = s.army,
    c = g.crowd,
    heads = [0, 0, 0, 0];
  for (let i = 0; i < a.view.count; i++) {
    if (a.blow[i] <= s.time || a.wind[i] || !(a.hp[i] > 0)) continue;
    const k = g.playerIndex(a.target[i]);
    if (k >= 0) heads[k]++;
  }
  for (let k = 0; k < s.players.length; k++) {
    if ((s.casts[s.players[k].id]?.waits ?? 0) > s.time) heads[k]++;
    if (!heads[k] || c.attacks[k] + heads[k] < most(g)) continue;
    for (let n = 0; n < c.count && c.distance[c.index[n]] <= 4; n++)
      if (c.near[c.index[n]] === k && ready(g, c.index[n])) {
        c.attacks[k] = Math.max(c.attacks[k], rules(g).melee);
        break;
      }
  }
}

const fronted = new Set<number>([
  U.levy, U.manAtArms, U.spearman, U.knight, U.penitent, U.dog, U.sergeant, U.cavalry, U.drummer, U.priest, U.bearer,
]);
const helpers = new Set<number>([U.drummer, U.priest, U.bearer]);
export const inFront = (u: number) => fronted.has(u);
export const attacksOnFoot = (u: number) => fronted.has(u) && !helpers.has(u) && u !== U.cavalry;

const SECTORS = 24,
  FAR = 34,
  // The mass counts as far as this. Only its first ranks have to be close.
  DEEP = 62;
const leaning = new Float32Array(4),
  camping = new Float32Array(4),
  sideOf = new Float32Array(4),
  turned = new Uint8Array(4);
export const leanOf = (k: number) => leaning[k];
export const campOf = (k: number) => camping[k];
const count = new Uint8Array(4 * SECTORS),
  meanX = new Float32Array(4),
  meanZ = new Float32Array(4),
  crowd = new Uint16Array(4);
const sector = (x: number, z: number) => Math.floor((Math.atan2(x, z) / (Math.PI * 2) + 1) * SECTORS) % SECTORS;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export function frontTick(g: Game) {
  const s = g.s,
    a = s.army,
    b = a.view,
    c = g.crowd;
  headsTick(g);
  count.fill(0);
  meanX.fill(0);
  meanZ.fill(0);
  crowd.fill(0);
  // All who are out there, and those of them who hold a place.
  const size = [0, 0, 0, 0],
    held = [0, 0, 0, 0],
    distant = byDistance(g),
    outX = [0, 0, 0, 0],
    outZ = [0, 0, 0, 0];
  for (let n = 0; n < c.count; n++) {
    const i = c.index[n],
      d = c.distance[i],
      k = c.near[i];
    if (!a.hp[i] || a.passive[i]) continue;
    if (a.cast[i]) a.cast[i] = a.panic[i] || d > FAR + 8 || (b.unit[i] === U.cavalry && s.casts[s.players[k].id]?.indoors) ? 0 : s.players[k].id + 1;
    a.place[i] = a.cast[i] && (!distant || d <= (a.place[i] ? KEEPS : PLACE)) ? 1 : 0;
    if (d > DEEP) break;
    const p = s.players[k],
      x = (b.x[i] - p.position[0]) / Math.max(0.1, d),
      z = (b.z[i] - p.position[2]) / Math.max(0.1, d);
    if (a.cast[i]) {
      size[k]++;
      if (holds(g, i)) held[k]++;
      outX[k] += x;
      outZ[k] += z;
    } else if (inFront(b.unit[i]) && d > 8) {
      count[k * SECTORS + sector(x, z)]++;
      crowd[k]++;
      meanX[k] += x;
      meanZ[k] += z;
    }
  }
  // Friends who stand together share the men who come for them.
  const own = size.slice(),
    near = held.slice(),
    friends = [0, 0, 0, 0];
  for (let k = 0; k < s.players.length; k++)
    for (let j = 0; j < s.players.length; j++) {
      const p = s.players[k].position,
        q = s.players[j].position;
      if (j !== k && (p[0] - q[0]) ** 2 + (p[2] - q[2]) ** 2 < 196) {
        size[k] += own[j];
        held[k] += near[j];
        friends[k]++;
      }
    }
  for (let k = 0; k < s.players.length; k++) {
    const p = s.players[k],
      cast: Cast = (s.casts[p.id] ??= { next: 0, size: 0, indoors: false, hurt: s.time, lean: 0, camp: 0, spot: [0, 0], smoke: 0, toll: 0, tollX: 0, tollZ: 0, side: 0, sideUntil: 0 }),
      q = p.position;
    if ((s.time + k) % 15 === 0) cast.indoors = g.world.ray(q[0], q[1] + 1.9, q[2], 0, 1, 0, 25) >= 0;
    if (cast.growing?.length) smokeTick(g, cast.growing);
    mindset(g, k, cast);
    // A contingent with a way of its own needs no plan for a few.
    if (against(k)) delete s.squads[p.id];
    else if (squadTick(g, k, attacksOnFoot)) {
      cast.size = size[k];
      continue;
    }
    const most = p.dragging !== undefined ? 2 : Math.min(8, Math.max(1, castSize(g, friends[k]) + called(k)) + Math.round(cast.lean * (against(k) ? 1 : 4)) + (cast.camp > 0.6 ? 1 : 0));
    // Somebody fell or ran. The others look at him first: 0.8 to 1.5 s, less when they feel strong.
    if (size[k] < cast.size) cast.next = s.time + Math.round((24 + ((s.time * 7 + k * 5) % 22)) * (1 - 0.55 * cast.lean));
    cast.size = size[k];
    if (held[k] >= most || s.time < cast.next || p.health <= 0) continue;
    // Bold men do not come one by one. They wait for each other, two seconds at most.
    const wait = (n: number) => cast.lean > 0.3 && n > 0 && most - n < 3 && s.time < cast.next + 60;
    if (wait(held[k])) continue;
    // From further off as many as before: until all who are out there are enough. Whoever stands near is called beside them.
    for (let more = most - held[k], far = wait(size[k]) ? 0 : most - size[k]; more > 0; far--) {
      const i = choose(g, k, p, outX[k], outZ[k], cast.camp, far > 0 ? FAR : PLACE);
      if (i < 0) break;
      a.cast[i] = p.id + 1;
      const d = Math.max(0.1, c.distance[i]);
      if (!distant || d <= PLACE) {
        a.place[i] = 1;
        more--;
        for (let j = k + 1; j < s.players.length; j++) held[j]++;
      }
      outX[k] += (b.x[i] - p.position[0]) / d;
      outZ[k] += (b.z[i] - p.position[2]) / d;
      cast.size++;
      for (let j = k + 1; j < s.players.length; j++) size[j]++;
    }
  }
}
/** What the mass thinks of a player: is he comfortable, does he sit still, has he cost too much? */
function mindset(g: Game, k: number, cast: Cast) {
  const s = g.s,
    a = s.army,
    b = a.view,
    c = g.crowd,
    p = s.players[k],
    q = p.position,
    log = s.guards[p.id]?.log,
    // While the director lets them breathe, nobody grows bolder.
    calm = !!g.mission.acts && (s.acts.mood === 'fade' || s.acts.mood === 'rest');
  if (log?.length) cast.hurt = Math.max(cast.hurt, log[log.length - 2]);
  const since = s.time - cast.hurt;
  if (calm) cast.hurt++;
  else if (since < 45) cast.lean = Math.max(0, cast.lean - 1 / 75);
  else if (since > 120 && crowd[k] > 2) cast.lean = Math.min(1, cast.lean + 1 / 390);
  if ((s.time + k * 7) % 30 === 0) {
    const still = (q[0] - cast.spot[0]) ** 2 + (q[2] - cast.spot[1]) ** 2 < 10;
    if (!still) cast.spot = [q[0], q[2]];
    const fired = s.kit[k].fireTick >= 0 && s.time - s.kit[k].fireTick < 100;
    cast.camp = Math.max(0, Math.min(1, cast.camp + (still && fired ? 0.13 : still ? -0.03 : -0.35)));
    cast.toll *= 0.965;
  }
  for (const e of g.events) {
    if (e.type !== 'soldierDeath') continue;
    const x = e.position[0] - q[0],
      z = e.position[2] - q[2],
      d = Math.hypot(x, z);
    if (d > 45 || d < 0.1) continue;
    cast.toll++;
    cast.tollX += x / d;
    cast.tollZ += z / d;
  }
  // A dozen dead on the same ground. They draw back out of it and come from somewhere else.
  if (cast.toll >= 12 && crowd[k] >= 6 && s.time > cast.sideUntil) {
    const lay = Math.atan2(cast.tollX, cast.tollZ);
    cast.side = wrap(lay + (s.time & 1 ? 1 : -1) * 1.9);
    cast.sideUntil = s.time + 900;
    cast.toll = cast.tollX = cast.tollZ = 0;
    counter(s, 'front/otherSide');
    for (let n = 0; n < c.count; n++) {
      const i = c.index[n];
      if (c.distance[i] > DEEP) break;
      if (c.near[i] === k && !a.cast[i] && inFront(b.unit[i])) a.recoil[i] = Math.max(a.recoil[i], 40 + (b.look[i] % 30));
    }
  }
  // Smoke between him and them, and then they come through it.
  if (cast.camp > 0.7 && smokes(k) && crowd[k] >= 8 && s.time > cast.smoke && s.smoke.length < 28 && !calm) {
    cast.smoke = s.time + 540;
    let thrown = 0;
    for (let n = 0; n < c.count && thrown < 3; n++) {
      const i = c.index[n],
        d = c.distance[i];
      if (d > 26) break;
      if (d < 9 || c.near[i] !== k || a.cast[i] || a.panic[i] || a.wind[i] || b.pose[i] || b.unit[i] === U.dog || b.unit[i] === U.cavalry || (b.look[i] + n) % 3) continue;
      if (g.world.covered(b.x[i], b.y[i] + 1.6, b.z[i], q[0], q[1] + 1.4, q[2])) continue;
      const share = 0.38 + thrown * 0.07,
        spread = (thrown - 1) * 3.2,
        x = q[0] + (b.x[i] - q[0]) * share + ((b.z[i] - q[2]) / d) * spread,
        z = q[2] + (b.z[i] - q[2]) * share - ((b.x[i] - q[0]) / d) * spread;
      smokeAt(g, (cast.growing ??= []), x, g.world.groundHeight(x, z, q[1] + 1), z, 3.6, 250);
      hold(g, i, HOLD.toss, 16);
      thrown++;
    }
    if (thrown) {
      counter(s, 'front/smoke');
      cast.lean = Math.min(1, cast.lean + 0.35);
      cast.next = s.time + 40;
    }
  }
  leaning[k] = cast.lean;
  camping[k] = cast.camp;
  turned[k] = s.time < cast.sideUntil ? 1 : 0;
  sideOf[k] = cast.side;
}
function choose(g: Game, k: number, p: PlayerState, outX: number, outZ: number, camp: number, reach: number) {
  const s = g.s,
    a = s.army,
    b = a.view,
    c = g.crowd;
  let best = -1,
    cost = Infinity;
  for (let n = 0; n < c.count; n++) {
    const i = c.index[n],
      d = c.distance[i],
      u = b.unit[i];
    if (d > reach || d > cost + 12) break;
    if (c.near[i] !== k || !a.hp[i] || a.cast[i] || a.passive[i] || a.panic[i] || a.hold[i] || a.stun[i] || a.flinch[i] || a.deaf[i] > s.time || a.maimed[i] & (KNEE | GONE)) continue;
    if (!inFront(u) || helpers.has(u) || b.engine[i] || a.band[i] || d > calledFrom(g, i)) continue;
    if (u === U.cavalry && s.casts[p.id].indoors) continue;
    // Not always the nearest, not always from the same side, and the wild ones first.
    const side = (outX * (b.x[i] - p.position[0]) + outZ * (b.z[i] - p.position[2])) / Math.max(1, d);
    const v = d + side * 3 + (b.look[i] % 8) - (u === U.penitent || u === U.dog ? 8 : u === U.cavalry ? 5 : 0) + (a.slotUntil[i] > s.time ? 6 : 0)
      // Against somebody who only looks one way, those he does not look at.
      - (camp > 0.3 && behind(p, b.x[i], b.z[i]) ? 10 * camp : 0);
    if (v < cost) {
      cost = v;
      best = i;
    }
  }
  return best;
}

export const Mood = {
  stand: 0,
  shout: 1,
  back: 2,
  come: 3,
} as const;
/** No place to stop: a door, a passage, a gap between cars. Others want to get through. */
export function narrow(g: Game, i: number) {
  const a = g.s.army,
    b = a.view,
    w = g.world;
  if (a.narrow[i]) a.narrow[i]--;
  else if ((g.s.time + i) % 18 === 0 && (w.boxes.length || w.lot)) {
    const x = b.x[i],
      y = b.y[i] + 0.1,
      z = b.z[i],
      shut = (u: number, v: number) => w.blocked(x + u, y, z + v, 0.28, 1.5);
    for (const [u, v] of [[1, 0], [0, 1], [0.7, 0.7], [0.7, -0.7]])
      if (shut(u, v) && shut(-u, -v)) {
        a.narrow[i] = 50;
        break;
      }
  }
  return a.narrow[i] > 0;
}
/** Where a man of the front goes, and what he does there. He always keeps his eyes on the player. */
export function holdBack(g: Game, i: number, k: number, q: Vec3, d: number, out: { x: number; z: number; pace: number }): number {
  const s = g.s,
    a = s.army,
    b = a.view,
    look = b.look[i],
    u = b.unit[i],
    rider = u === U.cavalry;
  const x = (b.x[i] - q[0]) / Math.max(0.1, d),
    z = (b.z[i] - q[2]) / Math.max(0.1, d),
    here = sector(x, z),
    at = (n: number) => count[k * SECTORS + ((n + SECTORS) % SECTORS)];
  // Dense in the middle, thin at the back. Helpers stand behind the others.
  const h = ((look * 73) % 97) / 97,
    depth = h * (((look * 31) % 89) / 89),
    lean = leaning[k],
    camp = camping[k],
    radius = (rider ? 19 : helpers.has(u) ? 17 : 12.6) - lean * 4.4 + depth * (rider ? 6 : 13 * Math.max(1, Math.min(2.7, Math.sqrt(crowd[k] / 45))));
  let turn = 0;
  if (a.apart[i] && !rider) {
    // Explosives taught them this. Each has a place of his own, four metres from the next, on three rings.
    const n = a.apart[i] - 1,
      ring = 13 + (n % 3) * 4.2,
      mean = turned[k] ? sideOf[k] : Math.atan2(meanX[k], meanZ[k]),
      side = Math.floor(n / 3) + 1,
      want = mean + ((side & 1 ? 1 : -1) * (side >> 1) * 4.2) / ring;
    out.x = Math.sin(want) * ring - x * d;
    out.z = Math.cos(want) * ring - z * d;
    const off = Math.hypot(out.x, out.z);
    out.pace = off < 0.6 ? 0 : Math.min(4.6, 0.8 + off * 0.8);
    return off > 6 ? Mood.come : Mood.stand;
  }
  const l = at(here - 1),
    r = at(here + 1);
  if (at(here) > 5 && Math.min(l, r) + 1 < at(here)) turn = l < r ? -1 : r < l ? 1 : i & 1 ? 1 : -1;
  // A crowd, not a ring. It is as wide as its men can fill, up to 60 m, and stands on one
  // side of him. One in six goes round to the others.
  if ((look >> 2) % (camp > 0.4 ? 2 : 6) && Math.hypot(meanX[k], meanZ[k]) > 1) {
    const off = wrap(Math.atan2(x, z) - (turned[k] ? sideOf[k] : Math.atan2(meanX[k], meanZ[k]))),
      half = Math.max(0.3, Math.min(1.5, crowd[k] * 0.022));
    if (Math.abs(off) > half) turn = -Math.sign(off);
    else if (off * turn > half - 0.15) turn = 0;
  }
  if (rider) turn = look & 1 ? 1 : -1;
  // He shoots from one place, and this man stands where the barrel points.
  if (camp > 0.4 && d > 7 && a.coverUntil[i] + 60 < s.time && (s.time + look) % 20 === 0) {
    const p = s.players[k];
    if (Math.abs(wrap(Math.atan2(-x, -z) - Math.PI - p.yaw)) < 0.3 || look % 4 === 0) {
      a.sourceX[i] = q[0];
      a.sourceZ[i] = q[2];
      if (shelter(g, i, 60 + (look % 70))) counter(s, 'front/cover');
    }
  }
  const late = d - radius,
    phase = (s.time + look * 13) % 210;
  // Nobody stands like a statue: half a step this way, half a step back.
  const sway = Math.sin((s.time + look * 7) * 0.045) * 0.5;
  const tx = z * (turn * 1.6 + sway),
    tz = -x * (turn * 1.6 + sway);
  if (a.recoil[i]) {
    a.recoil[i]--;
    out.x = x + tx * 0.3;
    out.z = z + tz * 0.3;
    out.pace = 2.3;
    return Mood.back;
  }
  if (late < -1.4) {
    // He came closer than they like.
    out.x = x + tx * 0.5;
    out.z = z + tz * 0.5;
    out.pace = Math.min(3, 1.1 - late * 0.35);
    // Not backwards into a wall or a door. There he goes sideways instead.
    if ((g.world.boxes.length || g.world.lot) && g.world.blocked(b.x[i] + x, b.y[i] + 0.1, b.z[i] + z, 0.3, 1.5)) {
      const way = look & 1 ? 1 : -1;
      out.x = z * way;
      out.z = -x * way;
      out.pace = 1.5;
    }
    return Mood.back;
  }
  if (late > 1.6) {
    out.x = -x + tx * 0.5;
    out.z = -z + tz * 0.5;
    out.pace = late > 9 ? 4.6 : late > 4 ? 3.1 : 1.6;
    return Mood.come;
  }
  out.x = tx;
  out.z = tz;
  out.pace = rider ? 3.2 : turn ? 2.2 : Math.abs(sway) > 0.3 ? 0.7 : 0;
  return !turn && phase < 42 && look % 3 !== 1 ? Mood.shout : Mood.stand;
}
