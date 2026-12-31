import * as T from 'three/webgpu';
import type { ClientContext } from '../../../core/context.ts';
import { render, type LocalLight } from '../../../render/api.ts';
import type { Actor } from '../actor.ts';
import { Blanket } from '../blanket.ts';
import type { Scene, SetPiece } from '../film.ts';
import { Phone } from '../phone.ts';
import { number, type Key } from '../tracks.ts';
import { smooth } from '../../../characters/players/maths.ts';
import { wardrobe } from '../../../characters/players/api.ts';
import { BED, CLOSE, CONTROL, CUT, LYING, place, RISE, star, YAW } from './wake-acting.ts';

export const wake: Scene = {
  place, star, control: CONTROL, home: [RISE + 0.9, CONTROL + 0.35], facing: [YAW + Math.PI, -0.03],
  shots: [
    // Level with the pillow: the phone in front, and behind it a face that does not want to know.
    { at: 0, eye: [[0, [-12.24, 0.715, 17.61]], [CUT, [-12.21, 0.76, 17.61]]], look: [[0, [-11.1, 0.61, 17.47]], [1.2, [-11.1, 0.62, 17.47]], [2.1, [-11.1, 0.7, 17.48]], [CUT, [-11.32, 0.69, 17.51]]], lens: [[0, 33], [1.2, 32], [CUT, 43]], focus: [[0, LYING], [1.1, LYING], [1.8, [-11.13, 0.76, 17.45]], [CUT, [-11.2, 0.95, 17.5]]], range: 0.03, spread: 6, hand: 0.7 },
    // From the doorway, on his right: the window behind him, the lamp on this side of his face, the phone on the other. It comes
    // closer while he listens, lets him turn to the window, and is behind him when he stands. No cut until the player has him.
    { at: CUT,
      eye: [[CUT, [-12.66, 1.05, 17.36]], [CLOSE, [-12.4, 1.17, 17.3]], [RISE - 0.5, [-12.3, 1.22, 17.36]], [RISE + 0.7, [-12.42, 1.36, 17.2]], [CONTROL, [-12.5, 1.52, 16.95]]],
      look: [[CUT, [-11.56, 0.98, 17.72]], [4.5, [-11.62, 1.2, 18.3]], [CLOSE, [-11.66, 1.27, 18.28]], [RISE - 0.5, [-11.68, 1.28, 18.3]], [RISE + 0.7, [-11.85, 1.4, 18.9]], [CONTROL, [-12.05, 1.46, 20.4]]],
      lens: [[CUT, 34], [CLOSE, 25], [RISE - 0.5, 23.5], [CONTROL, 46]], focus: [[CUT, [-11.52, 1.0, 17.55]], [4.5, [-11.5, 1.2, 18.0]], [CLOSE, [-11.58, 1.33, 18.12]], [RISE, [-11.6, 1.33, 18.16]], [CONTROL, [-12, 1.5, 18.1]]], range: 0.07, spread: 6, hand: 1.2, grade: { stops: -0.85, contrast: 1.14, fill: 0.46 } },
  ],
  grade: { stops: -0.2, contrast: 1.22, saturation: 0.94, vignette: 0.36, grain: 0.35, fill: 0.04 }, linger: 12,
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

/** The light on his face from the cut on, in the room's own metres. The lamp stands beside his ear, square to the lens, and falls off across the cheek; its cone is narrow, so that shoulder and
 *  shirt stay in the night, and it needs its shadow, or it shines through the head. What comes from window and phone is cool and weak and has the front: eyes, nose and mouth can be read at about a third of the lit cheek. */
export const LIGHT = { face: [-11.6, 1.33, 18.16], lamp: { at: [-10.9, 1.45, 17.52], candela: 110, angle: 0.32, shadow: true }, window: { at: [-12.8, 1.45, 18.55], candela: 90, angle: 0.48 } };

const BUZZ = [0.25, 1.35, 2.45];
function dress(root: T.Group, _ctx: ClientContext): SetPiece {
  const blanket = new Blanket(BED, 0x26364f); root.add(blanket.mesh);
  const phone = new Phone('6:41'); root.add(phone.object);
  let lamp: LocalLight | null = null, dawn: LocalLight | null = null, warm: LocalLight | null = null, aimed: object | null = null;
  const spot = new T.Vector3(), q = new T.Quaternion(), into = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -YAW), lie = new T.Quaternion(), held = new T.Quaternion(), up = new T.Vector3(); const grip = new Float32Array(4);
  const edge: Key<number>[] = [[0, 17.72], [2.6, 17.72], [3.7, 18.0], [4.8, 18.42], [RISE, 18.45], [RISE + 0.7, 18.5]];
  const aim = (light: LocalLight | null, at: number[]): void => { spot.fromArray(at); up.fromArray(LIGHT.face).sub(spot).transformDirection(root.matrixWorld); root.localToWorld(spot); light?.set({ position: [spot.x, spot.y, spot.z], direction: [up.x, up.y, up.z] }); };
  return { stays: true,
    begin() { phone.object.visible = true; blanket.reset(); aimed = null; lamp = render.lights.add({ position: [0, -999, 0], color: 0xbfd6ff, candela: 0, radius: 1.8 });
      // What comes through the blinds. It is really there; the scene only needs more of it, for an edge on his shoulder.
      spot.set(-11.04, 1.75, 20.7); root.localToWorld(spot); up.set(-0.12, -0.25, -1).transformDirection(root.matrixWorld);
      dawn = render.lights.add({ position: [spot.x, spot.y, spot.z], direction: [up.x, up.y, up.z], angle: 1.2, softness: 0.9, color: 0x9db8e6, candela: 0, radius: 5, shadow: true }); wardrobe.wear('home', true);
      warm = render.lights.add({ position: [0, -999, 0], angle: 0.5, softness: 0.95, color: 0xffbd86, candela: 0, radius: 1.9 }); },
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
      lamp?.set({ position: [spot.x, spot.y, spot.z], direction: [light.x, light.y, light.z], angle: 1.45, softness: 0.95, candela: lit * 6 });
      // It goes with the camera, so the room never jumps.
      const leave = 1 - smooth(RISE + 0.6, CONTROL + 0.3, t); 
      // From the cut on the window lights the front of his face, cool, and the lamp has the other side. Moved behind the cut, where nobody sees it.
      if (t >= CUT && aimed !== LIGHT.window) { aimed = LIGHT.window; aim(dawn, LIGHT.window.at); dawn?.set({ angle: LIGHT.window.angle, color: 0xb9c6da }); aim(warm, LIGHT.lamp.at); warm?.set({ shadow: LIGHT.lamp.shadow, angle: LIGHT.lamp.angle }); }
      if (dawn) dawn.candela = (t < CUT ? 24 : LIGHT.window.candela) * leave; if (warm) warm.candela = t < CUT ? 0 : LIGHT.lamp.candela * (0.57 + 0.43 * smooth(CUT + 0.5, CUT + 1.6, t)) * leave;
      blanket.update(actor.joints, number(edge, t), dt);
    },
    end() { phone.object.visible = false; blanket.leave(18.5); lamp?.remove(); dawn?.remove(); warm?.remove(); lamp = dawn = warm = null; },
  };
}
/** The phone in a left hand at rest: fingers along `forward`, thumb's side along `fist`. Worked out from the rig's own rest pose. */
const inHand = (() => {
  const f = new T.Vector3(-0.054, -0.062, -0.067).normalize(), n = new T.Vector3(0.0, 0.0, 0.0), side_ = new T.Vector3(-0.518 + 0.547, 0.999 - 1.021, -0.373 + 0.253).normalize();
  n.copy(f).cross(side_).normalize(); // out of the palm of the left hand
  const long = f.clone().multiplyScalar(0.8).addScaledVector(side_, 0.6).normalize(), z = long.clone().negate(), y = n, x = y.clone().cross(z).normalize(); z.copy(x).cross(y);
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z));
})();
