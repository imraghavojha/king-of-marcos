import * as T from 'three/webgpu';
import type { ClientContext } from '../core/context.ts';
import type { PlayerState } from '../../shared/types.ts';
import type { Raised } from '../core/uses.ts';

const skin = new T.Matrix4(),
  socket = new T.Vector3(),
  offset = new T.Vector3(),
  up = new T.Vector3(0, 1, 0);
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
  // The belly lies on the shoulder, outside the head. Preserve the old
  // grip for objects, which have their own origins.
  if (object.name.startsWith('stage/person:')) offset.set(-side * 0.115, 0.115, 0.167);
  else offset.set(-side * 0.092, 0.047, 0.258);
  offset.applyQuaternion(object.quaternion);
  object.position.copy(socket).add(offset);
}

/** Joint of the pack in the players' rig (characters/players/data.ts). It swings with the pack, so what is strapped to it does too. */
const PACK = 48;
/** Upright at the left side of the pack (15 cm from its middle, the bedroll below is 17 wide), its top leaning in a little and no higher than his ear; +y of the thing looks backwards. */
const STRAPPED = new T.Matrix4().compose(new T.Vector3(-0.172, 1.13, 0.2), new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2 + 0.07, 0, 0)).premultiply(new T.Quaternion().setFromEuler(new T.Euler(0, 0, -0.06))), new T.Vector3(1, 1, 1));
const whole = new T.Matrix4(), scale = new T.Vector3();
/** Something as long as an arm that lies along z, its top at -z: a wrecking bar. On the shoulder it went through the neck. */
export function slungPose(ctx: ClientContext, carrier: PlayerState, object: T.Object3D) {
  const body = ctx.scene.getObjectByName('player:' + carrier.id);
  const mesh = body?.children.find((o) => (o as T.SkinnedMesh).isSkinnedMesh) as T.SkinnedMesh | undefined;
  const matrices = mesh?.skeleton.boneMatrices;
  if (!body || !matrices) return shoulderPose(ctx, carrier, object);
  whole.copy(body.matrixWorld).multiply(skin.fromArray(matrices, 16 * PACK)).multiply(STRAPPED).decompose(object.position, object.quaternion, scale);
}

/** Its strap over the top of the pack, and the horn against its back (up to 37 cm behind his spine, and the horn is 12 thick), its mouth to his left. From there it comes round his side into his hand, and goes back the same way. */
const ACROSS = new T.Matrix4().makeTranslation(0, 1.4, 0.31).multiply(new T.Matrix4().makeRotationX(-0.4)), hand = new T.Vector3(), side = new T.Vector3(), turned = new T.Quaternion(), angles = new T.Euler(0, 0, 0, 'YXZ');
export function hornPose(ctx: ClientContext, carrier: PlayerState, object: T.Object3D, { k, hand: to }: Raised) {
  const body = ctx.scene.getObjectByName('player:' + carrier.id);
  const mesh = body?.children.find((o) => (o as T.SkinnedMesh).isSkinnedMesh) as T.SkinnedMesh | undefined;
  const matrices = mesh?.skeleton.boneMatrices;
  if (!body || !matrices) return shoulderPose(ctx, carrier, object);
  whole.copy(body.matrixWorld).multiply(skin.fromArray(matrices, 16 * PACK)).multiply(ACROSS).decompose(object.position, object.quaternion, scale);
  if (!to) return;
  const t = k * k * (3 - 2 * k), s = ctx.local?.state.id === carrier.id && ctx.local.shoulder === -1 ? 1 : -1;
  hand.fromArray(to.position); side.set(s * 0.6, 1.45, 0.1).applyMatrix4(body.matrixWorld);
  object.position.multiplyScalar((1 - t) ** 2).addScaledVector(side, 2 * t * (1 - t)).addScaledVector(hand, t * t);
  object.quaternion.slerp(turned.setFromEuler(angles.set(to.pitch ?? 0, to.yaw ?? 0, to.roll ?? 0)), t);
}

/** What he holds on to in a river, across his chest. His body says where it is, characters/players/stunts.ts. */
export function beamPose(ctx: ClientContext, carrier: PlayerState, object: T.Object3D) {
  const body = ctx.scene.getObjectByName('player:' + carrier.id), beam = body?.userData.beam?.() as Float32Array | undefined;
  object.visible = !!body && !!beam && beam[3] > 0.4;
  if (!body || !beam) return;
  object.rotation.set(-beam[2], body.rotation.y + Math.PI / 2, 0, 'YXZ');
  object.position.copy(offset.set(0, beam[0], beam[1]).applyAxisAngle(up, body.rotation.y).add(body.position));
}
