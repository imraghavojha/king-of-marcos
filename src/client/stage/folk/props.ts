import * as T from 'three/webgpu';
import type { Seen } from './troupe.ts';

const MOST = 12;
const at = new T.Vector3(), head = new T.Vector3(), x = new T.Vector3(), y = new T.Vector3(), z = new T.Vector3(), place = new T.Matrix4();

/** What people hold. The phone faces whoever holds it; its light on the face is what one sees of it at night. */
export class Props {
  private readonly phone: T.InstancedMesh;
  private readonly glass: T.InstancedMesh;
  private readonly bag: T.InstancedMesh;
  constructor(group: T.Object3D) {
    const make = (g: T.BufferGeometry, m: T.Material, name: string) => {
      const mesh = new T.InstancedMesh(g, m, MOST);
      mesh.name = name;
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.castShadow = name === 'Bags';
      group.add(mesh);
      return mesh;
    };
    this.phone = make(new T.BoxGeometry(0.074, 0.152, 0.009), new T.MeshStandardMaterial({ color: 0x15161a, roughness: 0.35 }), 'Phones');
    const screen = new T.PlaneGeometry(0.067, 0.144).translate(0, 0, 0.0052);
    this.glass = make(screen, new T.MeshStandardMaterial({ color: 0x050608, emissive: 0x9fc4ff, emissiveIntensity: 90, roughness: 0.1 }), 'Phone screens');
    // A sports bag, hanging from its handles.
    const bag = new T.CapsuleGeometry(0.115, 0.27, 5, 14).rotateX(Math.PI / 2).scale(0.9, 1, 1).translate(0, -0.25, 0),
      p = bag.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, Math.max(p.getY(i), -0.345) + 0.006 * Math.sin(p.getZ(i) * 60 + p.getX(i) * 25));
    bag.computeVertexNormals();
    this.bag = make(bag, new T.MeshStandardMaterial({ color: 0x39424a, roughness: 0.92 }), 'Bags');
  }
  flush(list: { seen: Seen; far: number }[], origin: ArrayLike<number>) {
    let phones = 0,
      bags = 0;
    for (const { seen, far } of list) {
      const { body, world } = seen,
        held = body.holds;
      if (!held || far > 34) continue;
      const point = (out: T.Vector3, i: number) => out.fromArray(body.p, i * 3).multiplyScalar(body.tall).applyMatrix4(world);
      // Between the roots and the middle joints of the right hand's fingers.
      point(at, 17).add(point(head, 18)).multiplyScalar(0.5);
      if (held === 'phone' && phones < MOST) {
        point(head, 5);
        head.y += 0.07;
        z.copy(head).sub(at).normalize();
        x.set(0, 1, 0).cross(z).normalize();
        y.copy(z).cross(x);
        // It lies in the hand, a little towards the face.
        at.addScaledVector(z, 0.022).addScaledVector(y, 0.035);
        place.makeBasis(x, y, z).setPosition(at.x - origin[0], at.y - origin[1], at.z - origin[2]);
        this.phone.setMatrixAt(phones, place);
        this.glass.setMatrixAt(phones++, place);
      } else if (held === 'bag' && bags < MOST) {
        const e = world.elements;
        x.set(e[0], 0, e[2]).normalize();
        z.set(e[8], 0, e[10]).normalize();
        y.set(0, 1, 0);
        place.makeBasis(x, y, z).setPosition(at.x - origin[0], at.y - origin[1], at.z - origin[2]);
        this.bag.setMatrixAt(bags++, place);
      }
    }
    for (const [mesh, n] of [[this.phone, phones], [this.glass, phones], [this.bag, bags]] as const) {
      mesh.count = n;
      mesh.visible = n > 0;
      if (n) mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
