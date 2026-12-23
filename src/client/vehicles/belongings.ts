import * as THREE from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { surface } from '../render/api.ts';
import { Mood, type Parked } from './parked.ts';

// Front passenger hip points in cars.py. Set the objects on the forward part of the cushion.
const seats: Record<string, [number, number, number]> = {
  hatch90: [.35, .54, .12], economy: [.35, .57, .14], midsize00: [.37, .58, .14],
  fullsize90: [.4, .56, .16], compact10: [.36, .6, .12], midsize20: [.38, .6, .14],
  coupe: [.38, .54, .2], estate: [.37, .62, .14], suv00: [.38, .82, .12],
  crossover: [.38, .74, .12], boxcar: [.37, .7, .08], minivan: [.42, .78, -.12],
  truck10: [.44, 1, -.1], truck90: [.36, .82, .14], van: [.46, 1.02, -.62],
};

function piece(color: number, x: number, y: number, z: number, w: number, h: number, d: number, radius = 0, yaw = 0) {
  const g = radius ? new RoundedBoxGeometry(w, h, d, 1, radius) : new THREE.BoxGeometry(w, h, d);
  const rgb = new THREE.Color(color), colors = new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3);
  for (let i = 0; i < colors.count; i++) colors.setXYZ(i, rgb.r, rgb.g, rgb.b);
  g.setAttribute('color', colors);
  g.rotateY(yaw).translate(x, y, z);
  return g.index ? g.toNonIndexed() : g;
}

const paper = 0xe4dcc3, binding = 0x742832, strap = 0x25272a;
function contents() {
  return [
    // Open packing box with a folded sweater and a shipping label.
    [piece(0xab784a, 0, .104, 0, .34, .208, .31), piece(0x795034, 0, .21, 0, .323, .005, .295),
      piece(0xd1a46b, 0, .106, 0, .05, .215, .313), piece(paper, .171, .12, .024, .004, .062, .116),
      piece(0x4e687c, 0, .23, 0, .29, .086, .26, .036), piece(0x405970, .064, .272, 0, .132, .049, .26, .02)],
    // Textbook, notebook and loose handout.
    [piece(binding, 0, .031, 0, .246, .062, .306), piece(paper, .005, .031, 0, .24, .05, .301),
      piece(0x334d66, -.01, .079, 0, .203, .034, .268, 0, -.24), piece(paper, .01, .098, .04, .165, .003, .225, 0, .31),
      piece(0xd58e22, .054, .105, .016, .01, .01, .167, 0, -.45)],
    // Canvas backpack with a zip pocket and carry loop.
    [piece(0x344846, 0, .193, .02, .31, .386, .19, .059), piece(strap, 0, .132, -.075, .26, .188, .085, .038),
      piece(0x54665d, 0, .124, -.086, .25, .157, .081, .034), piece(0xbe8546, 0, .148, -.127, .054, .04, .005),
      ...[-1, 1].map(s => piece(strap, s * .056, .401, .02, .019, .048, .023)),
      piece(strap, 0, .425, .02, .131, .018, .023)],
  ];
}

/** Only the few passenger seats close enough to see through the glass. */
export class Belongings {
  private readonly batches: THREE.InstancedMesh[];
  private readonly local = new THREE.Matrix4();
  private readonly world = new THREE.Matrix4();
  private readonly tint = new THREE.Color();
  private readonly capacity = 32;
  private readonly reach: number;

  constructor(group: THREE.Group, low: boolean) {
    this.reach = low ? 7 : 14;
    const material = surface(new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: .86 }), { sheltered: true });
    this.batches = contents().map(parts => {
      const mesh = new THREE.InstancedMesh(mergeGeometries(parts)!, material, this.capacity);
      mesh.name = 'Passenger seat belongings';
      mesh.frustumCulled = false;
      mesh.count = 0;
      mesh.visible = false;
      mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    });
  }

  update(parked: Parked, eye: THREE.Vector3): void {
    for (const mesh of this.batches) mesh.count = 0;
    parked.near(eye.x, eye.z, this.reach, ({ at, body, model, seed, health, mood }) => {
      if (health <= 0 || (mood & (Mood.roof | Mood.side)) || seed % 5 >= 3) return;
      const distance = Math.hypot(at.x - eye.x, at.y - eye.y, at.z - eye.z);
      if (distance > this.reach) return;
      const seat = seats[model.name], mesh = this.batches[seed % 5];
      if (!seat || mesh.count >= this.capacity) return;
      const turn = ((seed >> 3) % 17 - 8) * .034;
      this.local.makeRotationY(turn).setPosition(seat[0], seat[1] - .042, seat[2] - .19);
      mesh.setMatrixAt(mesh.count, this.world.multiplyMatrices(body, this.local));
      this.tint.setHex([0xfffaf2, 0xe3e7ff, 0xffddbf, 0xe8f4dc][(seed >> 8) % 4]);
      mesh.setColorAt(mesh.count++, this.tint);
    });
    for (const mesh of this.batches) {
      mesh.visible = mesh.count > 0;
      if (mesh.visible) {
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor!.needsUpdate = true;
      }
    }
  }
}
