import * as T from 'three/webgpu';
import type { Vec3 } from '../../../../shared/types.ts';
import { RETURN } from '../../../../../content/missions/10-epiphany/places.ts';
import { ending, opening, take } from '../compose.ts';
import type { SetPiece } from '../film.ts';

/** Where the dead string crosses the street, and the bulb she was caught with. */
const SOCKET: Vec3 = [-186, -19.6, 686];
const YARD: Vec3 = [-208, -24, 636];
/** When it lights, and for how long. */
const LIT = [5.9, 7.2] as const;

/** The hand turns the bulb in four strokes and takes a new hold between them. */
const FROM = 3.9, STROKE = 0.48, STROKES = 4, TURN = 1.3;
const strokes = (t: number) => {
  const u = Math.min(STROKES, Math.max(0, (t - FROM) / STROKE)), n = Math.min(STROKES - 1, Math.floor(u)), k = u - n, go = Math.min(1, k / 0.65);
  // The wrist goes back for the next one. After the last it stays.
  return { part: (n + go) / STROKES, wrist: n === STROKES - 1 ? go : go * (1 - Math.max(0, (k - 0.65) / 0.35)) };
};
/** She stands on the ladder behind it, her face below the string. */
const RUNG: Vec3 = [SOCKET[0] - 0.2, SOCKET[1] - 1.9, SOCKET[2] + 0.34], STREET = -26;

/** One bulb in a dead string. It turns, it lights once, and then it does not. */
function bulb(root: T.Group): SetPiece {
  const glass = new T.MeshStandardNodeMaterial({ color: 0xa9adb0, roughness: 0.04, transparent: true, opacity: 0.3, emissive: 0xffb765, emissiveIntensity: 0 }), coil = new T.MeshStandardNodeMaterial({ color: 0x3a2f26, roughness: 0.5, emissive: 0xffc27a, emissiveIntensity: 0 }), brass = new T.MeshStandardMaterial({ color: 0x8a6a32, metalness: 0.9, roughness: 0.4 }), wire = new T.MeshStandardMaterial({ color: 0x14120f, roughness: 0.9 }), dull = new T.MeshStandardMaterial({ color: 0x4a4640, roughness: 0.4 });
  const set = new T.Group(), turning = new T.Group();
  const add = (to: T.Group, g: T.BufferGeometry, m: T.Material, x: number, y: number, z: number) => { const mesh = new T.Mesh(g, m); mesh.position.set(x, y, z); to.add(mesh); return mesh; };
  add(turning, new T.SphereGeometry(0.052, 36, 26).scale(1, 1.36, 1), glass, 0, -0.062, 0);
  // The wire inside, on its little glass foot, and the thread of the cap.
  add(turning, new T.TubeGeometry(new T.CatmullRomCurve3([[-0.012, -0.012, 0], [-0.017, -0.066, 0], [-0.009, -0.088, 0.004], [0, -0.071, 0], [0.009, -0.088, -0.004], [0.017, -0.066, 0], [0.012, -0.012, 0]].map(([x, y, z]) => new T.Vector3(x, y, z))), 48, 0.0011, 6), coil, 0, 0, 0);
  add(turning, new T.CylinderGeometry(0.006, 0.011, 0.03, 12), wire, 0, -0.008, 0); for (let i = 0; i < 5; i++) add(turning, new T.TorusGeometry(0.0268, 0.0021, 6, 28).rotateX(Math.PI / 2 + 0.05), brass, 0, 0.008 + i * 0.0105, 0);
  add(turning, new T.CylinderGeometry(0.026, 0.026, 0.07, 28), brass, 0, 0.03, 0);
  add(set, new T.CylinderGeometry(0.036, 0.036, 0.07, 14), wire, 0, 0.085, 0);
  const line = add(set, new T.CylinderGeometry(0.008, 0.008, 9, 6), wire, 0, 0.125, 0);
  line.rotation.z = Math.PI / 2 - 0.03;
  for (const x of [-3.2, -2.1, -1.05, 1.05, 2.1, 3.2]) { add(set, new T.SphereGeometry(0.05, 12, 9).scale(1, 1.36, 1), dull, x, 0.02 - x * 0.03, 0); add(set, new T.CylinderGeometry(0.034, 0.034, 0.07, 10), wire, x, 0.1 - x * 0.03, 0); }
  const light = new T.PointLight(0xffd9a0, 0, 14, 2);
  light.position.set(0, -0.1, 0.12);
  set.add(turning, light);
  set.position.set(...SOCKET);
  root.add(set);
  // Built once while the mission loads, and hidden afterwards.
  return {
    staged(f, t) {
      if (t < 3.6 || t > 7.7) return;
      // Once it sits she lets go of it, and a moment later it lights between her fingers and the sky.
      const { wrist } = strokes(t), down = Math.min(1, Math.max(0, (t - 5.75) / 0.5)), low = down * down * (3 - 2 * down);
      f.actor('film/okafor', 'parka', RUNG, 'wait', 0, { leftHand: [RUNG[0] - 0.3, RUNG[1] + 0.98, RUNG[2] - 0.2], rightHand: [SOCKET[0] + 0.01 + 0.03 * low, SOCKET[1] - 0.055 - 0.34 * low, SOCKET[2] + 0.03 + 0.08 * low], rightTurn: (wrist - 0.5) * TURN * (1 - low) });
      f.put('film/ladder', 'ladder', [RUNG[0], STREET, RUNG[2] - 0.16], { height: RUNG[1] - STREET + 0.9, yaw: 0 });
    },
    update(t) {
      const { part: turns } = strokes(t), on = t > LIT[0] && t < LIT[1] ? 1 : 0;
      turning.rotation.y = turns * STROKES * TURN;
      turning.position.y = -0.035 * (1 - turns);
      set.rotation.x = 0.03 * Math.sin(t * 1.3) + (t > LIT[1] ? 0.16 * Math.sin((t - LIT[1]) * 7) * Math.exp(-(t - LIT[1]) * 1.6) : 0);
      // It comes up red, burns, and dies in a flicker.
      const rise = Math.min(1, Math.max(0, (t - LIT[0]) / 0.16)), tail = t > LIT[1] - 0.35 && t < LIT[1] ? (Math.sin(t * 95) > -0.2 ? 1 : 0.15) : 1, glow = on * rise * tail; coil.emissiveIntensity = glow * 42000 + (t > LIT[1] ? 900 * Math.exp(-(t - LIT[1]) * 7) : 0); glass.emissiveIntensity = glow * 520;
      light.intensity = glow * 60;
    },
  };
}

/** Ten to six on the sixth of January. Snow, a string of dead bulbs, one that is not, and then a dark yard behind a row of bars. */
export const star = opening('Epiphany', [
  // Snow comes down past the lantern on the courthouse. Nothing in the picture is lit.
  take(3.7, { from: [-190, -13, 700], to: [-190.4, -12.2, 699.6], look: [-178.6, 1.4, 727.8], lookTo: [-178.6, 2.2, 727.8], lens: 'portrait', hand: 0.3 }),
  // A bulb goes into the string over the street, and turns. It lights. Once.
  take(3.9, { from: [SOCKET[0] - 0.42, SOCKET[1] - 0.16, SOCKET[2] - 1.15], to: [SOCKET[0] - 0.32, SOCKET[1] - 0.13, SOCKET[2] - 0.98], look: [SOCKET[0], SOCKET[1] - 0.05, SOCKET[2]], lens: 24, sharp: SOCKET, range: 0.3, hand: 0.5 }),
  // You, behind the row, looking up at a sky that was yellow for a second.
  take(3.8, { from: [YARD[0] - 0.9, YARD[1] + 1.35, YARD[2] - 4.6], to: [YARD[0] - 0.5, YARD[1] + 1.62, YARD[2] - 3.1], look: [-205.6, -11.5, 648], lookTo: [-206.2, -13.2, 645], lens: 40, lensTo: 46, hand: 0.8 }),
], {
  facing: 3.4, pitch: 0.12, grade: { stops: -0.15, saturation: 0.8, contrast: 1.22, vignette: 0.4 },
  noises: [{ at: 4.1, id: 'bulb/turn', position: SOCKET }, { at: LIT[0], id: 'bulb/on', position: SOCKET }, { at: LIT[1], id: 'glove/creak', position: SOCKET }],
  dress: (root) => bulb(root),
});

const HER = RETURN[RETURN.length - 1];
/** She reads. Two pictures, and neither of them moves. The lines come from the mission, so that whoever skips this hears them too. */
export const names = opening('', [
  // Everybody, small, in a lot of snow.
  take(6.6, { from: [-199.5, -19.4, 676.4], look: [-187.5, -24.6, 694], lens: 36, hand: 0 }),
  // Her, from where the third name should have answered. It stays on her until the light changes.
  take(9.6, { from: [HER[0] - 2.1, HER[1] + 1.42, HER[2] - 4.9], look: [HER[0] + 0.1, HER[1] + 1.4, HER[2]], lens: 24, sharp: [HER[0], HER[1] + 1.5, HER[2]], range: 1.2, hand: 0 }),
], { facing: 2.95, grade: { saturation: 0.86, contrast: 1.14, vignette: 0.34 } });

/** The whole string over the Square. The picture stands still, and only the snow and the bulbs do not. */
export const string = ending([
  take(7.5, { from: [-160.6, -16.2, 671.5], look: [-185, -23.4, 697], lens: 'wide', hand: 0 }),
], { facing: 2.95, grade: { warmth: 0.05, saturation: 0.98, vignette: 0.3 } });

