import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import { nits, render, softEdge, surfaceNoise, type LocalLight } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';
import { frame } from '../../render/uniforms.ts';
import type { Vec3 } from '../../../shared/types.ts';

const { attribute, uv, vec2, vec3, float, mix, smoothstep, positionLocal, cameraPosition } = tsl;
export interface Blaze { at: Vec3; size: number; seed: number }

/** Fires that stand for the whole evening. Tongues are torn out of noise that climbs, two sheets to a fire, turned to the eye. */
export class Fires {
  private readonly mesh: T.InstancedMesh; private readonly place: T.InstancedBufferAttribute;
  private readonly lamps: LocalLight[] = []; private readonly most: number; private readonly share: number; private list: Blaze[] = [];
  constructor(ctx: ClientContext, most = 64, lamps = ctx.tier === 'low' ? 10 : 22) {
    this.most = most;
    // The WebGL2 picture has no bright pass to take the edge off a man who stands right beside one.
    this.share = (ctx.renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend ? 0.75 : 0.3;
    const g = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    this.place = new T.InstancedBufferAttribute(new Float32Array(most * 2 * 4), 4);
    g.setAttribute('blaze', this.place);
    const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending });
    m.lights = false; m.fog = false; m.userData.lean = { kind: 'flame' };
    const at: Node = attribute('blaze', 'vec4'), size: Node = at.w.abs(), seed: Node = at.x.mul(1.37).add(at.z.mul(0.71)).add(at.w.sign().mul(0.31)).fract();
    // Upright, but always broadside to the camera.
    const away: Node = cameraPosition.xz.sub(at.xz).normalize(), side: Node = vec2(away.y.negate(), away.x);
    const wide: Node = positionLocal.x.mul(size).mul(at.w.sign().mul(0.12).add(1.05));
    m.positionNode = vec3(at.x.add(side.x.mul(wide)).add(away.x.mul(at.w.sign().mul(0.05))), at.y.add(positionLocal.y.mul(size).mul(1.75)), at.z.add(side.y.mul(wide)).add(away.y.mul(at.w.sign().mul(0.05))));
    const t: Node = frame.time.mul(0.82).add(seed.mul(37)), q: Node = uv(), v: Node = q.y;
    const big: Node = surfaceNoise(vec2(q.x.mul(0.3).add(seed), v.mul(0.26).sub(t.mul(0.44)))), small: Node = surfaceNoise(vec2(q.x.mul(0.78).sub(seed), v.mul(0.5).sub(t.mul(0.86))));
    const x: Node = q.x.sub(0.5).add(big.g.sub(0.5).mul(v).mul(0.62)).abs().mul(2);
    const body: Node = v.oneMinus().max(0).pow(0.62).mul(smoothstep(-0.06, 0.16, v)).mul(0.74);
    const heat: Node = body.sub(x).add(small.g.sub(0.5).mul(1.5).mul(v.mul(0.8).add(0.22))).add(big.r.sub(0.5).mul(0.6).mul(v)).toConst();
    const solid: Node = smoothstep(0.0, 0.3, heat).mul(smoothstep(1, 0.72, v));
    const hot: Node = heat.sub(v.mul(0.32)).clamp();
    const tone: Node = mix(mix(vec3(0.62, 0.045, 0.004), vec3(1, 0.2, 0.022), smoothstep(0.02, 0.22, hot)), vec3(1, 0.56, 0.16), smoothstep(0.2, 0.56, hot));
    m.colorNode = nits(tone, solid.mul(mix(float(120), 1500, hot)));
    m.opacityNode = softEdge(0.16);
    this.mesh = new T.InstancedMesh(g, m, most * 2);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 24; this.mesh.name = 'Arena fires'; this.mesh.count = 0;
    const one = new T.Matrix4();
    for (let i = 0; i < most * 2; i++) this.mesh.setMatrixAt(i, one);
    ctx.scene.add(this.mesh);
    for (let i = 0; i < lamps; i++) this.lamps.push(render.lights.add({ position: [0, -500, 0], color: 0xff7a2a, candela: 0, radius: 15, flicker: 0.35 }));
  }
  set(list: Blaze[]) {
    this.list = list.slice(0, this.most);
    this.list.forEach(({ at, size }, i) => { for (const s of [0, 1]) this.place.setXYZW(i * 2 + s, at[0], at[1], at[2], s ? -size : size); });
    this.place.needsUpdate = true; this.mesh.count = this.list.length * 2;
  }
  /** The nearest fires get the lamps. A big fire lights further. */
  update(eye: T.Vector3, roofed = false) {
    const near = this.list.map((f) => ({ f, d: (f.at[0] - eye.x) ** 2 + (f.at[2] - eye.z) ** 2 })).sort((a, b) => a.d - b.d);
    this.lamps.forEach((lamp, i) => {
      const n = near[i];
      if (!n || n.d > 85 * 85) return void (lamp.candela = 0);
      const { at, size } = n.f;
      lamp.set({ position: [at[0], at[1] + size * 0.75, at[2]], candela: (260 * size * size + 90) * this.share * (roofed ? 0.12 : 1), radius: 9 + size * 7 });
    });
  }
  dispose() { this.mesh.removeFromParent(); this.mesh.dispose(); for (const l of this.lamps) l.remove(); }
}
