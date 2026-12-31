import type { Game } from './index.ts';
import type { Contingent, Encounter } from './mission.ts';
import type { PlayerState, UnitId, Vec3 } from '../shared/types.ts';
import { spawn } from './army.ts';
import { ARRIVAL, outside } from './continuity.ts';
import { groupOf } from './entrance.ts';
import { counter } from './state.ts';
import { GONE } from './body.ts';
import { close, open } from './slots.ts';
import { away, chance, enlist, muster, regionOf, within } from './population.ts';
import { approach, BANDS, compose, note, options, suggest, type Goal, type Option, type Sentence } from './choice.ts';
import { answered, army, patience, placed } from './answers.ts';
import { begin } from './jobs.ts';
import { easeGift, easeMen } from './ease.ts';
import { formBand } from './bands.ts';
import { guardOf } from './pressure.ts';
import { isAlone, strayDone } from './crew.ts';
import { crewFactor, levelOf, menFactor } from './difficulty.ts';
import { WEAPON_STATS } from '../shared/weapons.ts';
import { carries } from '../shared/supplies.ts';
import { fit } from '../shared/stride.ts';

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
    const c = Math.cos(p.yaw),
      sin = Math.sin(p.yaw);
    if (-dx * sin - dz * c < -0.16 * d) continue;
    for (let shoulder = -1; shoulder <= 1; shoulder += 2)
      for (let side = -1; side <= 1; side++)
        for (let h = 0; h < 3; h++) {
          const ox = px + shoulder * 0.8 * c,
            oz = pz - shoulder * 0.8 * sin;
          const rx = x + (side * 0.52 * dz) / d - ox,
            ry = y + 0.1 + h * 1.28 - py - 1.65,
            rz = z - (side * 0.52 * dx) / d - oz;
          const length = Math.sqrt(rx * rx + ry * ry + rz * rz);
          const j = g.world.ray(ox, py + 1.65, oz, rx / length, ry / length, rz / length, length);
          if (j < 0 || g.world.boxes[j].panel.surface === 'glass') return false;
        }
    if (d < DOT && pictured(g, p, x, y, z)) return false;
  }
  return true;
}
/** So far behind the face of a window his look goes on: out of the glass and its frame. */
const PANE = 0.25;
/** Metres from which a man is a dot between other dots. The finder counts as far as 60. A group that is to stand on a lawn farther away need not wait until he turns round. */
export const DOT = 62;
/** Where the lens stands behind him: metres back, to his right, over his feet. Usual, and with a wall at his back. Measured in whole games. */
const BEHIND = [
  [3.1, 0.58, 1.78],
  [1.6, 0.52, 1.6],
] as const;
/** The same in what he drives: core/camera.ts. */
const SEAT: Partial<Record<string, readonly [back: number, side: number, up: number]>> = { bus: [12.5, 0, 5], glassBoat: [4.2, 0, 2.5], horse: [5.7, 0, 3.4], golfCart: [4.6, 0, 2.9], dirtBike: [3.9, 0, 2.7] };
/** Head, breast and knee of a man: what the finder looks for (tools/lab/contact.ts). */
const PARTS = [1.62, 1.08, 0.54] as const;
/** When he turns fast, in a dive or when something sweeps him along, the lens comes round after him: up to 34 degrees behind, measured in mission 6. The game does
 * not know where it hangs just then, so for whoever would be gone in this step all of these have to miss him. Radians. */
const COMES_ROUND = [0, 0.3, -0.3, 0.6, -0.6];
/** From where he stands nothing shows, but his picture is taken from behind him and higher: over a wall, a car, a stall. `edge` is the cosine of
 * how far beside him it still counts: 60 degrees, and 120 with -0.5, for whoever must not be gone while the lens is still coming round after him. */
export function pictured(g: Game, p: PlayerState, x: number, y: number, z: number, edge = 0.5): boolean {
  return edge < 0 && p.vehicle === null ? COMES_ROUND.some((turn) => shows(g, p, x, y, z, edge, turn)) : shows(g, p, x, y, z, edge, 0);
}
function shows(g: Game, p: PlayerState, x: number, y: number, z: number, edge: number, turn: number) {
  const w = g.world,
    car = p.vehicle === null ? undefined : g.s.vehicles[p.vehicle],
    [px, py, pz] = car ? car.position : p.position,
    s = Math.sin(p.yaw + turn),
    c = Math.cos(p.yaw + turn),
    dx = x - px,
    dz = z - pz;
  if (-dx * s - dz * c < edge * Math.sqrt(dx * dx + dz * dz)) return false;
  const low = car ? 0 : p.stance === 'crouch' || p.stance === 'slide' ? 0.75 : p.stance === 'downed' ? 1.1 : 0,
    head = py + (car ? 1.6 : 1.65 - low);
  for (const [back, side, up] of car ? [SEAT[car.kind] ?? ([5.6, 0, 3] as const)] : BEHIND) {
    let bx = s * back + c * side,
      by = py + up - low - head,
      bz = c * back - s * side;
    // A wall behind him keeps the lens on his side of it.
    const far = Math.sqrt(bx * bx + by * by + bz * bz);
    if (w.ray(px, head, pz, bx / far, by / far, bz / far, far) >= 0) {
      const k = Math.max(0, w.distance - 0.15) / far;
      bx *= k;
      by *= k;
      bz *= k;
    }
    const ox = px + bx,
      oy = head + by,
      oz = pz + bz;
    for (const part of PARTS) {
      const rx = x - ox,
        ry = y + part - oy,
        rz = z - oz,
        length = Math.sqrt(rx * rx + ry * ry + rz * rz);
      // Through a window, but what stands behind the window hides him all the same.
      for (let from = 0, panes = 0; panes < 4; panes++) {
        const k = from / length,
          j = w.ray(ox + rx * k, oy + ry * k, oz + rz * k, rx / length, ry / length, rz / length, length - 0.3 - from);
        if (j < 0) return true;
        if (w.boxes[j].panel.surface !== 'glass') break;
        from += w.distance + PANE;
        if (from > length - 0.3) return true;
      }
    }
  }
  return false;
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
    if (Math.abs(y - entry[1]) > 2 || g.world.blocked(x, y, z, 0.4, 1.95) || !outside(g, x, y, z)) return false;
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
    // A horn without an authored entry used to call from 24 m. Every such
    // site fails the arrival check. Leave room for the formation beyond it.
    const radius = ARRIVAL + 10;
    for (let j = 0; j < (entries.length || 8); j++) {
      const angle = (j * Math.PI) / 4;
      const entry: Vec3 = entries.length
        ? g.point(entries[(j + offset) % entries.length])
        : [anchor[0] + Math.cos(angle) * radius, anchor[1], anchor[2] + Math.sin(angle) * radius];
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

/** A group on its way: one that everybody hears first, or the second of two. */
export interface Announced extends Sentence {
  at: number;
}
interface Special {
  id: string;
  units: UnitId[];
  of: Contingent[];
  goals: Goal[];
}
/** Each has a sound of its own: the signal special/<id>, which carries the place. */
export const specials: Special[] = [
  { id: 'horn', units: ['cavalry', 'cavalry'], of: ['orsola', 'household'], goals: ['cut', 'kill'] },
  { id: 'dogs', units: ['dog', 'dog', 'dog'], of: ['redBoar', 'orsola'], goals: ['cut', 'kill'] },
  { id: 'falcon', units: ['falconer', 'netter'], of: ['orsola'], goals: ['cut', 'kill'] },
  { id: 'drum', units: ['drummer', 'manAtArms', 'manAtArms', 'spearman'], of: ['pilgrims', 'household'], goals: ['hold', 'kill'] },
  { id: 'bell', units: ['censer', 'penitent', 'penitent'], of: ['pilgrims', 'lantern'], goals: ['kill', 'hold'] },
  { id: 'fuse', units: ['sapper', 'engineer'], of: ['guild', 'redBoar'], goals: ['hold', 'kill'] },
];
const FOOT = new Set<UnitId>(['levy', 'spearman', 'manAtArms', 'penitent', 'knight', 'crossbowman']);
const WARNING = 105,
  /** Men in a mob for one player. */
  MOB = 14;
const toGoal = (g: Game) => {
  const at = g.s.objective?.target;
  return at ? Math.min(...g.s.players.map((p) => (p.health > 0 ? Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) : Infinity))) : 0;
};

/** How each player is doing. Hits and blades within reach heat him up, and he cools only once it is over. */
function feel(g: Game) {
  const s = g.s,
    { heat } = s.acts,
    a = s.army,
    v = a.view;
  for (const e of g.events) {
    if (e.type === 'playerHurt') s.acts.contactAt = s.time;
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
      looming = 0,
      engaged = false;
    for (let i = 0; i < v.count; i++) {
      // Retreating men, captured engines and stationary mantlets cannot press him.
      if (a.hp[i] <= 0 || v.pose[i] || a.passive[i] || a.panic[i] || a.exiting[i] || v.engine[i] === 5 || (v.flags[i] & 16) || (a.maimed[i] & GONE)) continue;
      const d = (v.x[i] - p.position[0]) ** 2 + (v.z[i] - p.position[2]) ** 2 + 4 * (v.y[i] - p.position[1]) ** 2;
      // Once a term is saturated, another sight test cannot change the heat.
      if ((d < 64 && close >= 6) || (d >= 64 && looming >= 8)) continue;
      if ((d < 64 || (a.band[i] && d < 2000)) && !a.wind[i] && !a.press[i] &&
          g.world.covered(v.x[i], v.y[i] + 1.5, v.z[i], p.position[0], p.position[1] + 1.2, p.position[2])) continue;
      if (d < 400) engaged = true;
      if (d < 64) close++;
      // A shield wall or a line of archers is felt from across the street. That is what it is for.
      else if (a.band[i] && d < 2000) looming++;
    }
    if (looming > 2) engaged = true;
    if (engaged) s.acts.contactAt = s.acts.crew.busy[p.id] = s.time;
    const change = 0.014 * Math.min(6, close) + 0.0018 * Math.min(8, looming) - (engaged ? 0.006 : 0.018);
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
        left += (j === k.slot ? p.ammo + p.reserve : k.clips[j] + k.spare[j]) / carries(id, g.mission.supplies);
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
  const n = land.spread(here, levelOf(g).giftWithin),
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
/**
 * After the peak it is not the last bolt from across the street that decides. Nobody shoots at whoever is badly hurt,
 * and blows come at half the pace. Whoever stands next to him still fights.
 */
function spareTheWeak(g: Game, below: number) {
  for (const p of g.s.players) {
    if (p.health <= 0 || p.health >= below) continue;
    const guard = guardOf(g, p);
    guard.shot = Math.max(guard.shot, g.s.time + 11);
    if (g.s.time % 60 < 10) guard.strike = Math.max(guard.strike, g.s.time + 30);
  }
}
/** The author's groups, or those of this mission's army, or all. */
function mixOf(g: Game, mix?: Encounter[]) {
  if (mix?.length) return mix;
  const mine = combinations.filter((c) => !g.mission.contingent || c.contingent === g.mission.contingent);
  return mine.length ? mine : combinations;
}
/** How many may be after the players at once. After enough tries at the same act it becomes fewer. */
export function limitOf(g: Game) {
  const { pressure } = g.mission.acts![g.s.step] ?? {};
  // Those who still stand. Two left of four do not face what was meant for four.
  return (pressure?.limit ?? 14) * menFactor(g) * easeMen(g) * crewFactor(g.s.players.filter((p) => p.health > 0).length);
}
/** Fights have their ups and downs here: with a director, or without waves but with the men who are here. Never in a big moment. */
export function inTurns(g: Game) {
  const { director: d, acts: { big } } = g.s;
  return d.enabled || (d.noWaves && !(big && big.step >= 0 && !big.over));
}
/** The part of it that people who live here may fill. The rest is for what the director has in mind. */
const RESIDENTS = 0.6;
export const residentsOf = (g: Game) => limitOf(g) * (g.s.director.enabled ? RESIDENTS : 1);
/** Men the director has sent who are still alive and near, or on their way. */
function sent(g: Game) {
  const a = g.s.army,
    his = a.groups.indexOf('director');
  let n = 0;
  for (const x of g.s.acts.announced) n += x.units.length;
  for (const q of g.s.acts.squads)
    if (q.hired && groupOf(g, q) === his && (q.awake || q.going || away(g, a.view.x[q.first], a.view.z[q.first]) < 60)) for (let i = q.first; i < q.first + q.count; i++) if (a.hp[i] > 0) n++;
  return n;
}
/** Men who are after the players, on their way or already there. */
export function hunters(g: Game) {
  let n = g.runtime.remaining();
  // Those who wait somewhere count once the players are near.
  const a = g.s.army, v = a.view;
  for (const q of g.s.acts.squads) if (!q.awake && (q.going === 'march' || (q.hired && away(g, v.x[q.first], v.z[q.first]) < 60))) {
    // Vacant slots and men already on their way out no longer threaten anyone.
    for (let i = q.first; i < q.first + q.count; i++) if (a.hp[i] > 0 && !a.exiting[i]) n++;
  }
  return n;
}

/** Puts them where nobody looks. False: somebody does. */
function deliver(g: Game, x: Sentence) {
  const { plan, goal, about, square } = x,
    p = g.s.players.find((p) => p.id === x.target) ?? g.s.players[0],
    [X, , Z] = g.land.point(square),
    stay = goal === 'hold' ? Math.atan2(X - p.position[0], Z - p.position[2]) : undefined;
  if (!muster(g, x.units, square, 'director', x.contingent, { plan, goal, about, clumsy: levelOf(g).clumsy, stay, open: x.open })) return false;
  placed(g, x);
  const q = g.s.acts.squads.at(-1)!;
  // Those who bar a door because of a habit have their orders already.
  if (!plan && goal !== 'kill' && goal !== 'hold' && goal !== 'cut' && !army(g).bars.some((b) => b.first === q.first)) begin(g, q, x);
  g.events.push({ type: 'mission', id: g.mission.id, phase: `encounter/${x.band}/${goal}`, at: g.land.point(square) });
  return true;
}
/** Sends it now or later, and remembers it. */
function send(g: Game, x: Sentence, delay = 0) {
  if (!delay && !deliver(g, x)) return false;
  if (delay) g.s.acts.announced.push({ ...x, at: g.s.time + delay });
  note(g, x);
  g.s.director.waves++;
  g.s.acts.wave++;
  return true;
}
/** Men who live here and are in the fight already get an idea, and nobody new comes. */
function enlistResidents(g: Game, from: Option[]) {
  const a = g.s.army,
    v = a.view,
    ideas = from.filter((o) => o.plan);
  if (!ideas.length || g.s.bands.length > 1) return false;
  for (const q of g.s.acts.squads) {
    if (!q.awake || q.hired || q.count < 4) continue;
    const men: number[] = [];
    for (let i = q.first; i < q.first + q.count; i++)
      if (a.hp[i] > 0 && !v.pose[i] && !a.band[i] && !a.boss[i] && !v.engine[i] && !a.panic[i] &&
          !a.wind[i] && !a.press[i] && !a.special[i] && !a.orders[i] && !a.passive[i]) men.push(i);
    if (men.length < 4 || away(g, v.x[men[0]], v.z[men[0]]) > 45) continue;
    const x = suggest(g, ideas, v.x[men[0]], v.z[men[0]]);
    if (!x || !formBand(g, x.plan!, men, { goal: x.goal, about: x.about, clumsy: levelOf(g).clumsy })) continue;
    note(g, x);
    g.s.acts.wave++;
    g.events.push({ type: 'mission', id: g.mission.id, phase: `encounter/${x.band}/${x.goal}`, at: [v.x[men[0]], v.y[men[0]], v.z[men[0]]] });
    return true;
  }
  return false;
}
/** Where no waves come: seconds without a fight until the nearest group comes to look. */
const STILL = 25;
/** It has been calm for too long. Those who live closest leave their fire and come to see, and only one group at a time. */
function comeToLook(g: Game) {
  const s = g.s,
    a = s.army,
    v = a.view,
    m = s.acts;
  if (s.noise > 12 || g.events.some((e) => e.type === 'playerHurt')) m.stillAt = s.time;
  if (s.time % 15) return;
  let best: (typeof m.squads)[number] | undefined,
    near = 120;
  for (const q of m.squads) {
    let i = q.first;
    while (i < q.first + q.count && !(a.hp[i] > 0)) i++;
    if (i === q.first + q.count) continue;
    const d = away(g, v.x[i], v.z[i]),
      // Whoever belongs to a scene stays in it, and does not count as a fight either.
      // A jerk makes them steady for a few seconds, an author for good.
      scene = q.calm || a.calm[i] || a.steady[i] > s.time + 900 || (a.passive[i] && !v.pose[i]) || a.boss[i];
    if (scene) continue;
    if (q.going === 'march' || (q.awake && d < 45)) {
      m.stillAt = s.time;
      return;
    }
    if (!q.awake && q.act === s.step && d < near) {
      near = d;
      best = q;
    }
  }
  if (!best || m.mood !== 'build' || s.time < m.calmUntil || s.time - m.stillAt < STILL * 30) return;
  // From here it is as if they had heard something. summon() sends them when there is room.
  best.alert = s.time + 1200;
  m.stillAt = s.time;
}
/** A horn goes away, and nobody comes for a while. */
function leave(g: Game, ticks: number) {
  note(g, { band: 'none', goal: 'leave', side: -1 });
  g.events.push({ type: 'mission', id: g.mission.id, phase: 'encounter/none/leave' });
  g.s.director.next = g.s.time + ticks;
  g.s.acts.dry = 0;
}
/** { encounter } from an author: this one, now, whatever the director thinks. */
function demanded(g: Game, all: Encounter[]) {
  const { asked } = g.s.acts,
    want = asked[0];
  if (!want || g.s.time % 15) return;
  const kind = BANDS[want.band],
    own = all.find((c) => c.id === want.band);
  if (!kind && !own) throw new Error('The director knows no group called ' + want.band);
  const known = options(g, all).find((o) => o.band === want.band),
    base: Option = known ?? (own ? { band: own.id, units: own.units, contingent: own.contingent, goals: ['kill'] } : { band: want.band, units: kind.units, contingent: kind.of[0], goals: ['kill'] }),
    goals: Goal[] = want.goal ? (g.s.time - want.at > 600 ? [want.goal, 'kill'] : [want.goal]) : [...base.goals],
    x = compose(g, [{ ...base, goals }], { room: 99, loose: true, way: want.from ? { close: g.point(want.from) } : {}, size: (o) => (o.plan ? [...o.units] : Array.from({ length: Math.max(4, o.units.length) }, (_, i) => o.units[i % o.units.length])) });
  if (x && send(g, x)) asked.shift();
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
  const turns = inTurns(g),
    waves = d.enabled;
  if (!act || !turns || !s.players.length || s.duel?.accepted || s.weaponsLowered) {
    m.moodAt = s.time;
    return;
  }
  const { rest = [25, 45], mix, mobs = true, specials: heralded = true, every = [15, 25], goals } = act.pressure ?? {},
    level = levelOf(g),
    all = mixOf(g, mix),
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
  // Those who live here can make a peak by themselves. Something with an idea still belongs to it, if the players can bear it.
  if (m.mood === 'build' && intensity > 0.75 && (m.wave > 0 || lasted > 300 || weak(g))) turn('peak');
  else if (m.mood === 'peak' && lasted > 120) turn('fade');
  else if (m.mood === 'fade' && ((intensity < 0.35 && hunters(g) <= 3 + crew) || lasted > 1050)) {
    m.restUntil = s.time + Math.round(30 * level.rest * (isAlone(g) ? 1.2 : 1) * (rest[0] + (rest[1] - rest[0]) * chance(g)));
    m.wave = 0;
    turn('rest');
    m.restFrom = toGoal(g);
    // A quiet-gap save can precede the fight. Keep the progress made in
    // the fight too. The normal checkpoint gate still waits for safe feet.
    if (s.players.every((p) => p.health > 0)) s.checkpoint = true;
  } else if (m.mood === 'rest' && (s.time >= m.restUntil || (lasted > 360 && m.restFrom - toGoal(g) > 60))) {
    // A team that is on its way again has rested enough.
    d.next = Math.min(d.next, s.time);
    turn('build');
  }
  if ((m.mood === 'fade' || m.mood === 'rest') && level.mercy && s.time % 10 === 0) spareTheWeak(g, level.mercy);
  if (waves && s.time >= m.nextGift && s.time % 30 === 0 && weak(g)) {
    // Generous after a fight, stingy during one.
    const [calm, fight] = level.gifts,
      wait = m.mood === 'rest' || m.mood === 'fade' ? calm : fight;
    if (wait < Infinity) {
      m.nextGift = s.time + Math.round(wait * 30 * easeGift(g));
      give(g);
    }
  }
  for (let i = m.announced.length - 1; i >= 0; i--) {
    const next = m.announced[i];
    if (s.time < next.at || s.time < m.calmUntil) continue;
    if (!deliver(g, next)) {
      // Somebody is looking there now. They take another way in, for at most a few seconds.
      const p = s.players.find((p) => p.id === next.target && p.health > 0) ?? s.players.find((p) => p.health > 0),
        other = s.time % 6 || !p ? null : approach(g, p);
      // Whoever cannot be there first any more does not come at all.
      if (other && next.goal !== 'hold') Object.assign(next, { open: undefined }, other);
      if (s.time < next.at + 240) continue;
    }
    m.announced.splice(i, 1);
  }
  if (s.time < m.calmUntil) return;
  if (waves) demanded(g, all);
  else comeToLook(g);
  // It adds nobody, so it may happen at the peak too. Without waves it is all the men here have, so it does not wait for a full street.
  if ((m.mood === 'peak' || m.mood === 'build') && s.time >= m.nextIdea && (!waves || hunters(g) > residentsOf(g))) {
    m.nextIdea = s.time + (enlistResidents(g, options(g, all)) ? Math.round(30 * (every[0] + (every[1] - every[0]) * chance(g))) : 60);
  }
  if (!waves || (m.mood !== 'build' && !d.call)) return;
  // Somebody bends over a friend. They have that moment.
  if (!d.call && s.kit.some((k) => k.rescue > 0)) return;
  let room = limitOf(g) - hunters(g);
  for (const x of m.announced) room -= x.units.length;
  // However many live here: his own share is his, or nothing would ever happen but a brawl.
  const share = Math.ceil(limitOf(g) * (1 - RESIDENTS)) - sent(g);
  const crowded = room < share;
  room = Math.max(room, share);
  const gone = s.players.find((p) => p.id === m.crew.stray);
  if (room < 3 || (s.time < d.next && !d.call && !gone)) return;
  // One search per half second at most, when every way in is being watched.
  d.next = Math.max(d.next, s.time + 15);
  // Nobody has found them for a while. Now and then the army gives up here, and one can hear it.
  if (!d.call && !idle && s.time - m.contactAt > 1050 && !m.said.slice(-4).some((x) => x.goal === 'leave') && (!goals || goals.includes('leave')) && chance(g) < 0.25) {
    leave(g, 360);
    return;
  }
  const from = options(g, all),
    team = g.mission.contingent;
  if (gone && !d.call) {
    // Whoever goes off alone is worth a pack of his own. He hears it, and so do the others.
    const packs = [...from.filter((o) => ['falcon', 'riders', 'hooks'].includes(o.plan ?? '')), { band: 'dogs', units: ['dog', 'dog', 'dog'] as UnitId[], contingent: 'orsola' as Contingent, goals: ['cut', 'kill'] as Goal[] }],
      x = compose(g, packs, { room, target: gone, loose: true, way: { near: 30, far: 80, quiet: false }, size: (o) => [...o.units] }),
      sound = x && ({ falcon: 'falcon', riders: 'horn', hooks: 'horn' }[x.plan ?? ''] ?? 'dogs');
    strayDone(g, !!x);
    if (x) {
      g.events.push({ type: 'mission', id: g.mission.id, phase: 'special/' + sound, at: g.land.point(x.square) });
      send(g, x, WARNING);
      d.next = s.time + 300;
      return;
    }
  }
  if (heralded && s.time >= m.nextSpecial && !d.call && lasted > 300) {
    // Rather a little later than the same thing again.
    const x = compose(g, specials.filter((x) => !team || x.of.includes(team)).map((x) => ({ band: x.id, units: x.units, contingent: team && x.of.includes(team) ? team : x.of[0], goals: x.goals.filter((goal) => goal === 'kill' || !goals || goals.includes(goal)) })), {
      room,
      fresh: s.time < m.nextSpecial + 1350,
      way: { near: 34, far: 90, quiet: false },
      size: (o) => [...o.units],
    });
    if (x) {
      // Alone one at a time is enough, and he has nobody who hears what he misses.
      m.nextSpecial = s.time + Math.floor((1200 + 900 * chance(g)) * (isAlone(g) ? 1.5 : 1));
      g.events.push({ type: 'mission', id: g.mission.id, phase: 'special/' + x.band, at: g.land.point(x.square) });
      send(g, x, isAlone(g) ? WARNING + 30 : WARNING);
      d.next = s.time + 240;
      return;
    }
  }
  // Many at once and seldom, with time in between: that is what makes a crowd.
  const crowd = MOB + 3 * (crew - 1),
    due = mobs && !crowded && (s.time >= m.nextMob || (idle && s.time >= m.nextMob - 900));
  if (due && room >= Math.min(crowd, limitOf(g)) * 0.7) {
    // A crowd is made of men on foot. Falconers and riders do not come by the dozen.
    const foot = all.map((c) => ({ ...c, units: c.units.filter((u) => FOOT.has(u)) })).filter((c) => c.units.length > 1),
      men = foot.length ? foot[Math.floor(chance(g) * foot.length)] : { ...all[0], units: ['levy', 'spearman', 'manAtArms'] as UnitId[] },
      // The front is full of men already, so most of them come from behind and from the side.
      x = compose(g, [{ band: 'mob', units: men.units, contingent: men.contingent, goals: ['kill'] }], {
        room,
        fresh: s.time < m.nextMob + 1350,
        way: { near: 30, far: 85, ahead: chance(g) < 0.6 ? -0.5 : 0.45, quiet: false },
        size: (o) => Array.from({ length: Math.round(Math.min(crowd, room)) }, (_, i) => o.units[i % o.units.length]),
      });
    if (x) {
      m.nextMob = s.time + 2700 + Math.floor(1800 * chance(g));
      g.events.push({ type: 'mission', id: g.mission.id, phase: 'special/mob', at: g.land.point(x.square) });
      send(g, x, 90);
      d.next = s.time + 600;
      return;
    }
  }
  // A second front, with another goal and from another side. Alone only on hard, and one of the two only waits.
  const two = room >= 6 && (crew > 2 || (m.wave >= level.pairs && (crew > 1 || level.pairs === 1))),
    // The crowd only knows one goal. When it is due, the others leave that one to it.
    soon = mobs && !crowded && s.time >= m.nextMob - 450 && room >= Math.min(crowd, limitOf(g)) * 0.7,
    ordinary = soon ? from.map((o) => ({ ...o, goals: o.goals.filter((goal) => goal !== 'kill') })) : from,
    how = { room: two ? Math.ceil(room * 0.6) : room, way: { ahead: 0.1 } };
  const choices = answered(g, ordinary);
  let first = compose(g, choices, how);
  // Reserving a second approach can leave neither side enough room for a
  // formation. Try just the plans that would fit if they came alone.
  if (!first && two) {
    const whole = choices.filter(o => o.plan && o.units.length > how.room && o.units.length <= room);
    if (whole.length) first = compose(g, whole, { ...how, room });
  }
  // A group with an answer to them is worth a few seconds of looking.
  const asked = army(g).asked;
  if (!first && asked && s.time - asked <= patience(g)) return;
  if (!first) {
    // Nothing here that was not there a moment ago. Then they are left in peace for a moment, and one can hear it.
    m.dry ||= s.time;
    if (s.time - m.dry < 120) return;
    if (!m.said.slice(-2).some((x) => x.goal === 'leave')) return leave(g, idle ? 90 : 240);
    if (s.time - m.dry < 450) return;
    first = compose(g, from, { ...how, room, loose: true });
  }
  if (!first || !send(g, first)) return;
  m.dry = 0;
  if (d.call) counter(s, 'reinforcements');
  d.call = false;
  if (two && room - first.units.length >= 1) {
    const others = crew > 1 ? from : from.map((o) => ({ ...o, goals: o.goals.filter((goal) => (goal === 'hold') !== (first.goal === 'hold')) })),
      second = compose(g, others, { room: room - first.units.length, besides: first });
    if (second) send(g, second, Math.max(1, Math.round(30 * level.late * chance(g))));
  }
  d.next = s.time + Math.round(30 * (every[0] + (every[1] - every[0]) * chance(g)) * (idle ? 0.45 : bored ? 0.7 : 1));
}

/** Metres beside a named road, and around a companion, that belong to the mission. */
const BESIDE = 40, TOGETHER = 25;
/** Ticks without coming closer to the marker until he is no longer on his way to it. */
const PATIENCE = 600;
function onRoad(g: Game, [x, , z]: Vec3) {
  for (const way of Object.values(g.mission.roads ?? {}))
    for (let i = 1; i < way.length; i++) {
      const [ax, az] = way[i - 1], dx = way[i][0] - ax, dz = way[i][1] - az,
        t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(ax + dx * t - x, az + dz * t - z) < BESIDE) return true;
    }
  return false;
}
/** He comes closer to the marker, or did so a moment ago. A marker that moves on ahead of him counts from where it now is. */
function onHisWay(g: Game, id: number, [x, , z]: Vec3) {
  const { nearer } = g.s.acts, to = g.s.objective?.target, now = g.s.time;
  if (!to) { delete nearer[id]; return false; }
  const d = Math.hypot(to[0] - x, to[2] - z), n = nearer[id];
  if (!n) nearer[id] = { x: to[0], z: to[2], best: d, at: now };
  else if (Math.hypot(to[0] - n.x, to[2] - n.z) > 2) {
    // It was moved because he had reached it, or it runs ahead of him: he is on his way. Otherwise the time goes on.
    const reached = Math.hypot(n.x - x, n.z - z) < Math.max(15, n.best - 3);
    nearer[id] = { x: to[0], z: to[2], best: d, at: reached ? now : n.at };
  } else if (d < n.best - 3 || d < 12) Object.assign(n, { best: Math.min(d, n.best), at: now });
  return now - nearer[id].at < PATIENCE;
}
/** Over a hundred metres away, behind him or well to the side. */
const afar = ({ position: [px, , pz], yaw }: { position: Vec3; yaw: number }, x: number, z: number) => {
  const dx = x - px, dz = z - pz, d = Math.hypot(dx, dz);
  return d > 100 && -dx * Math.sin(yaw) - dz * Math.cos(yaw) < 0.3 * d;
};
/** One rider far away who only looks, and a horn. It says: they have seen you go. */
function warn(g: Game, p: { position: Vec3; velocity: Vec3; yaw: number }) {
  const s = g.s, w = g.world, [px, py, pz] = p.position;
  s.acts.warned = s.time;
  for (let t = 0; t < 12; t++) {
    // Beside and behind him: nobody appears in view. He hears the horn, looks there, and on the hill stands a rider.
    const angle = p.yaw + Math.PI + (t % 2 ? 1 : -1) * (1.8 + 0.09 * t), r = 119 - 3 * t, x = px + r * Math.sin(angle), z = pz + r * Math.cos(angle), y = w.groundHeight(x, z, py + 8);
    if (Math.abs(y - py) > 4 + r * 0.25 || w.blocked(x, y, z, 0.4, 2.2) || w.waterHeight(x, z) > y + 0.5 || !outside(g, x, y, z)) continue;
    const first = open(g, ['cavalry']);
    if (first >= 0) {
      spawn(g, { unit: 'cavalry', contingent: 'orsola', group: 'hunt', at: [x, y, z], yaw: Math.atan2(x - px, z - pz), fixed: true, pose: 'guard' });
      close(g);
      enlist(g, first, s.step, { hired: true, count: 1, pause: s.time + 900 });
    }
    g.events.push({ type: 'mission', id: g.mission.id, phase: 'special/horn', at: [x, y, z] });
    return;
  }
  g.events.push({ type: 'mission', id: g.mission.id, phase: 'special/horn', at: [px, py, pz] });
}

/**
 * Whoever leaves the ground of the mission is hunted by riders, more of them each time, until he turns back. First they
 * let him see and hear that they have noticed. There is no map out there, so they come across the open.
 * The ground is every region, every named road, and wherever somebody is on his way to the marker or beside a companion.
 */
export function hunt(g: Game) {
  const s = g.s,
    m = s.acts,
    w = g.world;
  if (s.time % 15) return;
  const all = g.mission.acts!.map((_, i) => regionOf(g, i)).flat(),
    ground = s.players.filter((p) => p.health > 0 && (within(all, p.position) || g.land.near(p.position, 8) >= 0 || onRoad(g, p.position)));
  for (const p of s.players) {
    const [x, , z] = p.position, close = (q: Vec3) => Math.hypot(q[0] - x, q[2] - z) < TOGETHER, coming = onHisWay(g, p.id, p.position);
    if (p.health <= 0 || ground.includes(p) || coming || ground.some((o) => close(o.position)) || s.people.some((o) => close(o.position))) delete m.outside[p.id];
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
  if (!m.hunts) {
    // Time to turn round. Whoever has been shown it in the last minute knows.
    if (s.time - m.warned > 1800) return warn(g, p);
    if (s.time - m.warned < 300) return;
  }
  const v = s.army.view;
  let after = 0;
  for (let i = 0; i < v.count; i++)
    if (s.army.hp[i] > 0 && v.flags[i] & 8 && !v.pose[i] && Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 130) after++;
  const n = Math.min(2 + m.hunts, 6);
  if (after + n > 9 + 2 * s.players.length) return;
  const speed = Math.hypot(p.velocity[0], p.velocity[2]);
  for (let t = 0; t < 14; t++) {
    // A driver meets them ahead of him. On foot they may come from anywhere.
    const angle = speed > fit(7) ? Math.atan2(p.velocity[0], p.velocity[2]) + (chance(g) - 0.5) * 1.6 : chance(g) * Math.PI * 2,
      r = speed > fit(7) ? 85 + 55 * chance(g) : 100 + 25 * chance(g);
    const spots: Vec3[] = [];
    for (let k = 0; k < n; k++) {
      const side = (k - (n - 1) / 2) * 2.6,
        x = p.position[0] + r * Math.sin(angle) + side * Math.cos(angle),
        z = p.position[2] + r * Math.cos(angle) - side * Math.sin(angle),
        y = w.groundHeight(x, z, p.position[1] + 8);
      if (Math.abs(y - p.position[1]) > 4 + r * 0.25 || w.blocked(x, y, z, 0.4, 2.2) || w.waterHeight(x, z) > y + 0.5) break;
      // On a bare plain nobody can hide. Over a hundred metres behind everybody's back they are only dots on the horizon, and the horn makes him turn round.
      if (!outside(g, x, y, z) && !g.s.players.every((o) => o.health <= 0 || afar(o, x, z))) break;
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
