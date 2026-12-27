import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import { environment, moving, surface } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';
import { bowl } from '../../../../content/missions/04-new-year/places.ts';
import { painted } from '../film/banners.ts';

const { attribute, positionLocal, normalLocal, texture, uv, vec3, sin, transformNormalToView, negateOnBackSide } = tsl;
/** Where they are tied: local z, height, how far they hang, how wide, and whose colours. The three in the middle hang under the building's own
 * inscription (local z 16.5 to 44.5, height 17.7 to 18.5): across it they left scraps of letters that looked like writing read backwards. */
const HUNG: [number, number, number, number, number][] = [
  [-5, 19.6, 4.9, 2.6, 0], [4.2, 19.5, 4.5, 2.3, 1], [12.6, 19.6, 5.1, 2.6, 3], [22.4, 17.55, 3.7, 2.6, 2], [30.8, 17.55, 3.7, 2.6, 2], [40.1, 17.5, 3.5, 2.2, 0], [47.6, 19.6, 5, 2.6, 1], [57.2, 19.5, 4.7, 2.4, 3],
  [0, 25.1, 5.2, 2.8, 2], [17.4, 25.1, 5, 2.6, 0], [26.6, 25.2, 5.8, 3.4, 2], [35.7, 25.1, 5, 2.6, 1], [52.4, 25.1, 5.2, 2.8, 2],
];
/** The colours of the houses over the parapets of the stand, from the balcony and from the floor of the press. */
export class Drapes {
  private readonly mesh: T.Mesh;
  constructor(ctx: ClientContext) {
    const pos: number[] = [], uvs: number[] = [], nor: number[] = [], hang: number[] = [], index: number[] = [], W = 12, H = 16, o = bowl(0, 0), e = bowl(1, 0), out = [e[0] - o[0], e[2] - o[2]];
    HUNG.forEach(([z, y, long, wide, design], n) => {
      const start = pos.length / 3;
      for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) {
        // Whoever looks at them from the grass has +z on the left, so the paint runs the other way.
        const u = i / W - 0.5, v = j / H, fold = Math.sin(u * 17 + n * 2.1) * 0.07 * (0.3 + v) + Math.sin(u * 31 + n) * 0.025, sag = 0.16 * (0.25 - u * u) * (1 - v);
        const p = bowl((y > 22 ? -65.05 : y < 18 ? -67.7 : -65.2) + fold + 0.05, z + u * wide * (1 - 0.06 * v), y - v * long * (1 + 0.03 * Math.sin(u * 9 + n)) - sag);
        pos.push(...p); nor.push(out[0], 0, out[1]); uvs.push(1 - i / W, (1 - v + 3 - design) / 4); hang.push(v * v, n * 1.7 + u * 2);
        if (i < W && j < H) { const q = start + j * (W + 1) + i; index.push(q, q + W + 1, q + 1, q + 1, q + W + 1, q + W + 2); }
      }
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2)); g.setAttribute('hang', new T.Float32BufferAttribute(hang, 2)); g.setIndex(index); g.computeVertexNormals();
    const m = new T.MeshStandardNodeMaterial({ side: T.DoubleSide, roughness: 0.95 }), cloth = painted(), a: Node = attribute('hang', 'vec2');
    const at = (time: Node): Node => positionLocal.add(vec3(out[0], 0, out[1]).mul(sin(time.mul(1.7).sub(a.x.mul(3.4)).add(a.y)).mul(0.16).add(sin(time.mul(3.9).add(a.y.mul(2.3))).mul(0.05)).add(0.12).mul(a.x)));
    m.positionNode = moving(at(environment.time), at(environment.timePrevious)); m.colorNode = (texture(cloth, uv()) as Node).rgb.mul(0.85); m.userData.lean = { color: 0xededed, map: cloth }; m.normalNode = negateOnBackSide(transformNormalToView(normalLocal));
    this.mesh = new T.Mesh(g, surface(m as never, { porosity: 0.8, puddles: 0 }) as unknown as T.Material); this.mesh.name = 'Drapes'; this.mesh.castShadow = this.mesh.receiveShadow = true; ctx.scene.add(this.mesh);
  }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as T.Material).dispose(); }
}
