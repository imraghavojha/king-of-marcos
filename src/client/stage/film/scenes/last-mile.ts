import * as T from 'three/webgpu';
import type { ClientContext } from '../../../core/context.ts';
import type { Vec3 } from '../../../../shared/types.ts';
import { areas, CREW, EAST, start, TRUCK } from '../../../../../content/missions/11-last-mile/places.ts';
import { aboard, ending, opening, take } from '../compose.ts';

// The truck in front of the courthouse, nose to the east. Its own frame: right, up, back.
const at = (x: number, y: number, z: number): Vec3 => [TRUCK[0] + x * Math.cos(EAST) + z * Math.sin(EAST), TRUCK[1] + y, TRUCK[2] + z * Math.cos(EAST) - x * Math.sin(EAST)];
/** On the dashboard, right of the wheel. The dial is ours, because it is as big as the picture. */
const DIAL: Vec3 = [-0.08, 1.2, -0.8];
const dial = (x: number, y: number, z: number) => at(DIAL[0] + x, DIAL[1] + y, DIAL[2] + z);
const TRIES = [0.9, 1.9, 2.7];

function gauge() {
  const g = new T.Group(), ink = new T.MeshBasicNodeMaterial({ color: 0xe9dfc4 }), black = new T.MeshStandardNodeMaterial({ color: 0x0c0d0e, roughness: 0.75 }), red = new T.MeshBasicNodeMaterial({ color: 0xd2452c });
  const steel = new T.MeshStandardNodeMaterial({ color: 0x9a9c9c, roughness: 0.35, metalness: 0.9 }), tag = new T.MeshStandardNodeMaterial({ color: 0x9d3034, roughness: 0.6 });
  const box = (m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number, to: T.Object3D = g) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); to.add(o); return o; };
  box(black, 0, 0, -0.012, 0.34, 0.17, 0.02);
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
  take(3.7, { from: dial(0.05, 0.05, 0.42), to: dial(0.035, 0.03, 0.33), look: dial(0.02, -0.004, 0), lens: 24, lensTo: 22, sharp: dial(0.02, 0, 0), range: 0.12, spread: 4, hand: 0.7 }),
  // Over their shoulders. Nobody guards them, and nobody has asked himself what they are looking at.
  take(3.4, { from: [CREW[1].at[0] - 2.3, CREW[1].at[1] + 1.35, CREW[1].at[2] + 0.5], to: [CREW[1].at[0] - 1.9, CREW[1].at[1] + 1.25, CREW[1].at[2] + 0.1], look: at(0, 0.9, 0), lens: 'portrait', sharp: [CREW[0].at[0], CREW[0].at[1] + 0.9, CREW[0].at[2]], sharpTo: at(0, 1, 0), range: 1.2, spread: 3, hand: 0.5 }),
  take(3.6, { from: [start[0] + 3.4, start[1] + 2.6, start[2] + 4.6], to: [start[0] + 1, start[1] + 2, start[2] + 3.2], look: [areas.cooler.center[0], start[1] + 0.8, areas.cooler.center[2]], lookTo: at(-1, 0.8, 0), lens: 40, lensTo: 44, hand: 0.8 }),
], {
  facing: 0.2, pitch: -0.05,
  noises: TRIES.map((t) => ({ at: t, id: 'car/starter', position: dial(0, 0, 0) })),
  dress(root) {
    const { g, needle, key: turn, fob } = gauge();
    g.position.set(...dial(0, 0, 0)); g.rotation.y = EAST; g.visible = false; root.add(g);
    return {
      begin() { g.visible = true; },
      update(t) {
        g.visible = t < 3.75;
        const last = TRIES.reduce((a, b) => (t >= b ? b : a), -9), u = t - last, on = u < 0.55;
        // It shivers while the starter turns, and it lies where it lay.
        needle.rotation.z = 1.05 + (on ? 0.018 * Math.sin(t * 90) : 0);
        turn.rotation.z = -(on ? Math.min(1, u / 0.09) : Math.max(0, 1 - (u - 0.55) / 0.14)) * 0.95;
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
const [X, Y, Z] = areas.porch.center;
/** Her hands on the lid, and she does not open it at once. The street that has waited. Then the truck, small, still ticking, under a light that somebody switched on before it was dark. */
export const porch = ending([
  take(5, { place: lap, from: [1.5, 1.75, 2.35], to: [1.2, 1.6, 2.15], look: [0.1, 1.28, 1], lens: 24, lensTo: 21, sharp: [0.1, 1.3, 1.05], range: 0.6, spread: 3.5, hand: 0.5 }),
  take(4.2, { from: [X + 3.5, Y + 1.7, Z + 2.5], to: [X + 2.9, Y + 1.65, Z + 1.9], look: [X - 9, Y + 1.2, Z - 6], lens: 'normal', hand: 0.6 }),
  take(5.8, { from: [X + 15, Y + 3.4, Z + 13], to: [X + 19, Y + 5.4, Z + 17], look: [X - 4, Y + 1.2, Z - 3], lens: 'normal', lensTo: 'wide', hand: 0.4 }),
], { grade: { warmth: 0.08, contrast: 1.14, vignette: 0.32 } });
