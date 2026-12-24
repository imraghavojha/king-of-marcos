import * as T from 'three/webgpu';
import type { Vec3 } from '../../../../shared/types.ts';
import { areas, bearing, BELLS, LAKE, start, yaw } from '../../../../../content/missions/05-still-water/places.ts';
import { ending, opening, take } from '../compose.ts';
import type { SetPiece } from '../film.ts';

/** The glass boat at its landing, and the middle of the glass in its floor. */
const BOAT: Vec3 = [873, LAKE, -518];
const cos = Math.cos(bearing), sin = Math.sin(bearing);
/** A point in the boat: x right, z astern. */
export const aboard = (x: number, y: number, z: number): Vec3 => [BOAT[0] + x * cos + z * sin, BOAT[1] + y, BOAT[2] - x * sin + z * cos];
const GLASS = aboard(0, 0.02, 0.7);
/** Two knocks, and then one more, because nobody answers. */
export const KNOCKS = [5.1, 5.55, 7.1] as const;
const LAST: Vec3 = [areas.lamp.center[0] - 0.25, -34.9, areas.lamp.center[2] - 0.45];
/** Where the second lamp comes on, under the lake, twenty metres from the bank. */
export const SUNK: Vec3 = [559, LAKE, -170];
const EDGE: Vec3 = [578.5, LAKE + 1.9, -163];
export const COMES_ON = 7.6;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** A fist from below against the glass. It opens and stays there, flat. */
function hand(root: T.Group): SetPiece {
  const skin = new T.MeshStandardMaterial({ color: 0x8f9a98, roughness: 0.55 }), set = new T.Group(), fingers: T.Group[] = [];
  const part = (to: T.Group, r: number, l: number, x: number, z: number, turn = 0) => { const m = new T.Mesh(new T.CapsuleGeometry(r, l, 4, 10).rotateX(Math.PI / 2), skin); m.position.set(x, 0, z); m.rotation.y = turn; to.add(m); return m; };
  part(set, 0.036, 0.05, -0.022, 0.03); part(set, 0.036, 0.05, 0.022, 0.03);
  part(set, 0.032, 0.5, 0, 0.36).position.y = -0.07;
  for (let i = 0; i < 4; i++) {
    const f = new T.Group();
    f.position.set(-0.042 + i * 0.028, 0, -0.03);
    part(f, 0.0105, 0.07 - Math.abs(i - 1.4) * 0.009, 0, -0.045);
    fingers.push(f);
    set.add(f);
  }
  part(set, 0.013, 0.055, 0.075, 0.0, 0.9);
  set.position.set(...GLASS);
  set.rotation.y = bearing + 0.5;
  root.add(set);
  return {
    update(t) {
      const knock = KNOCKS.reduce((n, at) => Math.max(n, 1 - Math.min(1, Math.abs(t - at) / 0.13)), 0), here = clamp((t - 4.2) / 0.6), open = clamp((t - 7.35) / 0.5);
      set.position.y = GLASS[1] - 0.05 - 0.55 * (1 - here) - 0.13 * (1 - Math.max(knock, open));
      set.rotation.x = 0.35 * (1 - open);
      for (const f of fingers) f.rotation.x = -1.9 * (1 - open);
    },
  };
}
/** A pool of lamplight on the water with nothing above it that could make it. */
function sunk(root: T.Group): SetPiece {
  const glow = new T.MeshBasicMaterial({ color: 0xffa24e, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }), rings = [0.35, 0.9, 1.8, 3.2, 5].map((r) => new T.Mesh(new T.CircleGeometry(r, 40).rotateX(-Math.PI / 2), glow)), light = new T.PointLight(0xffa24e, 0, 16, 2);
  rings.forEach((m, i) => { m.position.set(SUNK[0], LAKE + 0.025 + i * 0.002, SUNK[2]); m.renderOrder = 6; root.add(m); });
  light.position.set(SUNK[0], LAKE + 0.35, SUNK[2]);
  root.add(light);
  return {
    update(t) {
      // It catches as a wick does: once, almost out, and then it burns.
      const k = t < COMES_ON ? 0 : t < COMES_ON + 0.25 ? 0.7 : t < COMES_ON + 0.6 ? 0.15 : clamp((t - COMES_ON - 0.6) / 1.2);
      glow.opacity = 0.16 * k * (1 + 0.08 * Math.sin(t * 9));
      light.intensity = 90 * k;
    },
  };
}

/** Ten past seven on New Year's Day. A lake one cannot see, a boat with a floor of glass, and somebody who wants to come in. */
export const still = opening('Still Water', [
  // The eye lies on the water. Somewhere in there a bell.
  take(3.9, { from: [BOAT[0] - 9.5, LAKE + 0.24, BOAT[2] + 7.5], to: [BOAT[0] - 8.7, LAKE + 0.21, BOAT[2] + 6.7], look: [BOAT[0], LAKE + 0.9, BOAT[2]], lens: 'normal', hand: 0.2 }),
  // Down through the floor. A knock, from the wrong side.
  take(4.1, { from: aboard(0.12, 1.55, 1.5), to: aboard(0.08, 1.2, 1.32), look: aboard(0, 0, 0.66), lens: 'normal', sharp: GLASS, range: 0.5, hand: 0.5 }),
  // The four of them at the edge of a car park, and a bell.
  take(3.6, { from: [start[0] + Math.sin(yaw) * 5.4 + 0.8, start[1] + 1.9, start[2] + Math.cos(yaw) * 5.4], to: [start[0] + Math.sin(yaw) * 3.5 + 0.5, start[1] + 1.8, start[2] + Math.cos(yaw) * 3.5], look: [start[0] - Math.sin(yaw) * 12, start[1] + 1.3, start[2] - Math.cos(yaw) * 12], lens: 42, hand: 0.7 }),
], {
  facing: yaw, grade: { stops: -0.25, saturation: 0.6, contrast: 1.12, vignette: 0.42 },
  noises: [{ at: 1.2, id: 'hall/bell', position: BELLS[0] }, ...KNOCKS.map((at) => ({ at, id: 'diver/knock', position: GLASS })), { at: 9.4, id: 'hall/bell', position: BELLS[0] }],
  dress: hand,
});

/** The lamp is out, and for a moment that is all there is. Then one comes on where nobody can have lit it. */
export const lamp = ending([
  take(3.8, { from: [LAST[0] - 1.35, LAST[1] + 0.3, LAST[2] - 1.5], to: [LAST[0] - 1.2, LAST[1] + 0.32, LAST[2] - 1.35], look: [LAST[0], LAST[1] + 0.05, LAST[2]], lens: 'portrait', sharp: LAST, range: 0.6, hand: 0.4 }),
  take(8.4, { from: EDGE, look: [SUNK[0], LAKE + 0.35, SUNK[2]], lens: 'normal', hand: 0 }),
], { facing: Math.atan2(EDGE[0] - SUNK[0], EDGE[2] - SUNK[2]), grade: { stops: -0.2, saturation: 0.62, contrast: 1.12, vignette: 0.4 }, noises: [{ at: COMES_ON, id: 'lamp/snuff', position: SUNK }], dress: sunk });
