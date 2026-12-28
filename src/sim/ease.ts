import { WEAPON_STATS } from '../shared/weapons.ts';
import { packed } from '../shared/pockets.ts';
import { handful } from '../shared/supplies.ts';
import type { PlayerState } from '../shared/types.ts';
import type { Game } from './index.ts';
import { unit as U } from './state.ts';

// The fight measures itself. Whoever struggles gets it a little easier, whoever nothing touches a little harder, each player for himself, over
// half a minute, so that nobody notices. It bends what is there (pressure.ts, difficulty.ts, director.ts) and decides nothing by itself:
// - men after the players at once (limitOf), the time between two blows or two shots at him, and how long a warning lasts;
// - marksmen: whoever plays alone or struggles is only shot at by somebody he has in the picture;
// - rounds: nobody stands among them with empty guns for more than a few seconds. Whoever runs low has some on his way (salvage.ts: on the fallen and in a friend's bag, on hard too).
// Never on hard, and in a big moment nothing but the rounds. Bosses strike as they always do. What a wound costs is the same for everybody.

export interface Ease {
  /** From -1, nothing touches him, to 1, he struggles. What everything else asks. */
  grade: number;
  /** Health at the last tick, to see what it costs. */
  health: number;
  /** Health lost, downs, shots and hits, each fading away. */
  lost: number;
  fell: number;
  shots: number;
  hits: number;
  /** Ticks in a row: men near him and nothing touches him, and men near him and no round left. */
  bored: number;
  dry: number;
  /** Ticks until the next box may be put on his way. */
  box: number;
}
/** Metres within which somebody is after him. */
const NEAR = 26;
/** What fades away does so in about a minute, a down in three. */
const MINUTE = 1 - 1 / 1800, DOWN = 1 - 1 / 5400;
/** From nought to one in so many ticks. */
const SLOW = 1 / 900;
/** Somebody alone who goes down: so much easier at once. */
const FALLS = 0.4;
/** Harder goes only so far, alone and with friends. */
const LEAST = -0.6, CREW = -1;
/**
 * What a good fight costs, alone and more for each friend: with four somebody gets everybody up again, and they are meant to go down twice as often.
 * With the same number for all, mission 6 with four went from 3.1 downs in ten minutes to 1.1.
 */
const USUAL = 0.5, FRIEND = 0.4;
/** Share of a magazine at which the next box is put on his way, ticks without a round until he finds a last handful, and between two boxes. */
const LOW = 0.5, HAND = 210, PAUSE = 360;
/** Ticks for which a marksman has to be in the picture before he begins. */
const UNSEEN = 15;

/** Not on hard, and nobody turns a screw while the big moment plays. */
const off = (g: Game) => g.s.difficulty === 'hard' || !g.mission.acts;
const still = (g: Game) => { const { big } = g.s.acts; return !!big && big.step >= 0 && !big.over; };
export const easeOf = (g: Game, p: Pick<PlayerState, 'id'>): Ease =>
  (g.s.ease[p.id] ??= { grade: 0, health: 100, lost: 0, fell: 0, shots: 0, hits: 0, bored: 0, dry: 0, box: 0 });
/** Whoever has had to begin this act again does not get it harder there, however well he did a minute ago. Nor does whoever drives or is driven: a car needs gaps. */
const grade = (g: Game, p: Pick<PlayerState, 'id' | 'vehicle'>) => (off(g) || still(g) ? 0 : Math.max(g.s.acts.retries || p.vehicle !== null ? 0 : -1, g.s.ease[p.id]?.grade ?? 0));

/** Factor on the men after all of them: what those who stand need together. */
export function easeMen(g: Game): number {
  const up = g.s.players.filter((p) => p.health > 0);
  if (!up.length) return 1;
  const mean = up.reduce((n, p) => n + grade(g, p), 0) / up.length;
  return mean > 0 ? 1 - 0.35 * mean : 1 - 0.5 * mean;
}
/** Factor on how long a warning lasts for him. Never shorter than it is written. */
export const easeTell = (g: Game, p: PlayerState) => 1 + 0.3 * Math.max(0, grade(g, p));
/** Factor on the time between two blows or two shots at him. */
export function easeGap(g: Game, p: PlayerState): number {
  const n = grade(g, p);
  return n > 0 ? 1 + 0.6 * n : 1 + 0.5 * n;
}
/** Factor on the wait for a gift: sooner for whoever struggles, later if nobody needs it. */
export const easeGift = (g: Game) => 1 - 0.5 * Math.max(...g.s.players.map((p) => grade(g, p)));

/** After everybody has moved and struck. */
export function easeTick(g: Game) {
  const { s } = g, { army: a } = s, v = a.view;
  if (off(g)) return;
  let shots = 0, hits = 0;
  for (const e of g.events) if (e.type === 'soldierHit') hits++;
  for (const e of g.events) if (e.type === 'shot') { shots++; const p = s.players.find((q) => q.id === e.shooter); if (p) easeOf(g, p).shots++; }
  s.players.forEach((p, i) => {
    const m = easeOf(g, p);
    m.lost = m.lost * MINUTE + (p.health < m.health ? m.health - p.health : 0);
    m.fell = m.fell * DOWN + (p.health <= 0 && m.health > 0 ? 1 : 0);
    m.shots *= MINUTE;
    // Nobody is told who hit. Whoever has just shot has.
    m.hits = m.hits * MINUTE + (hits && shots ? Math.min(1, hits / shots) * (g.events.some((e) => e.type === 'shot' && e.shooter === p.id) ? 1 : 0) : 0);
    // Alone nobody picks him up, and some fights are over before anything slow has begun to help. Whoever has just fallen does not wonder.
    if (p.health <= 0 && m.health > 0 && s.players.length === 1) m.grade = Math.min(1, m.grade + FALLS);
    const touched = p.health < m.health;
    m.health = p.health;
    if (p.health <= 0) { m.dry = 0; return; }
    let near = 0;
    for (let k = 0; k < v.count && near < 3; k++)
      if (a.hp[k] > 0 && !v.pose[k] && !a.passive[k] && !a.panic[k] && !a.calm[k] && (v.x[k] - p.position[0]) ** 2 + (v.z[k] - p.position[2]) ** 2 < NEAR * NEAR) near++;
    // In the big moment too: the breach of mission 16 once went on for 39 seconds with nothing but an empty gun.
    supply(g, p, i, m, near);
    if (still(g)) return;
    // Nothing touches him in a car because he drives well, or because it has doors. That is not a quiet stretch.
    const rides = p.vehicle !== null;
    if (touched || rides) m.bored = 0;
    else if (near > 1) m.bored++;
    // Nothing happens and nobody is there: back to the middle, slowly.
    const crew = s.players.length, usual = USUAL + FRIEND * (crew - 1),
      costs = m.lost / 170 + 0.45 * m.fell + (m.dry > 150 ? 0.3 : 0) + (m.shots > 12 && m.hits < 0.25 * m.shots ? 0.15 : 0),
      // It is too easy long before nothing touches them at all: whatever costs less than it should is made a little harder.
      light = near > 1 && !rides ? Math.min(1, Math.max(0, 2 * (1 - costs / usual))) * (crew > 1 ? CREW : LEAST) : 0,
      goal = costs > usual ? Math.min(1, 1.5 * (costs - usual)) : Math.max(crew > 1 ? CREW : LEAST, Math.min(light, -Math.max(0, m.bored - 600) / 1500));
    // Back from harder twice as fast: it has often been quiet before, and he goes into the next fight with it.
    m.grade += Math.max(-SLOW, Math.min(m.grade < 0 ? 2 * SLOW : SLOW, goal - m.grade));
  });
  aims(g);
}

/** On a raft, a boat or a piece that moves there is nowhere to go, and whoever shoots there has been sent by the mission and is heard first. */
function carried(g: Game, p: PlayerState) {
  const c = g.world.course, now = g.s.time, on = p.deck !== undefined || !c ? -1 : c.under(p.position, now);
  return p.deck !== undefined || (on >= 0 && c!.moving(on, now));
}
/** Alone, or if he struggles: whoever shoots waits until he is in the picture, and then takes as long as always. Outside, nobody looks at him with a bolt on the string. A company that shoots together does so only for whoever struggles. */
function aims(g: Game) {
  const { s } = g, { army: a } = s, v = a.view;
  if (still(g)) return;
  const alone = s.players.length === 1;
  for (let i = 0; i < v.count; i++) {
    const u = v.unit[i];
    if ((u !== U.crossbowman && u !== U.longbowman) || !(a.hp[i] > 0) || a.boss[i] || a.wind[i] || a.delay[i] > UNSEEN) continue;
    const p = s.players[g.crowd.near[i]];
    if (!p || p.health <= 0 || !(alone && !a.band[i] ? grade(g, p) > LEAST / 2 : grade(g, p) > 0.25) || carried(g, p)) continue;
    const x = v.x[i] - p.position[0], z = v.z[i] - p.position[2];
    if (-x * Math.sin(p.yaw) - z * Math.cos(p.yaw) < 0.8 * Math.hypot(x, z)) {
      // Keep his reload independent. Otherwise he winds for as long as nobody looks at him, never gets a turn to call his
      // shot from the flank, and never looks for a better place. A company that shoots together waits together.
      if (!a.band[i]) a.aimAfter[i] = s.time + UNSEEN;
      else a.delay[i] = UNSEEN;
    }
  }
}

/** Rounds he can shoot, whatever the gun. A gun that lies somewhere is no help, and neither are the shells for it. */
export function rounds(g: Game, i: number): { left: number; full: number; slot: number } {
  const p = g.s.players[i], kit = g.s.kit[i];
  let left = 0, full = 0, slot = -1;
  kit.guns.forEach((w, k) => {
    if (!WEAPON_STATS[w].reload.length || (k !== kit.slot && kit.clips[k] < 0)) return;
    left += packed(p.pack, w) + (k === kit.slot ? p.ammo + p.reserve : kit.clips[k] + kit.spare[k]);
    if (WEAPON_STATS[w].magazine > full) [full, slot] = [WEAPON_STATS[w].magazine, k];
  });
  return { left, full, slot };
}
/** Whoever has no gun at all is meant to have none (the ring in mission 4). */
function supply(g: Game, p: PlayerState, i: number, m: Ease, near: number) {
  const { s } = g, { left, full, slot } = rounds(g, i), kit = s.kit[i];
  if (m.box > 0) m.box--;
  if (!full || !near) return void (m.dry = 0);
  // On the way before he is empty, so that it lies there when he comes and does not have to appear.
  if (left <= LOW * full && m.box <= 0 && s.time % 15 === i && p.vehicle === null && !s.weaponsLowered) m.box = onTheWay(g, p, left <= 0.15 * full) ? PAUSE : 15;
  if (left) return void (m.dry = 0);
  if (++m.dry < HAND) return;
  // In the water, in what he drives and with his back to a wall there is nothing to find: a last few in his own pocket.
  const weapon = kit.guns[slot], amount = handful(weapon, g.mission.supplies);
  if (slot === kit.slot) p.reserve += amount;
  else kit.spare[slot] += amount;
  g.events.push({ type: 'supply', player: p.id, reward: 'ammo', amount, weapon });
  m.dry = 0;
}
/** Nobody has this square in the picture. */
function unseen(g: Game, x: number, y: number, z: number) {
  return g.s.players.every((q) => {
    const dx = x - q.position[0], dz = z - q.position[2], d = Math.hypot(dx, dz);
    if (q.health <= 0 || d > 60 || -Math.sin(q.yaw) * dx - Math.cos(q.yaw) * dz < 0.5 * d) return true;
    // The lens stands over one shoulder or the other, a little higher than his eyes.
    return [-0.7, 0.7].every((side) => g.world.covered(q.position[0] + side * Math.cos(q.yaw), q.position[1] + 1.75, q.position[2] - side * Math.sin(q.yaw), x, y + 0.25, z));
  });
}
/** Metres along the floor: no nearer, no further, and how far he is known to look for the goal. */
const NEXT = 5, LAST = 18, LOOK = 90, /** And off his way. */ ROUND = 9;
/** A box on the way he has to go, round the next corner or behind his back, unless rounds lie there already. */
function onTheWay(g: Game, p: PlayerState, last: boolean) {
  const { s, land } = g, goal = s.objective?.target;
  if (!land || !goal || p.swimming || p.deck !== undefined) return false;
  const here = land.near(p.position, 2);
  if (here < 0) return false;
  const aim = land.near(goal, 3), n = land.spread(here, LOOK, aim);
  let to = aim >= 0 && land.cost(aim) >= 0 ? aim : -1;
  // Too far to count: the square that comes nearest to it.
  if (to < 0) for (let k = 0, least = Infinity; k < n; k++) {
    const j = land.reached[k], d = Math.hypot(land.x[j] - goal[0], 2 * (land.y[j] - goal[1]), land.z[j] - goal[2]) + 0.3 * land.cost(j);
    if (d < least) [to, least] = [j, d];
  }
  const way = land.trail(to).slice(0, LAST + 1), has = s.pickups.filter((q) => q.reward === 'ammo' && !q.had?.includes(p.id));
  // What lies within his reach of that way he will have as he goes along it.
  if (has.some((q) => way.some((j) => Math.abs(land.y[j] - q.position[1]) < 1.2 && Math.hypot(land.x[j] - q.position[0], land.z[j] - q.position[2]) < 3.5))) return true;
  for (let k = Math.min(NEXT, way.length - 1); k < way.length; k++) for (const [u, v] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) {
    const at = way[k], j = u || v ? land.at(land.x[at] + u, land.y[at], land.z[at] + v, 0.5) : at;
    if (k < 2 || j < 0 || !unseen(g, land.x[j], land.y[j], land.z[j]) || g.world.covered(land.x[at], land.y[at] + 1, land.z[at], land.x[j], land.y[j] + 0.16, land.z[j])) continue;
    s.pickups.push({ reward: 'ammo', position: [land.x[j], land.y[j], land.z[j]] });
    return true;
  }
  // He holds the place he is at (the dam of mission 7), or sees all of his way: a few steps off, behind something or behind him, once he
  // has next to nothing. What lies there already will do.
  if (!last || has.some((q) => Math.abs(q.position[1] - p.position[1]) < 2 && Math.hypot(q.position[0] - p.position[0], q.position[2] - p.position[2]) < ROUND)) return false;
  // Counted anew: the first time it stopped at the goal.
  for (let k = 0, m = land.spread(here, ROUND); k < m; k++) {
    const j = land.reached[k];
    if (land.cost(j) < 4 || !unseen(g, land.x[j], land.y[j], land.z[j])) continue;
    s.pickups.push({ reward: 'ammo', position: [land.x[j], land.y[j], land.z[j]] });
    return true;
  }
  return false;
}
