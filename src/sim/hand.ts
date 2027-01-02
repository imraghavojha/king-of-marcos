import type { Game } from './index.ts';

// One hand for one man. The army plans where its men go, and a mission walks some of them itself, by writing their places. Both did it with the same man in the same step:
// he ran away from the players while the mission walked him off the stage (8), and a noise called him back to where the mission had just walked him from (3).
// So whoever a mission has walked in the last step belongs to it in this one: no noise, flight, herd or order of the army moves him. It lets go of him by no longer walking him,
// and the army has him again with the next step. Nobody has to say so, neither when he is taken nor when he is let go.
//
// With somebody who fights there are two kinds. Some a mission walks (the king's guards of 4). Others it only corrects: a dog at the end of its chain (4), a man on a raft (7).
// Those go where they like in between, and may not lose half their steps. So he is held for one step: if the mission moves him all the same, it walks him.
// If not, it has only corrected him, and for half a second nobody holds him. Held are his legs alone. He aims, strikes and defends himself as ever.

/**
 * Metres in one step. More than a metre is a place he is put at, and less than two centimetres is a nudge: in 6 and 7 whoever stands too close to somebody shuffles aside
 * by one or two. At half a centimetre that counted as walking, and the men of 6 who were called out by the horn were held back from their round.
 */
const LEAST = 0.02, MOST = 1,
  /** Ticks for which somebody the mission only corrected is not held again. */
  FREE = 15;
let x = new Float64Array(0), z = new Float64Array(0), id = new Float64Array(0);

/** Runs the mission's own code of a step, and writes down whom it has walked. Nothing of the army may run in it: with the rounds of the squads inside, each squad held itself. */
export function missionsHand(g: Game, run: (g: Game) => void) {
  const { s } = g, a = s.army, v = a.view, n = v.count;
  if (x.length < n) [x, z, id] = [new Float64Array(v.x.length), new Float64Array(v.x.length), new Float64Array(v.x.length)];
  for (let i = 0; i < n; i++) { x[i] = v.x[i]; z[i] = v.z[i]; id[i] = v.id[i]; }
  run(g);
  // A checkpoint may have put another state in its place.
  if (g.s !== s) return;
  for (let i = 0; i < n; i++) {
    const dx = v.x[i] - x[i], dz = v.z[i] - z[i], d = dx * dx + dz * dz;
    if (d > LEAST * LEAST && d < MOST * MOST && v.id[i] === id[i]) a.handAt[i] = s.time;
    else if (!v.pose[i] && inHand(g, i) && s.time >= a.handFree[i]) a.handFree[i] = s.time + FREE;
  }
}
/** Does the mission walk him just now? */
export function inHand(g: Game, i: number): boolean {
  const at = g.s.army.handAt[i];
  return at > 0 && g.s.time - at <= 1;
}
/** Does the mission walk somebody who fights? Then his own legs stand still. */
export const legsHeld = (g: Game, i: number): boolean => inHand(g, i) && g.s.time >= g.s.army.handFree[i];
