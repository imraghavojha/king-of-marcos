import * as T from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Seen } from './troupe.ts';

const MOST = 12;
const at = new T.Vector3(), head = new T.Vector3(), x = new T.Vector3(), y = new T.Vector3(), z = new T.Vector3(), place = new T.Matrix4(), turn = new T.Quaternion(), turned = new T.Quaternion();
const clampTo = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Lines of a play, too small to read: two columns, some of them struck out. */
function writing() {
  const w = 128, h = 88, data = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const u = i % w, v = (i / w) | 0, col = u % 64, row = v % 6, n = (v / 6) | 0, long = 18 + ((n * 37 + (u >> 6) * 11) % 34), ink = v > 6 && v < h - 6 && col > 7 && col < 7 + long && row < 2 && (col * 7 + n * 5) % 11 > 1, fold = u > 61 && u < 67;
    data.set(ink ? [70, 62, 58, 255] : fold ? [180, 176, 168, 255] : [255, 255, 255, 255], i * 4);
  }
  const map = new T.DataTexture(data, w, h);
  map.colorSpace = T.SRGBColorSpace;
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

/** What people hold. The phone faces whoever holds it; its light on the face is what one sees of it at night. */
export class Props {
  private readonly phone: T.InstancedMesh;
  private readonly glass: T.InstancedMesh;
  private readonly bag: T.InstancedMesh;
  private readonly case: T.InstancedMesh;
  private readonly script: T.InstancedMesh;
  private readonly bread: T.InstancedMesh;
  constructor(group: T.Object3D) {
    const make = (g: T.BufferGeometry, m: T.Material, name: string) => {
      const mesh = new T.InstancedMesh(g, m, MOST);
      mesh.name = name;
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.castShadow = name === 'Bags' || name === 'Suitcases' || name === 'Scripts' || name === 'Bread';
      group.add(mesh);
      return mesh;
    };
    this.phone = make(new T.BoxGeometry(0.074, 0.152, 0.009), new T.MeshStandardMaterial({ color: 0x15161a, roughness: 0.35 }), 'Phones');
    const screen = new T.PlaneGeometry(0.067, 0.144).translate(0, 0, 0.0052);
    this.glass = make(screen, new T.MeshStandardMaterial({ color: 0x050608, emissive: 0x9fc4ff, emissiveIntensity: 90, roughness: 0.1 }), 'Phone screens');
    // An open script: two leaves that fall away from the fold, a little curled. The words are on the side of +z.
    const page = new T.PlaneGeometry(0.29, 0.2, 14, 4), leaf = page.attributes.position;
    for (let i = 0; i < leaf.count; i++) { const u = Math.abs(leaf.getX(i)) / 0.145; leaf.setZ(i, 0.034 * Math.sin(u * 2.1) - 0.026 * u + 0.004 * u * Math.sin(leaf.getY(i) * 22)); }
    page.computeVertexNormals();
    this.script = make(page, new T.MeshStandardMaterial({ color: 0xcfc6b2, roughness: 0.95, side: T.DoubleSide, map: writing() }), 'Scripts');
    // Half of a small dark loaf, torn: the crust round and dull, the torn side pale and rough. That side looks to +x.
    const half = new T.SphereGeometry(0.052, 16, 10), h = half.attributes.position, crust = new Float32Array(h.count * 3);
    for (let i = 0; i < h.count; i++) {
      const u = h.getX(i), torn = u > 0.012, rough = 0.004 * Math.sin(h.getY(i) * 260) * Math.sin(h.getZ(i) * 310 + 1);
      h.setXYZ(i, torn ? 0.012 + rough : u, h.getY(i) * 0.72, h.getZ(i) * 0.95);
      crust.set(torn ? [0.62, 0.5, 0.33] : [0.2, 0.1, 0.04], i * 3);
    }
    half.setAttribute('color', new T.BufferAttribute(crust, 3));
    half.computeVertexNormals();
    this.bread = make(half, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 'Bread');
    // A sports bag, hanging from its handles.
    const bag = new T.CapsuleGeometry(0.115, 0.27, 5, 14).rotateX(Math.PI / 2).scale(0.9, 1, 1).translate(0, -0.25, 0),
      p = bag.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, Math.max(p.getY(i), -0.345) + 0.006 * Math.sin(p.getZ(i) * 60 + p.getX(i) * 25));
    bag.computeVertexNormals();
    // Two straps meet where the hand is.
    const strap = (z: number, x: number) => new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(x, -0.15, -z), new T.Vector3(x * 0.4, -0.03, -z * 0.55), new T.Vector3(0, 0, 0), new T.Vector3(x * 0.4, -0.03, z * 0.55), new T.Vector3(x, -0.15, z)]), 18, 0.0085, 6);
    // An old leather case with worn corners, lying from its handle away from whoever pulls: the handle is at 0, the case along -y.
    const side = new T.BoxGeometry(0.44, 0.6, 0.19, 10, 12, 6).translate(0, -0.345, 0),
      c = side.attributes.position;
    for (let i = 0; i < c.count; i++) {
      const u = c.getX(i) / 0.22, v = (c.getY(i) + 0.345) / 0.3, w = c.getZ(i) / 0.095, round = Math.max(0, Math.hypot(Math.max(0, Math.abs(u) - 0.86) / 0.14, Math.max(0, Math.abs(v) - 0.9) / 0.1, Math.max(0, Math.abs(w) - 0.72) / 0.28) - 1);
      c.setXYZ(i, c.getX(i) * (1 - round * 0.045), -0.345 + (c.getY(i) + 0.345) * (1 - round * 0.035), c.getZ(i) * (1 - round * 0.09) + Math.sign(w) * 0.006 * (1 - u * u) * (1 - v * v) - (Math.abs(Math.abs(u) - 0.5) < 0.09 ? 0 : Math.sign(w) * 0.003));
    }
    side.computeVertexNormals();
    const loop = new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-0.085, -0.05, 0), new T.Vector3(-0.075, -0.006, 0), new T.Vector3(0, 0, 0), new T.Vector3(0.075, -0.006, 0), new T.Vector3(0.085, -0.05, 0)]), 16, 0.012, 7);
    this.case = make(mergeGeometries([side, loop])!, new T.MeshStandardMaterial({ color: 0x4a3020, roughness: 0.62 }), 'Suitcases');
    this.bag = make(mergeGeometries([bag, strap(0.13, 0.035), strap(0.13, -0.035)])!, new T.MeshStandardMaterial({ color: 0x39424a, roughness: 0.92 }), 'Bags');
  }
  flush(list: { seen: Seen; far: number }[], origin: ArrayLike<number>) {
    let phones = 0,
      bags = 0,
      cases = 0,
      scripts = 0,
      loaves = 0;
    for (const { seen, far } of list) {
      const { body, world } = seen,
        held = body.holds;
      if (!held || far > 34) continue;
      const { grips } = body.motion;
      if (!grips) continue;
      /** The middle of what a hand has closed on, and how the hand lies, in the world. */
      const inside = (out: T.Vector3, name: 'phone' | 'handle' | 'cloth', left = false) => {
        const h = left ? 9 : 16,
          [a, b, c] = grips[name].place,
          k = body.size(h);
        out.set(left ? -a : a, b, c).multiplyScalar(k).applyQuaternion(turn.fromArray(body.q, h * 4));
        return out.add(head.fromArray(body.p, h * 3)).multiplyScalar(body.tall).applyMatrix4(world);
      };
      turned.setFromRotationMatrix(world);
      if (held === 'phone' && phones < MOST) {
        // It lies in the hand as the fingers were made to close. The wrist has turned it to the face, see body.ts.
        inside(at, 'phone');
        z.fromArray(grips.axes.out).applyQuaternion(turn).applyQuaternion(turned);
        y.fromArray(grips.axes.s).applyQuaternion(turn).applyQuaternion(turned);
        x.copy(y).cross(z);
        place.makeBasis(x, y, z).setPosition(at.x - origin[0], at.y - origin[1], at.z - origin[2]);
        this.phone.setMatrixAt(phones, place);
        this.glass.setMatrixAt(phones++, place);
      } else if (held === 'bag' && bags < MOST) {
        const e = world.elements;
        inside(at, 'handle');
        x.set(e[0], 0, e[2]).normalize();
        z.set(e[8], 0, e[10]).normalize();
        y.set(0, 1, 0);
        place.makeBasis(x, y, z).setPosition(at.x - origin[0], at.y - origin[1], at.z - origin[2]);
        this.bag.setMatrixAt(bags++, place);
      } else if (held === 'case' && cases < MOST) {
        // Its far end drags on the ground, in front of whoever pulls it.
        const e = world.elements,
          right = inside(at, 'handle').clone();
        inside(at, 'handle', true).add(right).multiplyScalar(0.5);
        const high = clampTo(at.y - (seen.floor ?? e[13]) - 0.05, 0.02, 0.62),
          out = Math.sqrt(0.65 * 0.65 - high * high);
        z.set(-e[8], 0, -e[10]).normalize();
        y.set(-z.x * out, high, -z.z * out).normalize();
        x.set(e[0], 0, e[2]).normalize();
        z.copy(x).cross(y);
        place.makeBasis(x, y, z).setPosition(at.x - origin[0], at.y - origin[1], at.z - origin[2]);
        this.case.setMatrixAt(cases++, place);
      } else if (held === 'bread' && loaves + 1 < MOST) {
        // A half in each hand. Until it is torn the two lie against each other, because the hands do.
        const right = inside(at, 'handle').clone(), left = inside(at, 'handle', true).clone();
        x.copy(right).sub(left).normalize();
        y.set(0, 1, 0).addScaledVector(x, -x.y).normalize();
        z.copy(x).cross(y);
        for (const side of [-1, 1]) {
          const p = side < 0 ? left : right;
          place.makeBasis(side < 0 ? x : x.clone().negate(), y, side < 0 ? z : z.clone().negate()).setPosition(p.x - origin[0], p.y - origin[1] + 0.03, p.z - origin[2]);
          this.bread.setMatrixAt(loaves++, place);
        }
      } else if (held === 'script' && scripts < MOST) {
        // Between both hands, its lower corners in the fingers, and turned to the eyes.
        const right = inside(at, 'cloth').clone();
        inside(at, 'cloth', true);
        x.copy(right).sub(at).normalize();
        at.add(right).multiplyScalar(0.5);
        z.fromArray(body.p, 15).multiplyScalar(body.tall).applyMatrix4(world).sub(at);
        z.addScaledVector(x, -z.dot(x)).normalize();
        y.copy(z).cross(x);
        at.addScaledVector(y, 0.045);
        place.makeBasis(x, y, z).setPosition(at.x - origin[0], at.y - origin[1], at.z - origin[2]);
        this.script.setMatrixAt(scripts++, place);
      }
    }
    for (const [mesh, n] of [[this.phone, phones], [this.glass, phones], [this.bag, bags], [this.case, cases], [this.script, scripts], [this.bread, loaves]] as const) {
      mesh.count = n;
      mesh.visible = n > 0;
      if (n) mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
