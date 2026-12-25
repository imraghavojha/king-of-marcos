import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import { nits, render, softEdge, surface, surfaceNoise, type LocalLight } from '../../render/api.ts';
import { PROBE_HEADER, PROBE_MAGIC } from '../../render/probes.ts';
import { tsl, type Node } from '../../render/tsl.ts';
import { frame } from '../../render/uniforms.ts';
import { bowl, local } from '../../../../content/missions/04-new-year/places.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { clamp, type Frame } from '../score.ts';
import type { Air } from './air.ts';
import { Concourse } from './concourse.ts';
import { Mouth } from './mouth.ts';

const { uv, vec2, vec3, float, mix, smoothstep, attribute, uniform, positionWorld } = tsl;
/** The gaps between the boards at the mouth, as offsets along the opening. The same boards as in arena.ts. */
const GAPS = (() => { let x = -1.55; const out: number[] = []; for (const w of [0.31, 0.24, 0.36, 0.28, 0.33, 0.22, 0.35, 0.27]) { x += w; out.push(x + 0.01); x += 0.055; } return out; })();
/** A light volume with nothing in it, from a little below the ground to the lowest seats. Half its size in x and z, in metres. */
function dark(middle: Vec3, hx: number, hz: number): ArrayBuffer {
  const step = 1.5, nx = Math.round((hx * 2) / step) + 1, ny = 4, nz = Math.round((hz * 2) / step) + 1;
  const bytes = new ArrayBuffer(PROBE_HEADER + nx * ny * nz * 24), head = new DataView(bytes);
  [PROBE_MAGIC, 1, nx, ny, nz].forEach((v, i) => head.setUint32(i * 4, v, true));
  [middle[0] - hx, middle[1] - 0.8, middle[2] - hz, step, step, step].forEach((v, i) => head.setFloat32(20 + i * 4, v, true));
  return bytes;
}
/** What is left of the soft lamp beside the lens under the stand. An odd number, so that it is known as ours. */
const DIM = 0.1001;
interface Shaft { light: LocalLight; candela: number; kind: 'mouth' | 'bars' | 'seat' }

/** Under the stand there is no light of its own. All of it comes in from above and outside, through gaps. */
export class Under {
  private readonly earth: T.Mesh; private readonly lawn: T.Object3D[] = []; private readonly ctx: ClientContext; private stamp = 0; private looked = 0;
  private readonly shafts: Shaft[] = []; private readonly mesh: T.Mesh; private readonly power = uniform(0) as Node; private readonly seats = uniform(1) as Node;
  private readonly mouth: Mouth; private readonly way: Concourse;
  private dimmed = false;
  /** The camera is under the seats. */
  roofed = false;
  constructor(ctx: ClientContext) {
    this.ctx = ctx;
    this.earth = this.floor(ctx);
    ctx.scene.add(this.earth);
    this.mouth = new Mouth(ctx, GAPS); this.way = new Concourse(ctx);
    // No sky gets in here. Without these the renderer lights the tunnel and the walk behind the cells like open ground.
    for (const [k, z] of [-4, 27, 58].entries()) render.probes.add('under/' + k, dark(bowl(62.5, z), 17.5, 15.5));
    const add = (kind: Shaft['kind'], at: Vec3, to: Vec3, candela: number, angle: number, color: number, radius = 26, shadow = true) =>
      this.shafts.push({ kind, candela, light: render.lights.add({ position: at, direction: [to[0] - at[0], to[1] - at[1], to[2] - at[2]], angle, softness: 0.35, candela: 0, radius, color, shadow }) });
    add('mouth', bowl(34.5, 46.2, 3.9), bowl(52, 45.8, 0.2), 3000, 0.42, 0xf4f1ea, 34);
    add('bars', bowl(53.5, 11.4, 3.7), bowl(66.5, 15.4, 0.3), 1500, 0.4, 0xdfe6f2, 24);
    for (const [x, z] of [[59.4, 22], [58.6, 33], [57, 44.6], [59.4, 4]] as const) add('seat', bowl(x, z, 4.4), bowl(x - 0.8, z + 0.6, 0), 420, 0.36, 0xe9e2d2, 9, false);
    // Under the seats a few thin sheets of lit air that hang.
    const position: number[] = [], st: number[] = [], kind: number[] = [], index: number[] = [];
    const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, k: number) => { const n = position.length / 3; for (const p of [a, b, c, d]) position.push(...p); st.push(0, 0, 1, 0, 1, 1, 0, 1); kind.push(k, k, k, k); index.push(n, n + 1, n + 2, n, n + 2, n + 3); };
    // The light at the mouth is a volume of its own, in mouth.ts.
    for (let i = 0; i < 22; i++) { const x = 54.6 + ((i * 37) % 80) / 18, z = -10 + ((i * 53) % 62), w = 0.05 + ((i * 17) % 10) / 90; quad(bowl(x, z, 5.4), bowl(x, z + w, 5.4), bowl(x - 1.3, z + w * 2 + 0.5, 0.2), bowl(x - 1.3, z + 0.5 - w, 0.2), 1); }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(st, 2)); g.setAttribute('kind', new T.Float32BufferAttribute(kind, 1)); g.setIndex(index);
    const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending });
    m.lights = false; m.fog = false; m.userData.lean = { skip: true };
    const k: Node = attribute('kind', 'float'), q: Node = uv(), p: Node = tsl.positionWorld;
    const motes: Node = surfaceNoise(vec2(p.x.mul(0.21).add(p.z.mul(0.13)), p.y.mul(0.24).add(frame.time.mul(0.012)))), fine: Node = surfaceNoise(vec2(p.x.add(p.z).mul(0.9), p.y.mul(0.9).add(frame.time.mul(0.03))));
    const slit: Node = smoothstep(1, 0.05, q.x).mul(smoothstep(0, 0.05, q.y)).mul(smoothstep(1, 0.93, q.y)), hang: Node = smoothstep(1, 0.1, q.y).mul(q.x.mul(q.x.oneMinus()).mul(4).pow(2.2));
    m.colorNode = nits(vec3(1, 0.96, 0.88), k.lessThan(0.5).select(slit.mul(this.power).mul(17), hang.mul(this.seats).mul(0.7).mul(smoothstep(2, 7, tsl.cameraPosition.distance(positionWorld)))).mul(motes.r.mul(0.9).add(0.4)).mul(fine.b.mul(0.5).add(0.75)));
    m.opacityNode = softEdge(0.2).mul(float(1));
    this.mesh = new T.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 17; this.mesh.name = 'Under the stand';
    ctx.scene.add(this.mesh);
  }
  /** Beaten earth and straw over the lawn that the survey has under both stands. It lies on the ground and under every slab. */
  private floor(ctx: ClientContext) {
    const position: number[] = [], index: number[] = [], ground = ctx.level!.world.ground;
    for (const [x0, x1] of [[40.9, 81], [-81, -40.9]]) {
      const base = position.length / 3, nx = 42, nz = 100;
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
        const x = x0 + ((x1 - x0) * i) / nx, z = -24 + j, p = bowl(x, z);
        position.push(p[0], (ground?.heightAt(p[0], p[2]) ?? -38) + 0.045, p[2]);
        if (i < nx && j < nz) { const k = base + j * (nx + 1) + i; index.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3)); g.setIndex(index); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new T.MeshStandardNodeMaterial(); m.userData.lean = { color: 0x3f372c }; const p: Node = positionWorld.xz, broad: Node = surfaceNoise(p.mul(0.09)), mid: Node = surfaceNoise(p.mul(0.51)), fine: Node = surfaceNoise(p.mul(2.7));
    const chaff: Node = smoothstep(0.62, 0.78, surfaceNoise(p.mul(vec2(1.9, 5.3))).b.add(broad.r.sub(0.5).mul(0.5))), damp: Node = smoothstep(0.5, 0.68, broad.g.add(mid.r.sub(0.5).mul(0.5)));
    m.colorNode = mix(mix(vec3(0.026, 0.02, 0.0145), vec3(0.062, 0.049, 0.035), mid.g.mul(0.6).add(fine.r.mul(0.4))), vec3(0.17, 0.125, 0.055), chaff.mul(0.55)).mul(damp.mul(-0.45).add(1));
    m.roughnessNode = mix(float(0.96), 0.42, damp); m.metalnessNode = float(0);
    const mesh = new T.Mesh(g, surface(m as never, { porosity: 1, puddles: 0, sheltered: true }) as unknown as T.Material);
    mesh.name = 'Earth under the stands'; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
    return mesh;
  }
  /** Nothing has grown inside these walls since they came. The vegetation shows its own blades again every frame, so this comes after it. */
  private mow(inside: boolean, t: number) {
    if (!this.lawn.length && t > this.looked) {
      this.looked = t + 2;
      this.ctx.scene.traverse((o) => { const g = (o as T.Mesh).geometry as T.InstancedBufferGeometry | undefined; if (g?.isInstancedBufferGeometry && g.getAttribute('place')) this.lawn.push(o); });
    }
    if (inside) for (const o of this.lawn) o.visible = false;
  }
  update(f: Frame, eye: T.Vector3, air?: Air) {
    const [ex, ey, ez] = local([eye.x, eye.y, eye.z]), roofed = ex > 40.5 && ex < 80 && ez > -22 && ez < 74 && ey < 1.2 + (ex - 41) * 0.45;
    this.roofed = roofed;
    this.mow(ex > -83 && ex < 80 && ez > -76 && ez < 140, f.t);
    // The renderer keeps a soft lamp beside the lens. Down here it would show every block of every wall.
    // A film scene or a slow walk may have its own idea of it. Theirs comes first, and only ours is ever taken back.
    if (roofed && render.fill === null) { render.fill = DIM; this.dimmed = true; }
    else if (!roofed && this.dimmed) this.undim();
    const at = bowl(56, 26), near = Math.hypot(eye.x - at[0], eye.z - at[2]) < 48, dark = f.has('stadium/dark');
    // The feet shut the light off as they come down.
    const beat = Math.exp(-6 * ((f.t * 1.7) % 1)), stamp = f.has('evening/breaks') ? 1 : 1 - 0.55 * beat, shut = f.active('mouth');
    // What every stamp shakes out of the concrete, close enough to see it come down through the light.
    const step = Math.floor(f.t * 1.7);
    if (air && roofed && step !== this.stamp && !f.has('evening/breaks'))
      for (let i = 0; i < 9; i++) {
        const a = step * 2.399 + i * 1.7, d = 1.6 + ((step * 7 + i * 5) % 9) * 0.6, x = eye.x + Math.cos(a) * d, z = eye.z + Math.sin(a) * d;
        air.puff({ x, y: eye.y + 0.9 + (i % 3) * 0.3, z, size: 0.22 + (i % 4) * 0.1, grow: 0.75, rise: -0.7 - (i % 3) * 0.2, dx: 0.03, dz: 0.02, life: 2.4, alpha: 0.055 });
      }
    this.stamp = step;
    this.mesh.visible = near && !dark;
    // Gone within half a second of the boards, and never back: afterwards they look at the ring from here.
    const open = f.age('mouth/opens'), left = shut ? 1 : open >= 0 ? Math.max(0, 1 - open * 2) : 0, seen = f.age('mouth/wait'), t = [5, 14].map((from) => seen - from).find((u) => u > 0 && u < 6);
    this.mouth.set(near && !dark ? left : 0, shut && t !== undefined ? (seen < 13 ? 42.4 + 1.2 * t : 49.6 - 1.2 * t) : null); this.way.update(f, near); this.seats.value = stamp;
    for (const s of this.shafts) s.light.candela = !near || dark ? 0 : s.kind === 'mouth' ? s.candela * (shut ? 1 : 0.35 * clamp(1 - f.age('mouth/opens') / 1.4)) : s.kind === 'bars' ? s.candela * (0.75 + 0.25 * stamp) : s.candela * stamp;
  }
  private undim() { if (render.fill === DIM) render.fill = null; this.dimmed = false; }
  dispose() { this.undim(); for (let k = 0; k < 3; k++) render.probes.remove('under/' + k); this.mouth.dispose(); this.way.dispose(); this.earth.removeFromParent(); this.earth.geometry.dispose(); (this.earth.material as T.Material).dispose(); this.mesh.removeFromParent(); this.mesh.geometry.dispose(); for (const s of this.shafts) s.light.remove(); }
}
