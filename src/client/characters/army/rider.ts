import { Matrix4, Quaternion, Vector3, type SkinnedMesh } from 'three/webgpu';
import type { Rider } from './mounts.ts';

const oldStart = new Vector3(),
  oldMiddle = new Vector3(),
  oldEnd = new Vector3(),
  start = new Vector3(),
  middle = new Vector3(),
  end = new Vector3();
const axis = new Vector3(),
  pole = new Vector3(),
  v = new Vector3(),
  u = new Vector3(),
  origin = new Vector3(),
  seat = new Vector3(),
  one = new Vector3(1, 1, 1);
const transform = new Matrix4(),
  scratch = new Matrix4(),
  out = new Matrix4(),
  trunk = new Matrix4(),
  lift = new Matrix4();
const rotation = new Quaternion(),
  X = new Vector3(1, 0, 0),
  Y = new Vector3(0, 1, 0);

// Joints 0–27 are shared. Map the extensions in players/data.ts onto
// the same transform as the limb they dress. Shoulder caps take the upper
// arm's rotation even though their skeletal parent is the clavicle.
const skinDriver = Uint8Array.from({ length: 76 }, (_, bone) => bone);
skinDriver.set([5, 5, 16, 8, 0, 0, 0, 0, 3, 3, 3, 3, 9, 9, 9, 16, 16, 16, 8, 15, 3, 3, 0, 3], 28);
skinDriver.fill(9, 52, 63);
skinDriver[63] = 7;
skinDriver.fill(16, 64, 75);
skinDriver[75] = 14;
const deltas = Array.from({ length: 28 }, () => new Matrix4());
function segment(from: Vector3, to: Vector3, a: Vector3, b: Vector3) {
  rotation.setFromUnitVectors(u.subVectors(to, from).normalize(), v.subVectors(b, a).normalize());
  return transform.compose(a, rotation, one).multiply(scratch.makeTranslation(-from.x, -from.y, -from.z));
}

/** Both ends of this contact use the same saddle-space displacement.
 * On the rear, hands spread and drop to the sides of the rising neck. */
export function reinTravel(out: Vector3, side: number, open: number) {
  return out.set(side * 0.219 * open, -0.218 * open, -0.12 * open);
}

/** After the player animation update, adjust the shared skeleton's
 * skin palette only. The next animator step still sees its own unmodified pose.
 * `sat`: 0 while he still climbs, 1 in the saddle. Without it his shins went to the stirrups and his hands to the reins while he stood beside the horse. */
export function fitRider(body: Rider, rise: number, lean: number, aiming: boolean, open = 0, sat = 1) {
  const pose = body.posed ?? body.animator?.pose;
  if (sat <= 0) return;
  rise *= sat; lean *= sat; open *= sat;
  const palette = (body.group.children[0] as SkinnedMesh | undefined)?.skeleton?.boneMatrices;
  if (!pose || !palette) return;
  const p = pose.p;
  origin.fromArray(p);
  seat.copy(origin);
  seat.y += rise;
  seat.z -= rise * 0.54;
  lift.makeTranslation(seat.x - origin.x, seat.y - origin.y, seat.z - origin.z);
  trunk.compose(seat, rotation.setFromAxisAngle(X, -lean), one).multiply(scratch.makeTranslation(-origin.x, -origin.y, -origin.z));
  deltas[0].copy(lift);
  for (let i = 1; i < 20; i++) deltas[i].copy(trunk);
  for (let i = 0; i < 4; i++) {
    const leg = i < 2,
      side = i & 1 ? 1 : -1;
    const upper = leg ? (side < 0 ? 20 : 24) : side < 0 ? 7 : 14;
    oldStart.fromArray(p, upper * 3);
    oldMiddle.fromArray(p, (upper + 1) * 3);
    oldEnd.fromArray(p, (upper + 2) * 3);
    start.copy(oldStart).applyMatrix4(leg ? lift : trunk);
    if (leg) {
      end.set(side * 0.43, -0.018, -0.092);
      pole.set(side * 0.87, 0.19, -1.14);
    } else {
      end.copy(oldEnd);
      if (!aiming) end.add(v.set(side * 0.01, side < 0 ? -0.04 : -0.06, side < 0 ? 0.02 : -0.01)).add(reinTravel(v, side, open));
      pole.set(side * (0.8 + open * 0.32), -1 + open, 0.65 + open * 0.5);
    }
    if (sat < 1) end.lerp(v.copy(oldEnd).applyMatrix4(leg ? lift : trunk), 1 - sat);
    const a = oldStart.distanceTo(oldMiddle),
      b = oldMiddle.distanceTo(oldEnd);
    const length = Math.min(a + b - 0.001, Math.max(Math.abs(a - b) + 0.001, start.distanceTo(end)));
    axis.subVectors(end, start).normalize();
    const k = (a * a - b * b + length * length) / (2 * length);
    pole.addScaledVector(axis, -pole.dot(axis)).normalize();
    if (sat < 1) {
      // Knee and elbow come round from where they were, they do not flip.
      v.subVectors(oldMiddle, oldStart);
      v.addScaledVector(axis, -v.dot(axis));
      if (v.lengthSq() > 1e-6) pole.lerp(v.normalize(), 1 - sat).normalize();
    }
    middle
      .copy(start)
      .addScaledVector(axis, k)
      .addScaledVector(pole, Math.sqrt(Math.max(0, a * a - k * k)));
    end.copy(start).addScaledVector(axis, length);
    deltas[upper].copy(segment(oldStart, oldMiddle, start, middle));
    deltas[upper + 1].copy(segment(oldMiddle, oldEnd, middle, end));
    if (leg) {
      rotation
        .fromArray(pose.q, (upper + 2) * 4)
        .invert()
        .premultiply(newFoot.setFromAxisAngle(X, 0.095))
        .premultiply(yaw.setFromAxisAngle(Y, -side * 0.13));
      if (sat < 1) rotation.slerp(yaw.identity(), 1 - sat);
      transform.compose(end, rotation, one).multiply(scratch.makeTranslation(-oldEnd.x, -oldEnd.y, -oldEnd.z));
      deltas[upper + 2].copy(transform);
      deltas[upper + 3].copy(transform);
    } else {
      transform.makeTranslation(end.x - oldEnd.x, end.y - oldEnd.y, end.z - oldEnd.z);
      for (let j = upper + 2; j <= upper + 5; j++) deltas[j].copy(transform);
    }
  }
  for (let i = 0; i < Math.min(skinDriver.length, p.length / 3); i++) {
    const bone = skinDriver[i];
    out
      .fromArray(palette, 16 * i)
      .premultiply(deltas[bone])
      .toArray(palette, 16 * i);
  }
}
const newFoot = new Quaternion(),
  yaw = new Quaternion();
