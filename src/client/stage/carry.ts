import * as T from 'three/webgpu';
import type { ClientContext } from '../core/context.ts';
import type { PlayerState } from '../../shared/types.ts';

const skin = new T.Matrix4(),
  socket = new T.Vector3(),
  offset = new T.Vector3();
const shoulder = { L: 7, R: 14 };
/** The player rig stores skin matrices, not bone objects. Map the shared
 * upper arm rest joint through its skin matrix and then into world space. */
export function shoulderPose(ctx: ClientContext, carrier: PlayerState, object: T.Object3D) {
  const local = ctx.local?.state.id === carrier.id ? ctx.local : null;
  const side = local?.shoulder === -1 ? 1 : -1;
  const body = ctx.scene.getObjectByName('player:' + carrier.id);
  const mesh = body?.children.find((o) => (o as T.SkinnedMesh).isSkinnedMesh) as T.SkinnedMesh | undefined;
  const matrices = mesh?.skeleton.boneMatrices;
  const yaw = body?.rotation.y ?? local?.yaw ?? carrier.yaw;
  if (body && matrices) {
    skin.fromArray(matrices, 16 * (side < 0 ? shoulder.L : shoulder.R));
    socket
      .set(side * 0.1887, 1.4098, -0.02)
      .applyMatrix4(skin)
      .applyMatrix4(body.matrixWorld);
  } else {
    socket.fromArray(local?.position ?? carrier.position);
    socket.y += carrier.stance === 'crouch' ? 0.98 : 1.41;
    socket.x += side * 0.19 * Math.cos(yaw);
    socket.z -= side * 0.19 * Math.sin(yaw);
  }
  object.rotation.set(0, yaw + Math.PI, 0);
  offset.set(-side * 0.092, 0.047, 0.258).applyQuaternion(object.quaternion);
  object.position.copy(socket).add(offset);
}
