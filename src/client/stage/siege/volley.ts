import * as T from 'three/webgpu';
import type { Vec3 } from '../../../shared/types.ts';
import { edge } from '../../../../content/missions/13-bus-loop/bridge.ts';
import { Build, rand } from './build.ts';
import { skin } from './tower.ts';

/**
 * Arrows from the field that come over the wall while the bridge is down. Only for the eye: they land at both ends of the roof and far
 * behind, never in the lane where somebody could think he has been hit. They stay for a while, so the deck fills up.
 */
export class Volley {
  private readonly mesh: T.InstancedMesh; private readonly shots: { from: Vec3; to: Vec3; late: number; lasts: number; high: number }[] = [];
  private readonly m = new T.Matrix4(); private readonly q = new T.Quaternion(); private readonly v = new T.Vector3(); private readonly w = new T.Vector3(); private readonly one = new T.Vector3(1.5, 1.5, 1.25); private readonly ahead = new T.Vector3(0, 0, -1);
  constructor(scene: T.Object3D, count: number) {
    const b = new Build(0); b.rod('wood', 0x9a7a50, [[0, 0, 0.8], [0, 0, 0]], 0.022, 1, 4); b.rod('iron', 0x55524c, [[0, 0, 0], [0, 0, -0.09]], 0.034, 0.1, 4);
    for (const r of [[1, 0, 0], [0, 1, 0]] as Vec3[]) b.plate('cloth', 0xb4a98e, [0, 0, 0.7], [0, 0, 1], r, [[-0.1, -0.05], [0.07, -0.055], [0.1, 0.055], [-0.1, 0.05]], 0.004);
    this.mesh = new T.InstancedMesh(b.bake(), skin(), count); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.name = 'siege/arrows'; scene.add(this.mesh);
    const r = rand(77);
    for (let i = 0; i < count; i++) {
      const u = r(), a = u < 0.4 ? -22 + r() * 20 : u < 0.75 ? 28 + r() * 19 : -10 + r() * 55, o = u < 0.75 ? -2 - r() * 11 : -23 - r() * 11;
      // Twelve at a time, almost together.
      this.shots.push({ from: edge(6 + r() * 22, 24 + r() * 20, 15), to: edge(a, o, 24.93), late: Math.floor(i / 12) * 2.9 + r() * 0.55, lasts: 2.1 + r() * 0.35, high: 8 + r() * 3 });
    }
  }
  /** `t` seconds since the first of them, below 0 while there are none. */
  update(t: number) {
    this.mesh.visible = t > 0; if (t <= 0) return;
    this.shots.forEach(({ from, to, late, lasts, high }, i) => {
      const u = (t - late) / lasts; if (u < 0) return this.mesh.setMatrixAt(i, this.m.makeScale(0, 0, 0));
      const k = Math.min(1, u), rise = 4 * high * k * (1 - k), slope = 4 * high * (1 - 2 * k), at = (n: 0 | 1 | 2) => from[n] + (to[n] - from[n]) * k;
      this.v.set(at(0), at(1) + rise, at(2)); this.w.set(to[0] - from[0], to[1] - from[1] + slope, to[2] - from[2]).normalize();
      // It shivers when it has hit.
      if (u > 1 && u < 1.25) this.w.y += Math.sin(u * 160) * 0.05 * (1.25 - u) * 4;
      this.mesh.setMatrixAt(i, this.m.compose(this.v, this.q.setFromUnitVectors(this.ahead, this.w.normalize()), this.one));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  dispose() { this.mesh.removeFromParent(); this.mesh.dispose(); }
}
