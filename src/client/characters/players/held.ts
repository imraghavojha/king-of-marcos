import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Junk as Found } from '../../../shared/toss.ts';
import { B } from './data.ts';
import type { Animator } from './animator.ts';
import { qmul, qturn, rotate } from './maths.ts';
import type { Rig } from './skeleton.ts';

// The one thing off the street a player can carry: in his free hand, or at his belt while the gun needs both. The same sizes as the ones that fly.
const paint = (g: THREE.BufferGeometry, color: number) => { const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
/** What he throws: off the street, or from his belt while his arm goes back. */
type Junk = Found | 'grenade';
const SHAPES: Record<Junk, () => THREE.BufferGeometry> = {
  bottle: () => paint(new THREE.LatheGeometry([[0, -0.13], [0.033, -0.13], [0.037, -0.122], [0.037, 0.02], [0.031, 0.048], [0.0155, 0.085], [0.0135, 0.122], [0.0165, 0.125], [0.0165, 0.138], [0.010, 0.14]].map(([x, y]) => new THREE.Vector2(x, y)), 16), 0x3f6b34),
  brick: () => paint(new THREE.BoxGeometry(0.10, 0.21, 0.07), 0x9a4a33),
  // The same size as the one that flies (combat/projectiles.ts), the lever along the palm.
  grenade: () => mergeGeometries([paint(new THREE.LatheGeometry([[0, -0.05], [0.02, -0.047], [0.033, -0.03], [0.036, -0.005], [0.032, 0.02], [0.018, 0.036], [0.012, 0.04], [0.012, 0.055], [0, 0.057]].map(([x, y]) => new THREE.Vector2(x, y)), 14).toNonIndexed(), 0x3d4a2c), paint(new THREE.BoxGeometry(0.012, 0.075, 0.006).translate(0.034, 0.012, 0).toNonIndexed(), 0x8a8a80)]),
  // A phone taped to three firecrackers, its screen lit.
  phone: () => mergeGeometries([...[-0.034, 0, 0.034].map((x) => paint(new THREE.CylinderGeometry(0.018, 0.018, 0.21, 10).translate(x, 0, 0), 0xa8322b)), paint(new THREE.BoxGeometry(0.112, 0.044, 0.04), 0x2b2b2b), paint(new THREE.BoxGeometry(0.068, 0.14, 0.012).translate(0, 0, 0.026), 0x17191d), paint(new THREE.BoxGeometry(0.058, 0.118, 0.003).translate(0, 0, 0.034), 0xbfe4ff)]),
};
const shapes = new Map<Junk, THREE.BufferGeometry>(); let glass: THREE.Material | null = null, dull: THREE.Material | null = null;
const q = new Float32Array(4), v = new Float32Array(3), UPRIGHT = [0, 1, 0], FRONT = [0, 0, -1], hand = new THREE.Quaternion(), belt = new THREE.Quaternion(), at = new THREE.Vector3(), hip = new THREE.Vector3(), HANG = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0, 0.1));

// The first pickup used to compile its material on the frame in which
// the hand closed. Prepare the same shapes and materials under the title.
export function heldMesh(what: Junk): THREE.Mesh {
  let g = shapes.get(what);
  if (!g) shapes.set(what, g = SHAPES[what]());
  const material = what === 'brick'
    ? dull ??= new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.85 })
    : glass ??= new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.12 });
  const mesh = new THREE.Mesh(g, material);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.name = `held ${what}`;
  return mesh;
}

export class Held {
  private mesh: THREE.Mesh | null = null; private what: Junk | null = null;
  /** Puts the thing where the pose has the hand, in the body's own frame. */
  update(what: Junk | null, a: Animator, rig: Rig, group: THREE.Group) {
    if (what !== this.what) {
      this.what = what; if (this.mesh) { group.remove(this.mesh); this.mesh = null; }
      if (what) {
        this.mesh = heldMesh(what);
        group.add(this.mesh);
      }
    }
    if (!this.mesh) return;
    const { pose, junk } = a, S = junk.hand, h = B[`hand${S}`], k = junk.held, s = S === 'L' ? -1 : 1;
    // Its length lies along the closed fist, the neck of the bottle towards the thumb.
    qturn(q, 0, UPRIGHT, FRONT, rig.fist[S][0], rig.fist[S][1], rig.fist[S][2], rig.forward[S][0], rig.forward[S][1], rig.forward[S][2]); qmul(q, 0, pose.q, h * 4, q, 0); hand.fromArray(q); rotate(v, 0, pose.q, h * 4, rig.grip[S][0], rig.grip[S][1], rig.grip[S][2]); at.set(pose.p[h * 3] + v[0], pose.p[h * 3 + 1] + v[1], pose.p[h * 3 + 2] + v[2]);
    rotate(v, 0, pose.q, 0, s * 0.205, 0.0, 0.055); hip.set(pose.p[0] + v[0], pose.p[1] + v[1], pose.p[2] + v[2]); belt.fromArray(pose.q, 0).multiply(HANG);
    this.mesh.position.lerpVectors(hip, at, k); this.mesh.quaternion.slerpQuaternions(belt, hand, k);
  }
  dispose(group: THREE.Group) { if (this.mesh) group.remove(this.mesh); this.mesh = null; this.what = null; }
}
