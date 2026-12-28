import { Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import { vehicles } from '../../vehicles/api.ts';
import { Deck } from '../motion/deck.ts';
import type { Man } from './march.ts';
import type { Rig } from './rig.ts';

// The garage transmits a single phase over ten ticks of loading, 21 of flight and
// fifteen of landing. Work in the man's own coordinates (-Z forward), then turn him.
const up = new Vector3(0, 1, 0), x = new Vector3(1, 0, 0);
const yaw = new Quaternion(), pitch = new Quaternion(), turn = new Quaternion();
const origin = new Vector3(), bind = new Vector3(), aim = new Vector3();
const deck = new Matrix4(), inverse = new Matrix4(), flat = new Quaternion(), local = new Vector3(), anchor = new Vector3();
const balance = new WeakMap<Man, Deck>();
/** Sample acceleration once per picture, independently of the number of skinning passes. */
export function supportOnCab(m: Man, dt: number) {
  if (m.truck === undefined || m.anim === 16 && m.phase < 32 / 46 || !vehicles.frame(m.truck, deck)) return;
  let d = balance.get(m);
  if (!d) balance.set(m, d = new Deck());
  const e = deck.elements;
  d.step(dt, [e[12], e[13], e[14]], [e[0], e[1], e[2]], [e[4], e[5], e[6]], [e[8], e[9], e[10]]);
}

const facing = new WeakMap<Man, Quaternion>();
const smooth = (a: number, b: number, phase: number) => {
  const t = Math.min(1, Math.max(0, (phase - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Override the climbing cycle on the way onto the running board or cab. Keep the boots
 * planted through the push and compression. Right fist takes the load, shield stays out. */
export function board(rig: Rig, m: Man, truck = m.truck !== undefined && vehicles.frame(m.truck, deck) ? deck : undefined) {
  const { rest, p, q, parents } = rig, h = m.outfit.look.height, t = m.anim === 16 ? m.phase * 46 - 1 : 46;
  // The wire returns to kneel after compression. The cut follows 31 ticks
  // of warning and meets the player five ticks into attackHigh.
  const beat = m.elapsed * 30;
  const wind = m.anim === 3 ? smooth(8, 29, beat) : m.anim === 5 ? 1 - smooth(0, 5, beat) : 0;
  const cut = m.anim === 5 ? smooth(0, 5, beat) * (1 - smooth(5, 10, beat)) : 0;
  const weight = smooth(-1, 4, t);
  const load = smooth(-1, 5, t) * (1 - smooth(5, 10, t));
  const knees = smooth(10, 21, t) * (1 - smooth(21, 31, t));
  const land = smooth(26, 34, t) * (1 - smooth(39, 46, t));
  const guard = smooth(39, 46, t);
  const brace = m.anim === 14 ? Math.sin(Math.min(1, beat / 45) * Math.PI) : 0;
  const d = balance.get(m), sway = guard * (d?.x ?? 0), fore = guard * (d?.z ?? 0);
  const drop = 0.24 * load + 0.525 * land + (0.33 + (d?.drop ?? 0) * 0.85 - 0.12 * wind + 0.05 * cut + 0.05 * brace) * guard;
  const back = 0.15 * load + 0.22 * land + (0.17 + 0.18 * fore - 0.09 * cut) * guard;
  const lean = 0.13 + 0.53 * load + 0.32 * knees + 1.17 * land + (0.55 + 0.58 * fore - 0.4 * wind + 0.27 * cut + 0.15 * brace) * guard;
  yaw.setFromAxisAngle(up, m.yaw);
  anchor.fromArray(m.position);
  if (truck && t > 9) {
    // Turn in the air. After contact the soles belong to the pitched, sprung
    // pickup mesh, independent of travel speed or a switch of nearest player.
    local.copy(anchor).applyMatrix4(inverse.copy(truck).invert());
    const roof = local.y > 1.2;
    flat.setFromRotationMatrix(truck);
    turn.setFromAxisAngle(up, Math.sign(local.x) * Math.PI / 2).premultiply(flat);
    yaw.slerp(turn, smooth(9, 19, t));
    if (roof) yaw.slerp(flat.multiply(turn.setFromAxisAngle(up, Math.PI)), smooth(17, 31, t));
    // The film can skip a snapshot. Limit even a catch-up frame to 14 degrees.
    const last = facing.get(m);
    if (last) yaw.copy(last.rotateTowards(yaw, 14 * Math.PI / 180));
    else facing.set(m, yaw.clone());
    if (!roof && t > 28) {
      // The simulation follows the course. The visible tread also follows
      // the suspension, so plant the boots in its sprung frame.
      local.set(Math.sign(local.x) * 1.36, 0.55, 1.7);
      anchor.lerp(local.applyMatrix4(truck), smooth(28, 31, t));
    } else if (roof && t > 28) {
      // Two places on the crown. Keep the outside boot inboard of the gutter.
      if (local.x < 0) local.set(-0.2, 1.805, -0.35);
      else local.set(0.455, 1.793, -0.2);
      anchor.lerp(local.applyMatrix4(truck), smooth(28, 31, t));
    }
  }
  origin.copy(rest[0]);
  origin.y -= drop;
  origin.z += back;
  origin.multiplyScalar(h).applyQuaternion(yaw).add(anchor);
  p[0].lerp(origin, weight);
  q[0].slerp(yaw, weight);
  for (let i = 1; i < rest.length; i++) {
    const parent = parents[i];
    p[i].subVectors(rest[i], rest[parent]).multiplyScalar(h).applyQuaternion(q[parent]).add(p[parent]);
    let angle = 0;
    if (i >= 1 && i <= 3 || i === 6 || i === 13 || i >= 36) angle = -lean;
    if (i === 4 || i === 5 || i === 28 || i === 29) angle = -lean * 0.48;
    if (i >= 20 && i <= 27) {
      // Solve the two links in the sagittal plane using their actual projected lengths.
      // The leading knee folds higher and the trailing ankle swings behind.
      const left = i < 24, hip = left ? 20 : 24, limb = i - hip;
      if (limb < 2) {
        const a = bind.subVectors(rest[hip + 1], rest[hip]), top = Math.hypot(a.y, a.z), thigh = Math.atan2(-a.z, -a.y);
        const b = aim.subVectors(rest[hip + 2], rest[hip + 1]), low = Math.hypot(b.y, b.z), shin = Math.atan2(-b.z, -b.y);
        const dy = rest[hip].y - rest[hip + 2].y - drop - knees * (left ? 0.48 : 0.28);
        const dz = rest[hip].z - rest[hip + 2].z + back + knees * (left ? 0.21 : -0.23);
        const length = Math.hypot(dy, dz);
        const bend = Math.acos(Math.min(1, (length * length - top * top - low * low) / (2 * top * low)));
        const forward = Math.atan2(dz, dy) + Math.atan2(low * Math.sin(bend), top + low * Math.cos(bend));
        angle = limb ? forward - bend - shin : forward - thigh;
      } else angle = -0.38 * knees;
    }
    if (i === 7 || i === 8 || i === 14 || i === 15) {
      bind.subVectors(rest[i + 1], rest[i]).normalize();
      if (i === 7) aim.set(-0.54 - knees + 1.4 * sway, -0.64 + 0.65 * brace - 1.2 * fore, -0.15 - 0.18 * guard);
      if (i === 8) aim.set(0.22 - sway, 0.14 + knees * 0.4 + 0.34 * guard - 0.32 * brace, -0.77);
      if (i === 14) aim.set(0.44 * (1 - land) - 0.28 * cut, -0.86 + 1.27 * wind + 0.37 * cut, load * 0.63 - knees * 0.55 + 0.45 * wind - 0.9 * cut);
      if (i === 15) aim.set(0.05 + 0.22 * guard - 0.16 * brace - 0.42 * cut, -0.22 - land + 0.32 * guard - 0.18 * brace + 0.84 * wind - 0.75 * cut, -0.75 + 0.62 * land + 0.39 * wind);
      turn.setFromUnitVectors(bind, aim.normalize()).premultiply(yaw);
    } else if (i === 31 || i === 30 || i >= 9 && i <= 12 || i >= 16 && i <= 19) {
      turn.copy(q[parent]);
    } else turn.multiplyQuaternions(yaw, pitch.setFromAxisAngle(x, angle));
    q[i].slerp(turn, weight);
  }
}
