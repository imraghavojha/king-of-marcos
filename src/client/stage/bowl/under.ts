import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import { nits, render, softEdge, surfaceNoise, type LocalLight } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';
import { frame } from '../../render/uniforms.ts';
import { bowl } from '../../../../content/missions/04-new-year/places.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { clamp, type Frame } from '../score.ts';

const { uv, vec2, vec3, float, smoothstep, attribute, uniform } = tsl;
/** The gaps between the boards at the mouth, as offsets along the opening. The same boards as in arena.ts. */
const GAPS = (() => { let x = -1.55; const out: number[] = []; for (const w of [0.31, 0.24, 0.36, 0.28, 0.33, 0.22, 0.35, 0.27]) { x += w; out.push(x + 0.01); x += 0.055; } return out; })();
interface Shaft { light: LocalLight; candela: number; kind: 'mouth' | 'bars' | 'seat' }

/** Under the stand there is no light of its own. All of it comes in from above and outside, through gaps. */
export class Under {
  private readonly shafts: Shaft[] = []; private readonly mesh: T.Mesh; private readonly power = uniform(0) as Node; private readonly seats = uniform(1) as Node;
  constructor(ctx: ClientContext) {
    const add = (kind: Shaft['kind'], at: Vec3, to: Vec3, candela: number, angle: number, color: number, radius = 26, shadow = true) =>
      this.shafts.push({ kind, candela, light: render.lights.add({ position: at, direction: [to[0] - at[0], to[1] - at[1], to[2] - at[2]], angle, softness: 0.35, candela: 0, radius, color, shadow }) });
    add('mouth', bowl(34.5, 46.2, 3.9), bowl(52, 45.8, 0.2), 5200, 0.42, 0xf4f1ea, 34);
    add('bars', bowl(53.5, 11.4, 3.7), bowl(66.5, 15.4, 0.3), 1500, 0.4, 0xdfe6f2, 24);
    for (const [x, z] of [[59.4, 22], [58.6, 33], [57, 44.6], [59.4, 4]] as const) add('seat', bowl(x, z, 4.4), bowl(x - 0.8, z + 0.6, 0), 420, 0.36, 0xe9e2d2, 9, false);
    // One sheet of lit air behind every gap, and under the seats a few that hang.
    const position: number[] = [], st: number[] = [], kind: number[] = [], index: number[] = [];
    const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, k: number) => { const n = position.length / 3; for (const p of [a, b, c, d]) position.push(...p); st.push(0, 0, 1, 0, 1, 1, 0, 1); kind.push(k, k, k, k); index.push(n, n + 1, n + 2, n, n + 2, n + 3); };
    for (const g of GAPS) quad(bowl(41.1, 46 - g, 3.2), bowl(52, 46 - g * 1.25, 0.9), bowl(49, 46 - g * 1.18, 0.2), bowl(41.1, 46 - g, 0.3), 0);
    for (let i = 0; i < 22; i++) { const x = 54.6 + ((i * 37) % 80) / 18, z = -10 + ((i * 53) % 62), w = 0.12 + ((i * 17) % 10) / 45; quad(bowl(x, z, 5.4), bowl(x, z + w, 5.4), bowl(x - 1.3, z + w * 2 + 0.5, 0.2), bowl(x - 1.3, z + 0.5 - w, 0.2), 1); }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(st, 2)); g.setAttribute('kind', new T.Float32BufferAttribute(kind, 1)); g.setIndex(index);
    const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending });
    m.lights = false; m.fog = false;
    const k: Node = attribute('kind', 'float'), q: Node = uv(), p: Node = tsl.positionWorld;
    const motes: Node = surfaceNoise(vec2(p.x.mul(0.21).add(p.z.mul(0.13)), p.y.mul(0.24).add(frame.time.mul(0.012)))), fine: Node = surfaceNoise(vec2(p.x.add(p.z).mul(0.9), p.y.mul(0.9).add(frame.time.mul(0.03))));
    const slit: Node = smoothstep(1, 0.05, q.x).mul(smoothstep(0, 0.05, q.y)).mul(smoothstep(1, 0.93, q.y)), hang: Node = smoothstep(1, 0.25, q.y).mul(smoothstep(0, 0.4, q.x)).mul(smoothstep(1, 0.6, q.x));
    m.colorNode = nits(vec3(1, 0.96, 0.88), k.lessThan(0.5).select(slit.mul(this.power).mul(34), hang.mul(this.seats).mul(4.5)).mul(motes.r.mul(0.9).add(0.4)).mul(fine.b.mul(0.5).add(0.75)));
    m.opacityNode = softEdge(0.2).mul(float(1));
    this.mesh = new T.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 17; this.mesh.name = 'Under the stand';
    ctx.scene.add(this.mesh);
  }
  update(f: Frame, eye: T.Vector3) {
    const at = bowl(56, 26), near = Math.hypot(eye.x - at[0], eye.z - at[2]) < 48, dark = f.has('stadium/dark');
    // The feet shut the light off as they come down.
    const beat = Math.exp(-6 * ((f.t * 1.7) % 1)), stamp = f.has('evening/breaks') ? 1 : 1 - 0.55 * beat, shut = f.active('mouth');
    // Somebody walks past out there, and one slit after another goes black.
    this.mesh.visible = near && !dark;
    this.power.value = shut ? 1 : Math.max(0, 1 - f.age('mouth/opens') * 2); this.seats.value = stamp;
    for (const s of this.shafts) s.light.candela = !near || dark ? 0 : s.kind === 'mouth' ? s.candela * (shut ? 1 : 0.35 * clamp(1.5 - f.age('mouth/opens') / 8)) : s.kind === 'bars' ? s.candela * (0.75 + 0.25 * stamp) : s.candela * stamp;
  }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); for (const s of this.shafts) s.light.remove(); }
}
