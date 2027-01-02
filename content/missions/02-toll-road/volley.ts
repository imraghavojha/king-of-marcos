import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { launch } from '../../../src/sim/combat.ts';
import { overEdge, past } from '../../../src/sim/stray.ts';
import { eyeHeight } from '../../../src/shared/movement.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { lines } from './lines.ts';

// A shield wall is a door. It opens for one volley and closes again. Every second file steps aside, lanes a metre wide stand open for
// a second and a half, bolts come out of them, and whoever shoots into a lane hits men who hold no shield. A truck that arrives
// while it stands open goes through men with nothing in front of them.
//
// Nothing here remembers anything but the tick at which a wall last opened. Everything else follows from it.
type C = MissionContext;
interface Volley {
  id: string;
  /** The men with the shields, every one of them, in files of two that part. */
  shields: readonly string[];
  /** Behind them. */
  bows: string;
  /** Along the wall: which way a man steps aside. */
  along: readonly [number, number];
  /** Which way they look. Nobody opens for somebody behind them. */
  front: readonly [number, number];
  /** Metres at which it is worth opening. */
  near: number;
  far: number;
  /** Seconds between two volleys. */
  every: number;
  /** His hands are full and there is nobody else: every bolt goes into the wood a good metre beside him. */
  beside?: boolean;
}
/** Ticks: apart, the arm goes down, bolts, together again. */
const PART = 12, WARN = 6, LOOSE = 32, CLOSE = 46, SHUT = 56, ASIDE = 0.36, BACK = 0.5;
const SPEED = 46, GRAVITY = 9.81, DAMAGE = 11, GUARD = 3;
/** How far apart it stands, 0 to 1, that many ticks after it began to open. */
export const apart = (t: number) => (t < 0 || t >= SHUT ? 0 : t < PART ? t / PART : t < CLOSE ? 1 : (SHUT - t) / (SHUT - CLOSE));
export const opened = (c: C, id: string) => apart(Math.round(since(c, 'open/' + id) * 30));

/** Where the bolt has to go so that it is there when he is, if he does nothing about it. `off` metres beside him. */
function shoot(c: C, from: Vec3, k: number, id: number, off: number, along?: readonly [number, number]) {
  const g = host(c), p = c.players[k], v = p.velocity, up = p.vehicle === null ? eyeHeight(p) * 0.72 : 0.9;
  let flight = 0;
  const to: Vec3 = [0, 0, 0];
  for (let n = 0; n < 3; n++) {
    // Nobody aims at where a car will be. They aim at the car, and a little ahead.
    const lead = p.vehicle === null ? 0.35 : 0.8;
    to[0] = p.position[0] + v[0] * flight * lead + off * (along?.[0] ?? 1); to[1] = p.position[1] + up; to[2] = p.position[2] + v[2] * flight * lead + off * (along?.[1] ?? 0.4);
    flight = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) / SPEED;
  }
  if (flight > 0.02) launch(g, 'bolt', from, [(to[0] - from[0]) / flight, (to[1] - from[1]) / flight + (GRAVITY * flight) / 2, (to[2] - from[2]) / flight], true, DAMAGE, GRAVITY, undefined, 0, 120, id);
}

export function volley(c: C, w: Volley) {
  const g = host(c), a = g.s.army, v = a.view, { counters } = c, key = 'open/' + w.id;
  const bows = a.groups.indexOf(w.bows), shields = w.shields.map((name) => a.groups.indexOf(name)).filter((i) => i >= 0);
  if (bows < 0) return;
  const t = counters[key] === undefined ? Infinity : c.tick - counters[key];
  if (t <= SHUT) {
    // Everybody moves by as much as the lane has grown since the last tick. Whoever has left the wall meanwhile stays out of it.
    // Every second one goes, and behind his neighbour's shoulder: straight aside he would only push him out of the wall.
    const step = apart(t) - apart(t - 1);
    if (step) for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && v.id[i] % 2 && v.pose[i] === GUARD && shields.includes(a.group[i])) {
      v.x[i] += (w.along[0] * ASIDE - w.front[0] * BACK) * step;
      v.z[i] += (w.along[1] * ASIDE - w.front[1] * BACK) * step;
    }
    if (t !== WARN && t !== LOOSE) return;
    let n = 0;
    for (let i = 0; i < v.count; i++) {
      if (!(a.hp[i] > 0) || a.group[i] !== bows || a.panic[i] || a.stun[i]) continue;
      const from: Vec3 = [v.x[i], v.y[i] + 1.4, v.z[i]];
      let k = -1, best = w.far + 12;
      c.players.forEach((p, j) => { const d = Math.hypot(p.position[0] - from[0], p.position[2] - from[2]); if (p.health > 0 && d < best && !g.world.covered(from[0], from[1] + 0.4, from[2], p.position[0], p.position[1] + 1.3, p.position[2])) { best = d; k = j; } });
      if (k < 0) continue;
      if (t === WARN) g.events.push({ type: 'rangedWarning', soldier: v.id[i], player: c.players[k].id, unit: 'crossbowman', position: from, ticks: LOOSE - WARN });
      // One in three is meant for him. The rest make the noise.
      else if (w.beside) shoot(c, from, k, v.id[i], (n % 2 ? -1 : 1) * (1.1 + (v.id[i] % 3) * 0.35), w.along);
      // With friends as well: past whoever hangs there, and past the one beside him.
      else if (overEdge(c.players[k])) shoot(c, from, k, v.id[i], 1, past(g, c.players[k], from[0], from[2], v.id[i]));
      else shoot(c, from, k, v.id[i], n % 3 === 0 ? 0 : ((v.id[i] * 7) % 5 - 2) * 0.55 + 0.4);
      n++;
    }
    return;
  }
  if (t < w.every * 30) return;
  // It opens for somebody who can be hit, and only while there is anybody to shoot and anybody to hide behind.
  let men = 0, x = 0, y = 0, z = 0, held = 0;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0) {
    if (a.group[i] === bows && !a.panic[i]) { men++; x += v.x[i]; y += v.y[i]; z += v.z[i]; }
    else if (v.pose[i] === GUARD && shields.includes(a.group[i])) held++;
  }
  if (men < 2 || (w.shields.length && held < 6)) return;
  const seen = c.players.some((p) => { const d = Math.hypot(p.position[0] - x / men, p.position[2] - z / men); return p.health > 0 && d > w.near && d < w.far && Math.abs(p.position[1] - y / men) < 8 && ((p.position[0] - x / men) * w.front[0] + (p.position[2] - z / men) * w.front[1]) / d > 0.4; });
  if (!seen) return;
  counters[key] = c.tick;
  c.act({ signal: `volley/${w.id}` });
  if (mark(c, 'said/volley')) c.act(lines.volley);
}
