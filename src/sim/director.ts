import type { Game } from './index.ts';
import type { Contingent, Encounter } from './mission.ts';
import type { UnitId, Vec3 } from '../shared/types.ts';
import { spawn } from './army.ts';
import { counter } from './state.ts';
import { close, open } from './slots.ts';
import { away, chance, enlist, muster, regionOf, within } from './population.ts';
import { WEAPON_STATS, startingReserve } from '../shared/weapons.ts';

export const combinations: Encounter[] = [
  { id: 'procession', contingent: 'pilgrims', units: ['priest', 'levy', 'penitent', 'levy', 'bearer'] },
  { id: 'smoke-wall', contingent: 'pilgrims', units: ['censer', 'manAtArms', 'manAtArms', 'spearman', 'netter'] },
  { id: 'retrieval', contingent: 'redBoar', units: ['porter', 'surgeon', 'crossbowman', 'looter'] },
  { id: 'balcony', contingent: 'redBoar', units: ['hookman', 'pavise', 'netter', 'crossbowman'] },
  { id: 'hunt', contingent: 'orsola', units: ['falconer', 'dog', 'dog', 'cavalry'] },
  { id: 'encirclement', contingent: 'orsola', units: ['cavalry', 'netter', 'cavalry', 'spearman'] },
  { id: 'breach', contingent: 'guild', units: ['sapper', 'climber', 'siphoneer', 'engineer'] },
  { id: 'rooftops', contingent: 'guild', units: ['climber', 'hookman', 'firePot', 'climber'] },
  { id: 'vigil', contingent: 'lantern', units: ['duelist', 'lantern', 'sergeant', 'knight'] },
  { id: 'blackout', contingent: 'lantern', units: ['lantern', 'censer', 'hookman', 'penitent'] },
];
const response: Encounter[] = [{ id: 'horn-response', contingent: 'pilgrims', units: ['levy', 'spearman', 'levy'] }];

// A deliberately wider cone than the camera. A doorway, an overhanging
// roof or an off-screen centre alone cannot conceal a whole formation.
export function hidden(g: Game, x: number, y: number, z: number) {
  for (const p of g.s.players) {
    if (p.stance === 'dead') continue;
    const [px, py, pz] = p.position,
      dx = x - px,
      dz = z - pz,
      d = Math.sqrt(dx * dx + dz * dz);
    if (d < 12) return false;
    if (-dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw) < -0.16 * d) continue;
    for (let shoulder = -1; shoulder <= 1; shoulder += 2)
      for (let side = -1; side <= 1; side++)
        for (let h = 0; h < 3; h++) {
          const ox = px + shoulder * 0.8 * Math.cos(p.yaw),
            oz = pz - shoulder * 0.8 * Math.sin(p.yaw);
          const rx = x + (side * 0.52 * dz) / d - ox,
            ry = y + 0.1 + h * 1.28 - py - 1.65,
            rz = z - (side * 0.52 * dx) / d - oz;
          const length = Math.sqrt(rx * rx + ry * ry + rz * rz);
          const j = g.world.ray(ox, py + 1.65, oz, rx / length, ry / length, rz / length, length);
          if (j < 0 || g.world.boxes[j].panel.surface === 'glass') return false;
        }
  }
  return true;
}

function deploy(g: Game, combo: Encounter, entry: Vec3) {
  const s = g.s,
    v = s.army.view,
    leader = s.players[0].position;
  const n = combo.units.length + Math.max(0, s.players.length - 1);
  if (!combo.units.length || v.count + n > v.id.length) return false;
  if (g.runtime.remaining() + n > (g.mission.director?.limit ?? 32)) return false;
  const yaw = Math.atan2(entry[0] - leader[0], entry[2] - leader[2]);
  const sites: Vec3[] = [];
  for (let j = 0; j < n; j++) {
    const side = ((j % 4) - (Math.min(4, n) - 1) * 0.5) * 1.65,
      row = Math.floor(j / 4) * 1.9;
    const x = entry[0] + side * Math.cos(yaw) + row * Math.sin(yaw),
      z = entry[2] - side * Math.sin(yaw) + row * Math.cos(yaw);
    const y = g.world.groundHeight(x, z, entry[1] + 0.45);
    if (Math.abs(y - entry[1]) > 2 || g.world.blocked(x, y, z, 0.4, 1.95) || !hidden(g, x, y, z)) return false;
    sites.push([x, y, z]);
  }
  for (let j = 0; j < n; j++)
    spawn(g, {
      unit: combo.units[j % combo.units.length],
      contingent: combo.contingent,
      at: sites[j],
      fixed: true,
      yaw,
      group: combo.id,
    });
  g.runtime.act({ signal: 'encounter/' + combo.id });
  return true;
}

export function direct(g: Game) {
  const s = g.s,
    d = s.director,
    plan = g.mission.director;
  if (!s.players.length || s.duel?.accepted || !d.enabled || (!plan && !d.call)) return;
  if (s.noise > 12 || g.events.some((e) => e.type === 'playerHurt')) d.lastContact = s.time;
  if (s.time < d.next) return;
  // Let the action settle after every third push. A completed horn call can cut this respite short.
  if (!d.call && d.waves > 0 && d.waves % 3 === 0 && s.time - d.lastContact < 90) return;
  if (!d.call && (!plan || d.waves >= (plan.waves ?? Infinity))) return;
  if (s.players.every((p) => p.health === 0) || g.runtime.remaining() >= (plan?.limit ?? 32)) {
    d.next = s.time + 30;
    return;
  }
  const entries = plan?.entries ?? [];
  const options = plan?.combinations ?? (plan ? combinations : response);
  if (!options.length || (plan && !entries.length)) return;
  const recent = Math.min(3, options.length - 1),
    start = g.random() % options.length;
  const anchor = s.players[0].position,
    offset = g.random() % Math.max(1, entries.length);
  // Draw each combination once before reshuffling. Retain history across bags.
  if (d.played.length === options.length) d.played.length = 0;
  for (let k = 0; k < options.length; k++) {
    const combo = options[(start + k) % options.length];
    if (d.played.includes(combo.id) || d.recent.includes(combo.id)) continue;
    for (let j = 0; j < (entries.length || 8); j++) {
      const angle = (j * Math.PI) / 4;
      const entry: Vec3 = entries.length
        ? g.point(entries[(j + offset) % entries.length])
        : [anchor[0] + Math.cos(angle) * 24, anchor[1], anchor[2] + Math.sin(angle) * 24];
      if (!deploy(g, combo, entry)) continue;
      d.played.push(combo.id);
      d.recent.push(combo.id);
      if (d.recent.length > recent) d.recent.shift();
      if (d.call) counter(s, 'reinforcements');
      if (!d.call) d.waves++;
      d.call = false;
      const [lo, hi] = plan?.quiet ?? [10, 19];
      d.next = s.time + Math.max(1, Math.round(30 * (lo + ((hi - lo) * g.random()) / 4294967296)));
      return;
    }
  }
  // Wait for an entrance to leave view. Never fall back to a visible spawn.
  d.next = s.time + 30;
}

/** A group everybody hears before it comes. */
export interface Announced {
  at: number;
  id: string;
  units: UnitId[];
  contingent: Contingent;
  /** The square they were heard from. */
  square: number;
}
interface Special {
  id: string;
  units: UnitId[];
  of: Contingent[];
}
/** Each has a sound of its own: the signal special/<id>, which carries the place. */
export const specials: Special[] = [
  { id: 'horn', units: ['cavalry', 'cavalry'], of: ['orsola', 'household'] },
  { id: 'dogs', units: ['dog', 'dog', 'dog'], of: ['redBoar', 'orsola'] },
  { id: 'falcon', units: ['falconer', 'netter'], of: ['orsola'] },
  { id: 'drum', units: ['drummer', 'manAtArms', 'manAtArms', 'spearman'], of: ['pilgrims', 'household'] },
  { id: 'bell', units: ['censer', 'penitent', 'penitent'], of: ['pilgrims', 'lantern'] },
  { id: 'fuse', units: ['sapper', 'engineer'], of: ['guild', 'redBoar'] },
];
const WARNING = 105,
  /** Men in a mob for one player. */
  MOB = 14;
const toGoal = (g: Game) => {
  const at = g.s.objective?.target;
  return at ? Math.min(...g.s.players.map((p) => (p.health > 0 ? Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) : Infinity))) : 0;
};

/**
 * Where a group should come from: a square nobody can see, with a real way to a player.
 * ahead: 1 from where they are going, -1 from behind. Never from where the last ones came.
 */
function approach(g: Game, near = 26, far = 72, ahead = 0.45) {
  const s = g.s,
    { land } = g,
    alive = s.players.filter((p) => p.health > 0),
    p = alive[Math.floor(chance(g) * alive.length)];
  if (!p) return -1;
  const k = s.players.indexOf(p),
    { seen, cost, count } = g.crowd.far(land, k, s.acts.wide[k] ?? -1);
  if (!count) return -1;
  // Nearest first, so everything within reach is at the front.
  let n = count;
  while (n > 1 && cost[seen[n - 1]] > far) n -= Math.max(1, (n / 50) | 0);
  const
    target = s.objective?.target,
    tries: [score: number, square: number, side: number][] = [];
  // In a small place they come from as far away as it allows.
  near = Math.min(near, cost[seen[n - 1]] * 0.6);
  for (let t = 0; t < 48; t++) {
    const i = seen[Math.floor(chance(g) * n)];
    if (cost[i] < near) continue;
    const dx = land.x[i] - p.position[0],
      dz = land.z[i] - p.position[2],
      d = Math.max(1, Math.hypot(dx, dz)),
      side = Math.round((Math.atan2(dx, dz) * 4) / Math.PI) & 7;
    let score = chance(g) - cost[i] / 160;
    if (target) {
      const t = Math.max(1, Math.hypot(target[0] - p.position[0], target[2] - p.position[2]));
      score += (ahead * (dx * (target[0] - p.position[0]) + dz * (target[2] - p.position[2]))) / (d * t);
    }
    if (s.acts.sides.includes(side)) score -= 0.8;
    tries.push([score, i, side]);
  }
  tries.sort((a, b) => b[0] - a[0]);
  for (const [, i, side] of tries.slice(0, 10)) {
    if (!hidden(g, land.x[i], land.y[i], land.z[i])) continue;
    s.acts.sides.push(side);
    if (s.acts.sides.length > 3) s.acts.sides.shift();
    return i;
  }
  return -1;
}
/** How each player is doing. Hits and blades within reach heat him up, and he cools only once it is over. */
function feel(g: Game) {
  const s = g.s,
    { heat } = s.acts,
    a = s.army,
    v = a.view;
  for (const e of g.events) {
    if (e.type === 'playerHurt') heat[e.player] = Math.min(1, (heat[e.player] ?? 0) + e.amount / 110);
    if (e.type === 'playerDowned') heat[e.player] = 1;
    // Whoever kills well is under pressure too, and has earned a rest.
    if (e.type === 'soldierDeath')
      for (const p of s.players) {
        const d = Math.hypot(e.position[0] - p.position[0], e.position[2] - p.position[2]);
        heat[p.id] = Math.min(1, (heat[p.id] ?? 0) + 0.03 * Math.max(0, Math.min(1, (15 - d) / 10)));
      }
  }
  if (s.time % 6) return;
  for (const p of s.players) {
    let close = 0,
      engaged = false;
    for (let i = 0; i < v.count; i++) {
      if (a.hp[i] <= 0 || v.pose[i] || a.passive[i]) continue;
      const d = (v.x[i] - p.position[0]) ** 2 + (v.z[i] - p.position[2]) ** 2 + 4 * (v.y[i] - p.position[1]) ** 2;
      if (d < 400) engaged = true;
      if (d < 64) close++;
    }
    const change = 0.014 * Math.min(6, close) - (engaged ? 0.006 : 0.018);
    // Down is the worst there is. The dead feel nothing, and must not hold up the others.
    heat[p.id] = p.health > 0 ? Math.max(0, Math.min(1, (heat[p.id] ?? 0) + change)) : p.stance === 'dead' ? 0 : 1;
  }
}
/** Hurt, or nearly out of ammunition. */
function weak(g: Game) {
  return g.s.players.some((p, i) => {
    if (p.health < 45) return true;
    const k = g.s.kit[i],
      guns = k.guns.filter((id) => WEAPON_STATS[id].reload.length);
    if (!guns.length) return false;
    let left = 0;
    k.guns.forEach((id, j) => {
      const w = WEAPON_STATS[id];
      if (w.reload.length && k.clips[j] >= 0)
        left += (j === k.slot ? p.ammo + p.reserve : k.clips[j] + k.spare[j]) / startingReserve(id);
    });
    return left / guns.length < 0.3;
  });
}
function give(g: Game) {
  const s = g.s,
    { land } = g,
    { gifts } = s.acts;
  // What was taken, or left far behind, makes room for the next one.
  for (let i = gifts.length - 1; i >= 0; i--) {
    const at = gifts[i],
      there = s.pickups.some((p) => p.position[0] === at[0] && p.position[2] === at[2]);
    if (!there || away(g, at[0], at[2]) > 80) gifts.splice(i, 1);
  }
  if (gifts.length >= 1 + s.players.length) return;
  const p = s.players.reduce((a, b) => (b.health < a.health ? b : a)),
    here = land.near(p.position, 4);
  if (here < 0) return;
  const n = land.spread(here, 34),
    target = s.objective?.target;
  let best = -1,
    score = -Infinity;
  for (let k = 0; k < 16; k++) {
    const i = land.reached[Math.floor(chance(g) * n)];
    if (land.cost(i) < 9) continue;
    const mark = chance(g) * 12 - (target ? Math.hypot(land.x[i] - target[0], land.z[i] - target[2]) : 0);
    if (mark > score && hidden(g, land.x[i], land.y[i], land.z[i])) {
      best = i;
      score = mark;
    }
  }
  if (best < 0) return;
  const at = land.point(best);
  gifts.push(at);
  s.pickups.push({ reward: p.health < 60 && gifts.length % 2 ? 'heal' : 'ammo', position: [...at] });
}
function draw(g: Game, mix?: Encounter[]) {
  const { recent } = g.s.director,
    mine = combinations.filter((c) => !g.mission.contingent || c.contingent === g.mission.contingent),
    options = mix?.length ? mix : mine.length ? mine : combinations,
    fresh = options.filter((c) => !recent.includes(c.id)),
    from = fresh.length ? fresh : options,
    combo = from[Math.floor(chance(g) * from.length)];
  recent.push(combo.id);
  if (recent.length > Math.min(3, options.length - 1)) recent.shift();
  return combo;
}
/** What the menu calls easier, regular and hard. */
const EASE = { easy: 0.7, regular: 1, hard: 1.35 };
/** How many may be after the players at once. Every further try at the same act makes it a little easier. */
export function limitOf(g: Game) {
  const { pressure } = g.mission.acts![g.s.step] ?? {};
  // Those who still stand. Two left of four do not face what was meant for four.
  const crew = Math.max(1, g.s.players.filter((p) => p.health > 0).length);
  return (pressure?.limit ?? 14) * EASE[g.s.difficulty] * (1 + 0.55 * (crew - 1)) * Math.max(0.4, 0.67 ** g.s.acts.retries);
}
/** Men who are after the players, on their way or already there. */
export function hunters(g: Game) {
  let n = g.runtime.remaining();
  for (const q of g.s.acts.squads) if (!q.awake && q.going === 'march') n += q.count;
  return n;
}

/**
 * The director of missions made of acts, after the one in Left 4 Dead. It watches how
 * hard pressed the players are. While they can take it, groups keep coming (build). At
 * the peak it holds on for a few seconds, then sends nobody until they have fought
 * themselves free (fade), and leaves them alone for a while (rest).
 */
export function press(g: Game) {
  const s = g.s,
    d = s.director,
    m = s.acts,
    act = g.mission.acts![s.step];
  feel(g);
  if (!act || !d.enabled || !s.players.length || s.duel?.accepted || s.weaponsLowered) {
    m.moodAt = s.time;
    return;
  }
  const { rest = [25, 45], mix, mobs = true, specials: heralded = true, every = [15, 25] } = act.pressure ?? {},
    crew = s.players.length,
    intensity = g.runtime.intensity,
    lasted = s.time - m.moodAt;
  const turn = (mood: typeof m.mood) => {
    m.mood = mood;
    m.moodAt = s.time;
    g.events.push({ type: 'mission', id: g.mission.id, phase: 'director/' + mood });
  };
  // A team that has not moved for half a minute has stopped playing. The war has not.
  const p = s.players.find((p) => p.health > 0)?.position;
  if (p && Math.hypot(p[0] - m.anchor[0], p[2] - m.anchor[2]) > 9) {
    m.anchor = [...p];
    m.anchorAt = s.time;
  }
  const idle = s.time - m.anchorAt > 900,
    bored = m.mood === 'build' && lasted > 750 && intensity < 0.3;
  if (m.mood === 'build' && intensity > 0.75) turn('peak');
  else if (m.mood === 'peak' && lasted > 120) turn('fade');
  else if (m.mood === 'fade' && ((intensity < 0.35 && hunters(g) <= 3 + crew) || lasted > 1050)) {
    m.restUntil = s.time + Math.round(30 * (rest[0] + (rest[1] - rest[0]) * chance(g)));
    turn('rest');
    m.restFrom = toGoal(g);
    // The best moment there is to come back to, should it go wrong later.
    if (s.time - m.lastSave > 1350 && s.players.every((p) => p.health > 0)) s.checkpoint = true;
  } else if (m.mood === 'rest' && (s.time >= m.restUntil || (lasted > 360 && m.restFrom - toGoal(g) > 60))) {
    // A team that is on its way again has rested enough.
    d.next = Math.min(d.next, s.time);
    turn('build');
  }
  if (s.time >= m.nextGift && s.time % 30 === 0 && weak(g)) {
    // Generous after a fight, stingy during one.
    m.nextGift = s.time + (m.mood === 'rest' || m.mood === 'fade' ? 450 : 1200);
    give(g);
  }
  for (let i = m.announced.length - 1; i >= 0; i--) {
    const special = m.announced[i];
    if (s.time < special.at || s.time < m.calmUntil) continue;
    if (!muster(g, special.units, special.square, 'director', special.contingent)) {
      // Somebody is looking there now. They take another way in, for at most a few seconds.
      const other = s.time % 6 ? -1 : approach(g);
      if (other >= 0) special.square = other;
      if (s.time < special.at + 240) continue;
    }
    m.announced.splice(i, 1);
  }
  if ((m.mood !== 'build' && !d.call) || s.time < m.calmUntil) return;
  const room = limitOf(g) - hunters(g);
  if (room < 3 || (s.time < d.next && !d.call)) return;
  // One search per half second at most, when every way in is being watched.
  d.next = Math.max(d.next, s.time + 15);
  if (heralded && s.time >= m.nextSpecial && !d.call && lasted > 300) {
    const team = g.mission.contingent,
      options = specials.filter((x) => x.id !== d.played[0] && (!team || x.of.includes(team))),
      special = (options.length ? options : specials)[Math.floor(chance(g) * (options.length || specials.length))];
    const square = approach(g, 34, 90);
    if (square < 0) return;
    d.played = [special.id];
    m.nextSpecial = s.time + 1200 + Math.floor(900 * chance(g));
    m.announced.push({
      at: s.time + WARNING,
      id: special.id,
      units: special.units,
      contingent: team && special.of.includes(team) ? team : special.of[0],
      square,
    });
    g.events.push({ type: 'mission', id: g.mission.id, phase: 'special/' + special.id, at: g.land.point(square) });
    d.next = s.time + 240;
    return;
  }
  const combo = draw(g, mix),
    crowd = MOB + 6 * (crew - 1),
    pack = (n: number) => Array.from({ length: n }, (_, i) => combo.units[i % combo.units.length]);
  // Many at once and seldom, with time in between: that is what makes a crowd.
  const due = mobs && (s.time >= m.nextMob || (idle && s.time >= m.nextMob - 900));
  if (due && room >= Math.min(crowd, limitOf(g)) * 0.7) {
    // The front is full of men already, so most of them come from behind and from the side.
    const square = approach(g, 30, 85, chance(g) < 0.6 ? -0.5 : 0.45);
    if (square < 0) return;
    m.nextMob = s.time + 2700 + Math.floor(1800 * chance(g));
    m.announced.push({ at: s.time + 90, id: 'mob', units: pack(Math.round(Math.min(crowd, room))), contingent: combo.contingent, square });
    g.events.push({ type: 'mission', id: g.mission.id, phase: 'special/mob', at: g.land.point(square) });
    d.waves++;
    d.next = s.time + 600;
    return;
  }
  const square = approach(g, 26, 72, 0.1);
  if (square < 0 || !muster(g, pack(Math.min(room, 3 + Math.round(chance(g) * crew) + (idle ? 2 : 0))), square, 'director', combo.contingent)) return;
  if (d.call) counter(s, 'reinforcements');
  d.call = false;
  d.waves++;
  d.next = s.time + Math.round(30 * (every[0] + (every[1] - every[0]) * chance(g)) * (idle ? 0.45 : bored ? 0.7 : 1));
  g.runtime.act({ signal: 'encounter/' + combo.id });
}

/**
 * Whoever leaves the ground of the mission is hunted by riders, more of them each time,
 * until he turns back. There is no map out there, so they come across the open.
 */
export function hunt(g: Game) {
  const s = g.s,
    m = s.acts,
    w = g.world;
  if (s.time % 15) return;
  const all = g.mission.acts!.map((_, i) => regionOf(g, i)).flat();
  for (const p of s.players) {
    if (p.health <= 0 || within(all, p.position) || g.land.near(p.position, 8) >= 0) delete m.outside[p.id];
    else m.outside[p.id] ??= s.time;
  }
  const gone = s.players.filter((p) => m.outside[p.id] !== undefined);
  if (!gone.length) {
    // They remember for a while, so that stepping back for a moment does not help.
    if (s.time > m.nextHunt + 600) m.hunts = 0;
    return;
  }
  if (s.time < m.nextHunt || s.time < m.calmUntil || s.weaponsLowered || s.duel?.accepted) return;
  const p = gone[Math.floor(chance(g) * gone.length)];
  if (s.time - m.outside[p.id] < 120) return;
  const v = s.army.view;
  let after = 0;
  for (let i = 0; i < v.count; i++)
    if (s.army.hp[i] > 0 && v.flags[i] & 8 && !v.pose[i] && Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 130) after++;
  const n = Math.min(2 + m.hunts, 6);
  if (after + n > 9 + 2 * s.players.length) return;
  const speed = Math.hypot(p.velocity[0], p.velocity[2]);
  for (let t = 0; t < 14; t++) {
    // A driver meets them ahead of him. On foot they may come from anywhere.
    const angle = speed > 7 ? Math.atan2(p.velocity[0], p.velocity[2]) + (chance(g) - 0.5) * 1.6 : chance(g) * Math.PI * 2,
      r = speed > 7 ? 75 + 55 * chance(g) : 38 + 35 * chance(g);
    const spots: Vec3[] = [];
    for (let k = 0; k < n; k++) {
      const side = (k - (n - 1) / 2) * 2.6,
        x = p.position[0] + r * Math.sin(angle) + side * Math.cos(angle),
        z = p.position[2] + r * Math.cos(angle) - side * Math.sin(angle),
        y = w.groundHeight(x, z, p.position[1] + 8);
      if (Math.abs(y - p.position[1]) > 4 + r * 0.25 || w.blocked(x, y, z, 0.4, 2.2) || w.waterHeight(x, z) > y + 0.5) break;
      // On a bare plain nobody can hide. Far enough away they are only dots on the horizon.
      if (!hidden(g, x, y, z) && (t < 9 || r < 60)) break;
      spots.push([x, y, z]);
    }
    if (spots.length < n) continue;
    const first = open(g, spots.map(() => 'cavalry' as const));
    if (first < 0) return;
    for (const at of spots) spawn(g, { unit: 'cavalry', contingent: 'orsola', group: 'hunt', at, yaw: angle, fixed: true });
    close(g);
    enlist(g, first, s.step, { awake: true, hired: true, count: spots.length });
    g.events.push({ type: 'mission', id: g.mission.id, phase: 'special/horn', at: spots[0] });
    m.hunts++;
    m.nextHunt = s.time + 30 * Math.max(9, 17 - 2 * m.hunts);
    return;
  }
}
