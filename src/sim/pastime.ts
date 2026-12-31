import type { Game } from './index.ts';
import type { Squad } from './population.ts';
import type { Vec3 } from '../shared/types.ts';
import { doing, gesture, type Gesture } from './gesture.ts';
import { turnTo } from './lure.ts';
import { pose, poses } from './roles.ts';
import { groupOf } from './entrance.ts';
import { anim, unit as U, type State } from './state.ts';

// What soldiers do of their own accord, before they notice anybody and between two attacks: they warm their hands, drag a chest,
// argue, pray, look into a car, kneel beside a friend who fell. For every group that waits or halts and belongs to no scene of its
// mission. What a mission stages itself (life.ts, docs/LIFE.md) is left alone.
//
// It is only what their hands do. They notice, startle and join as before, but whoever is on his knees or has his hands full needs
// longer (gesture.ts). Nothing here takes from the shared dice, and all of it is plain data in g.s.

export const PASTIMES = ['fire', 'chest', 'argue', 'pray', 'car', 'fallen', 'dice', 'small'] as const;
export type Pastime = (typeof PASTIMES)[number];
interface Scene {
  what: Pastime;
  /** Slots and numbers of those who take part. */
  men: [slot: number, id: number][];
  until: number;
  /** One of them has noticed something, or time is up: they get up. */
  ends?: true;
  /** Metres in a tick, for the two at the chest. */
  haul?: [x: number, z: number];
}
interface Past {
  scene?: Scene;
  /** The last two, which they do not do again at once. */
  last: Pastime[];
  /** Not before this tick again. */
  next: number;
  n: number;
  /** Their fire, and who keeps it. */
  fire?: { at: Vec3; by: number };
  /** Whoever they have paid their respects to, and cars they have looked into. */
  done: number[];
}
/** By the number of the first man of a group. Made when somebody asks for the first time. */
type Pasts = Record<number, Past>;
const pasts = (g: Game): Pasts => ((g.s as State & { pastimes?: Pasts }).pastimes ??= {});

const GUARD = 3,
  WALKING = 8,
  /** It has begun before anybody can see it. */
  REACH = 105,
  EVERY = 10,
  STOREY = 1.2,
  /** Ticks until a patrol stops again. In a car park it would look into one car after the other and never get round. */
  ROUND = 2700,
  /** Ticks. Longer than anything in the simulation itself keeps a man steady. */
  HELD = 300,
  LANTERN = 5,
  /** Metres a second with the chest: HAUL in tools/characters/army/gestures.py, or their feet slide. And from one man to the other. */
  HAUL = 0.45,
  CHEST = 1.86;

/** 0 to 1, own to the group and the moment. */
function dice(q: number, n: number, salt: number) {
  let h = Math.imul(q + 11, 0x9e3779b1) ^ Math.imul(n + 5, 0x85ebca6b) ^ Math.imul(salt + 3, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
const facing = (from: ArrayLike<number>, to: ArrayLike<number>) => Math.atan2(from[0] - to[0], from[2] - to[2]);
const place = (g: Game, i: number): Vec3 => {
  const v = g.s.army.view;
  return [v.x[i], v.y[i], v.z[i]];
};
/** Can a man stand there, and walk there in a straight line? */
function stands(g: Game, from: Vec3, x: number, z: number, r = 0.3): Vec3 | undefined {
  const w = g.world,
    y = w.groundHeight(x, z, from[1] + 0.45);
  if (Math.abs(y - from[1]) > 0.4 || w.blocked(x, y, z, r, 1.7) || w.covered(from[0], from[1] + 0.7, from[2], x, y + 0.7, z)) return;
  return [x, y, z];
}

interface Part {
  i: number;
  does: Gesture;
  to?: Vec3;
  look?: ArrayLike<number>;
}
type Cast = { parts: Part[]; seconds: [number, number]; haul?: [number, number]; mark?: number };
/** Those who are in none of the parts look on. */
const lookOn = (men: number[], parts: Part[], at: Vec3, does: Gesture = 'stare') => {
  for (const i of men) if (!parts.some((p) => p.i === i)) parts.push({ i, does, look: at });
};
/** The two who stand closest together. */
function two(g: Game, men: number[]) {
  let best: [number, number] | undefined,
    least = 6;
  for (const i of men)
    for (const j of men) {
      if (j <= i) continue;
      const a = place(g, i),
        b = place(g, j),
        d = Math.hypot(a[0] - b[0], a[2] - b[2]);
      if (d < least && Math.abs(a[1] - b[1]) < STOREY) [least, best] = [d, [i, j]];
    }
  return best;
}
/** Two places on the line between them, so many metres apart. */
function apart(g: Game, [i, j]: [number, number], gap: number, turn = 0): [Vec3, Vec3] | undefined {
  const a = place(g, i),
    b = place(g, j),
    yaw = facing(a, b) + turn,
    x = (a[0] + b[0]) / 2,
    z = (a[2] + b[2]) / 2,
    p = stands(g, a, x + (Math.sin(yaw) * gap) / 2, z + (Math.cos(yaw) * gap) / 2),
    q = stands(g, b, x - (Math.sin(yaw) * gap) / 2, z - (Math.cos(yaw) * gap) / 2);
  return p && q && [p, q];
}

type Maker = (g: Game, q: Squad, men: number[], past: Past, key: number) => Cast | undefined;
const make: Record<Pastime, Maker> = {
  // In the open only. One feeds it, the others hold their hands out to it, and it stays where it is.
  fire(g, q, men, past) {
    if (men.length < 3) return;
    const middle: Vec3 = past.fire?.at ?? [0, 0, 0];
    if (!past.fire) {
      for (const i of men) place(g, i).forEach((c, k) => (middle[k] += c / men.length));
      // Only missions made of acts have a map.
      const { land } = g as { land?: Game['land'] },
        ground = land?.near(middle, 2) ?? 0;
      if (land && (ground < 0 || land.kind(ground) === 'room' || land.kind(ground) === 'roof')) return;
      const y = g.world.groundHeight(middle[0], middle[2], middle[1] + 0.5);
      if (Math.abs(y - middle[1]) > 0.3 || g.world.blocked(middle[0], y, middle[2], 0.6, 1.8)) return;
      middle[1] = y;
    }
    const v = g.s.army.view,
      close = men.filter((i) => Math.hypot(v.x[i] - middle[0], v.z[i] - middle[2]) < 5).slice(0, 6),
      angle = (i: number) => Math.atan2(v.x[i] - middle[0], v.z[i] - middle[2]);
    if (close.length < 3) return;
    close.sort((i, j) => angle(i) - angle(j));
    const keeper = close.find((i) => v.id[i] === past.fire?.by) ?? close[0],
      from = angle(keeper) - (close.indexOf(keeper) * Math.PI * 2) / close.length,
      parts: Part[] = [];
    close.forEach((i, k) => {
      const a = from + (k * Math.PI * 2) / close.length,
        r = i === keeper ? 0.95 : 1.3,
        to = stands(g, place(g, i), middle[0] + Math.sin(a) * r, middle[2] + Math.cos(a) * r);
      if (to) parts.push({ i, does: i === keeper ? 'stoke' : 'warm', to, look: middle });
    });
    if (parts.length < 3 || !parts.some((p) => p.does === 'stoke')) return;
    past.fire = { at: middle, by: v.id[keeper] };
    lookOn(men, parts, middle, 'drink');
    return { parts, seconds: [40, 70] };
  },
  chest(g, q, men, past, key) {
    const pair = two(g, men);
    if (!pair) return;
    const v = g.s.army.view,
      // Whoever only looks on stays where he is, so neither of the two may have to go through him.
      others = men.filter((i) => !pair.includes(i)),
      clear = (x: number, z: number) => others.every((i) => Math.hypot(v.x[i] - x, v.z[i] - z) > 0.75);
    for (let k = 0; k < 8; k++) {
      // The way they go: he who pulls walks backwards.
      const a = (Math.floor(dice(key, past.n, 1) * 8) + k * 3) * (Math.PI / 4),
        [dx, dz] = [Math.sin(a), Math.cos(a)],
        // Whoever stands further along pulls. The other way round the one who pushes would have to go through him, stopped at him, and
        // was pushed ahead of him into the next wall.
        [pulls, pushes] = (v.x[pair[1]] - v.x[pair[0]]) * dx + (v.z[pair[1]] - v.z[pair[0]]) * dz > 0 ? [pair[1], pair[0]] : pair,
        from = place(g, pulls);
      let metres = 0;
      while (metres < 6.5 && clear(from[0] + dx * (metres + 0.5), from[2] + dz * (metres + 0.5)) && stands(g, from, from[0] + dx * (metres + 0.5), from[2] + dz * (metres + 0.5), 0.5)) metres += 0.5;
      const behind = stands(g, from, from[0] - dx * CHEST, from[2] - dz * CHEST, 0.34);
      if (metres < 3.5 || !behind || !clear(behind[0], behind[2])) continue;
      const parts: Part[] = [{ i: pulls, does: 'drag', to: from, look: behind }, { i: pushes, does: 'push', to: behind, look: from }],
        ticks = ((metres - 0.5) / HAUL) * 30;
      for (const i of others) parts.push({ i, does: 'stare', look: from });
      return { parts, seconds: [ticks / 30 + 5, ticks / 30 + 5], haul: [(dx * HAUL) / 30, (dz * HAUL) / 30] };
    }
  },
  argue(g, q, men, past, key) {
    const pair = two(g, men),
      at = pair && apart(g, pair, 1.15);
    if (!pair || !at) return;
    const parts: Part[] = pair.map((i, k) => ({ i, does: k ? 'answer' : 'argue', to: at[k], look: at[1 - k] }));
    lookOn(men, parts, at[0]);
    return { parts, seconds: [16, 26] };
  },
  pray(g, q, men, past, key) {
    // All to the same side, whichever it is: away from the one who leads them.
    const yaw = dice(key, 0, 2) * Math.PI * 2;
    return {
      parts: men.map((i) => {
        const p = place(g, i);
        return { i, does: 'pray', look: [p[0] - Math.sin(yaw), 0, p[2] - Math.cos(yaw)] };
      }),
      seconds: [20, 38],
    };
  },
  // One at the window, one on his knees before the bonnet, the others wait what it does.
  car(g, q, men, past) {
    const { lot } = g.world;
    if (!lot || !men.length) return;
    const from = place(g, men[0]);
    for (const { state, hulls } of lot.near(from[0], from[2])) {
      const mark = -1 - state.id;
      if (state.health < 100 || hulls.length < 2 || hulls[1].bottom < hulls[0].top - 0.05 || past.done.includes(mark) || Math.abs(state.y - from[1]) > 0.8) continue;
      const [c, s] = [Math.cos(state.yaw), Math.sin(state.yaw)],
        at = (x: number, z: number): [number, number] => [state.x + x * c + z * s, state.z - x * s + z * c],
        side = [1, -1].map((k) => ({ look: at(0, -0.1), p: at(k * (hulls[0].width + 0.42), -0.1) })).sort((a, b) => Math.hypot(a.p[0] - from[0], a.p[1] - from[2]) - Math.hypot(b.p[0] - from[0], b.p[1] - from[2]))[0],
        window = Math.hypot(side.p[0] - from[0], side.p[1] - from[2]) < 8 && stands(g, from, ...side.p, 0.28);
      if (!window) continue;
      const parts: Part[] = [{ i: men[0], does: 'peek', to: window, look: [side.look[0], 0, side.look[1]] }],
        front = at(0, hulls[0].front - 0.6),
        nose = men.length > 1 && stands(g, place(g, men[1]), ...front, 0.28);
      if (nose) parts.push({ i: men[1], does: 'kneel', to: nose, look: [state.x, 0, state.z] });
      lookOn(men, parts, [state.x, state.y, state.z]);
      return { parts, seconds: [18, 27], mark };
    }
  },
  // Between two attacks. Somebody they knew lies there.
  fallen(g, q, men, past) {
    const a = g.s.army,
      v = a.view,
      from = place(g, men[0]);
    let best = -1,
      least = 9;
    for (let j = 0; j < v.count; j++) {
      if (a.hp[j] > 0 || v.unit[j] === U.dog || v.engine[j] || Math.abs(v.y[j] - from[1]) > 0.8 || past.done.includes(v.id[j])) continue;
      const d = Math.hypot(v.x[j] - from[0], v.z[j] - from[2]);
      if (d < least) [least, best] = [d, j];
    }
    if (best < 0) return;
    const there = place(g, best),
      yaw = facing(from, there),
      to = stands(g, from, there[0] + Math.sin(yaw) * 0.8, there[2] + Math.cos(yaw) * 0.8);
    if (!to) return;
    const parts: Part[] = [{ i: men[0], does: v.flags[men[0]] >> 5 === 1 || v.unit[men[0]] === U.priest ? 'pray' : 'kneel', to, look: there }];
    lookOn(men, parts, there);
    return { parts, seconds: [16, 24], mark: v.id[best] };
  },
  dice(g, q, men) {
    const pair = two(g, men),
      at = pair && apart(g, pair, 1.25);
    if (!pair || !at) return;
    const parts: Part[] = pair.map((i, k) => ({ i, does: 'dice', to: at[k], look: at[1 - k] }));
    lookOn(men, parts, at[0]);
    return { parts, seconds: [26, 44] };
  },
  // Everybody for himself. Of two who stand guard one always keeps his eyes open.
  small(g, q, men, past, key) {
    const v = g.s.army.view,
      watch = q.usual[0] === GUARD || q.usual[0] === WALKING ? men[Math.floor(dice(key, past.n, 3) * men.length)] : -1,
      parts: Part[] = [];
    for (const i of men) {
      if (i === watch && men.length > 1) continue;
      const seat = poses[q.usual[i - q.first]],
        team = v.flags[i] >> 5,
        list: Gesture[] = ['drink', 'laces', 'tend'];
      if (seat === 'sit' || seat === 'eat') list.push('nap', 'mend', 'mend');
      if (seat === 'talk') list.push('chat', 'chat');
      if (team === 4) list.push('write', 'write');
      if (team === 6 || seat === 'work') list.push('sweep');
      parts.push({ i, does: list[Math.floor(dice(v.id[i], past.n, 4) * list.length)] });
    }
    return parts.length ? { parts, seconds: [18, 36] } : undefined;
  },
};

/** What suits them, the likeliest first. */
function wishes(g: Game, q: Squad, men: number[], past: Past, key: number) {
  const usual = poses[q.usual[0]],
    team = g.s.army.view.flags[men[0]] >> 5,
    halt = usual === 'patrol',
    table: Record<Pastime, number> =
      usual === 'work' ? { fire: 0, chest: 6, argue: 2, pray: 0, car: 5, fallen: 0, dice: 1, small: 2 }
      : halt || usual === 'guard' ? { fire: 0, chest: 0, argue: 3, pray: 0.4, car: 5, fallen: 8, dice: halt ? 0 : 1, small: 3 }
      : { fire: 7, chest: 1, argue: 2, pray: 1, car: 1, fallen: 6, dice: 2.5, small: 3 };
  if (team === 1) table.pray *= 5;
  if (team === 2) (table.dice *= 2), (table.argue *= 1.5), (table.pray = 0);
  // They do not play, quarrel or steal.
  if (team === LANTERN) table.dice = table.argue = table.chest = table.car = 0;
  past.last.forEach((what, k) => (table[what] *= k ? 0.12 : 0));
  return PASTIMES.map((what, k) => ({ what, w: table[what] && table[what] * (0.35 + dice(key, past.n, 20 + k)) }))
    .filter((c) => c.w > 0)
    .sort((a, b) => b.w - a.w);
}

/** Is nothing the matter with him, as far as he knows? Nor has his mission taken him by the hand: it holds a man by making him steady for good. */
function settled(g: Game, i: number) {
  const a = g.s.army,
    v = a.view;
  return a.steady[i] < g.s.time + HELD && a.hp[i] >= a.max[i] && v.pose[i] > 0 && v.pose[i] !== 6 && v.pose[i] !== 7 && !a.startle[i] && !a.flinch[i] && a.wits[i] < 25 && !a.dazed[i] && !a.thrown[i] && !g.s.lures.some((l) => l.slot === i && l.stage !== 'hear');
}
const ordinary = (g: Game, i: number) => {
  const a = g.s.army,
    v = a.view;
  return !a.boss[i] && !v.engine[i] && !(v.flags[i] & 8) && v.unit[i] !== U.dog && a.diver[i] !== 2 && !a.deck[i] && !a.herd[i];
};
/** A group its mission calls by name has something to do in it. */
const own = (g: Game, q: Squad) => {
  const name = g.s.army.groups[groupOf(g, q)] ?? '',
    act = g.mission.acts?.[q.act];
  if (!act || !name.startsWith(act.id + '/')) return !!act?.population?.some((p) => p.id === name && p.pastime);
  return name.endsWith('/street') || !act.population?.some((p) => p.id === name);
};
function near(g: Game, x: number, z: number) {
  return g.s.players.some((p) => p.health > 0 && (p.position[0] - x) ** 2 + (p.position[2] - z) ** 2 < REACH * REACH);
}

/** By hand: this group does this now, if there is room for it. For a film or a mission. Seconds: as long as it usually takes. */
export function perform(g: Game, q: Squad, what: Pastime) {
  const key = g.s.army.view.id[q.first],
    past = (pasts(g)[key] ??= { next: 0, n: 0, done: [], last: [] });
  if (!past.scene) begin(g, q, past, key, what);
  return past.scene?.what === what;
}
function begin(g: Game, q: Squad, past: Past, key: number, only?: Pastime) {
  const s = g.s,
    v = s.army.view,
    men: number[] = [];
  for (let i = q.first; i < q.first + q.count; i++) {
    if (s.army.hp[i] <= 0) continue;
    if (!settled(g, i) || !ordinary(g, i) || doing(g, i)) return;
    men.push(i);
  }
  if (!men.length) return;
  const halts = q.going !== 'walk' || q.pause > s.time + 20;
  for (const { what } of only ? [{ what: only }] : wishes(g, q, men, past, key)) {
    // A patrol on its way stops only for something that lies there.
    if (!halts && what !== 'fallen' && what !== 'car') continue;
    const cast = make[what](g, q, men, past, key);
    if (!cast) continue;
    const seconds = cast.seconds[0] + (cast.seconds[1] - cast.seconds[0]) * dice(key, past.n, 5),
      until = s.time + Math.round(seconds * 30),
      scene: Scene = { what, men: [], until, ...(cast.haul && { haul: cast.haul }) };
    for (const { i, does, to, look } of cast.parts) {
      if (q.going === 'walk') v.anim[i] = anim.idle;
      const yaw = look && facing(to ?? place(g, i), look);
      if (gesture(g, i, does, { until, yaw, to })) scene.men.push([i, v.id[i]]);
    }
    past.scene = scene;
    past.last = [what, ...past.last].slice(0, 2);
    if (cast.mark !== undefined) past.done.push(cast.mark);
    if (q.going === 'walk') q.pause = Math.max(q.pause, until + 60);
    return;
  }
  if (!only) past.next = s.time + 150;
}

/** One tick of the two with the chest. As soon as both have hold of it. */
function haul(g: Game, scene: Scene, [dx, dz]: [number, number]) {
  const v = g.s.army.view,
    [a, b] = scene.men;
  if (!b || scene.men.some(([i], k) => k < 2 && (!doing(g, i) || doing(g, i)!.stage !== 'does'))) return false;
  if (doing(g, a[0])!.to || doing(g, b[0])!.to) return true;
  // Something kept him from his end of it: then there is nothing between them that could be moved.
  if (Math.abs(Math.hypot(v.x[a[0]] - v.x[b[0]], v.z[a[0]] - v.z[b[0]]) - CHEST) > 0.35) return false;
  // The last seconds they stand and breathe.
  if (g.s.time > scene.until - 60) return true;
  for (const [i] of [a, b]) {
    const x = v.x[i] + dx,
      z = v.z[i] + dz,
      y = g.world.groundHeight(x, z, v.y[i] + 0.41);
    if (Math.abs(y - v.y[i]) > 0.3 || (i === a[0] && g.world.blocked(x, y, z, 0.3, 1.6))) return false;
    [v.x[i], v.y[i], v.z[i]] = [x, y, z];
  }
  return true;
}

/** Once per tick, before gestures(). Almost always it only looks whether it is anybody's turn. */
export function pastimes(g: Game) {
  const s = g.s,
    v = s.army.view,
    all = pasts(g),
    look = s.time % EVERY === 0;
  if (s.weaponsLowered || s.duel?.accepted) return;
  for (let n = 0; n < s.acts.squads.length; n++) {
    const q = s.acts.squads[n],
      key = v.id[q.first],
      past = all[key];
    if (past?.scene) {
      const { scene } = past;
      if (!scene.ends) {
        const quiet = scene.men.every(([i, id]) => v.id[i] === id && settled(g, i));
        if (quiet && s.time < scene.until && !q.awake && (!scene.haul || haul(g, scene, scene.haul))) continue;
        scene.ends = true;
        // Where one looks up nobody goes on as if nothing had happened.
        for (const [i, id] of scene.men) if (v.id[i] === id && doing(g, i)?.stage === 'does') gesture(g, i, null);
        past.next = s.time + (!quiet ? 450 : q.going === 'walk' ? ROUND : 120 + Math.floor(dice(key, past.n, 6) * 240));
      }
      const up = scene.men.every(([i, id]) => v.id[i] !== id || !doing(g, i) || doing(g, i)!.stage === 'up');
      if (!up) continue;
      for (const [i, id] of scene.men) {
        if (v.id[i] !== id || !settled(g, i) || q.awake || q.going) continue;
        const usual = q.usual[i - q.first] || GUARD;
        if (v.pose[i] !== usual) pose(g, i, poses[usual] as 'sit');
      }
      if (q.going === 'walk') q.pause = Math.min(q.pause, s.time + 15);
      delete past.scene;
      past.n++;
      continue;
    }
    if (!look || q.awake || q.calm || q.wary || q.hired || q.going === 'march' || q.alert > s.time || (past && s.time < past.next)) continue;
    if (!near(g, v.x[q.first], v.z[q.first]) || !own(g, q)) continue;
    // Not all of them in the same tick, and not the moment one comes near.
    if (!past) {
      all[key] = { next: s.time + Math.floor(dice(key, 0, 7) * 20), n: 0, done: [], last: [] };
      continue;
    }
    begin(g, q, past, key);
  }
  if (s.time % 900 === 0) {
    const alive = new Set(s.acts.squads.map((q) => v.id[q.first]));
    for (const key of Object.keys(all)) if (!alive.has(Number(key))) delete all[Number(key)];
  }
}
/** For a file of men a mission has lined up itself, who have to stand there for a long time: now and then one of each group shifts,
 * has a word with his neighbour, sees to his boot. Then he faces `yaw` again. `who` keeps some of them out of it. Call it in every tick. */
export function restless(g: Game, groups: readonly string[], yaw: number, what: readonly Gesture[] = ['laces', 'drink', 'chat', 'tend'], who: (i: number) => boolean = () => true) {
  const { army: a, time } = g.s,
    v = a.view;
  if (time % 3) return;
  groups.forEach((name, n) => {
    const code = a.groups.indexOf(name),
      men: number[] = [];
    let busy = false;
    if (code <= 0) return;
    for (let i = 0; i < v.count; i++) {
      if (a.group[i] !== code || a.hp[i] <= 0 || v.pose[i] !== GUARD) continue;
      if (doing(g, i)) busy = true;
      else if (settled(g, i)) {
        if (who(i)) men.push(i);
        turnTo(g, i, yaw, 0.2);
      }
    }
    // Each file at a moment of its own.
    const turn = Math.floor((time + n * 97) / 210);
    if (busy || men.length < 3 || (time + n * 97) % 210 > 2 || dice(code, turn, 8) > 0.6) return;
    const k = Math.floor(dice(code, turn, 9) * men.length),
      i = men[k],
      does = what[Math.floor(dice(code, turn, 10) * what.length)],
      friend = men[k + 1] ?? men[k - 1],
      until = time + 180 + Math.floor(dice(code, turn, 11) * 200);
    gesture(g, i, does, { until, ...(does === 'chat' && { yaw: facing(place(g, i), place(g, friend)) }) });
    if (does === 'chat') gesture(g, friend, 'stare', { until, yaw: facing(place(g, friend), place(g, i)) });
  });
}
/** For tests and the lab: what this group is doing. */
export const pastimeOf = (g: Game, q: Squad): Pastime | '' => pasts(g)[g.s.army.view.id[q.first]]?.scene?.what ?? '';
