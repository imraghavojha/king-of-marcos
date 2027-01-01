import { Euler, Quaternion, Vector3 } from 'three';
import type { Tip } from '../../shared/stage-set.ts';
import type { Vec3 } from '../../shared/types.ts';

const turn = new Quaternion(), own = new Quaternion(), axis = new Vector3(), from = new Vector3(), angles = new Euler();
interface Posed { key: string; model: string; position: Vec3; yaw: number; pitch?: number; roll?: number; ground?: boolean }
/**
 * What a car has knocked over is drawn as it falls and lies, and with it all that was fixed to it: the lamps of an arrow board, the flame of a brazier. A mission draws its things where they stand and need not know of it.
 * What is flat falls on its face or its back and not on its edge.
 */
export function fallen<N extends Posed>(n: N, tips: readonly Tip[]): N {
  for (const t of tips) {
    const [x, y, z] = t.foot, dx = n.position[0] - x, dy = n.position[1] - y, dz = n.position[2] - z;
    if (n.model === 'actor' || Math.hypot(dx, dz) > t.wide + 0.25 || dy < -0.4 || dy > t.high + 0.6) continue;
    const [, , , hx, , hz, yaw] = t.thing.boxes.reduce((a, b) => (b[3] * b[4] * b[5] > a[3] * a[4] * a[5] ? b : a)), flat = Math.max(hx, hz) > 2.5 * Math.min(hx, hz);
    let way = t.toward;
    if (flat) { const face = yaw + (hx > hz ? 0 : Math.PI / 2); way = Math.cos(way - face) >= 0 ? face : face + Math.PI; }
    // Lying on its back or its face it rests on what it is thick.
    const thick = flat ? Math.min(hx, hz) : Math.min(t.wide, t.high / 2), lift = thick * Math.sin(t.over);
    turn.setFromAxisAngle(axis.set(Math.cos(way), 0, -Math.sin(way)), t.over); from.set(dx, dy, dz).applyQuaternion(turn);
    own.setFromEuler(angles.set(n.pitch ?? 0, n.yaw, n.roll ?? 0, 'YXZ')).premultiply(turn); angles.setFromQuaternion(own, 'YXZ');
    return { ...n, position: [x + t.move[0] + from.x, y + t.move[1] + lift + from.y, z + t.move[2] + from.z], yaw: angles.y, pitch: angles.x, roll: angles.z, ground: false };
  }
  return n;
}
