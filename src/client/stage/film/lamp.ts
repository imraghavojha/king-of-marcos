import * as T from 'three/webgpu';
import type { Vec3 } from '../../../shared/types.ts';
import { render, surface, type LocalLight } from '../../render/api.ts';

/** A clip-on reading lamp on the head of bed 1, left on all night. It is the one warm light in the room, and the face of the opening. */
export class BedLamp {
  readonly object = new T.Group(); private readonly light: LocalLight; private readonly bulb = new T.MeshStandardNodeMaterial({ color: 0x2a2118, emissive: 0xffb469, emissiveIntensity: 5200 }); private readonly inside: T.MeshStandardNodeMaterial;
  constructor(at: Vec3, yaw: number) {
    const enamel = surface(new T.MeshStandardNodeMaterial({ color: 0x7a2c22, roughness: 0.38 }), { sheltered: true, porosity: 0.1 }), steel = surface(new T.MeshStandardNodeMaterial({ color: 0x8d8b86, roughness: 0.4, metalness: 1 }), { sheltered: true, porosity: 0 });
    this.inside = new T.MeshStandardNodeMaterial({ color: 0xe9dcc4, roughness: 0.7, side: T.BackSide, emissive: 0xffb066, emissiveIntensity: 160 });
    const add = (g: T.BufferGeometry, m: T.Material, x: number, y: number, z: number, tilt = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.x = tilt; o.castShadow = m === steel; o.receiveShadow = true; this.object.add(o); return o; };
    // Clamp on the board, a bent neck, and a shade that looks down at the pillow.
    add(new T.BoxGeometry(0.035, 0.05, 0.06), steel, 0, 0, 0); const neck = new T.CatmullRomCurve3([[0, 0.02, 0], [0, 0.12, -0.01], [0, 0.2, 0.03], [0, 0.225, 0.1]].map((p) => new T.Vector3(...(p as Vec3)))); add(new T.TubeGeometry(neck, 14, 0.006, 8), steel, 0, 0, 0);
    const shade = [[0.018, 0.05], [0.026, 0.045], [0.036, 0.02], [0.054, -0.025], [0.066, -0.06]].map(([r, y]) => new T.Vector2(r, y)), g = new T.LatheGeometry(shade, 28);
    add(g, enamel, 0, 0.2, 0.13, -0.55); add(g, this.inside, 0, 0.2, 0.13, -0.55); add(new T.SphereGeometry(0.021, 14, 10), this.bulb, 0, 0.187, 0.137);
    this.object.position.fromArray(at); this.object.rotation.y = yaw; this.object.name = 'Bed lamp'; this.object.updateMatrixWorld(true);
    const spot = this.object.localToWorld(new T.Vector3(0, 0.16, 0.155)), down = new T.Vector3(0, -1, 0.62).normalize().applyQuaternion(this.object.quaternion);
    this.light = render.lights.add({ position: [spot.x, spot.y, spot.z], direction: [down.x, down.y, down.z], angle: 1.32, softness: 0.85, color: 0xffab5e, candela: 17, radius: 4.2, shadow: true });
  }
  on(lit: boolean) { this.light.candela = lit ? 17 : 0; this.bulb.emissiveIntensity = lit ? 5200 : 0; this.inside.emissiveIntensity = lit ? 160 : 0; }
  dispose() { this.object.removeFromParent(); this.light.remove(); }
}
