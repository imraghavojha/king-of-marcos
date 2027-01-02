import * as T from 'three/webgpu';
import type { Vec3 } from '../../../../shared/types.ts';
import { areas, bearing, BELLS, LAKE, start, yaw } from '../../../../../content/missions/05-still-water/places.ts';
import { ending, opening, take } from '../compose.ts';
import type { SetPiece } from '../film.ts';
import type { Frame } from '../../score.ts';

/** The glass boat at its landing, and a place in the glass of its floor, clear of the bar across it. */
const BOAT: Vec3 = [873, LAKE, -518];
const cos = Math.cos(bearing), sin = Math.sin(bearing);
/** A point in the boat: x right, z astern. */
export const aboard = (x: number, y: number, z: number): Vec3 => [BOAT[0] + x * cos + z * sin, BOAT[1] + y, BOAT[2] - x * sin + z * cos];
// Second pane in the viewing well. The hull floats 9 cm above its sim
// origin. The glass centre is 40.5 cm below it, with a 12 mm half-depth.
const GLASS = aboard(0.02, 0.09 - 0.405 - 0.012, 0.03);
/** Two knocks, and then one more, because nobody answers. */
export const KNOCKS = [5.3, 5.75, 6.95] as const;
const LAST: Vec3 = [areas.lamp.center[0] - 0.25, -34.9, areas.lamp.center[2] - 0.45];
/** Where the second lamp comes on, under the lake, and the camera fourteen metres from it, over the water: on the bank a bush has grown into the picture. */
export const SUNK: Vec3 = [559, LAKE, -170];
const EDGE: Vec3 = [572.2, LAKE + 1.7, -165.3];
export const COMES_ON = 4.7;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** Seconds of the first take, and the lamp that hangs at the bow in it. */
const DARK = 4.4, BOW = aboard(0, 1.55, -4.15);
/** Birds have their own hours. Seen through a film's lens one of them would hang in front of what matters. */
const quiet = (f: Frame) => { f.notes = f.notes.filter((n) => !/^(heron|coot|gull|glide)/.test(n.model)); };

/** Light in mist: bright in the middle, nothing at the edge. */
function glowing() {
  const n = 64, px = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) { const d = Math.hypot((i % n) - 31.5, Math.floor(i / n) - 31.5) / 32, k = Math.max(0, 1 - d), v = 255 * Math.min(1, k * k * k * 0.5 + Math.exp(-d * d * 90) * k * 0.7); px.set([v, v, v, 255], i * 4); }
  const map = new T.DataTexture(px, n, n); map.magFilter = map.minFilter = T.LinearFilter; map.needsUpdate = true;
  return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
}
/** How bright the glow has to be to come through a picture five stops down. */
const GLOW = 34;
/** Metres from the lamp to the mist behind the boat: its roof is over by then. */
const BEHIND = 9;

/** The lamp at the bow, and later a fist from below against the glass: three knocks, and the picture is gone before anyone can count its fingers. */
function hand(root: T.Group): SetPiece {
  const air = glowing(), water = glowing(), core = glowing(), halo = new T.Mesh(new T.PlaneGeometry(4.4, 4.4), air), flame = new T.Mesh(new T.PlaneGeometry(0.62, 0.62), core), streak = new T.Mesh(new T.PlaneGeometry(0.5, 15).rotateX(-Math.PI / 2), water), side = Math.atan2(BOAT[0] - 11 - BOW[0], BOAT[2] + 8.4 - BOW[2]);
  halo.position.set(BOW[0] - 0.2, BOW[1] + 0.18, BOW[2] + 0.15); flame.position.set(BOW[0] - 0.24, BOW[1] + 0.18, BOW[2] + 0.2); streak.position.set(BOW[0] + Math.sin(side) * 7.4, LAKE + 0.03, BOW[2] + Math.cos(side) * 7.4); halo.rotation.y = flame.rotation.y = streak.rotation.y = side;
  // Seen from the bow, the lamp at −4.15 m hangs in front of the
  // windscreen at −3.92 m (vehicles/pool.ts draws the glass at 10).
  streak.renderOrder = 6;
  halo.renderOrder = 11;
  flame.renderOrder = 12;
  root.add(halo, flame, streak);
  // Wet leather. Against pale gravel it is a dark hand, and nobody looks for its nails.
  const skin = new T.MeshStandardMaterial({ color: 0x5e493d, roughness: 0.3, emissive: 0x201813 }), set = new T.Group(), fingers: T.Group[] = [];
  const part = (to: T.Group, r: number, l: number, x: number, z: number, turn = 0) => { const m = new T.Mesh(new T.CapsuleGeometry(r, l, 4, 10).rotateX(Math.PI / 2), skin); m.position.set(x, 0, z); m.rotation.y = turn; to.add(m); return m; };
  part(set, 0.036, 0.05, -0.022, 0.03); part(set, 0.036, 0.05, 0.022, 0.03);
  part(set, 0.031, 0.07, 0, 0.085).position.y = -0.012; part(set, 0.047, 0.05, 0, 0.17).position.y = -0.03; part(set, 0.041, 0.5, 0, 0.42).position.y = -0.075;
  for (let i = 0; i < 4; i++) {
    const f = new T.Group();
    f.position.set(-0.042 + i * 0.028, 0, -0.03);
    part(f, 0.0135, 0.07 - Math.abs(i - 1.4) * 0.009, 0, -0.045);
    fingers.push(f);
    set.add(f);
  }
  set.rotation.order = 'YXZ';
  set.rotation.x = 0.35;
  for (const f of fingers) f.rotation.x = -2.26;
  // Fold the thumb across the fingers, connected at the base of the palm.
  part(set, 0.021, 0.035, 0.042, -0.012, -0.18);
  part(set, 0.0165, 0.05, 0.022, -0.034, Math.PI / 2).position.y = -0.004;
  set.position.set(...GLASS);
  set.rotation.y = bearing + 0.5;
  root.add(set);
  // The windscreen of this boat stands on nothing, and against the lamp one sees that: two posts carry it from the rail to the roof.
  const posts = [-1.02, 1.02].map((x) => { const m = new T.Mesh(new T.BoxGeometry(0.045, 1.66, 0.045), new T.MeshStandardMaterial({ color: 0x241a12, roughness: 0.8 })); m.position.set(...aboard(x, 1.69, -3.92)); m.rotation.y = bearing; root.add(m); return m; });
  // Keep the highest knuckle under the pane through a full bob of the hull.
  const touch = new T.Box3().setFromObject(set, true).max.y - GLASS[1] + 0.009;
  return {
    // One lamp on the bow. It is all that is left of the morning.
    staged(f, t) {
      if (t < DARK) { f.lamp('bowLamp', BOW, true, 1500); f.light('bowWater', [BOW[0], LAKE + 0.5, BOW[2]], 420, 7, 0xffa24e, 120); }
      else if (t < DARK + 3.2) f.light('glassLight', aboard(-0.38, -0.55, 0.15), 12, 1.8, 0x94cfcc);
      quiet(f);
    },
    update(t, _dt, _actor, ctx) {
      // The mist that glows lies behind the whole boat. As a disc at the lamp it cut through the windscreen and the roof: what stood before it was black, what stood behind it was gone, and the rest hung in the air.
      const eye = ctx.camera.position, k = 1 + BEHIND / Math.hypot(BOW[0] - eye.x, BOW[1] - eye.y, BOW[2] - eye.z);
      halo.position.set(eye.x + (BOW[0] - 0.2 - eye.x) * k, eye.y + (BOW[1] + 0.18 - eye.y) * k, eye.z + (BOW[2] + 0.15 - eye.z) * k); halo.scale.setScalar(k);
      halo.visible = flame.visible = streak.visible = t < DARK; for (const m of posts) m.visible = t < DARK;
      const burns = GLOW * (1 + 0.05 * Math.sin(t * 11) + 0.04 * Math.sin(t * 17.3));
      air.color.setRGB(1, 0.33, 0.09).multiplyScalar(burns * 0.6); core.color.setRGB(1, 0.62, 0.3).multiplyScalar(burns * 5); water.color.setRGB(1, 0.34, 0.09).multiplyScalar(burns * 0.25);
      const knock = KNOCKS.reduce((n, at) => Math.max(n, 1 - Math.min(1, Math.abs(t - at) / 0.13)), 0), here = clamp((t - 4.5) / 0.55);
      set.position.y = GLASS[1] - touch - 0.55 * (1 - here) - 0.13 * (1 - knock * knock * (3 - 2 * knock));
    },
  };
}
/** A pool of lamplight on the water with nothing above it that could make it. */
function sunk(root: T.Group): SetPiece {
  const wide = glowing(), core = glowing(), light = new T.PointLight(0xffa24e, 0, 16, 2);
  for (const [k, m, size] of [[0, wide, 11], [1, core, 2.6]] as const) { const p = new T.Mesh(new T.PlaneGeometry(size, size).rotateX(-Math.PI / 2), m); p.position.set(SUNK[0], LAKE + 0.03 + k * 0.004, SUNK[2]); p.renderOrder = 6 + k; root.add(p); }
  light.position.set(SUNK[0], LAKE + 0.35, SUNK[2]);
  root.add(light);
  return {
    staged: quiet,
    update(t) {
      // It catches as a wick does: once, almost out, and then it burns.
      const k = t < COMES_ON ? 0 : t < COMES_ON + 0.25 ? 0.7 : t < COMES_ON + 0.6 ? 0.15 : clamp((t - COMES_ON - 0.6) / 1.2);
      const burns = k * (1 + 0.08 * Math.sin(t * 9)); wide.color.setRGB(1, 0.4, 0.12).multiplyScalar(9 * burns); core.color.setRGB(1, 0.62, 0.3).multiplyScalar(24 * burns);
      light.intensity = 420 * k;
    },
  };
}

/** Ten past seven on New Year's Day. A lake one cannot see, a boat with a floor of glass, and somebody who wants to come in. */
export const still = opening('Still Water', [
  // Black water, then a light that lies on it, then what it hangs from. Somewhere in there a bell.
  take(DARK, { from: [BOAT[0] - 12.5, LAKE + 0.3, BOAT[2] + 9.6], to: [BOAT[0] - 10.6, LAKE + 0.24, BOAT[2] + 8], look: [BOAT[0] - 8.6, LAKE + 0.38, BOAT[2] + 6.2], lookTo: [BOW[0], LAKE + 1.15, BOW[2]], lens: 30, lensTo: 27, hand: 0.2, grade: { stops: -4.4, haze: 2.4, saturation: 0.7, contrast: 1.3, vignette: 0.5 } }),
  // Look along the underside of the pane so the surface cannot hide the knuckles.
  take(3.2, { from: aboard(0.17, -0.66, -0.55), to: aboard(0.1, -0.61, -0.48), look: aboard(0.02, -0.43, 0.03), lens: 39, sharp: GLASS, range: 0.5, hand: 0.1, grade: { stops: -0.6, contrast: 1.12 } }),
  // The four of them at the edge of a car park, and a bell.
  take(3.6, { from: [start[0] + Math.sin(yaw) * 5.4 + 0.8, start[1] + 1.9, start[2] + Math.cos(yaw) * 5.4], to: [start[0] + Math.sin(yaw) * 3.5 + 0.5, start[1] + 1.8, start[2] + Math.cos(yaw) * 3.5], look: [start[0] - Math.sin(yaw) * 12, start[1] + 1.3, start[2] - Math.cos(yaw) * 12], lens: 42, hand: 0.7, grade: { stops: -1.3, contrast: 1.24, haze: 0.7 } }),
], {
  facing: yaw, grade: { stops: -0.25, saturation: 0.6, contrast: 1.12, vignette: 0.42 },
  noises: [{ at: 1.2, id: 'hall/bell', position: BELLS[0] }, ...KNOCKS.map((at) => ({ at, id: 'diver/knock', position: GLASS })), { at: 9.0, id: 'hall/bell', position: BELLS[0] }],
  dress: hand,
});

/** The lamp is out, and for a moment that is all there is. Then one comes on where nobody can have lit it. */
export const lamp = ending([
  take(2.8, { from: [LAST[0] - 1.35, LAST[1] + 0.3, LAST[2] - 1.5], to: [LAST[0] - 1.2, LAST[1] + 0.32, LAST[2] - 1.35], look: [LAST[0], LAST[1] + 0.05, LAST[2]], lens: 'portrait', sharp: LAST, range: 0.6, hand: 0.4 }),
  take(6.6, { from: EDGE, look: [SUNK[0], LAKE + 0.35, SUNK[2]], lens: 'normal', hand: 0, grade: { stops: -2.7, contrast: 1.26 } }),
], { facing: Math.atan2(EDGE[0] - SUNK[0], EDGE[2] - SUNK[2]), grade: { stops: -0.2, saturation: 0.62, contrast: 1.12, vignette: 0.4 }, noises: [{ at: COMES_ON, id: 'lamp/snuff', position: SUNK }], dress: sunk });
