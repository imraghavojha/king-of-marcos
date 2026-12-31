import type { Game } from './index.ts';
import { anim as A } from './state.ts';

// Men on a fixed way: a patrol, a march, a flight. Whoever moves them puts them on their line anew in every tick, so
// two groups on one way would walk in each other, and pushing them apart would be undone at once. Instead each
// keeps to a lane of his own, up to a step to the side. leaveLanes() takes that off before anything moves them, so
// the movers know nothing of it, and takeLanes() puts it back on. In a tick everybody else sees them where they are.

const FLEEING = 7,
  SPECTATOR = 6,
  WIDEST = 0.95,
  /** Closer than this they are in each other. Ranks may be placed almost as close on purpose, so not more. */
  ROOM = 0.42,
  SEEN = 95,
  /** Metres to the side in one step at most. When his line turned, or a wall came up beside it, he stood a metre further on in the next picture. */
  SIDESTEP = 0.11;
const cells = new Map<number, number>();
let chain = new Int32Array(0),
  // In this tick: something solid beside him.
  walled = new Uint8Array(0),
  still = new Uint8Array(0),
  // Where beside his line he was in the last picture.
  wasX = new Float32Array(0),
  wasZ = new Float32Array(0);

/** Is somebody else moving him along a way? Some missions do that with men who are told to stand. */
function moved(g: Game, i: number) {
  const b = g.s.army.view,
    pose = b.pose[i];
  return pose >= FLEEING || (pose > 0 && pose !== SPECTATOR && (b.anim[i] === A.walk || b.anim[i] === A.run || b.anim[i] === A.flee));
}
export function leaveLanes(g: Game) {
  const a = g.s.army,
    b = a.view;
  if (wasX.length < b.count) {
    wasX = new Float32Array(b.id.length);
    wasZ = new Float32Array(b.id.length);
  }
  for (let i = 0; i < b.count; i++) {
    wasX[i] = a.laneX[i];
    wasZ[i] = a.laneZ[i];
    if (!a.laneX[i] && !a.laneZ[i]) continue;
    // Whoever has got up stays where he is seen.
    if (a.hp[i] > 0 && b.pose[i]) {
      b.x[i] -= a.laneX[i];
      b.z[i] -= a.laneZ[i];
    } else a.lane[i] = a.lag[i] = 0;
    a.laneX[i] = a.laneZ[i] = 0;
  }
}
export function takeLanes(g: Game) {
  const s = g.s,
    a = s.army,
    b = a.view,
    w = g.world;
  if (chain.length < b.count) {
    chain = new Int32Array(b.id.length);
    walled = new Uint8Array(b.id.length);
    still = new Uint8Array(b.id.length);
  }
  cells.clear();
  for (let i = 0; i < b.count; i++) {
    if (!b.pose[i]) {
      if (!a.lane[i] && !a.lag[i]) continue;
      // He got up while he was being moved: from where he was seen, not from the line.
      if (a.hp[i] > 0) put(i);
      a.lane[i] = a.lag[i] = a.laneX[i] = a.laneZ[i] = 0;
      continue;
    }
    if (!(a.hp[i] > 0) || b.engine[i] || a.deck[i] || a.herd[i] || a.climb[i] || b.pose[i] === SPECTATOR) continue;
    // Who stands, and a commander, stays where he is. The others go round him.
    const goes = moved(g, i) && !a.boss[i];
    let near = false;
    for (const p of s.players) if (Math.abs(p.position[0] - b.x[i]) < SEEN && Math.abs(p.position[2] - b.z[i]) < SEEN) near = true;
    if (!near) continue;
    walled[i] = 0;
    if (a.lane[i] || a.lag[i] || wasX[i] || wasZ[i]) put(i);
    still[i] = goes ? 0 : 1;
    const u = Math.floor(b.x[i] / 0.8),
      v = Math.floor(b.z[i] / 0.8);
    let tight = false;
    for (let m = u - 1; m <= u + 1; m++)
      for (let o = v - 1; o <= v + 1; o++)
        for (let j = cells.get(m * 65536 + o) ?? -1, n = 8; j >= 0 && n--; j = chain[j]) {
          if (Math.abs(b.y[i] - b.y[j]) > 1 || (!goes && still[j])) continue;
          const dx = b.x[i] - b.x[j],
            dz = b.z[i] - b.z[j],
            wide = ROOM + (b.flags[i] & 8 && b.flags[j] & 8 ? 0.5 : 0);
          const d = Math.hypot(dx, dz);
          if (d < wide + 0.25) tight = true;
          if (d > wide) continue;
          // To the side his own line lies on, or two who were once pushed past each other would stay on the wrong side for
          // good. On one line: the side his number says.
          const across = (dx - a.laneX[i] + a.laneX[j]) * Math.cos(b.yaw[i]) - (dz - a.laneZ[i] + a.laneZ[j]) * Math.sin(b.yaw[i]),
            push = 0.015 + (wide - d) * 0.12,
            side = Math.abs(across) > 0.04 ? Math.sign(across) : i & 1 ? 1 : -1;
          if (walled[i] || walled[j]) {
            // No room beside. The one behind falls back.
            const ahead = -dx * Math.sin(b.yaw[i]) - dz * Math.cos(b.yaw[i]),
              who = still[j] ? i : still[i] ? j : Math.abs(ahead) > 0.03 ? (ahead > 0 ? j : i) : i;
            a.lag[who] = Math.min(0.8, a.lag[who] + push);
          }
          // Round somebody who stands he has to go the whole way alone, and in good time.
          if (goes) a.lane[i] = Math.max(-WIDEST, Math.min(WIDEST, a.lane[i] + side * push * (still[j] ? 2 : 1)));
          if (!still[j] && still[i]) {
            const other = -dx * Math.cos(b.yaw[j]) + dz * Math.sin(b.yaw[j]);
            a.lane[j] = Math.max(-WIDEST, Math.min(WIDEST, a.lane[j] + (Math.abs(other) > 0.04 ? Math.sign(other) : j & 1 ? 1 : -1) * push * 2));
          } else if (!still[j] && Math.cos(b.yaw[i] - b.yaw[j]) > 0) a.lane[j] = Math.max(-WIDEST, Math.min(WIDEST, a.lane[j] - side * push));
        }
    // Left alone he drifts back to the middle, slowly enough that nobody sees it.
    if (!tight && a.lag[i]) a.lag[i] = Math.max(0, a.lag[i] - 0.003);
    if (!tight && a.lane[i]) a.lane[i] = Math.abs(a.lane[i]) < 0.004 ? 0 : a.lane[i] - Math.sign(a.lane[i]) * 0.003;
    const key = u * 65536 + v;
    chain[i] = cells.get(key) ?? -1;
    cells.set(key, i);
  }
  /** Beside his line, as far as there is ground to stand on, and never further from where he was seen than a step to the side. */
  function put(i: number) {
    const ox = wasX[i] ?? 0,
      oz = wasZ[i] ?? 0;
    for (const share of [1, 0.6, 0.3, 0]) {
      if (share < 1 && a.lane[i]) walled[i] = 1;
      let x = Math.cos(b.yaw[i]) * a.lane[i] * share + Math.sin(b.yaw[i]) * a.lag[i],
        z = -Math.sin(b.yaw[i]) * a.lane[i] * share + Math.cos(b.yaw[i]) * a.lag[i];
      const far = Math.hypot(x - ox, z - oz);
      if (far > SIDESTEP) {
        x = ox + ((x - ox) / far) * SIDESTEP;
        z = oz + ((z - oz) / far) * SIDESTEP;
      }
      if (w.boxes.length || w.ground || w.lot) {
        const y = w.groundHeight(b.x[i] + x, b.z[i] + z, b.y[i] + 0.41);
        if (Math.abs(y - b.y[i]) > 0.45 || w.blocked(b.x[i] + x, Math.max(y, b.y[i]), b.z[i] + z, 0.26, 1.6)) continue;
        b.y[i] = y;
      }
      b.x[i] += a.laneX[i] = x;
      b.z[i] += a.laneZ[i] = z;
      return;
    }
    // A wall on that side. He keeps to his line, and the other one makes room.
    a.lane[i] = a.lag[i] = 0;
    const back = Math.hypot(ox, oz);
    if (back <= SIDESTEP) return;
    b.x[i] += a.laneX[i] = ox * (1 - SIDESTEP / back);
    b.z[i] += a.laneZ[i] = oz * (1 - SIDESTEP / back);
  }
}
