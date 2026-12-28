import { WEAPON_STATS } from '../shared/weapons.ts';
import { packed } from '../shared/pockets.ts';
import { handful } from '../shared/supplies.ts';
import type { PlayerState, Vec3 } from '../shared/types.ts';
import type { Game } from './index.ts';
import { secondOf } from './second.ts';
import { unit as U } from './state.ts';

// The fight measures itself. Whoever struggles gets it a little easier, whoever nothing touches a little harder, each player for himself, over
// half a minute, so that nobody notices. It bends what is there (pressure.ts, difficulty.ts, director.ts) and decides nothing by itself:
// - men after the players at once (limitOf), the time between two blows or two shots at him, and how long a warning lasts;
// - marksmen: whoever plays alone or struggles is only shot at by somebody he has in the picture;
// - rounds: nobody stands among them with empty guns for more than a few seconds.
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
  /** Ticks until the next box may lie there. */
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
/** Ticks without a round until a box lies beside him, until two magazines go from hand to hand, and between two boxes. */
const BOX = 210, HAND = 300, PAUSE = 360;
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
    if (m.box > 0) m.box--;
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
      costs = m.lost / 170 + 0.45 * m.fell + (m.dry > BOX ? 0.3 : 0) + (m.shots > 12 && m.hits < 0.25 * m.shots ? 0.15 : 0),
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
  const alone = s.players.length === 1, called = alone && secondOf(g);
  for (let i = 0; i < v.count; i++) {
    const u = v.unit[i];
    if ((u !== U.crossbowman && u !== U.longbowman) || !(a.hp[i] > 0) || a.boss[i] || a.wind[i] || a.delay[i] > UNSEEN) continue;
    const p = s.players[g.crowd.near[i]];
    if (!p || p.health <= 0 || !(alone && !a.band[i] ? grade(g, p) > LEAST / 2 : grade(g, p) > 0.25) || carried(g, p)) continue;
    const x = v.x[i] - p.position[0], z = v.z[i] - p.position[2];
    if (-x * Math.sin(p.yaw) - z * Math.cos(p.yaw) < 0.8 * Math.hypot(x, z)) {
      // Keep his reload independent. Otherwise an archer on the flank never
      // gets a turn to call his shot, even after the bow is ready.
      if (called && !a.band[i]) a.aimAfter[i] = s.time + UNSEEN;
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
  const { s, land, world } = g, { left, full, slot } = rounds(g, i), kit = s.kit[i];
  if (!full || left || !near) return void (m.dry = 0);
  m.dry++;
  if (m.dry >= HAND) {
    // In the water and in what he drives there is nowhere to put a box, and a friend may have been quicker. Whoever does well gets one magazine.
    const weapon = kit.guns[slot], amount = handful(weapon, g.mission.supplies) ?? (grade(g, p) < 0 ? 1 : 2) * WEAPON_STATS[weapon].magazine;
    if (slot === kit.slot) p.reserve += amount;
    else kit.spare[slot] += amount;
    g.events.push({ type: 'supply', player: p.id, reward: 'ammo', amount, weapon });
    m.dry = 0;
    return;
  }
  if (m.dry < BOX || m.box > 0 || !land || p.vehicle !== null || grade(g, p) < LEAST / 2 || s.pickups.some((q) => q.reward === 'ammo' && Math.hypot(q.position[0] - p.position[0], q.position[2] - p.position[2]) < 7)) return;
  const goal = s.objective?.target ?? p.position, way = Math.atan2(goal[0] - p.position[0], goal[2] - p.position[2]);
  let best = -1, most = -Infinity;
  for (let k = 0; k < 12; k++) {
    const turn = way + (k * Math.PI) / 6, x = p.position[0] + Math.sin(turn) * 2.6, z = p.position[2] + Math.cos(turn) * 2.6, cell = land.near([x, p.position[1], z] as Vec3, 1);
    if (cell < 0 || Math.abs(land.y[cell] - p.position[1]) > 0.8 || world.covered(p.position[0], p.position[1] + 1, p.position[2], land.x[cell], land.y[cell] + 0.5, land.z[cell])) continue;
    // Not where anybody looks: a box does not come out of nothing before his eyes.
    const seen = s.players.some((q) => q.health > 0 && -Math.sin(q.yaw) * (x - q.position[0]) - Math.cos(q.yaw) * (z - q.position[2]) > 0.55 * Math.hypot(x - q.position[0], z - q.position[2])),
      value = Math.cos(turn - way) - (seen ? 4 : 0);
    if (value > most) [best, most] = [cell, value];
  }
  if (best < 0) return;
  m.box = PAUSE;
  s.pickups.push({ reward: 'ammo', position: [land.x[best], land.y[best], land.z[best]] });
}
