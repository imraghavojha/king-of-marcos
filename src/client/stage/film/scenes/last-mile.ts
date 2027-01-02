import * as T from 'three/webgpu';
import type { ClientContext } from '../../../core/context.ts';
import type { Vec3 } from '../../../../shared/types.ts';
import { areas, CREW, DOOR, EAST, start, TRUCK } from '../../../../../content/missions/11-last-mile/places.ts';
import { aboard, ending, opening, take } from '../compose.ts';

// The truck in front of the courthouse, nose to the east. Its own frame: right, up, back.
const at = (x: number, y: number, z: number): Vec3 => [TRUCK[0] + x * Math.cos(EAST) + z * Math.sin(EAST), TRUCK[1] + y, TRUCK[2] + z * Math.cos(EAST) - x * Math.sin(EAST)];
/** On the dashboard, right of the wheel. The dial is ours, because it is as big as the picture. */
const DIAL: Vec3 = [-0.08, 1.2, -0.8];
const dial = (x: number, y: number, z: number) => at(DIAL[0] + x, DIAL[1] + y, DIAL[2] + z);
const TRIES = [0.9, 1.9, 2.7], CLOSE = 3.75;
/** How far the key is turned, 0 to 1. */
const turned = (t: number) => { const last = TRIES.reduce((a, b) => (t >= b ? b : a), -9), u = t - last; return u < 0.55 ? Math.min(1, u / 0.09) : Math.max(0, 1 - (u - 0.55) / 0.14); };
/** The bow of the key, in the frame of the dial. */
const BOW: Vec3 = [0.085, -0.012, 0.046];

function gauge() {
  const g = new T.Group(), ink = new T.MeshBasicNodeMaterial({ color: 0xe9dfc4 }), black = new T.MeshStandardNodeMaterial({ color: 0x0c0d0e, roughness: 0.75 }), red = new T.MeshBasicNodeMaterial({ color: 0xd2452c });
  const steel = new T.MeshStandardNodeMaterial({ color: 0x9a9c9c, roughness: 0.35, metalness: 0.9 }), tag = new T.MeshStandardNodeMaterial({ color: 0x9d3034, roughness: 0.6 });
  const box = (m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number, to: T.Object3D = g) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); to.add(o); return o; };
  // So large that no edge of it gets into the picture.
  box(black, 0, 0, -0.012, 0.8, 0.36, 0.02);
  const rim = new T.Mesh(new T.TorusGeometry(0.062, 0.004, 8, 48), steel); rim.position.set(-0.05, 0, 0); g.add(rim);
  // From empty to full, a quarter turn to each side.
  for (let i = 0; i <= 8; i++) { const a = (i / 8 - 0.5) * 2.1, long = i % 4 ? 0.007 : 0.013, m = box(i === 0 ? red : ink, -0.05 + Math.sin(a) * 0.05, Math.cos(a) * 0.05 - 0.012, 0.001, 0.0022, long, 0.001); m.rotation.z = -a; }
  const needle = new T.Group(); needle.position.set(-0.05, -0.012, 0.004); box(red, 0, 0.021, 0, 0.0026, 0.05, 0.0016, needle); g.add(needle);
  const hub = new T.Mesh(new T.CylinderGeometry(0.006, 0.006, 0.006, 20), black); hub.rotation.x = Math.PI / 2; hub.position.copy(needle.position); g.add(hub);
  // The lock, the key in it, and what hangs from it.
  const lock = new T.Mesh(new T.CylinderGeometry(0.017, 0.019, 0.012, 28), steel); lock.rotation.x = Math.PI / 2; lock.position.set(0.085, -0.012, 0.004); g.add(lock);
  const key = new T.Group(); key.position.set(0.085, -0.012, 0.012); box(steel, 0, 0, 0.012, 0.004, 0.009, 0.024, key); box(steel, 0, 0, 0.034, 0.005, 0.026, 0.022, key);
  const ring = new T.Mesh(new T.TorusGeometry(0.009, 0.0011, 6, 24), steel); ring.position.set(0, -0.018, 0.038); ring.rotation.y = Math.PI / 2; key.add(ring); g.add(key);
  const fob = new T.Group(); fob.position.set(0.085, -0.036, 0.05); box(tag, 0, -0.022, 0, 0.019, 0.036, 0.004, fob); box(ink, 0, -0.018, 0.0024, 0.012, 0.002, 0.0006, fob); box(ink, 0, -0.024, 0.0024, 0.009, 0.002, 0.0006, fob); g.add(fob);
  return { g, needle, key, fob };
}

/** A key. Three tries. A needle that does not move. Three men who watch how it is done. */
export const key = opening('Last Mile', [
  // From the seat beside his: the needle over his fist, and the key in it.
  take(3.7, { from: dial(0.26, 0.13, 0.38), to: dial(0.22, 0.11, 0.33), look: dial(0.02, -0.004, 0), lens: 24, lensTo: 22, sharp: dial(0.02, 0, 0), range: 0.12, spread: 4, hand: 0.7 }),
  // Over their shoulders. Nobody guards them, and nobody has asked himself what they are looking at.
  take(3.4, { from: [CREW[1].at[0] - 2.3, CREW[1].at[1] + 1.35, CREW[1].at[2] + 0.5], to: [CREW[1].at[0] - 1.9, CREW[1].at[1] + 1.25, CREW[1].at[2] + 0.1], look: at(0, 0.9, 0), lens: 'portrait', sharp: [CREW[0].at[0], CREW[0].at[1] + 0.9, CREW[0].at[2]], sharpTo: at(0, 1, 0), range: 1.2, spread: 3, hand: 0.5 }),
  // Behind you, and there it stands. South of the hedge nothing is in the way.
  take(3.6, { from: [start[0] + 1.7, start[1] + 2.3, start[2] + 5], to: [start[0] + 0.6, start[1] + 1.8, start[2] + 3.2], look: at(0.4, 1.1, 0), lookTo: at(0, 0.9, 0), lens: 40, lensTo: 46, hand: 0.8 }),
], {
  facing: 0.2, pitch: -0.05,
  noises: TRIES.map((t) => ({ at: t, id: 'car/starter', position: dial(0, 0, 0) })),
  dress(root) {
    const { g, needle, key: turn, fob } = gauge();
    g.position.set(...dial(0, 0, 0)); g.rotation.y = EAST; g.visible = false; root.add(g);
    return {
      begin() { g.visible = true; },
      // Whoever tries it bends over the wheel for it. He has got out again by the time anybody looks at the truck from outside.
      staged(f, t) {
        if (t >= CLOSE) return;
        f.actor('film/driver', 'rancher', at(-0.4, 0.3, -0.24), 'sit', EAST, { rightHand: dial(BOW[0] - 0.006, BOW[1] + 0.014, BOW[2] + 0.016), rightTurn: -0.95 * turned(t) });
      },
      update(t) {
        g.visible = t < CLOSE;
        const last = TRIES.reduce((a, b) => (t >= b ? b : a), -9), u = t - last, on = u < 0.55, a = -0.95 * turned(t);
        // It shivers while the starter turns, and it lies where it lay.
        needle.rotation.z = 1.05 + (on ? 0.018 * Math.sin(t * 90) : 0);
        turn.rotation.z = a;
        // It hangs from the ring, wherever the key has taken that.
        fob.position.set(0.085 + 0.025 * Math.sin(a), -0.012 - 0.025 * Math.cos(a), 0.05);
        fob.rotation.z = last < 0 ? 0 : 0.42 * Math.exp(-u * 1.6) * Math.sin(u * 13);
      },
      end() { g.visible = false; },
    };
  },
});

/** Wherever she sits when the engine is switched off. */
const lap = (ctx: ClientContext) => {
  const her = ctx.snapshot?.props?.find((p) => p.id === 'her')?.position ?? areas.porch.center;
  return aboard(ctx, (v) => Math.hypot(v.position[0] - her[0], v.position[2] - her[2]) < 2.4, { origin: [her[0], her[1] - 0.78, her[2]], yaw: 0.8 });
};
/** In front of her door: metres towards the street, to the right of whoever comes out, and up. */
const step = (out: number, side: number, up: number): Vec3 => [DOOR.at[0] + DOOR.out[0] * out - DOOR.out[1] * side, DOOR.at[1] - 1.05 + up, DOOR.at[2] + DOOR.out[1] * out + DOOR.out[0] * side];
/** Her hands on the lid, and she does not open it at once. The street that has waited. Then the truck, small, still ticking, under a light that somebody switched on before it was dark. */
export const porch = ending([
  take(5, { place: lap, from: [1.5, 2.15, 3.2], to: [1.25, 2, 2.95], look: [0, 1.8, 1.25], lens: 29, lensTo: 26, sharp: [0, 1.62, 1.4], range: 0.6, spread: 3.5, hand: 0.5 }),
  // From the street, over the bed of the truck, at those who have come out.
  take(4.2, { from: step(14, 3, 1.75), to: step(13, 2.6, 1.7), look: step(4, 0, 1.3), lens: 'normal', hand: 0.6 }),
  // From beside the door, the other way: the truck, small, and the last light behind it.
  take(5.8, { from: step(1.6, -3.4, 1.9), to: step(1, -4.4, 2.6), look: step(19, 0, 1), lens: 'normal', lensTo: 'wide', hand: 0.4 }),
], { grade: { warmth: 0.08, contrast: 1.14, vignette: 0.32 } });
