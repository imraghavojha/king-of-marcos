import * as THREE from 'three/webgpu';

const MID = new THREE.Vector3(), TURN = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), SIDE = new THREE.Vector3(1, 0, 0);
/** Radians a picture may be turned after it was worked out. Who stands further out than that beside the picture has not been listed for it. */
const MOST = 0.2, /** Metres over his feet round which the lens goes. */ HIGH = 1.5, STEEP = 1.5;

/**
 * A picture was worked out one refresh ago, or two. What the hand has turned since then is added right before it is drawn: the lens goes round the player as the next step
 * will have it. Gives back how to undo it, because that step starts from where the camera was. Null: nothing has moved.
 */
export function turnLate(camera: THREE.PerspectiveCamera, feet: ArrayLike<number>, pitch: number, turn: readonly [number, number]): (() => void) | null {
  if (Math.abs(turn[0]) + Math.abs(turn[1]) < 1e-5) return null; const { position: p, quaternion: q } = camera, at = p.clone(), was = q.clone(), limit = (v: number, low: number, high: number): number => Math.max(low, Math.min(high, v));
  TURN.setFromAxisAngle(UP, limit(turn[0], -MOST, MOST)); MID.set(feet[0], feet[1] + HIGH, feet[2]); p.sub(MID).applyQuaternion(TURN).add(MID); q.premultiply(TURN).multiply(TURN.setFromAxisAngle(SIDE, limit(limit(turn[1], -MOST, MOST), Math.min(0, -STEEP - pitch), Math.max(0, STEEP - pitch)))); camera.updateMatrixWorld();
  return () => { p.copy(at); q.copy(was); camera.updateMatrixWorld(); };
}
