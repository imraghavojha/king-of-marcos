import * as T from 'three/webgpu';
import type { ClientContext } from '../../../core/context.ts';
import { render, surface } from '../../../render/api.ts';
import type { Actor } from '../actor.ts';
import { Blanket } from '../blanket.ts';
import type { Scene, SetPiece } from '../film.ts';
import { Phone } from '../phone.ts';
import { number, type Key } from '../tracks.ts';
import { BED, CLOSE, CONTROL, CUT, LYING, place, RISE, star, YAW } from './wake-acting.ts';

export const wake: Scene = {
  place, star, control: CONTROL, home: [RISE + 0.9, CONTROL + 0.35], facing: [YAW + Math.PI, -0.03],
  shots: [
    // One take: the phone, then the face behind it.
    { at: 0, eye: [[0, [-12.24, 0.765, 17.67]], [CUT, [-12.17, 0.755, 17.65]]], look: [[0, [-11.4, 0.56, 17.47]], [1.2, [-11.4, 0.57, 17.47]], [2.0, [-11.2, 0.7, 17.45]], [CUT, [-11.2, 0.71, 17.48]]], lens: [[0, 29], [1.2, 28.5], [CUT, 25]], focus: [[0, LYING], [1.15, LYING], [1.7, [-11.12, 0.76, 17.4]], [CUT, [-11.2, 0.9, 17.46]]], range: 0.05, spread: 2.6, hand: 0.8 },
    // Sitting on the edge. The camera is at his height and comes closer while he listens.
    { at: CUT, eye: [[CUT, [-13.0, 1.0, 18.26]], [CLOSE, [-12.72, 1.12, 18.24]]], look: [[CUT, [-11.4, 0.96, 17.92]], [4.4, [-11.45, 1.14, 18.06]], [CLOSE, [-11.45, 1.21, 18.09]]], lens: [[CUT, 31], [CLOSE, 28]], focus: [[CUT, [-11.5, 1.2, 18.0]], [CLOSE, [-11.55, 1.3, 18.12]]], range: 0.16, spread: 2, hand: 1.3 },
    // Close, from the window side. He turns into the lens when the dogs start.
    { at: CLOSE, eye: [[CLOSE, [-12.3, 1.27, 18.82]], [RISE, [-12.2, 1.28, 18.76]]], look: [[CLOSE, [-11.55, 1.3, 18.15]], [9.3, [-11.57, 1.27, 18.16]], [9.8, [-11.6, 1.25, 18.18]], [RISE, [-11.6, 1.33, 18.2]]], lens: [[CLOSE, 21.5], [RISE, 20.5]], focus: [[CLOSE, [-11.6, 1.3, 18.2]], [RISE, [-11.62, 1.28, 18.24]]], range: 0.06, spread: 2.6, hand: 1.1 },
    // Behind him as he gets up. This one becomes the player's own view.
    { at: RISE, eye: [[RISE, [-12.62, 1.2, 17.36]], [CONTROL, [-12.66, 1.5, 17.3]]], look: [[RISE, [-11.7, 1.25, 18.9]], [CONTROL, [-11.9, 1.42, 20.4]]], lens: [[RISE, 42], [CONTROL, 46]], focus: [[RISE, [-11.6, 1.3, 18.3]], [CONTROL, [-12, 1.4, 20]]], range: 0.7, spread: 1.6, hand: 1.5 },
  ],
  grade: { stops: -0.5, contrast: 1.22, saturation: 0.94, vignette: 0.3, grain: 0.35 },
  voice: [-11.5, 1.3, 18.25],
  lines: [
    { at: 4.15, seconds: 2.0, speaker: 'phone', text: 'Hey. You up? Don’t take 35, it’s stopped.' },
    { at: 6.35, seconds: 1.45, speaker: 'phone', text: 'There’s people walking on it. Like, hundreds of—' },
    { at: 7.95, seconds: 1.35, speaker: 'phone', text: 'Why are there horses on the interst—' },
  ],
  noises: [
    ...[0.25, 1.35, 2.45].map((at) => ({ at, id: 'phone/buzz', position: LYING })),
    { at: 3.08, id: 'phone/take', position: LYING }, { at: 3.35, id: 'bed/rustle', position: [-11.2, 0.7, 18.1] }, { at: 9.3, id: 'phone/dead', position: [-11.5, 1.3, 18.2] },
    { at: 9.85, id: 'dogs/bark', position: [-11.8, 1.4, 21.5] }, { at: RISE + 0.1, id: 'bed/rustle', position: [-11.4, 0.7, 18.1] }, { at: CONTROL - 0.12, id: 'dogs/stop', position: [-11.8, 1.4, 21.5] },
  ],
  dress,
};

const BUZZ = [0.25, 1.35, 2.45];
function dress(root: T.Group, _ctx: ClientContext): SetPiece {
  const wood = (color: number) => surface(new T.MeshStandardNodeMaterial({ color, roughness: 0.78 }), { sheltered: true, porosity: 0.5 });
  const crate = new T.Group(); crate.position.set(-11.72, 0, 17.4);
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: T.Material) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; crate.add(b); return b; };
  const a = wood(0x8a6a44), b = wood(0x7a5b3a);
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) box(0.4, 0.13, 0.014, 0, 0.09 + i * 0.16, s * 0.17, i % 2 ? a : b); for (const e of [-1, 1]) box(0.03, 0.46, 0.03, e * 0.18, 0.24, s * 0.15, a); }
  for (let i = 0; i < 4; i++) box(0.098, 0.016, 0.36, -0.15 + i * 0.1, 0.492 + (i % 2) * 0.002, 0, i % 2 ? b : a);
  box(0.15, 0.022, 0.21, -0.1, 0.513, -0.06, wood(0x2d4b52)).rotation.y = 0.3; box(0.14, 0.018, 0.2, -0.1, 0.533, -0.06, wood(0xb7a98d)).rotation.y = 0.16;
  const glass = new T.Mesh(new T.CylinderGeometry(0.033, 0.028, 0.12, 28, 1, true), new T.MeshPhysicalNodeMaterial({ color: 0xdfe8ec, roughness: 0.06, transparent: true, opacity: 0.32, side: T.DoubleSide })); glass.position.set(0.1, 0.565, -0.12); glass.renderOrder = 10; crate.add(glass);
  root.add(crate);

  const blanket = new Blanket(BED, 0x26364f); root.add(blanket.mesh);
  const phone = new Phone('6:41'); root.add(phone.object);
  const lamp = render.lights.add({ position: [0, -999, 0], color: 0xbfd6ff, candela: 0, radius: 1.8 });
  const spot = new T.Vector3(), q = new T.Quaternion(), into = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -YAW), lie = new T.Quaternion(), held = new T.Quaternion(), up = new T.Vector3(); const grip = new Float32Array(4);
  const edge: Key<number>[] = [[0, 17.72], [2.6, 17.72], [3.7, 18.0], [4.8, 18.42], [RISE, 18.45], [RISE + 0.7, 18.5]];
  return {
    update(t: number, dt: number, actor: Actor) {
      // Each buzz walks it a little further round.
      let shake = 0, turned = 0; for (const at of BUZZ) { if (t > at && t < at + 0.62) shake = Math.sin(Math.PI * (t - at) / 0.62) ** 0.3; turned += Math.min(1, Math.max(0, (t - at) / 0.62)) * 0.055; }
      const lit = t < 3.2 ? 1 : t < 4.2 ? 0.8 : t < 9.3 ? 0.35 : t < 9.36 ? 0.1 : t < 11.2 ? 0.75 : Math.max(0, 0.75 - (t - 11.2) * 2);
      phone.set(t < 3.7 ? 0 : 1, lit);
      const taken = t < 3.06 ? 0 : Math.min(1, (t - 3.06) / 0.16);
      lie.setFromAxisAngle(up.set(0, 1, 0), 0.5 + turned + shake * Math.sin(t * 190) * 0.006);
      spot.fromArray(LYING); spot.y += shake * 0.0008 * (1 + Math.sin(t * 230)); spot.x += shake * Math.sin(t * 210) * 0.0009;
      if (taken > 0) {
        const g = actor.grip.L; up.fromArray(g.at); root.worldToLocal(up); spot.lerp(up, taken);
        // In the hand its long axis runs from the heel of the thumb to the fingertips, and the screen faces out of the palm.
        grip.set(g.q); q.set(grip[0], grip[1], grip[2], grip[3]); held.copy(into).multiply(q).multiply(inHand); lie.slerp(held, taken);
      }
      phone.object.position.copy(spot); phone.object.quaternion.copy(lie);
      up.set(0, 1, 0).applyQuaternion(lie); const light = up.clone(); spot.addScaledVector(up, 0.03); root.localToWorld(spot); light.applyQuaternion(root.quaternion);
      lamp.set({ position: [spot.x, spot.y, spot.z], direction: [light.x, light.y, light.z], angle: 1.25, softness: 0.9, candela: lit * 5.5 });
      blanket.update(actor.joints, number(edge, t), dt);
    },
    dispose() { lamp.remove(); phone.dispose(); blanket.mesh.geometry.dispose(); },
  };
}
/** The phone in a left hand at rest: fingers along `forward`, thumb's side along `fist`. Worked out from the rig's own rest pose. */
const inHand = (() => {
  const f = new T.Vector3(-0.054, -0.062, -0.067).normalize(), n = new T.Vector3(0.0, 0.0, 0.0), side_ = new T.Vector3(-0.518 + 0.547, 0.999 - 1.021, -0.373 + 0.253).normalize();
  n.copy(f).cross(side_).normalize(); // out of the palm of the left hand
  const long = f.clone().multiplyScalar(0.8).addScaledVector(side_, 0.6).normalize(), z = long.clone().negate(), y = n, x = y.clone().cross(z).normalize(); z.copy(x).cross(y);
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z));
})();
