import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import { particleLight } from '../../render/api.ts';
import { tsl } from '../../render/tsl.ts';
import type { Man } from './march.ts';

/** One short exhalation per breath. Spawn points come from the CPU mirror of the animated head. */
export class Breath {
  readonly mesh: T.Mesh<T.InstancedBufferGeometry, T.MeshBasicNodeMaterial>;
  private points = new T.InstancedBufferAttribute(new Float32Array(64 * 4), 4).setUsage(T.DynamicDrawUsage);
  count = 0;
  /** Which breath of his it is, and whether he has a roof over him: asked once a breath. */
  private readonly under = new WeakMap<Man, { breath: number; roof: boolean }>();
  constructor(ctx: ClientContext) {
    const { Fn, attribute, vec3, vec2, uv, smoothstep, positionGeometry, cameraWorldMatrix } = tsl;
    const g = new T.InstancedBufferGeometry(),
      q = new T.PlaneGeometry(1, 1);
    g.setIndex(q.index);
    g.setAttribute('position', q.attributes.position);
    g.setAttribute('uv', q.attributes.uv);
    g.setAttribute('breath', this.points);
    const a = attribute('breath', 'vec4');
    const mat = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    mat.positionNode = Fn(() =>
      a.xyz.add(cameraWorldMatrix.mul(tsl.vec4(positionGeometry.xy.mul(vec2(0.38, 0.28)).mul(a.w.add(0.36)), 0, 0)).xyz)
    )();
    mat.colorNode = particleLight(vec3(0.73, 0.76, 0.8));
    mat.opacityNode = smoothstep(0.5, 0.07, uv().sub(0.5).length())
      .mul(a.w.oneMinus())
      .mul(smoothstep(0, 0.15, a.w))
      .mul(0.13);
    mat.userData.lean = { kind: 'breath' };
    this.mesh = new T.Mesh(g, mat);
    this.mesh.visible = false;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 20;
    ctx.scene.add(this.mesh);
  }
  add(ctx: ClientContext, m: Man, time: number) {
    if (this.count >= 64 || !m.alive || m.flags & 4) return;
    const air = ctx.environment;
    if (air.weather !== 'lightSnow' && air.hour > 8.5 && air.hour < 18.5 && !air.snow) return;
    const every = m.speed > 2 ? 1.18 : 2.9,
      t = ((time + m.offset * 3.2) % every) / 0.73;
    if (t > 1) return;
    const p = m.head,
      breath = Math.floor((time + m.offset * 3.2) / every);
    let known = this.under.get(m);
    if (!known) this.under.set(m, (known = { breath: -1, roof: false }));
    if (known.breath !== breath) { known.breath = breath; known.roof = !!ctx.world.raycast([p[0], p[1], p[2]], [0, 1, 0], 14); }
    if (known.roof) return;
    const
      yaw = m.yaw + m.gaze,
      d = 0.164 + 0.31 * t;
    this.points.setXYZW(
      this.count++,
      p[0] - Math.sin(yaw) * d + air.wind[0] * 0.044 * t,
      p[1] - 0.031 + 0.13 * t,
      p[2] - Math.cos(yaw) * d + air.wind[2] * 0.044 * t,
      t
    );
  }
  flush() {
    this.mesh.visible = this.count > 0;
    this.mesh.geometry.instanceCount = this.count;
    if (this.count) this.points.needsUpdate = true;
    this.count = 0;
  }
}
