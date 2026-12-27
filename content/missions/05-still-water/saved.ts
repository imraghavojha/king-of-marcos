import { toLocal, toWorld, type Block, type Piece, type Pose } from '../../../src/shared/course.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import type { MissionContext } from '../../../src/sim/mission.ts';
import { hidden } from '../../../src/sim/director.ts';
import { doing, gesture, type Gesture } from '../../../src/sim/gesture.ts';
import { ANIMS } from '../../../src/shared/constants.ts';
import { eachSoldier, host, mark, since } from '../06-home-court/host.ts';
import { HALF, LAKE, MID, STAND } from './places.ts';

// Three of the choir come out through the same hole as the crew. They swim under it beside them, climb out one after the other, and lie, kneel and stare on
// the roof until it goes. From under the boards the others knock. NOTES.md has the seconds. All places are in the metres of the piece `room`.
type C = MissionContext;
const ROOF = 3.44, X = STAND.x - MID, EAST = X + 1.6, SOUTH = STAND.z - 1.66;
/** One after another: where he swims and waits, the lip he comes over, where he ends, and what he does there. `at`: seconds after the frame has given. */
const MEN: { at: number; waits: Vec3; lip: Vec3; ends: Vec3; hands: Gesture; looks: Vec3 }[] = [
  { at: 0.7, waits: [X + 1.1, 0, 0], lip: [EAST, ROOF, 0.2], ends: [EAST + 3.6, ROOF, -2.3], hands: 'dazed', looks: [13, 0, -1] },
  { at: 2, waits: [X + 1.2, 0, 2.7], lip: [EAST, ROOF, 2.5], ends: [EAST + 2, ROOF, 3.9], hands: 'hurt', looks: [X, 0, 1] },
  // He stays at the hole and holds his arm down into it.
  { at: 3.6, waits: [X - 0.9, 0, -0.1], lip: [X + 0.7, ROOF, SOUTH], ends: [X + 0.7, ROOF, SOUTH - 0.55], hands: 'tend', looks: [X, 0, 1.2] },
];
/** Where each of them comes ashore afterwards, x and z in the world. The bank is flat there; straight behind the hall the landing stage is too high for a swimmer. */
const BANK = [[881, -532.5], [883.2, -528.6], [884.8, -531.4]] as const;
/** The pose of somebody who only watches: he follows no sound, or the first step of the crew on the roof would get everybody up. */
const SITS = 6, /** How dread.ts leaves them. */ GUARD = 3;
const CLIMBS = 1.3, PACE = 1.25 / 30, SWIMS = 1.1 / 30, A = (name: (typeof ANIMS)[number]) => ANIMS.indexOf(name);
const slot = (c: C, n: number) => { const id = c.counters['saved/' + n], a = host(c).s.army, i = id === undefined ? -1 : a.view.id.indexOf(id); return i >= 0 && i < a.view.count && a.hp[i] > 0 ? i : -1; };
/** Is this one of the three? Then the rest of the room leaves him alone. */
export const isSaved = (c: C, id: number) => MEN.some((_, n) => c.counters['saved/' + n] === id);

/** What he does with his hands, on ground that moves. gesture.ts takes a man who is carried along for one who has been disturbed, so it is told where he is now. */
function does(g: ReturnType<typeof host>, i: number, what: Gesture) {
  // Something has got him up. He goes back to it.
  if (doing(g, i)?.stage === 'up') gesture(g, i, null);
  gesture(g, i, what);
  const v = g.s.army.view, d = (g.s as unknown as { gestures?: { list: { id: number; x: number; z: number }[] } }).gestures?.list.find((o) => o.id === v.id[i]);
  if (d) { d.x = v.x[i]; d.z = v.z[i]; }
}
/** Every tick once the room floats. `t`: seconds since it broke, `gives`: when the frame of the roof light does, `leaves`: seconds since it began to sink, or -1. */
export function saved(c: C, pose: Pose, t: number, gives: number, leaves: number) {
  const g = host(c), a = g.s.army, v = a.view, rows = a.groups.indexOf('choir');
  if (rows <= 0) return;
  if (mark(c, 'saved/chosen')) {
    // Whoever is next to the hole already, so that nobody is seen to cross the room.
    const near: [number, number][] = [];
    eachSoldier(c, (i, x, y, z) => { if (a.group[i] !== rows) return; const p = toLocal(pose, [x, y, z]); if (Math.abs(p[0]) < HALF && Math.abs(p[2]) < 6) near.push([Math.hypot(p[0] - X, p[2] - STAND.z), v.id[i]]); });
    near.sort((p, q) => p[0] - q[0] || p[1] - q[1]).slice(0, MEN.length).forEach(([, id], n) => { c.counters['saved/' + n] = id; });
  }
  MEN.forEach((m, n) => {
    const i = slot(c, n);
    if (i < 0) return;
    const at = toLocal(pose, [v.x[i], v.y[i], v.z[i]]), u = t - gives - m.at;
    // placed: on the building that carries him: four centimetres a step, or up over its edge in 1.3 seconds.
    const put = (p: Vec3, up = true) => { const w = toWorld(pose, p); v.x[i] = w[0]; v.z[i] = w[2]; if (up) { v.y[i] = w[1]; a.vy[i] = 0; } };
    const turn = (to: Vec3) => { const w = toWorld(pose, to), yaw = Math.atan2(v.x[i] - w[0], v.z[i] - w[2]), left = Math.atan2(Math.sin(yaw - v.yaw[i]), Math.cos(yaw - v.yaw[i])); v.yaw[i] += Math.max(-0.14, Math.min(0.14, left)); };
    /** So far towards a place in this tick. True: he is there. */
    const step = (to: Vec3, most: number, up = true) => { const x = to[0] - at[0], z = to[2] - at[2], far = Math.hypot(x, z), k = Math.min(1, most / Math.max(far, 1e-6)); if (far > 0.04) put([at[0] + x * k, up ? to[1] : at[1], at[2] + z * k], up); return far <= 0.04 + most; };
    // As long as he stands on the floor he does what the others do (src/sim/dread.ts). From the first deep water on he is led by hand.
    const fright = (g.s as unknown as { dreading?: { souls: { id: number }[] } }).dreading, led = fright?.souls.findIndex((o) => o.id === v.id[i]) ?? -1;
    if (led >= 0) { if (u < 0 && !v.water[i]) return; fright!.souls.splice(led, 1); }
    a.panic[i] = a.wind[i] = 0;
    a.passive[i] = 1;
    // The room is gone. Gone for good is he only where nobody can see it.
    if (leaves > 22 && (c.players.every((p) => Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) > 60) || hidden(g, v.x[i], v.y[i], v.z[i]))) { c.retire(v.id[i]); return; }
    if (leaves > 13 && !v.water[i] && v.y[i] > LAKE - 0.15 && Math.hypot(BANK[n][0] - v.x[i], BANK[n][1] - v.z[i]) < 0.4) {
      // On the bank he has no more strength. He stays where he has come out of the water, and looks at it.
      v.pose[i] = SITS;
      does(g, i, m.hands === 'tend' ? 'dazed' : m.hands);
      turn([X, 0, -12]);
      return;
    }
    if (leaves >= 0 && (v.water[i] || leaves > 3)) {
      // It has gone from under him as well. He makes for the bank, behind their backs.
      v.pose[i] = v.water[i] ? SITS : 8;
      if (v.water[i]) does(g, i, 'swim'); else v.anim[i] = A('walk');
      // Up the ground as it is, and round what stands in his way: straight on he went into the hill.
      const way = Math.atan2(BANK[n][0] - v.x[i], BANK[n][1] - v.z[i]);
      for (const aside of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
        const X = v.x[i] + Math.sin(way + aside) * SWIMS, Z = v.z[i] + Math.cos(way + aside) * SWIMS, ground = g.world.groundHeight(X, Z, v.y[i] + 0.5), Y = Math.max(ground, LAKE - 1.28);
        if (Y > v.y[i] + 0.3 || g.world.blocked(X + Math.sin(way + aside) * 0.2, Y + 0.3, Z + Math.cos(way + aside) * 0.2, 0.25, 1.2)) continue;
        // placed: one stroke of under four centimetres towards the bank, and only where blocked() finds room.
        v.x[i] = X; v.z[i] = Z; if (leaves > 13) v.y[i] = Y;
        v.yaw[i] = way + aside + Math.PI;
        break;
      }
      return;
    }
    if (u < 0) {
      // Head above water, a hand at the ceiling. The water itself carries him up.
      if (!v.pose[i] || v.pose[i] === GUARD) v.pose[i] = SITS;
      if (v.water[i]) {
        gesture(g, i, at[1] > 1.1 ? 'float' : 'swim');
        // Wait at the bandstand until the water lifts his feet clear of the boards.
        if (at[1] >= STAND.half[1] * 2 || Math.abs(at[0] - X) > STAND.half[0] + SWIMS || Math.abs(at[2] - STAND.z) > STAND.half[2] + SWIMS) step(m.waits, SWIMS, false);
        turn([X, 0, STAND.z]);
      }
      return;
    }
    if (u < CLIMBS) {
      gesture(g, i, null);
      v.pose[i] = 0;
      // First to the lip, then up it, then over.
      // A late swimmer may still be short of his mark. Start where he really is.
      const fromX = c.counters['saved/fromX' + n] ??= at[0], fromZ = c.counters['saved/fromZ' + n] ??= at[2];
      const k = u / CLIMBS, out = Math.hypot(m.ends[0] - m.lip[0], m.ends[2] - m.lip[2]) || 1, mix = (p: number, q: number, w: number) => p + (q - p) * Math.max(0, Math.min(1, w));
      const x = mix(fromX, m.lip[0], k / 0.4), z = mix(fromZ, m.lip[2], k / 0.4), over = Math.max(0, (k - 0.75) / 0.25) * 0.45, low = LAKE - 1.24 - pose.p[1];
      put([x + ((m.ends[0] - m.lip[0]) / out) * over, mix(low, ROOF, (k - 0.15) / 0.6), z + ((m.ends[2] - m.lip[2]) / out) * over]);
      v.anim[i] = A('climb'); v.phase[i] = (k * 2) % 1; a.vx[i] = a.vz[i] = 0;
      turn(m.ends);
      return;
    }
    // A few steps on hands and feet, then he stays. When it comes past, whoever can still stand is on his feet.
    const comes = since(c, 'deep/seen') - 1.5, startled = comes >= 0 && n !== 1;
    if (c.counters['saved/there' + n] === undefined) {
      v.pose[i] = 0; v.anim[i] = A('walk'); v.phase[i] = (v.phase[i] + 0.03) % 1;
      turn(m.ends);
      if (step(m.ends, PACE)) { c.counters['saved/there' + n] = c.tick; v.pose[i] = SITS; }
      return;
    }
    if (!v.pose[i]) v.pose[i] = SITS;
    does(g, i, startled ? 'stare' : m.hands);
    turn(startled ? [13, 0, -1] : m.looks);
  });
}

const flat = (x0: number, x1: number, z0: number, z1: number): Block => ({ at: [(x0 + x1) / 2, ROOF - 0.05, (z0 + z1) / 2], half: [(x1 - x0) / 2, 0.05, (z1 - z0) / 2], surface: 'wood', look: 'none' });
const chair = (x: number, z: number, yaw: number, grip: number) => ({ model: 'fallen', at: [x, ROOF, z] as Vec3, half: [0.24, 0.24, 0.45] as Vec3, yaw, grip });
/**
 * Boards of the dance floor that the water brings up under the hole once everybody is out. They close it: whoever steps back to see the lake does not fall in
 * again and miss it, and whoever is still swimming in there is lifted out by them.
 */
export const raft: Piece = {
  id: 'raft', on: 'room', at: [X, 0, STAND.z], late: true,
  keys: [{ t: 0, move: [0, -1.7, 0] }, { t: 1.3, move: [0, 0, 0], ease: 'stop' }],
  cues: [{ t: 1.1, what: 'creak', energy: 0.3 }],
  blocks: [-1.24, -0.62, 0, 0.62, 1.24].map((x, i): Block => ({ at: [x, ROOF - 0.09 - [0.01, 0.035, 0, 0.045, 0.02][i], [0.03, -0.04, 0.02, 0.05, -0.02][i]], half: [0.3, 0.05, 1.58], surface: 'wood', look: 'wood' })),
};
/** What the water has brought up through the hole, and what the roof has shed. It lies there and slides into the lake when the end over the deep goes down. */
export const strewn: Piece = {
  id: 'strewn', on: 'room', at: [0, 0, 0], late: true, keys: [],
  blocks: [flat(EAST + 0.05, HALF, -3.8, 6.1)],
  loose: [
    chair(EAST + 1.1, -0.9, 0.7, 0.13), chair(3.9, 4.9, 2.4, 0.1), chair(6.1, -2.9, 4, 0.14), { model: 'lifebelt', at: [4.7, ROOF, 1.9], half: [0.36, 0.06, 0.36], yaw: 0.4, grip: 0.09 },
    // The big drum, and one of their lanterns: one knows where one stands.
    { model: 'drums', at: [7.9, ROOF, -2.5], half: [0.6, 0.5, 0.4], yaw: 1.9, grip: 0.1 },
    { model: 'crates', at: [2.6, ROOF, 5.2], half: [0.4, 0.2, 0.3], yaw: 0.5, grip: 0.12 },
  ],
  dress: [
    { model: 'shingles/0', at: [EAST + 0.8, ROOF, 1.7], yaw: 0.3 }, { model: 'shingles/1', at: [X - 0.4, ROOF, SOUTH - 0.7], yaw: 1.9 }, { model: 'shingles/2', at: [3.2, ROOF, 0.4], yaw: 2.6 }, { model: 'shingles/3', at: [7.6, ROOF, 3.4], yaw: 4 }, { model: 'shingles/4', at: [9.6, ROOF, -1.7], yaw: 5.2 },
    // The strings of flags and lamps that hung under the ceiling, washed over the roof.
    { model: 'pennants', at: [5.4, ROOF + 0.02, -0.6], yaw: 0.35, pitch: 1.55 }, { model: 'bulbs', at: [8, ROOF + 0.02, 2.3], yaw: -0.5, pitch: 1.55 }, { model: 'pennants', at: [9, ROOF + 0.02, 0.4], yaw: 1.2, pitch: 1.55 },
    { model: 'vent', at: [6.9, ROOF, 4.9], yaw: 0.6 }, { model: 'vent', at: [-7.6, ROOF, 3.1], yaw: 2.6 },
  ],
};
/** Where they knock from below, one place after the other, further away each time. */
export const KNOCKS: Vec3[] = [[1.4, ROOF, -0.2], [4.3, ROOF, 2.6], [2.2, ROOF, -2.6], [6.2, ROOF, 0.6]];
