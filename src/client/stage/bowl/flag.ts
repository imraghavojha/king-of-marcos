import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import { moving, surface } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { painted } from '../film/banners.ts';

const { attribute, positionLocal, texture, uv, normalLocal, transformNormalToView, negateOnBackSide } = tsl;
const ALONG = 15, DOWN = 10, POINTS = ALONG * DOWN;

/**
 * The marshals' colours over the watch tower: linen that hangs, folds, lies over in a gust and feels it when its pole goes. Points
 * on threads, moved on the processor, because it has to follow a falling tower and then fly off by itself.
 */
export class Flag {
  private readonly mesh: T.Mesh; private readonly now = new Float32Array(POINTS * 3); private readonly was = new Float32Array(POINTS * 3);
  private readonly place: T.BufferAttribute; private readonly before: T.BufferAttribute; private readonly long: number; private readonly high: number; private readonly wind: Vec3;
  private started = false; private left = 0; private torn = 0; private readonly threads: [number, number, number][] = [];
  constructor(ctx: ClientContext, { long = 2.7, high = 1.8, wind, design = 2 }: { long?: number; high?: number; wind: Vec3; design?: number }) {
    this.long = long; this.high = high; this.wind = wind;
    const g = new T.BufferGeometry(), uvs = new Float32Array(POINTS * 2), index: number[] = [], id = (i: number, j: number) => j * ALONG + i;
    for (let j = 0; j < DOWN; j++) for (let i = 0; i < ALONG; i++) {
      uvs.set([i / (ALONG - 1), (1 - j / (DOWN - 1) + 3 - design) / 4], id(i, j) * 2);
      if (i + 1 < ALONG && j + 1 < DOWN) index.push(id(i, j), id(i, j + 1), id(i + 1, j), id(i + 1, j), id(i, j + 1), id(i + 1, j + 1));
      const w = long / (ALONG - 1), h = high / (DOWN - 1);
      if (i + 1 < ALONG) this.threads.push([id(i, j), id(i + 1, j), w]);
      if (j + 1 < DOWN) this.threads.push([id(i, j), id(i, j + 1), h]);
      if (i + 1 < ALONG && j + 1 < DOWN) this.threads.push([id(i, j), id(i + 1, j + 1), Math.hypot(w, h)], [id(i + 1, j), id(i, j + 1), Math.hypot(w, h)]);
    }
    this.place = new T.BufferAttribute(new Float32Array(POINTS * 3), 3).setUsage(T.DynamicDrawUsage); this.before = new T.BufferAttribute(new Float32Array(POINTS * 3), 3).setUsage(T.DynamicDrawUsage);
    g.setAttribute('position', this.place); g.setAttribute('before', this.before); g.setAttribute('uv', new T.BufferAttribute(uvs, 2)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(POINTS * 3), 3).setUsage(T.DynamicDrawUsage)); g.setIndex(index);
    const m = new T.MeshStandardNodeMaterial({ side: T.DoubleSide, roughness: 0.94 }), cloth = painted(), at: Node = uv();
    m.colorNode = (texture(cloth, at) as Node).rgb.mul(0.9); m.normalNode = negateOnBackSide(transformNormalToView(normalLocal)); m.positionNode = moving(positionLocal, attribute('before', 'vec3'));
    m.userData.nearFade = false; m.userData.lean = { color: 0xf3f3f3, map: cloth };
    this.mesh = new T.Mesh(g, surface(m as never, { porosity: 0.8, puddles: 0 }) as unknown as T.Material); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.name = 'Tower flag'; ctx.scene.add(this.mesh);
  }
  /** `top` and `foot`: where its edge is tied to the pole. `loose`, 0 to 1: how much of that edge has torn. `ground` for afterwards. */
  update(dt: number, t: number, top: Vec3, foot: Vec3, loose: number, ground: number) {
    const { now, was, long, wind } = this;
    const tie = (j: number): Vec3 => { const u = j / (DOWN - 1); return [top[0] + (foot[0] - top[0]) * u, top[1] + (foot[1] - top[1]) * u, top[2] + (foot[2] - top[2]) * u]; };
    // A new evening, or a checkpoint: it hangs there as if it always had.
    if (!this.started || loose < this.torn - 0.5 || Math.hypot(now[0] - top[0], now[1] - top[1], now[2] - top[2]) > 30 && loose === 0) {
      for (let j = 0; j < DOWN; j++) for (let i = 0; i < ALONG; i++) { const q = tie(j), k = (j * ALONG + i) * 3, u = (i / (ALONG - 1)) * long * 0.8; now[k] = was[k] = q[0] + wind[0] * u; now[k + 1] = was[k + 1] = q[1] - u * 0.25; now[k + 2] = was[k + 2] = q[2] + wind[2] * u; }
      this.started = true; this.left = 0;
    }
    this.torn = loose;
    (this.before.array as Float32Array).set(this.place.array as Float32Array); this.before.needsUpdate = true;
    this.left = Math.min(0.06, this.left + dt); const step = 1 / 100;
    for (; this.left >= step; this.left -= step) this.move(step, t, tie, loose, ground);
    (this.place.array as Float32Array).set(now); this.place.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals(); (this.mesh.geometry.attributes.normal as T.BufferAttribute).needsUpdate = true;
  }
  private move(h: number, t: number, tie: (j: number) => Vec3, loose: number, ground: number) {
    const { now, was, wind } = this, gust = 5.2 + 2.6 * Math.sin(t * 0.8) + 1.7 * Math.sin(t * 2.3 + 1) + 1.1 * Math.sin(t * 5.1);
    for (let j = 0; j < DOWN; j++) for (let i = 0; i < ALONG; i++) {
      const k = (j * ALONG + i) * 3, l = (j * ALONG + Math.min(ALONG - 1, i + 1)) * 3, d = (Math.min(DOWN - 1, j + 1) * ALONG + i) * 3, m = (j * ALONG + Math.max(0, i - 1)) * 3, u = (Math.max(0, j - 1) * ALONG + i) * 3;
      // How broadside it stands to the air decides how hard the air pushes. That is all that folds are made of.
      const ax = now[l] - now[m], ay = now[l + 1] - now[m + 1], az = now[l + 2] - now[m + 2], bx = now[d] - now[u], by = now[d + 1] - now[u + 1], bz = now[d + 2] - now[u + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const n = Math.hypot(nx, ny, nz) || 1; nx /= n; ny /= n; nz /= n;
      const vx = (now[k] - was[k]) / h, vy = (now[k + 1] - was[k + 1]) / h, vz = (now[k + 2] - was[k + 2]) / h, eddy = 1.5 * Math.sin(t * 6.3 + i * 0.75 + j * 0.5) + 0.9 * Math.sin(t * 11 - i * 1.3 + j * 0.9);
      const wx = wind[0] * gust - wind[2] * eddy - vx, wy = 0.4 * eddy - vy, wz = wind[2] * gust + wind[0] * eddy - vz, push = (wx * nx + wy * ny + wz * nz) * 3.4;
      const keep = 0.992;
      for (const [a, f] of [[0, nx * push + wx * 0.35], [1, ny * push + wy * 0.35 - 9.81], [2, nz * push + wz * 0.35]] as const) { const p = now[k + a]; now[k + a] = p + (p - was[k + a]) * keep + f * h * h; was[k + a] = p; }
    }
    for (let pass = 0; pass < 5; pass++) {
      for (const [a, b, rest] of this.threads) {
        const x = now[b * 3] - now[a * 3], y = now[b * 3 + 1] - now[a * 3 + 1], z = now[b * 3 + 2] - now[a * 3 + 2], l = Math.hypot(x, y, z) || 1e-6, f = ((l - rest) / l) * (l > rest ? 0.5 : 0.18);
        now[a * 3] += x * f; now[a * 3 + 1] += y * f; now[a * 3 + 2] += z * f; now[b * 3] -= x * f; now[b * 3 + 1] -= y * f; now[b * 3 + 2] -= z * f;
      }
      // It tears from below. The uppermost knot holds longest.
      for (let j = 0; j < DOWN; j++) if (loose < 1 - j / DOWN) now.set(tie(j), j * ALONG * 3);
    }
    for (let k = 1; k < POINTS * 3; k += 3) if (now[k] < ground) { now[k] = ground; was[k - 1] = now[k - 1]; was[k + 1] = now[k + 1]; }
  }
  set shown(on: boolean) { this.mesh.visible = on; if (!on) this.started = false; }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as T.Material).dispose(); }
}
