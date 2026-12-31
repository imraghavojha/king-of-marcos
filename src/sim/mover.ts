import type { Game } from './index.ts';
import type { World } from './world.ts';
import { withinVehicle } from '../shared/vehicle.ts';
import { crossesCar } from './horse-car.ts';
import { pose } from './roles.ts';
import { anim } from './state.ts';

// Whoever a mission leads along a way goes through nothing (docs/CONTACT.md, rule 1). The way is laid through places where a whole horse with
// its rider has room, and a test walks it (blockedOn). What moves or was put there later, a car, a fallen piece, another rider, somebody on
// foot, he sees seven tenths of a second ahead: he goes beside it, and where there is no room beside it he slows down and waits, steps aside or goes
// back a little. He is never let through.
// How far he is, how far beside the line and how fast stands in the counters of the game, so a saved game and a replay have it too.

/** A line on the ground with round corners. `s` are the metres along it at each of its points. */
export interface Way { x: number[]; z: number[]; s: number[]; /** To its right, at each point. */ rx: number[]; rz: number[]; length: number }
/** Lays a way through these places. Its corners are cut three times, so nobody turns on the spot. `s`: metres that the places are to have, if something else already counts them. */
export function way(places: readonly (readonly [x: number, z: number])[], s?: readonly number[]): Way {
  let p = places.map(([x, z], i) => [x, z, s?.[i] ?? 0]);
  for (let k = 0; k < 3; k++) {
    const q = [p[0]];
    for (let i = 0; i + 1 < p.length; i++) for (const t of [0.25, 0.75]) q.push(p[i].map((v, j) => v + (p[i + 1][j] - v) * t));
    q.push(p[p.length - 1]);
    p = q;
  }
  const w: Way = { x: p.map((v) => v[0]), z: p.map((v) => v[1]), s: p.map((v) => v[2]), rx: [], rz: [], length: 0 };
  if (!s) for (let i = 1; i < p.length; i++) w.s[i] = w.s[i - 1] + Math.hypot(w.x[i] - w.x[i - 1], w.z[i] - w.z[i - 1]);
  for (let i = 0; i < p.length; i++) {
    const a = Math.max(0, i - 1), b = Math.min(p.length - 1, i + 1), dx = w.x[b] - w.x[a], dz = w.z[b] - w.z[a], d = Math.hypot(dx, dz) || 1;
    w.rx.push(-dz / d);
    w.rz.push(dx / d);
  }
  w.length = w.s[w.s.length - 1];
  return w;
}
/** The place `s` metres along it and `side` metres to its right, and the way one looks who goes there. Before its beginning and behind its end it goes straight on. */
export function on(w: Way, s: number, side = 0): { x: number; z: number; yaw: number } {
  let a = 0, b = w.s.length - 1;
  while (b - a > 1) { const m = (a + b) >> 1; if (w.s[m] <= s) a = m; else b = m; }
  const t = (s - w.s[a]) / (w.s[b] - w.s[a] || 1), k = Math.max(0, Math.min(1, t)),
    rx = w.rx[a] + (w.rx[b] - w.rx[a]) * k, rz = w.rz[a] + (w.rz[b] - w.rz[a]) * k, d = Math.hypot(rx, rz) || 1;
  return { x: w.x[a] + (w.x[b] - w.x[a]) * t + (rx / d) * side, z: w.z[a] + (w.z[b] - w.z[a]) * t + (rz / d) * side, yaw: Math.atan2(-rz / d, rx / d) };
}

const RIDER = 8,
  /** Head, breast, saddle, flank and croup, metres before the saddle, and half their width. No fence fits in between. */
  HORSE = [1.32, 0.66, 0, -0.56, -1.12], WIDE = 0.3,
  /** Metres between two middles: a horse beside a horse, a horse beside somebody on foot. */
  BESIDE = 0.8, FOOT = 0.75,
  /** Seconds ahead at which he looks, and metres at least. */
  SEES = [0.12, 0.25, 0.4, 0.55, 0.7], LEAST = 0.6,
  /** Metres to the side he tries, beginning with where he wants to be. */
  TRIES = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7, 2.2, -2.2, 2.8, -2.8, 3.4, -3.4],
  /** Metres to the side for each metre forward, and metres a second for each second: gathering way and pulling up. */
  ASIDE = 0.34, GATHERS = 9, PULLS = 16,
  /** So many metres ahead he knows how wide it is, and rides to where he will fit through with a little room, half that width. */
  WIDTHS = Array.from({ length: 10 }, (_, k) => 0.75 * (k + 1)), ELBOW = 0.42,
  /** Whoever had to step aside keeps to that side for so many metres. */
  KEEPS = 3,
  /** Shut in he steps aside on the spot, metres a second. After so many ticks he goes back, for so many. */
  SIDLES = 1.1, SHUT = 40, BACKS = 45,
  /** Radians a tick. */
  TURNS = 0.2;

/** What stands there for good, or until it breaks: walls, parked cars, cars that a mission has put there, pieces that have fallen. */
export function stands(g: { world: World; s: { vehicles: Game['s']['vehicles'] } }, x: number, y: number, z: number, yaw: number, wide = WIDE) {
  const w = g.world, sx = -Math.sin(yaw), sz = -Math.cos(yaw);
  for (const f of HORSE) {
    const X = x + sx * f, Z = z + sz * f, h = Math.max(y, w.groundHeight(X, Z, y + 0.5));
    // Above a kerb. Over the saddle there sits somebody.
    if (w.blocked(X, h + 0.35, Z, wide, f === 0 ? 2.25 : 1.45)) return true;
    for (const v of g.s.vehicles) if (v.kind !== 'horse' && Math.abs(v.position[1] - h) < 1.6 && withinVehicle(v, X, Z, wide)) return true;
  }
  return false;
}
/** The first place of a way at which a whole horse has no room, for the tests, or nothing. */
export function blockedOn(g: Parameters<typeof stands>[0], w: Way, floor: number, sides: readonly number[] = [0]) {
  for (const side of sides)
    for (let s = 0, y = floor; s <= w.length; s += 0.3) {
      const p = on(w, s, side);
      y = g.world.groundHeight(p.x, p.z, y + 0.6);
      if (stands(g, p.x, y, p.z, p.yaw)) return { s: +s.toFixed(1), side, x: +p.x.toFixed(1), z: +p.z.toFixed(1) };
    }
  return;
}
/** Whoever moves near him: other riders with their whole horse, people on foot, loose horses. x, z, and for a horse the way it looks. */
function near(g: Game, i: number, far: number) {
  const { army: a, players, people, vehicles } = g.s, b = a.view, x = b.x[i], y = b.y[i], z = b.z[i], list: { x: number; z: number; yaw?: number; r: number }[] = [];
  const by = (X: number, Y: number, Z: number) => Math.abs(Y - y) < 1.6 && (X - x) ** 2 + (Z - z) ** 2 < far * far;
  for (let j = 0; j < b.count; j++)
    if (j !== i && a.hp[j] > 0 && by(b.x[j], b.y[j], b.z[j])) list.push(b.flags[j] & RIDER ? { x: b.x[j], z: b.z[j], yaw: b.yaw[j], r: BESIDE } : { x: b.x[j], z: b.z[j], r: FOOT });
  for (const p of players) if (p.vehicle === null && p.health > 0 && by(...p.position)) list.push({ x: p.position[0], z: p.position[2], r: FOOT + 0.35 });
  for (const p of people) if (by(...p.position)) list.push({ x: p.position[0], z: p.position[2], r: FOOT });
  for (const v of vehicles) if (v.kind === 'horse' && by(...v.position)) list.push({ x: v.position[0], z: v.position[2], yaw: v.yaw, r: BESIDE });
  return list;
}
/** How deep a horse that stands there would be in one of them, metres. Not above 0: it is free. */
function deep(list: ReturnType<typeof near>, x: number, z: number, yaw: number) {
  let most = 0;
  const sx = -Math.sin(yaw), sz = -Math.cos(yaw);
  for (const o of list) {
    if ((o.x - x) ** 2 + (o.z - z) ** 2 > 9) continue;
    const ox = o.yaw === undefined ? 0 : -Math.sin(o.yaw), oz = o.yaw === undefined ? 0 : -Math.cos(o.yaw);
    for (const f of HORSE) {
      const dx = x + sx * f - o.x, dz = z + sz * f - o.z, along = o.yaw === undefined ? 0 : Math.max(-1.12, Math.min(1.32, dx * ox + dz * oz));
      most = Math.max(most, o.r - Math.hypot(dx - ox * along, dz - oz * along));
    }
  }
  return most;
}

export interface Led {
  /** Metres a second he wants to go, and metres to the right of the line. */
  pace: number; side?: number;
  /** Metres along the way where he begins. */
  from?: number;
  /** He goes against the way. */
  back?: boolean;
  /** Metres above the ground, for a jump over a ditch. */
  hop?: number;
}
/** Leads one rider a tick further along a way. The answer is how many metres along it he is. */
export function lead(g: Game, i: number, w: Way, key: string, { pace, side = 0, from = 0, back = false, hop = 0 }: Led): number {
  const n = g.s.counters, a = g.s.army, b = a.view, dir = back ? -1 : 1, first = n[key + '/s'] === undefined;
  let s = n[key + '/s'] ?? from, o = n[key + '/o'] ?? 0, v = n[key + '/v'] ?? pace, shut = n[key + '/shut'] ?? 0;
  const ground = first ? b.y[i] : b.y[i] - (n[key + '/hop'] ?? 0),
    // Whoever goes against the way has its right side on his left.
    at = (m: number, q: number, lean: number) => { const p = on(w, m, q); return { x: p.x, z: p.z, yaw: p.yaw + (back ? Math.PI : 0) - dir * Math.atan(lean) }; },
    height = (x: number, z: number) => g.world.groundHeight(x, z, ground + 0.6),
    list = near(g, i, 3 + Math.max(LEAST, v * SEES[4]) + 1.4);
  // Roused or hurt he would begin to walk by himself as well, and be in two places. Whoever is led stays led until his mission lets him go.
  // Whoever is made to run away meanwhile (7) ran one way and was put back on his line in the next step: two metres, beside the truck.
  if (!b.pose[i] || b.pose[i] === 7) pose(g, i, 'guard');
  v = pace < v ? Math.max(pace, v - PULLS / 30) : Math.min(pace, v + GATHERS / 30);
  // A moving chassis may have displaced him at the end of the last tick.
  // Rejoin from the actual saddle instead of snapping back into the vehicle.
  const shift = 'horse/shift/' + b.id[i];
  if (!first && n[shift] === g.s.time - 1) {
    const here = on(w, s, o), dx = b.x[i] - here.x, dz = b.z[i] - here.z;
    // Ways go on straight before their first place and after their last one. Whoever rides out there is not put back onto it:
    // beside the truck a rider went back two and a half metres every time its side had touched him.
    s = Math.max(Math.min(w.s[0], s), Math.min(Math.max(w.length, s), s - dx * Math.sin(here.yaw) - dz * Math.cos(here.yaw)));
    o += dx * Math.cos(here.yaw) - dz * Math.sin(here.yaw);
    delete n[shift];
  }
  /** Where he would like to ride, as near to his own line as it is wide enough, from the furthest place to the nearest. */
  const floors = WIDTHS.map(() => 0), fits = (m: number, y: number, q: number) => { const p = at(m, q, 0); return !stands(g, p.x, y, p.z, p.yaw, ELBOW); },
    kept = n[key + '/keep'], keeps = kept !== undefined && dir * (kept - s) > 0;
  let want = keeps ? n[key + '/side'] : side;
  WIDTHS.reduce((y, m, k) => { const p = at(s + dir * m, 0, 0); return (floors[k] = g.world.groundHeight(p.x, p.z, y + 0.6)); }, ground);
  for (let k = WIDTHS.length - 1; k >= 0; k--) {
    const m = s + dir * WIDTHS[k];
    if (m < 0 || m > w.length || fits(m, floors[k], want)) continue;
    // Towards the line, never round the far side of whatever stands there.
    const to = Math.sign(want);
    do want = to * Math.max(0, Math.abs(want) - 0.3); while (want && !fits(m, floors[k], want));
  }
  if (first) o = [want, side, 0].find((q) => fits(s, ground, q)) ?? 0;
  const places = [want, ...TRIES.slice(1).map((t) => want + t), o, 0];
  /** From over there he still gets back to where it is wide enough. Without that he would ride into a corner to get past somebody. */
  const returns = (q: number) => q === want || WIDTHS.every((m, k) => { const to = s + dir * m, reach = m * ASIDE, off = q + Math.max(-reach, Math.min(reach, want - q)); return off === want || to < 0 || to > w.length || fits(to, floors[k], off); });
  /** Room for him as he stands there, and to straighten up again: whoever has only the first is wedged. */
  const room = (p: ReturnType<typeof at>, m: number, q: number) => { const h = height(p.x, p.z), u = at(m, q, 0); return !stands(g, p.x, h, p.z, p.yaw) && (u.yaw === p.yaw || !stands(g, p.x, h, p.z, u.yaw)); };
  /** How far it is free if he goes over to there, in looks. */
  const free = (to: number) => {
    let k = 0;
    for (const t of SEES) {
      const d = Math.max(LEAST * (t / SEES[4]), v * t), reach = d * ASIDE, q = o + Math.max(-reach, Math.min(reach, to - o)), p = at(s + dir * d, q, Math.abs(to - o) > reach ? Math.sign(to - o) * ASIDE : 0);
      if (deep(list, p.x, p.z, p.yaw) > 0 || crossesCar(g, p.x, ground, p.z, p.yaw, t) || !room(p, s + dir * d, q)) break;
      k++;
    }
    return k;
  };
  let best = -1, to = o;
  for (const q of places) {
    const k = free(q);
    if (k > best && (q === o || returns(q))) [best, to] = [k, q];
    if (best === SEES.length) break;
  }
  // Not free all the way: so slow that he can still stop before it.
  if (best < SEES.length) v = Math.min(v, Math.max(0, Math.sqrt(2 * PULLS * Math.max(0, (best ? Math.max(LEAST, v * SEES[best - 1]) : 0) - 0.2))));
  const step = v / 30, aside = Math.max(-step * ASIDE, Math.min(step * ASIDE, to - o)), p = at(s + dir * step, o + aside, step ? aside / step : 0),
    here = { x: b.x[i], z: b.z[i], yaw: b.yaw[i] }, y = height(p.x, p.z), inIt = first ? 9 : deep(list, here.x, here.z, here.yaw);
  // Whoever is already in somebody, because that one came to him, may go on when it gets no worse. And two who begin together are put there one after the other.
  if (step > 0 && room(p, s + dir * step, o + aside) && deep(list, p.x, p.z, p.yaw) <= inIt) {
    s += dir * step;
    o += aside;
    b.x[i] = p.x;
    b.z[i] = p.z;
    b.y[i] = y + hop;
    const want = p.yaw, is = Math.atan2(Math.sin(want - here.yaw), Math.cos(want - here.yaw)), yaw = first ? want : here.yaw + Math.max(-TURNS, Math.min(TURNS, is));
    b.yaw[i] = Math.atan2(Math.sin(yaw), Math.cos(yaw));
    n[key + '/hop'] = hop;
    if (v > 2) shut = 0;
  } else {
    v = 0;
    shut++;
    const open = (m: number, q: number) => { const p = at(m, q, 0), h = height(p.x, p.z); return !stands(g, p.x, h, p.z, p.yaw) && deep(list, p.x, p.z, p.yaw) <= 0; },
      put = (m: number, q: number) => {
        const p = at(m, q, 0), h = height(p.x, p.z), is = Math.atan2(Math.sin(p.yaw - here.yaw), Math.cos(p.yaw - here.yaw));
        if (stands(g, p.x, h, p.z, p.yaw) || deep(list, p.x, p.z, p.yaw) > inIt) return false;
        [s, o, b.x[i], b.y[i], b.z[i], b.yaw[i]] = [m, q, p.x, h, p.z, here.yaw + Math.max(-TURNS, Math.min(TURNS, is))];
        return true;
      },
      // The nearest place beside him from which it goes on, with nothing between him and it.
      aim = [...places].sort((p, q) => Math.abs(p - o) - Math.abs(q - o)).find((q) => {
        if (Math.abs(q - o) < 0.05 || ![1, 2, 3].every((k) => open(s + dir * LEAST * k, q)) || !returns(q)) return false;
        for (let d = 0.25; d < Math.abs(q - o); d += 0.25) if (!open(s, o + Math.sign(q - o) * d)) return false;
        return open(s, q);
      });
    if (pace > 0) {
      if (aim !== undefined) [n[key + '/keep'], n[key + '/side']] = [s + dir * KEEPS, aim];
      if (aim !== undefined) put(s, o + Math.max(-SIDLES / 30, Math.min(SIDLES / 30, aim - o)));
      else if (shut % (SHUT + BACKS) > SHUT) [0, 0.02, -0.02].some((d) => put(s - (dir * SIDLES) / 30, o + d));
    }
  }
  // Somebody who bumps into him does not lift him either.
  if (!v) b.y[i] = height(b.x[i], b.z[i]) + (n[key + '/hop'] ?? 0);
  n[key + '/shut'] = shut;
  b.anim[i] = v > 5 ? anim.mountedCharge : anim.mounted;
  b.phase[i] = (b.phase[i] + (v > 5 ? 0.02 + v * 0.0035 : 0.01 + v * 0.008)) % 1;
  n[key + '/s'] = s;
  n[key + '/o'] = o;
  n[key + '/v'] = v;
  return s;
}
