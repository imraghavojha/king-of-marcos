import type { Game } from './index.ts';
import type { PlayerState } from '../shared/types.ts';
import { anim as A, counter, unit as U } from './state.ts';

// Men with the order to watch roofs and windows (`army.skyward`), so that a player who likes it up there sees
// that they have learnt. They shade their eyes and look along the roofs. Who sees somebody up there points at
// him, and those around him turn and look up as well. Only for men who stand and have nothing better to do:
// this decides how it looks, never whether they fight.

const HIGH = 2.2,
  FAR = 45,
  /** How long an arm stays up, and how long the troop is quiet afterwards. */
  ARM = 84,
  REST = 210;

/** The closest player on something high whom he can see. */
function above(g: Game, i: number): PlayerState | null {
  const b = g.s.army.view;
  let best: PlayerState | null = null,
    near = FAR;
  for (const p of g.s.players) {
    if (p.health <= 0 || p.position[1] - b.y[i] < HIGH) continue;
    const d = Math.hypot(p.position[0] - b.x[i], p.position[2] - b.z[i]);
    if (d >= near || g.world.covered(b.x[i], b.y[i] + 1.6, b.z[i], p.position[0], p.position[1] + 1.4, p.position[2])) continue;
    near = d;
    best = p;
  }
  return best;
}
const turn = (from: number, to: number, share: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * share;

/** After everybody has moved. */
export function lookoutTick(g: Game) {
  const s = g.s,
    a = s.army,
    b = a.view;
  if (s.weaponsLowered || s.duel?.accepted) return;
  for (let i = 0; i < b.count; i++) {
    if (!a.skyward[i] && !a.pointing[i]) continue;
    const pose = b.pose[i],
      was = b.anim[i];
    const able =
      a.hp[i] > 0 && (!pose || pose === 3) && !b.engine[i] && !a.boss[i] && !(b.flags[i] & 8) && b.unit[i] !== U.dog && !a.herd[i] &&
      !a.wind[i] && !a.special[i] && !a.stun[i] && !a.flinch[i] && !a.startle[i] && !a.press[i] && !a.climb[i] && !a.thrown[i] && !a.dazed[i] && !a.panic[i] && a.deaf[i] <= s.time &&
      (was === A.idle || was === A.brace || was === A.shieldWall || was === A.spot || was === A.point || (was === A.cheer && !a.hold[i]));
    if (!able) {
      a.pointing[i] = 0;
      continue;
    }
    // Points, or looks where somebody points.
    if (a.pointing[i]) {
      a.pointing[i]--;
      const p = above(g, i) ?? s.players.find((q) => q.health > 0 && q.position[1] - b.y[i] > 1);
      if (p) b.yaw[i] = turn(b.yaw[i], Math.atan2(b.x[i] - p.position[0], b.z[i] - p.position[2]), 0.22);
      b.anim[i] = a.signals[i] ? A.point : A.spot;
      if (!a.pointing[i]) {
        a.signals[i] = 0;
        b.anim[i] = A.brace;
      }
      continue;
    }
    if ((s.time + i) % 8 === 0 && s.time >= a.quiet[i]) {
      const p = above(g, i);
      if (p) {
        a.pointing[i] = ARM;
        a.signals[i] = 1;
        counter(s, 'lookout/points');
        g.events.push({ type: 'mission', id: g.mission.id, phase: 'lookout/points', at: [b.x[i], b.y[i], b.z[i]] });
        // One arm is enough for a troop. The others follow it with their eyes, one after another.
        for (let j = 0; j < b.count; j++) {
          if (j === i || !(a.hp[j] > 0) || (b.x[j] - b.x[i]) ** 2 + (b.z[j] - b.z[i]) ** 2 > 144) continue;
          a.quiet[j] = s.time + ARM + REST;
          if (!a.pointing[j] && (b.look[j] + i) % 3) a.pointing[j] = 40 + (b.look[j] % 40);
        }
        a.quiet[i] = s.time + ARM + REST;
        continue;
      }
    }
    // Half of the time, each in his own turn, along the roofs from left to right.
    const beat = (s.time + b.look[i] * 7) % 260;
    if (beat < 150) {
      b.anim[i] = A.spot;
      if (pose) b.yaw[i] += Math.sin((beat / 150) * Math.PI * 2) * 0.012;
    } else if (was === A.spot) b.anim[i] = A.brace;
  }
}
