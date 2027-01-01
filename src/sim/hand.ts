import type { Game } from './index.ts';

// One hand for one man. The army plans where its men go, and a mission walks some of them itself, by writing their places. Both did it with the same man in the same step:
// he ran away from the players while the mission walked him off the stage (8), and a noise called him back to where the mission had just walked him from (3).
// So whoever a mission has walked in the last step belongs to it in this one: no noise, flight, herd or order of the army moves him. It lets go of him by no longer walking him,
// and the army has him again with the next step. Nobody has to say so, neither when he is taken nor when he is let go.

/** Metres in one step. Less is a nudge, and more than a metre is a place he is put at. */
const LEAST = 0.005, MOST = 1;
let x = new Float64Array(0), z = new Float64Array(0), id = new Float64Array(0);

/** Runs the mission's part of a step, and writes down whom it has walked. */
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
  }
}
/** Does the mission walk him just now? */
export function inHand(g: Game, i: number): boolean {
  const at = g.s.army.handAt[i];
  return at > 0 && g.s.time - at <= 1;
}
