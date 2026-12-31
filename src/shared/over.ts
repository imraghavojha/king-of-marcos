// Over an edge with his hands: the vault and the climb of `walk` in movement.ts. A run is carried in and out again, and up and forward are one
// arc: he goes on as fast as the edge lets him while he rises. Nothing is kept from tick to tick but the place he goes to, so the machine of
// the player and the host work out the same way from any tick. Only + - * / and Math.sqrt, like gait.ts.

/** So high he steps without being lifted by a hand. The engine begins to feel his body 0.4 m above his soles (physics/space.ts, SHIN), and this has to lie above that: with 0.39
 * here, nothing told him of an edge of 0.4 m, neither as a step nor as a wall, and he waded through every low wall and bench of that height. */
export const STEP = 0.41;
/** As high as he reaches, and from where it is a climb with both hands and no vault. */
export const REACH = 1.94, CHEST = 1.1;
/** Ticks after which he lets go, whatever holds him up. */
export const VAULT = 40, CLIMB = 54;
const EDGE = {
  /** Metres ahead at which he takes an edge from standing, and seconds of his run on top of that. A runner reaches for it a stride ahead. */
  near: 0.86, ahead: 0.14, far: 1.7,
  /** So far behind the near edge is the place he goes to. */
  past: 0.5,
  /** Metres per second forward over it when he stands, and what is left of the pace he asks for. */
  slow: 2.3, keeps: 0.84,
  /** Metres per second up: the least and the most of a vault, the jump to the edge in a climb, and the pull and push after it. */
  least: 2.1, most: 5.2, spring: 3.5, pull: 1.3,
  /** Below this height of the edge above his feet his arms carry him, before that his legs. */
  arms: 0.95,
  /** Change of speed in one tick, forward, against it and up. */
  give: 1.1, plant: 1.8, push: 2.7,
  /** Down on the other side his hips fall like whoever steps off an edge: G in bodies.ts. His feet, drawn up for the edge, come down under them by
   *  so many metres more in the same time, but he never falls a shorter way than `lowest`. */
  sinks: 9.81, legs: 0.41, lowest: 0.36,
  /** Over the top of a wall, once nothing holds him up any more. */
  through: 3,
  /** Who holds no key stays on top: he brakes with so many m/s2 to the place, and behind something too narrow to stand on he goes on no faster than this. */
  brakes: 7, drops: 1,
  /** And he stops so many metres before the place if it is broad: his feet stand close behind the edge, and he may not lean out over them. */
  short: 0.2,
};
interface Rails { railTop?(x: number, y: number, z: number, height: number): number }
interface Ways {
  /** Highest thing under this place that is not above `limit`. */
  top(x: number, z: number, limit: number): number;
  blocked(x: number, y: number, z: number): boolean;
}
/** City rails can carry the hands but never support a standing player.
 * Undefined leaves ordinary edges and jumps alone. A negative result
 * consumes the jump too, so a short bridge parapet still guards a drop. */
function railEdge(g: Rails, w: Ways, x: number, y: number, z: number,
  sin: number, cos: number, run: number, to: { x: number; y: number; z: number }) {
  if (!g.railTop) return;
  const far = Math.min(EDGE.far, EDGE.near + Math.max(0, run) * EDGE.ahead);
  let top = -Infinity, end = 0;
  // Some posts are under 8 cm across. Follow all bars of the same
  // section, including the broader concrete foot under the handrail.
  for (let i = 1; i * .04 <= far + (end ? .8 : 0); i++) {
    const d = i * .04, X = x - sin*d, Z = z - cos*d;
    if (end && d > end + .12) break;
    const h = g.railTop(X,y,Z,1.75);
    if (h > y+STEP && !end) {
      for (let f = .08; f < d; f += .08) if (w.top(x-sin*f,z-cos*f,y+REACH) > y+STEP) return;
    }
    if (h > y+STEP) { top = Math.max(top,h); end = d; }
  }
  if (!end) return;
  if (top > y+REACH || end > far+.72 || w.blocked(x,top,z)) return -1;
  const past = end + .45;
  for (let d = .08; d < past; d += .08)
    if (w.blocked(x-sin*d,top,z-cos*d)) return -1;
  // Check the run-out as well as the first clear place behind the bar.
  for (let d = past; d <= past + Math.max(.8,run*.4); d += .2) {
    const X = x-sin*d, Z = z-cos*d, h = w.top(X,Z,top+.05);
    if (h < y-.6 || h > y+STEP || w.blocked(X,h,Z)) return -1;
  }
  to.x = x-sin*past; to.z = z-cos*past; to.y = top;
  return top-y;
}
/** Is there an edge he can take? `run` is how fast he goes that way. Fills `to` with the place on top and says how high it is above his feet, 0 for none, negative for an unsafe crossing.
 *  `stays`: he holds no key, so he wants up there and not over it, if there is room to stand. */
export function edge(w: Ways, x: number, y: number, z: number, sin: number, cos: number, run: number, to: { x: number; y: number; z: number }, stays = false, rails?: Rails): number {
  if (rails) {
    const high = railEdge(rails,w,x,y,z,sin,cos,run,to);
    if (high !== undefined) return high;
  }
  const limit = y + REACH, far = Math.min(EDGE.far, EDGE.near + Math.max(0, run) * EDGE.ahead);
  // What rises step by step is a stair or a slope and no edge: his feet take it. `floor` is as high as they have come on the way there.
  let floor = y, at = 0, top = w.top(x - sin * EDGE.near, z - cos * EDGE.near, limit);
  const rises = (h: number) => {
    if (h > y + STEP && h > floor + STEP) return true;
    floor = Math.max(y, h);
    return false;
  }, end = top;
  for (const d of [0.12, 0.21]) rises(w.top(x - sin * d, z - cos * d, limit));
  // Probe the span before it too, so a narrow rail can be vaulted.
  for (let d = 0.3; d < EDGE.near; d += 0.09) {
    const h = w.top(x - sin * d, z - cos * d, limit);
    if (!at && rises(h)) at = d;
    top = Math.max(top, h);
  }
  if (!at && rises(end)) at = EDGE.near;
  // At a run he sees it earlier, if the ground goes on until there.
  if (!at)
    for (let d = EDGE.near; d < far; d += 0.09) {
      const h = w.top(x - sin * d, z - cos * d, limit);
      if (h < y - STEP) break;
      if (!rises(h)) continue;
      at = d;
      top = h;
      break;
    }
  if (!at || w.blocked(x, top, z)) return 0;
  // The way there at the height of the edge. A railing of the city stops him and has no top: he pulled himself up behind it and fell down again.
  const clear = (X: number, Y: number, Z: number) => {
    for (let k = 1; k < 6; k++) if (w.blocked(x + ((X - x) * k) / 6, Y, z + ((Z - z) * k) / 6)) return false;
    return true;
  };
  if (stays) {
    const near = Math.max(EDGE.near, at), floor = (d: number) => w.top(x - sin * d, z - cos * d, top + 0.05);
    // Something broad first. On a garden wall he stands only where his reach ends on it, else it is behind him.
    for (const [d, room] of [[near, 0.12], [at + EDGE.past, 0.12], [at + 0.3, 0.12], [at + 0.2, 0.12], [near, 0]]) {
      const high = floor(d), X = x - sin * d, Z = z - cos * d;
      if (high < top - 0.35 || high <= y + STEP || w.blocked(X, high, Z) || !clear(X, top, Z) || Math.min(floor(d - room), floor(d + room)) < high - STEP) continue;
      to.x = X;
      to.y = high;
      to.z = Z;
      return top - y;
    }
  }
  for (const d of [at + EDGE.past, Math.max(EDGE.near, at)])
    if (!w.blocked(x - sin * d, top, z - cos * d) && clear(x - sin * d, top, z - cos * d)) {
      to.x = x - sin * d;
      to.y = top;
      to.z = z - cos * d;
      return top - y;
    }
  return 0;
}
/**
 * One tick over the edge. `pos` and `v` are changed. `ask` is the pace he wants in the direction he goes, less than 0 when he pulls back.
 * `keys`: he holds a key to go somewhere. Without one he comes to rest on the place, if it has a floor.
 * Says 'on' while he is on his way, 'up' when he stands on it or behind it, and 'off' when he lets go or something is in his way.
 */
export function over(w: Ways, m: { action: string; x: number; y: number; z: number }, pos: number[], v: number[], ask: number, dt: number, keys = true): 'on' | 'up' | 'off' {
  const [x, y, z] = pos, climbs = m.action === 'climb';
  let ax = m.x - x, az = m.z - z;
  const left = Math.sqrt(ax * ax + az * az), rise = m.y - y, now = Math.sqrt(v[0] * v[0] + v[2] * v[2]);
  const rests = !keys && w.top(m.x, m.z, m.y + 0.1) > m.y - 0.1;
  // Past it: down on the other side, the way he goes.
  const past = !rests && (left < 0.02 || (now > 0.5 && ax * v[0] + az * v[2] <= 0));
  if (past) {
    if (now < 0.1) return 'up';
    // He only wanted up, and there is no room: down close behind it, as soon as nothing is under him any more.
    if (!keys && now > EDGE.drops && !w.blocked(x, w.top(x, z, y + STEP), z)) {
      const k = Math.max(EDGE.drops, now - EDGE.give) / now;
      v[0] *= k;
      v[2] *= k;
    }
    const X = x + v[0] * dt, Z = z + v[2] * dt, floor = w.top(X, Z, y + STEP), drop = Math.max(m.y, y) - floor, up = v[1] - (EDGE.sinks * dt * drop) / Math.max(EDGE.lowest, drop - EDGE.legs, drop * 0.45);
    if (floor < y - 1.5 || w.blocked(X, Math.max(floor, y + up * dt), Z)) return 'off';
    v[1] = up;
    pos[0] = X;
    pos[1] = Math.max(floor, y + up * dt);
    pos[2] = Z;
    // The far side is as high as the edge itself: he stands on it. The last of his pull used to carry him half a metre up from there, floating on as long as the key was held.
    if (pos[1] > floor && (floor < m.y - 0.06 || pos[1] > floor + 0.08)) return 'on';
    pos[1] = floor;
    v[1] = 0;
    return 'up';
  }
  ax /= Math.max(left, 1e-6);
  az /= Math.max(left, 1e-6);
  const flat = (d: number) => Math.abs(w.top(m.x - ax * d, m.z - az * d, m.y + 0.1) - m.y) < 0.03;
  const stop = rests && left > 0.02 && flat(EDGE.short) && flat(EDGE.short + 0.12) ? Math.max(0, left - EDGE.short) : left;
  if (ask < 0 && rise > EDGE.arms * 0.6) return 'off';
  const along = Math.max(0, v[0] * ax + v[2] * az), want = Math.max(EDGE.slow, Math.min(climbs ? 2.6 : 9, ask * EDGE.keeps));
  /** Metres to go up before the edge lets him over it, and metres forward until it stops him. */
  const need = Math.max(0, rise - STEP + 0.03);
  let room = left;
  if (need) for (let d = 0.08; d < left; d += 0.08) if (w.blocked(x + ax * d, y, z + az * d)) { room = d - 0.08; break; }
  let up: number;
  if (climbs) up = rise > EDGE.arms ? EDGE.spring : EDGE.pull;
  else up = Math.max(EDGE.least, Math.min(EDGE.most, (need * Math.max(along, want)) / Math.max(0.05, room - along * dt)));
  // Cover only what remains of the arc. The speed at the start of
  // the tick is higher than the mean by half a tick of deceleration.
  // Using it for the whole step used to clip the last rise short.
  const half = 11 * dt * 0.5;
  up = Math.min(up, rise > 0 ? Math.sqrt(2 * 11 * rise + half * half) - half : 0, v[1] + EDGE.push);
  up = Math.max(up, Math.min(rise / dt, 0.5));
  let on = Math.min(climbs && !need ? Math.max(want, EDGE.through) : want, along + EDGE.give);
  // In a climb he goes up to the wall and stops there with his hands, in a vault he never stops.
  if (need) on = Math.min(on, climbs ? Math.max(2, along - 0.4, room * 9) : room / (need / Math.max(up, 1) + dt));
  // A run ends in a planted step and not in one tick, except where the wall is.
  on = Math.max(on, along - EDGE.plant);
  if (need) on = Math.min(on, room / dt);
  if (rests) on = Math.min(on, Math.sqrt(2 * EDGE.brakes * stop), stop / dt);
  // With no command to run on, brake while the arms can still hold
  // the edge. Once the feet clear a high wall he keeps his speed.
  else if (climbs && !keys && !need) on = Math.min(on, Math.sqrt(EDGE.drops ** 2 + 2 * EDGE.brakes * left));
  const ny = y + Math.min(rise, up * dt);
  let step = on * dt;
  if (w.blocked(x + ax * step, ny, z + az * step)) {
    step = 0;
    if (w.blocked(x, ny, z) || (rise < 0.02 && need === 0)) return 'off';
  }
  // A bank of earth stops nobody as a wall does: he used to climb up inside it and stood on top all at once, 1.7 m higher. He goes in as his feet come up to it.
  const bank = (d: number) => w.top(x + ax * d, z + az * d, ny + STEP) > ny + STEP;
  if (climbs && step > 0 && bank(step) && !bank(0)) {
    let least = 0;
    for (let k = 0; k < 4; k++) { const half = (least + step) / 2; if (bank(half)) step = half; else least = half; }
    step = least;
  }
  v[0] = (ax * step) / dt;
  v[1] = (ny - y) / dt;
  v[2] = (az * step) / dt;
  pos[0] = x + ax * step;
  pos[1] = ny;
  pos[2] = z + az * step;
  // On something broad he is up as soon as it is under him; over a rail he goes on.
  if (m.y - ny > 0.02 || (rests ? stop - step > 0.03 : left - step > 0.3) || w.top(m.x, m.z, ny + 0.1) < ny - 0.1) return 'on';
  pos[1] = m.y;
  v[1] = 0;
  if (rests) v[0] = v[2] = 0;
  return 'up';
}
