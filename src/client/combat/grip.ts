import type { Object3D, Vector3 } from 'three/webgpu';
import type { WeaponId } from '../../shared/types.ts';

// The animator publishes the final wrist before combat advances recoil and
// magazine tilt. Move the parent, preserving the complete new local transform.
export function seatGrip(mount: Object3D | undefined, weapon: WeaponId, group: Object3D, root: Object3D, delta: Vector3) {
  const socket = mount?.userData.socket;
  if (!mount || socket?.weapon !== weapon) return;
  delta.fromArray(socket.grip).applyQuaternion(root.quaternion).add(root.position).applyQuaternion(group.quaternion);
  group.position.fromArray(socket.wrist).sub(delta);
  mount.position.copy(group.position);
}
