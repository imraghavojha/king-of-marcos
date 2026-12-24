import type { PlayerState, Snapshot, Vec3 } from '../shared/types.ts';
import { chest, depthAt, FLOAT, TALL } from '../shared/under.ts';
import { launch } from './combat.ts';
import type { Game } from './index.ts';
import { stepTo, turnTo } from './lure.ts';
import { anim as A, counter, unit as U } from './state.ts';

// They have lost him in the water. Whoever goes under is nowhere for the army, and stays nowhere when he comes up, until somebody
// sees or hears him. Meanwhile they know one thing only: where he went down, and which way he was going. A few of them search from
// there: two look and point, one throws stones, some go along the bank, some wait where he would come out if he had swum on.
// After three quarters of a minute they go back. Nobody here ever reads where he really is, except seen(), which asks for eyes.
//
// They keep the pose of men who fight, or an act that waits for them to be beaten would be over as soon as somebody dives.

/** Seconds: how long they search, and how long somebody in the open stays unseen before things go on as usual. */
export const SEARCH = 45, OPEN = 20;
/** Metres. Closer than this to a friend of his whom he can go for, nobody searches. */
const NEAR = 35;
const RAYS = 48, REACH = 45, MOST = 8, SPECTATOR = 6, FLEEING = 7;

interface Seeker {
  slot: number;
  id: number;
  role: 'looks' | 'throws' | 'walks' | 'waits';
  stage: 'goes' | 'there' | 'back';
  /** Where on the bank he is and wants to be, as numbers of the ring. */
  at: number;
  goal: number;
  /** Since when he stands. */
  since: number;
  stuck: number;
  home: Vec3;
}
export interface Search {
  player: number;
  /** Where he went down, and which way he was going. */
  at: Vec3;
  dir: [number, number];
  since: number;
  /** The bank all round, one place for each ray. Null where there is none to stand on. */
  ring: (Vec3 | null)[];
  seekers: Seeker[];
  /** How sure they are that this is him, up to 100. */
  sure: number;
  /** Ticks he has been in the open without being seen. */
  open: number;
  over?: true;
}
type Sought = { searches?: Search[] };
const searches = (g: Game) => ((g.s as Sought).searches ??= []);
/** 0 to 1, his own and without the shared dice. */
const own = (a: number, b: number) => {
  let h = Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 3, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};
const dark = (g: Game) => { const h = g.s.hour ?? 12; return h < 6.6 || h > 18.4 || g.s.lightsOut > 0; };
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** Is there water above his head, though he breathes? Then he is in a bell or a dry room down there, and nobody ashore can see in. */
function below(g: Game, p: PlayerState) {
  const [x, y, z] = p.position, w = g.world, head = y + 1.7;
  return w.waterHeight(x, z) > head && w.waterHeight(x, z, chest(y)) < w.waterHeight(x, z);
}
const covered = (g: Game, p: PlayerState) => p.under && depthAt(g.world, p.position[0], p.position[1] + FLOAT / 2, p.position[2]) + FLOAT / 2 >= TALL;

/** The place on the bank along one ray. */
function shore(g: Game, at: Vec3, k: number): Vec3 | null {
  const w = g.world, a = (k / RAYS) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), level = w.waterHeight(at[0], at[2], at[1]);
  for (let r = 1; r < REACH; r += 0.75) {
    const x = at[0] + c * r, z = at[2] + s * r, floor = w.groundHeight(x, z, level + 2.2);
    if (w.waterHeight(x, z, at[1]) - floor > 0.3) continue;
    // Behind the first dry spot, where there is room for a man.
    for (let more = 0.6; more < 3; more += 0.6) {
      const X = x + c * more, Z = z + s * more, y = w.groundHeight(X, Z, level + 2.8);
      if (y >= level - 0.3 && y < level + 2.8 && !w.blocked(X, y, Z, 0.3, 1.7)) return [X, y, Z];
    }
    return null;
  }
  return null;
}
/** Can somebody go from this place on the bank to the next one? */
const joined = (s: Search, k: number, step: number) => { const a = s.ring[k], b = s.ring[(k + step + RAYS) % RAYS]; return !!a && !!b && flat(a, b) < 9 && Math.abs(a[1] - b[1]) < 2.5; };
const nearest = (s: Search, at: ArrayLike<number>) => { let best = Infinity, k = -1; s.ring.forEach((q, n) => { if (!q) return; const d = flat(q, at) + Math.abs(q[1] - at[1]) * 2; if (d < best) [best, k] = [d, n]; }); return k; };

function able(g: Game, i: number) {
  const a = g.s.army, b = a.view;
  return a.hp[i] > 0 && !b.pose[i] && !b.engine[i] && !a.boss[i] && !a.deck[i] && !a.herd[i] && !(b.flags[i] & 24) && b.unit[i] !== U.dog && a.diver[i] !== 2 &&
    !a.startle[i] && !a.flinch[i] && !a.thrown[i] && !a.dazed[i] && !a.panic[i] && !a.climb[i] && !a.burn[i] && !a.passive[i] && !b.water[i];
}
/** Those whom anybody can see have the army to themselves. */
const plain = (g: Game) => g.s.players.filter((p) => p.health > 0 && !searches(g).some((s) => s.player === p.id));

function send(g: Game, s: Search) {
  const b = g.s.army.view, others = plain(g), taken = new Set(searches(g).flatMap((o) => o.seekers.map((q) => q.slot))), men: { i: number; d: number }[] = [];
  const front = nearest(s, s.at);
  if (front < 0) return;
  for (let i = 0; i < b.count; i++) {
    const at = [b.x[i], b.y[i], b.z[i]], d = flat(at, s.at);
    if (d < 70 && !taken.has(i) && able(g, i) && !(others.length && (g.s.army.band[i] || others.some((p) => flat(p.position, at) < NEAR)))) men.push({ i, d });
  }
  men.sort((p, q) => p.d - q.d || p.i - q.i);
  // Where he would come out if he had swum on, and if he had turned.
  const ahead = (way: number) => { let best = -Infinity, k = front; s.ring.forEach((q, n) => { if (!q) return; const d = Math.max(1, flat(q, s.at)), v = (way * ((q[0] - s.at[0]) * s.dir[0] + (q[2] - s.at[2]) * s.dir[1])) / d - d / 60; if (v > best) [best, k] = [v, n]; }); return k; };
  const roles: [Seeker['role'], number][] = [['looks', front], ['throws', front + 1], ['walks', front + 14], ['waits', ahead(1)], ['walks', front - 14], ['looks', front - 1], ['waits', ahead(-1)], ['walks', front + 9]];
  men.slice(0, MOST).forEach(({ i }, n) => {
    const here: Vec3 = [b.x[i], b.y[i], b.z[i]], at = nearest(s, here);
    s.seekers.push({ slot: i, id: b.id[i], role: roles[n][0], stage: 'goes', at, goal: (roles[n][1] + RAYS) % RAYS, since: g.s.time, stuck: 0, home: here });
  });
  if (s.seekers.length) {
    counter(g.s, 'under/search');
    say(g, 'lost', s.at);
  }
}
const say = (g: Game, what: string, at: Vec3) => g.events.push({ type: 'mission', id: g.mission.id, phase: 'under/' + what, at: [...at] });

/** Sees any of them somebody whose head is out of the water? */
function seen(g: Game, s: Search, p: PlayerState) {
  const a = g.s.army, b = a.view, w = g.world, [x, y, z] = p.position;
  const far = Math.min(34, g.viewDistance * 0.25) * (dark(g) ? 0.6 : 1) * (p.swimming || p.stance === 'crouch' ? 0.8 : 1);
  let most = 0, by = -1;
  for (let i = g.s.time % 5; i < b.count; i += 5) {
    if (!a.hp[i] || b.engine[i] || a.diver[i] === 2 || b.pose[i] === SPECTATOR || b.pose[i] === FLEEING || a.panic[i]) continue;
    const dx = x - b.x[i], dz = z - b.z[i], d = Math.hypot(dx, dz, y - b.y[i]);
    if (d > far || (d > 2.5 && (-dx * Math.sin(b.yaw[i]) - dz * Math.cos(b.yaw[i])) / d < 0.2)) continue;
    const gain = d < 6 ? 50 : 6 + 30 * (1 - d / far);
    if (gain <= most || w.covered(b.x[i], b.y[i] + 1.5, b.z[i], x, y + 1.35, z)) continue;
    most = gain;
    by = i;
  }
  // Each man looks every fifth tick, so what they are sure of falls slowly in between.
  s.sure = Math.max(0, s.sure + (most || -0.6));
  return s.sure >= 100 ? by : -1;
}

function move(g: Game, s: Search, q: Seeker, n: number) {
  const a = g.s.army, b = a.view, i = q.slot, w = g.world, t = g.s.time, x = b.x[i], y = b.y[i], z = b.z[i];
  const go = (to: Vec3, pace: number) => {
    const left = stepTo(g, i, to, pace, n);
    // Nobody goes in after him. A wade to the knee is as far as he gets.
    if (w.waterHeight(b.x[i], b.z[i], b.y[i]) - b.y[i] > 0.7 && w.waterHeight(x, z, y) - y <= 0.7) [b.x[i], b.y[i], b.z[i]] = [x, y, z];
    const made = Math.hypot(b.x[i] - x, b.z[i] - z);
    q.stuck = made < 0.004 ? q.stuck + 1 : 0;
    b.anim[i] = made < 0.004 ? A.brace : pace > 0.08 ? A.run : A.walk;
    b.phase[i] = (b.phase[i] + made * (pace > 0.08 ? 0.36 : 0.5)) % 1;
    return left;
  };
  const stand = (stage: Seeker['stage']) => { q.stage = stage; q.since = t; q.stuck = 0; };
  if (q.stage === 'back') {
    // The way he came: along the bank first, and then from it.
    const to = s.ring[q.at], way = ((q.goal - q.at + RAYS + RAYS / 2) % RAYS) - RAYS / 2, step = Math.sign(way);
    if (!to || !way || !joined(s, q.at, step)) return go(q.home, 0.05) > 0.5 && q.stuck < 40;
    if (go(to, 0.05) < 0.9 || q.stuck > 30) [q.at, q.stuck] = [(q.at + step + RAYS) % RAYS, 0];
    return true;
  }
  if (q.stage === 'goes') {
    const to = s.ring[q.at];
    if (!to || q.stuck > 30) stand('there');
    else if (go(to, q.role === 'walks' && t - s.since > 240 ? 0.05 : 0.115) < 0.9) {
      const way = ((q.goal - q.at + RAYS + RAYS / 2) % RAYS) - RAYS / 2, step = Math.sign(way);
      // If the bank ends on the shorter way round, he stops where it ends.
      if (!way || !joined(s, q.at, step)) stand('there');
      else q.at = (q.at + step + RAYS) % RAYS;
    }
    return true;
  }
  const age = t - q.since, sweep = Math.sin((t + q.id * 37) * 0.035) * 0.55, face = Math.atan2(b.x[i] - s.at[0], b.z[i] - s.at[2]);
  if (q.role === 'walks' && age > 60) {
    // Back the way he came, and past where he went down.
    q.goal = (2 * nearest(s, s.at) - q.goal + 2 * RAYS) % RAYS;
    stand('goes');
    return true;
  }
  if (q.role === 'throws') {
    const beat = age % 120, turn = Math.floor(age / 120);
    turnTo(g, i, face, 0.2);
    b.anim[i] = beat < 24 ? A.throw : A.brace;
    b.phase[i] = beat < 24 ? beat / 24 : 0;
    if (beat === 14 && turn < 6) stone(g, s, i, turn);
    return true;
  }
  turnTo(g, i, face + (q.role === 'looks' && age < 50 ? 0 : sweep), 0.12);
  b.anim[i] = q.role === 'waits' ? A.kneel : age < 50 || age % 260 > 215 ? A.point : age % 260 > 120 ? A.spot : A.brace;
  b.phase[i] = 0;
  return true;
}
/** Where he went down, and each time a little further from it. */
function stone(g: Game, s: Search, i: number, turn: number) {
  const b = g.s.army.view, a = own(b.id[i], turn) * Math.PI * 2, r = 0.5 + turn * 0.6 * own(b.id[i] + 9, turn);
  const from: Vec3 = [b.x[i], b.y[i] + 1.7, b.z[i]], level = g.world.waterHeight(s.at[0], s.at[2], s.at[1]), to: Vec3 = [s.at[0] + Math.cos(a) * r, level, s.at[2] + Math.sin(a) * r];
  const time = Math.max(0.5, flat(from, to) / 12), v: Vec3 = [(to[0] - from[0]) / time, (to[1] - from[1]) / time + 4.905 * time, (to[2] - from[2]) / time];
  // It goes on for a metre in the water, and hurts nobody who is deeper.
  launch(g, 'brick', from, v, true, 6, 9.81, undefined, 0, Math.ceil(time * 30) + 3, b.id[i]);
  say(g, 'stone', to);
  counter(g.s, 'under/stone');
}

/** Around everything the army thinks in a tick. */
export function sought(g: Game, run: (g: Game) => void) {
  if (!g.world.under) return run(g);
  const s = g.s, list = searches(g), b = s.army.view;
  for (const p of s.players)
    if (covered(g, p) && p.health > 0 && !list.some((o) => o.player === p.id)) {
      const [vx, , vz] = p.velocity, l = Math.hypot(vx, vz);
      list.push({ player: p.id, at: [...p.position], dir: l > 0.3 ? [vx / l, vz / l] : [-Math.sin(p.yaw), -Math.cos(p.yaw)], since: s.time, ring: [], seekers: [], sure: 0, open: 0 });
    }
  for (let n = list.length - 1; n >= 0; n--) {
    const o = list[n], p = s.players.find((q) => q.id === o.player);
    let found = !p || p.health <= 0 || p.vehicle !== null;
    if (!found && !p!.under && !below(g, p!)) {
      const by = seen(g, o, p!), heard = g.events.some((e) => e.type === 'shot' && e.shooter === p!.id);
      if (by >= 0 || heard || ++o.open > OPEN * 30) {
        found = true;
        if (by >= 0 && o.seekers.length) say(g, 'found', [b.x[by], b.y[by], b.z[by]]);
        if (by >= 0) counter(s, 'under/found');
      }
    }
    if (found) list.splice(n, 1);
  }
  const lost = s.players.filter((p) => list.some((o) => o.player === p.id));
  if (!lost.length) return run(g);
  // For the army he is dead, and lies where he went down.
  const was = lost.map((p) => ({ p, health: p.health, position: [...p.position] })), others = plain(g).length > 0;
  for (const p of lost) {
    p.health = 0;
    p.position.splice(0, 3, ...list.find((o) => o.player === p.id)!.at);
  }
  // Whoever searches does not go for his friends. For this one moment he looks on.
  const away = others ? list.flatMap((o) => o.seekers.map((q) => q.slot)).filter((i) => !b.pose[i]) : [];
  for (const i of away) b.pose[i] = SPECTATOR;
  run(g);
  for (const i of away) if (b.pose[i] === SPECTATOR) b.pose[i] = 0;
  for (const { p, health, position } of was) {
    p.health = health;
    p.position.splice(0, 3, ...position);
  }
  for (const o of list) {
    if (o.over) continue;
    // All round the lake at once would cost a hitch.
    if (o.ring.length < RAYS) {
      for (let k = 0; k < 6; k++) o.ring.push(shore(g, o.at, o.ring.length));
      if (o.ring.length >= RAYS) send(g, o);
      continue;
    }
    const friends = plain(g);
    if (s.time - o.since === SEARCH * 30 && o.seekers.length) {
      say(g, 'given', o.at);
      for (const q of o.seekers) Object.assign(q, { stage: 'back', goal: nearest(o, q.home), since: s.time, stuck: 0 });
    }
    o.seekers = o.seekers.filter((q, n) => {
      const i = q.slot, at = [b.x[i], b.y[i], b.z[i]];
      return b.id[i] === q.id && able(g, i) && !friends.some((p) => flat(p.position, at) < NEAR) && move(g, o, q, n & 3);
    });
    if (!o.seekers.length) o.over = true;
  }
  // The rest keep their eyes on the water, as long as there is nobody else.
  if (!others) for (let i = s.time % 4; i < b.count; i += 4) {
    if (!able(g, i) || list.some((o) => o.seekers.some((q) => q.slot === i))) continue;
    const o = list.reduce((m, q) => (flat(q.at, [b.x[i], 0, b.z[i]]) < flat(m.at, [b.x[i], 0, b.z[i]]) ? q : m));
    if (flat(o.at, [b.x[i], 0, b.z[i]]) < 60) turnTo(g, i, Math.atan2(b.x[i] - o.at[0], b.z[i] - o.at[2]) + Math.sin((s.time + i * 31) * 0.02) * 0.4, 0.2);
  }
}
/** Who of them carries a light, for the picture. Only in the dark, and only while they search. */
export function torches(g: Game, snap: Snapshot & { torches?: number[] }) {
  const list = (g.s as Sought).searches ?? [], lit = dark(g) ? list.flatMap((o) => o.seekers.filter((q) => q.role === 'walks' || (q.role === 'looks' && q === o.seekers[0])).map((q) => q.id)).slice(0, 4) : [];
  if (lit.length) snap.torches = lit;
  else delete snap.torches;
}
/** Is he somebody they have lost? */
export const isLost = (g: Game, id: number) => !!(g.s as Sought).searches?.some((s) => s.player === id);
