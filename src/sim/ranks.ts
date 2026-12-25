import type { Game } from './index.ts';
import type { Vec3 } from '../shared/types.ts';
import { doing } from './gesture.ts';
import { anim as A, counter, unit as U, type State } from './state.ts';

// Ranks a mission has told to stand, by making them steady for good. They hold their place, but like people: somebody is
// shot beside them, and those around him flinch, shields come up towards the shooter, one looks at the man on the ground,
// a sergeant shouts, a frightened one steps back and is pushed forward again, and a moment later somebody closes the gap.
// Where one after the other falls, the men around that place go out of range together and come back later.
//
// It lies over whatever the mission does with them: leaveRanks() takes it off before anything moves them, takeRanks() puts it
// on again. So the movers need know nothing of it. In between everybody sees and hits them where they are seen.
// Never in a truce, a duel, or for the groups in Mission.unmoved.

/** Longer than anything in the simulation itself keeps a man steady. */
const HELD = 300,
  /** All of those within the first, some up to the second, metres. */
  CLOSE = 5,
  FAR = 8,
  /** This many of a group make a rank: they close gaps and fall back. Fewer are a guard at a door, and stay at it. */
  RANK = 8,
  /** Deaths within so many metres and ticks after which they have had enough. */
  ENOUGH = 4,
  PLACE = 7,
  RECENT = 360,
  /** How far they go then, metres, and how long they stay away, ticks. */
  BACK = 10,
  AWAY = 380,
  /** Who goes with them: this far to either side of the place, metres, and at most so many. */
  WITH = 6,
  GO = 120,
  /** Doing something at the same time, in the whole army. */
  MOST = 200,
  WALK = 1.25 / 30,
  RUN = 3 / 30;

type What = 'flinches' | 'shield' | 'looks' | 'shouts' | 'shies' | 'shoves' | 'closes' | 'falls back' | 'returns' | 'stands';
interface Stir {
  id: number;
  slot: number;
  what: What;
  /** Ticks at which it begins and ends. */
  from: number;
  to: number;
  /** Where the shot came from, and where he lies. */
  sx: number;
  sz: number;
  dx: number;
  dz: number;
  /** How far beside the place the mission gives him he stands now, and where he wants to stand. */
  x: number;
  y: number;
  z: number;
  tx: number;
  tz: number;
  /** How far he has turned out of the way he should look. */
  turn: number;
  /** What the mission wanted of him in this tick. Only between takeRanks and leaveRanks. */
  on?: { anim: number; phase: number; yaw: number };
  /** Somebody stands in his way: he does not try again before this tick. */
  waits?: number;
  /** How often in vain. */
  tries?: number;
  /** Whom he pushes. */
  mate?: number;
}
interface Ranks {
  list: Stir[];
  dead: { x: number; y: number; z: number; at: number }[];
  /** The last shout. */
  said: number;
}
const of = (g: Game) => (g.s as State & { ranks?: Ranks }).ranks;

/** Own to the man and the moment, without the shared dice. */
function hash(id: number, salt: number) {
  let h = Math.imul(id + 1, 0x9e3779b1) ^ Math.imul(salt + 7, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return (h ^ (h >>> 13)) >>> 0;
}
const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const standing = new Set<number>([A.idle, A.brace, A.shieldWall, A.spot, A.point, A.cheer]);

/** Is he one of those who stand because their mission says so, and do nothing else? */
function rooted(g: Game, i: number) {
  const a = g.s.army,
    v = a.view,
    pose = v.pose[i];
  return (
    a.hp[i] > 0 && a.steady[i] > g.s.time + HELD && (pose === 3 || pose === 5 || pose === 8) && standing.has(v.anim[i]) &&
    !a.boss[i] && !v.engine[i] && !(v.flags[i] & 8) && v.unit[i] !== U.dog && !a.herd[i] && !a.climb[i] && !a.thrown[i] && !a.dazed[i] && !a.stun[i] && !v.water[i] && !doing(g, i)
  );
}
function unmoved(g: Game, i: number) {
  const { unmoved: list } = g.mission;
  if (!list) return false;
  const name = g.s.army.groups[g.s.army.group[i]] ?? '';
  return list.some((n) => (n.endsWith('*') ? name.startsWith(n.slice(0, -1)) : n === name));
}

/** Before anything moves the men: back to where the mission has them. */
export function leaveRanks(g: Game) {
  const r = of(g);
  if (!r?.list.length) return;
  const a = g.s.army,
    v = a.view;
  r.list = r.list.filter((m) => {
    const i = m.slot;
    // Dead, or up and fighting: he stays where he is seen.
    if (v.id[i] !== m.id || !(a.hp[i] > 0) || !v.pose[i] || v.pose[i] === 7) return false;
    if (m.on) {
      v.x[i] -= m.x;
      v.y[i] -= m.y;
      v.z[i] -= m.z;
      v.anim[i] = m.on.anim;
      v.phase[i] = m.on.phase;
      v.yaw[i] = m.on.yaw;
      m.on = undefined;
    }
    return true;
  });
}

/** After everybody has moved. */
export function takeRanks(g: Game) {
  const s = g.s,
    quiet = s.weaponsLowered || !!s.duel?.accepted;
  if (!quiet) {
    let gun: Vec3 | undefined, blast: Vec3 | undefined;
    for (const e of g.events) {
      if (e.type === 'shot') gun = e.origin;
      else if (e.type === 'explosion') blast = e.position;
      else if (e.type === 'soldierDeath') {
        const [x, y, z] = e.position,
          l = Math.max(0.01, Math.hypot(e.impulse[0], e.impulse[2])),
          from = e.cause === 'bullet' ? gun : e.cause === 'blast' ? blast : undefined;
        falls(g, x, y, z, from ? from[0] : x - (e.impulse[0] / l) * 8, from ? from[2] : z - (e.impulse[2] / l) * 8, e.soldier, e.cause);
      }
    }
  }
  const r = of(g);
  if (!r?.list.length) return;
  squared = false;
  r.list = r.list.filter((m) => step(g, r, m));
}

const near: { i: number; d: number }[] = [];
/** Somebody has fallen at x, z, and the blow came from sx, sz. */
function falls(g: Game, x: number, y: number, z: number, sx: number, sz: number, id: number, blow: string) {
  const s = g.s,
    a = s.army,
    v = a.view,
    now = s.time;
  near.length = 0;
  for (let i = 0; i < v.count; i++) {
    const d2 = (v.x[i] - x) ** 2 + (v.z[i] - z) ** 2;
    if (d2 > 196 || a.steady[i] < now + HELD || Math.abs(v.y[i] - y) > 3 || !rooted(g, i) || unmoved(g, i)) continue;
    near.push({ i, d: Math.sqrt(d2) });
  }
  if (!near.length) return;
  near.sort((p, q) => p.d - q.d || p.i - q.i);
  const r = ((s as State & { ranks?: Ranks }).ranks ??= { list: [], dead: [], said: -999 });
  r.dead = r.dead.filter((d) => now - d.at < RECENT);
  // One bullet through three men frightens them once. A grenade that kills three does it three times.
  if (blow === 'blast' || !r.dead.some((d) => d.at === now && (d.x - x) ** 2 + (d.z - z) ** 2 < PLACE * PLACE)) r.dead.push({ x, y, z, at: now });
  const busy = new Map(r.list.map((m) => [m.slot, m])),
    // Only the waiting ones leave their place. Whom a mission leads on a string ('patrol') is moved by it alone.
    waiting = (i: number) => v.pose[i] !== 8,
    rank = near.reduce((n, { i }) => n + (waiting(i) ? 1 : 0), 0) >= RANK,
    free = (i: number) => (busy.get(i)?.what ?? 'stands') === 'stands';
  const begin = (i: number, what: What, late: number, ticks: number, more: Partial<Stir> = {}) => {
    const was = busy.get(i);
    if (!was && busyMen >= MOST) return;
    if (!was || was.what === 'stands') busyMen++;
    const m: Stir = {
      ...(was ? { ...was, waits: 0, tries: 0 } : { id: v.id[i], slot: i, x: 0, y: 0, z: 0, tx: 0, tz: 0, turn: 0 }),
      what, from: now + late, to: now + late + ticks, sx, sz, dx: x, dz: z, ...more,
    };
    if (was) r.list[r.list.indexOf(was)] = m;
    else r.list.push(m);
    busy.set(i, m);
  };
  let busyMen = r.list.length - r.list.filter((m) => m.what === 'stands').length;
  counter(s, 'ranks/death');

  if (rank && r.dead.filter((d) => (d.x - x) ** 2 + (d.z - z) ** 2 < PLACE * PLACE && Math.abs(d.y - y) < 3).length >= ENOUGH) {
    // Enough. All of them at once, but each when he understands it.
    const l = Math.max(1, Math.hypot(x - sx, z - sz)),
      ux = (x - sx) / l,
      uz = (z - sz) / l;
    // The whole depth of them goes, or those in front would only run into those behind. The last ones make room first,
    // and on the way back the first ones lead.
    const lane = near
      .map(({ i }) => {
        const px = v.x[i] - x, pz = v.z[i] - z;
        return { i, along: px * ux + pz * uz, side: Math.abs(px * uz - pz * ux) };
      })
      .filter((m) => m.side < WITH && waiting(m.i) && busy.get(m.i)?.what !== 'falls back')
      .sort((p, q) => p.side - q.side || p.i - q.i)
      .slice(0, GO);
    const last = Math.max(...lane.map((m) => m.along)),
      first = Math.min(...lane.map((m) => m.along));
    let went = 0;
    for (const { i, along } of lane) {
      const h = hash(v.id[i], now),
        was = busy.get(i),
        far = BACK + (h % 5) * 0.3;
      begin(i, 'falls back', 4 + Math.round((last - along) * 3) + (h % 16), 0, { to: now + AWAY + Math.round((along - first) * 14) + (h % 20), tx: (was?.tx ?? 0) + ux * far, tz: (was?.tz ?? 0) + uz * far });
      went++;
    }
    if (went) {
      counter(s, 'ranks/back');
      g.events.push({ type: 'mission', id: g.mission.id, phase: 'ranks/back', at: [x, y, z] });
    }
    return;
  }

  // One looks at him, one is frightened, one steps into his place.
  const looker = near.find(({ i, d }) => d < 3.5 && free(i))?.i ?? -1;
  let closer = -1, shy = -1, pusher = -1;
  if (rank) {
    const l = Math.max(1, Math.hypot(x - sx, z - sz)),
      behind = (i: number) => ((v.x[i] - x) * (x - sx) + (v.z[i] - z) * (z - sz)) / l;
    closer = near.find(({ i, d }) => i !== looker && d > 0.7 && d < 4 && behind(i) > 0.4 && free(i) && waiting(i))?.i ?? -1;
    if (hash(id, now) % 3 === 0) {
      shy = near.find(({ i, d }) => i !== looker && i !== closer && d < 4 && free(i) && waiting(i) && v.unit[i] !== U.knight && v.unit[i] !== U.sergeant)?.i ?? -1;
      if (shy >= 0)
        pusher = near.find(({ i }) => {
          const px = v.x[i] - v.x[shy], pz = v.z[i] - v.z[shy], d = Math.hypot(px, pz);
          return i !== shy && i !== looker && i !== closer && d > 0.6 && d < 2.4 && free(i) && px * (x - sx) + pz * (z - sz) > 0;
        })?.i ?? -1;
      if (pusher < 0) shy = -1;
    }
  }
  for (const { i, d } of near) {
    if (!free(i)) continue;
    const h = hash(v.id[i], now),
      late = 3 + Math.round(Math.min(d, FAR) * 2.2) + (h % 14);
    if (i === shy) {
      const l = Math.max(1, Math.hypot(v.x[i] - sx, v.z[i] - sz)), was = busy.get(i);
      begin(i, 'shies', 3 + (h % 6), 104, { tx: (was?.x ?? 0) + ((v.x[i] - sx) / l) * 0.45, tz: (was?.z ?? 0) + ((v.z[i] - sz) / l) * 0.45 });
    } else if (i === pusher) begin(i, 'shoves', 66, 34, { mate: v.id[shy] });
    else if (i === closer) {
      const was = busy.get(i);
      begin(i, 'closes', late, 230 + (h % 40), { tx: (was?.x ?? 0) + x - v.x[i], tz: (was?.z ?? 0) + z - v.z[i] });
    } else if (v.unit[i] === U.sergeant && now - r.said > 240) {
      r.said = now;
      begin(i, 'shouts', 14 + (h % 12), 46);
      g.events.push({ type: 'mission', id: g.mission.id, phase: 'ranks/shout', at: [v.x[i], v.y[i] + 1.6, v.z[i]] });
    } else if (d > FAR || (d > CLOSE && (h >>> 5) % 100 > 45)) continue;
    else if (i === looker) begin(i, 'looks', 8 + (h % 10), 90 + (h % 50));
    else begin(i, v.shield[i] ? 'shield' : 'flinches', late, 55 + ((h >>> 9) % 70));
  }
}

/** One tick of one man. False: he is as the mission wants him, forget him. */
function step(g: Game, r: Ranks, m: Stir): boolean {
  const s = g.s,
    a = s.army,
    v = a.view,
    w = g.world,
    i = m.slot,
    t = s.time - m.from,
    left = m.to - s.time;
  if (v.id[i] !== m.id || !(a.hp[i] > 0) || !v.pose[i] || v.pose[i] === 7) return false;
  const was = { anim: v.anim[i], phase: v.phase[i], yaw: v.yaw[i] },
    X = v.x[i], Y = v.y[i], Z = v.z[i],
    towards = (x: number, z: number) => angle(Math.atan2(X + m.x - x, Z + m.z - z) - was.yaw),
    act = (anim: number, phase: number) => { v.anim[i] = anim; v.phase[i] = Math.min(0.99, phase); };
  let want = 0, share = 0.2;
  // Whoever is moved by his mission just now goes with it. He only keeps beside his line what he had.
  const moved = was.anim === A.walk || was.anim === A.run || was.anim === A.flee;
  if (t >= 0 && left > 0 && !moved) {
    // First the fright, then a moment in which nobody wants to be the one.
    const pace = m.what === 'closes' && t < 48 + (m.id % 30) ? 0 : go(g, m, X, Y, Z);
    if (m.what === 'flinches' || m.what === 'shield' || m.what === 'shies' || ((m.what === 'falls back' || m.what === 'closes') && t < 9)) {
      want = Math.max(-1.1, Math.min(1.1, towards(m.sx, m.sz)));
      if (m.what === 'shield') want = towards(m.sx, m.sz);
      if (t < 9) act(A.flinch, t / 9);
      else if (m.what === 'shies') act(t < 74 ? A.cower : t < 88 ? A.flinch : A.brace, t < 74 ? 0.5 : (t - 74) / 14);
      else act(m.what === 'shield' ? A.shieldWall : (m.id + m.from) % 4 ? A.brace : A.cower, 0.5);
      // Somebody has him by the shoulder: forward again.
      if (m.what === 'shies' && t === 74) m.tx = m.tz = 0;
    } else if (m.what === 'looks') {
      want = towards(m.dx, m.dz);
      share = 0.14;
      act(t < 7 ? A.flinch : t > 26 && t < 74 && m.id % 3 ? A.kneel : A.brace, t < 7 ? t / 7 : 0.6);
    } else if (m.what === 'shouts') act(A.shout, (t % 23) / 23);
    else if (m.what === 'shoves') {
      const j = r.list.find((o) => o.id === m.mate)?.slot;
      if (j !== undefined) want = towards(v.x[j], v.z[j]);
      share = 0.3;
      if (t > 8 && t < 28) act(A.shove, (t - 8) / 20);
    } else if (pace) {
      // On his way. Only a man who runs shows his back.
      const off = Math.hypot(m.tx - m.x, m.tz - m.z);
      if (off > 0.4) want = angle(Math.atan2(m.x - m.tx, m.z - m.tz) - was.yaw);
      act(pace > WALK * 1.5 ? A.run : A.walk, 0);
      v.phase[i] = (s.time * (pace > WALK * 1.5 ? 0.05 : 0.036) + m.id * 0.37) % 1;
    } else if (m.what === 'falls back' || m.what === 'closes') {
      want = towards(m.sx, m.sz);
      act(v.shield[i] ? A.shieldWall : A.brace, 0.5);
    }
  }
  if (left <= 0 && m.what !== 'stands') {
    // Back to his place, at a walk. Whoever has closed a gap keeps the new one.
    if (m.what === 'falls back' && (m.tx || m.tz)) {
      m.tx = m.tz = 0;
      m.to = s.time + 900;
      m.waits = m.tries = 0;
      m.what = 'returns';
      m.from = s.time;
    } else m.what = 'stands';
  }
  m.turn += angle(want - m.turn) * share;
  if (m.what === 'stands' && Math.abs(m.turn) < 0.02 && Math.hypot(m.x, m.z) < 0.05) return false;
  if ((m.x || m.z) && (moved || s.time % 16 === m.id % 16)) m.y = w.groundHeight(X + m.x, Z + m.z, Y + m.y + 0.42) - Y;
  m.on = was;
  v.x[i] = X + m.x;
  v.y[i] = Y + m.y;
  v.z[i] = Z + m.z;
  v.yaw[i] = angle(was.yaw + m.turn);
  return true;
}
const squares = new Map<number, number>();
let next = new Int32Array(0), squared = false;
function square(g: Game) {
  const a = g.s.army, v = a.view;
  if (next.length < v.count) next = new Int32Array(v.id.length);
  squares.clear();
  for (let j = 0; j < v.count; j++) {
    if (!(a.hp[j] > 0)) continue;
    const k = Math.floor(v.x[j]) * 65536 + Math.floor(v.z[j]);
    next[j] = squares.get(k) ?? -1;
    squares.set(k, j);
  }
  squared = true;
}
/** One step towards where he wants to stand, or around the man in front of him. Not through a wall or over an edge. */
function go(g: Game, m: Stir, X: number, Y: number, Z: number) {
  const dx = m.tx - m.x,
    dz = m.tz - m.z,
    d = Math.hypot(dx, dz);
  if (d < 0.04 || (m.waits ?? 0) > g.s.time) return 0;
  const pace = m.what === 'falls back' ? RUN : m.what === 'shies' && !m.tx && !m.tz ? WALK * 1.4 : WALK,
    k = Math.min(1, pace / d),
    side = m.id % 2 ? 1 : -1;
  // Straight on, else past him on the side that is his own, else on the other.
  for (const turn of d > 0.5 ? [0, side, -side] : [0]) {
    const c = turn ? 0.5 : 1, n = turn * 0.866,
      x = (dx * c - dz * n) * k, z = (dz * c + dx * n) * k;
    if (!room(g, m, X + m.x, Y + m.y, Z + m.z, x, z, d > 0.3 && (m.tries ?? 0) < 6)) continue;
    m.x += x;
    m.z += z;
    return pace;
  }
  // In vain: once more in a moment, each time a little later, and not all of them in the same tick.
  m.tries = Math.min(6, (m.tries ?? 0) + 1);
  m.waits = g.s.time + (m.what === 'falls back' ? 5 : m.tries * 6) + (m.id % 5);
  return 0;
}
function room(g: Game, m: Stir, x: number, y: number, z: number, dx: number, dz: number, men: boolean) {
  const v = g.s.army.view,
    w = g.world;
  if (men) {
    // Whoever has stood there in vain for a while turns his shoulder and squeezes past, and in the end he simply goes.
    const tight = (m.tries ?? 0) > 2 ? 0.14 : 0.3;
    // The first of them to take a step in this tick puts everybody into squares of a metre.
    if (!squared) square(g);
    const u = Math.floor(x), q = Math.floor(z);
    for (let e = u - 1; e <= u + 1; e++)
      for (let o = q - 1; o <= q + 1; o++)
        for (let j = squares.get(e * 65536 + o) ?? -1; j >= 0; j = next[j]) {
          if (j === m.slot) continue;
          const px = v.x[j] - x, pz = v.z[j] - z, off = px * px + pz * pz;
          if (off < tight && px * dx + pz * dz > 0.2 * Math.sqrt(off) * Math.hypot(dx, dz) && Math.abs(v.y[j] - y) < 1) return false;
        }
  }
  const h = w.groundHeight(x + dx, z + dz, y + 0.42);
  if (Math.abs(h - y) > 0.42 || w.blocked(x + dx, h + 0.05, z + dz, 0.28, 1.6)) return false;
  m.y += h - y;
  return true;
}
