import type { Game } from './index.ts';
import type { PlayerState, Vec3 } from '../shared/types.ts';
import { counter } from './state.ts';
import { stare } from './lure.ts';
import { alertOne } from './nerve.ts';
import { fit, glimpse } from '../shared/stride.ts';

// How sure a man is that there is somebody, from 0 to 100. Only men who still do what
// they were told to do, in poses, have anything to find out.
//   LOOK UP    he stops, lifts his head and turns.
//   WALK OVER  he goes and looks where he thinks he saw it.
//   CALL OUT   he shouts, and those around him start to look too.
//   ALARM      he knows. He gets up, and his people with him.
// It falls again when nothing more happens, and he goes back to what he was doing.

export const WITS = { up: 25, over: 55, call: 80, sure: 100 } as const;
const EVERY = 6,
  SIGHT = 30,
  SPECTATOR = 6,
  FLEEING = 7;

/** How much there is to see of him: 0 hidden in the dark, 1 an ordinary man in daylight, more if he runs. */
function plain(g: Game, p: PlayerState) {
  const s = g.s,
    hour = s.hour ?? 12,
    speed = Math.hypot(p.velocity[0], p.velocity[2]),
    night = hour < 6.4 || hour > 19.5 || s.lightsOut > 0;
  return (
    (p.stance === 'crouch' ? 0.45 : p.stance === 'downed' ? 0.6 : 1) *
    (speed > fit(6) ? 1.6 : speed > 1 ? 1.1 : 0.75) *
    (night ? 0.5 : 1) *
    (s.weather === 'fog' ? 0.4 : s.weather === 'mist' || s.weather === 'storm' ? 0.65 : 1)
  );
}

export function witsTick(g: Game) {
  const s = g.s,
    a = s.army,
    b = a.view,
    w = g.world;
  if (s.weaponsLowered || s.duel?.accepted) return;
  const see = s.players.map((p) => (p.health > 0 ? plain(g, p) : 0));
  for (let i = s.time % EVERY; i < b.count; i += EVERY) {
    const pose = b.pose[i];
    if (!a.hp[i] || !pose || a.herd[i] || pose === SPECTATOR || pose === FLEEING || a.boss[i] || a.diver[i] === 2 || b.engine[i]) {
      a.wits[i] = 0;
      continue;
    }
    // Something louder has him already.
    if (a.startle[i] || a.flinch[i]) continue;
    let gain = 0,
      who: PlayerState | undefined;
    for (let k = 0; k < s.players.length; k++) {
      if (!see[k]) continue;
      const p = s.players[k],
        dx = p.position[0] - b.x[i],
        dz = p.position[2] - b.z[i],
        dy = p.position[1] - b.y[i],
        d2 = dx * dx + dz * dz + dy * dy;
      if (d2 > SIGHT * SIGHT) continue;
      const d = Math.sqrt(d2),
        ahead = (-dx * Math.sin(b.yaw[i]) - dz * Math.cos(b.yaw[i])) / Math.max(0.1, d);
      // Behind him there are only footsteps, and a runner's carry.
      const speed = Math.hypot(p.velocity[0], p.velocity[2]),
        steps = p.stance === 'crouch' ? 0 : d < (speed > fit(6) ? 11 : speed > 1 ? 4.5 : 1.2) ? 9 : 0;
      let seen = 0;
      if (ahead > 0.25) {
        const reach = Math.min(SIGHT, g.viewDistance * 0.25) * Math.min(1.15, see[k]) * (ahead > 0.8 ? 1 : 0.75);
        // Certain at arm's length, a guess at the edge.
        // Some were told to watch the roofs. The others hardly ever lift their eyes.
        const high = dy > 2.2 ? (a.skyward[i] ? 1.6 : 0.6) : a.skyward[i] ? 0.7 : 1;
        const limit = reach * Math.min(1.15, high);
        if (d < limit) seen = d < 3.5 ? 60 : 4 + 26 * (1 - d / Math.max(reach, limit)) ** 1.3 * see[k] * high;
      }
      const more = Math.max(seen, steps);
      if (more <= gain || w.covered(b.x[i], b.y[i] + 1.5, b.z[i], p.position[0], p.position[1] + (p.stance === 'crouch' ? 0.9 : 1.3), p.position[2])) continue;
      gain = more;
      who = p;
    }
    const before = a.wits[i];
    if (!who) {
      if (before) a.wits[i] = Math.max(0, before - 2);
      continue;
    }
    // Calm men are told to mind their business, and only look. Whoever was sure and found no room in the fight watches for a while: without that he starts up again every two seconds.
    const now = (a.wits[i] = Math.min(a.calm[i] ? WITS.over - 1 : s.time < a.kept[i] ? WITS.call - 1 : WITS.sure, before + Math.round(gain * glimpse(Math.hypot(who.velocity[0], who.velocity[2]), who.stance === 'crouch')))),
      at: Vec3 = [who.position[0], who.position[1], who.position[2]];
    if (now >= WITS.sure) {
      counter(s, 'wits/alarm');
      alertOne(g, i, at);
    } else if (before < WITS.call && now >= WITS.call) {
      counter(s, 'wits/call');
      call(g, i, at);
    } else if (before < WITS.over && now >= WITS.over) {
      counter(s, 'wits/over');
      stare(g, i, at, true);
    } else if (before < WITS.up && now >= WITS.up) {
      counter(s, 'wits/up');
      stare(g, i, at, false);
    }
  }
}
/** "Who is there?" Everybody near him looks the same way. */
function call(g: Game, i: number, at: Vec3) {
  const a = g.s.army,
    b = a.view;
  stare(g, i, at, false, true);
  for (let j = 0; j < b.count; j++)
    if (j !== i && a.hp[j] > 0 && b.pose[j] && !a.calm[j] && (b.x[j] - b.x[i]) ** 2 + (b.z[j] - b.z[i]) ** 2 < 144 && a.wits[j] < WITS.up) {
      a.wits[j] = WITS.up + 5;
      stare(g, j, at, false);
    }
}
