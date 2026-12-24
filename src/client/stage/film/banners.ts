import * as T from 'three/webgpu';
import type { Vec3 } from '../../../shared/types.ts';
import { environment, moving, render, surface } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';

const { Fn, attribute, cameraPosition, cameraViewMatrix, dFdx, dFdy, float, mix, positionGeometry, positionWorld, sin, texture, uv, vec2, vec3 } = tsl;
const DESIGNS = 4, SIZE = 384;
/** Hand-painted linen: four houses, dirty towards the free edge. Earth, soot, bone, and one red. */
export function painted(): T.CanvasTexture {
  const c = document.createElement('canvas'); c.width = SIZE; c.height = SIZE * DESIGNS; const g = c.getContext('2d')!;
  const field = (n: number, base: string, draw: () => void) => {
    g.save(); g.translate(0, n * SIZE); g.beginPath(); g.rect(0, 0, SIZE, SIZE); g.clip(); g.fillStyle = base; g.fillRect(0, 0, SIZE, SIZE); draw();
    // Weather: streaks from the top, mud and soot at the end that flies.
    for (let i = 0; i < 260; i++) { const x = (Math.sin(i * 91.3 + n) * 0.5 + 0.5) * SIZE, y = (Math.sin(i * 47.7 + n * 3) * 0.5 + 0.5) * SIZE; g.fillStyle = `rgba(32,22,14,${0.015 + 0.07 * (x / SIZE) ** 2})`; g.fillRect(x, y, 3 + (i % 5) * 5, 12 + (i % 7) * 11); }
    g.restore();
  };
  const M = SIZE / 2, cross = (color: string, w: number) => { g.fillStyle = color; g.fillRect(M * 0.86 - w / 2, 0, w, SIZE); g.fillRect(0, M - w / 2, SIZE, w); };
  field(0, '#b3a78f', () => cross('#7d1f19', 74));
  field(1, '#1d1a19', () => { g.strokeStyle = '#a08655'; g.lineWidth = 34; for (const x of [40, 130, 220]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 120, M); g.lineTo(x, SIZE); g.stroke(); } });
  field(2, '#6b1f1a', () => { g.fillStyle = '#b9a27a'; g.beginPath(); g.arc(M * 0.92, M, 74, 0, 7); g.fill(); for (let i = 0; i < 12; i++) { g.save(); g.translate(M * 0.92, M); g.rotate((i / 12) * Math.PI * 2); g.fillRect(-9, 84, 18, 46); g.restore(); } });
  field(3, '#8f856f', () => { g.fillStyle = '#23262b'; g.fillRect(0, 0, SIZE, M); cross('#8f856f', 40); });
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
export interface Banner { at: Vec3; /** Way the wind blows it, radians. */ wind: number; size?: number; pole?: number; design?: number; tilt?: number }
/** Big standards on poles. The sun shines through the cloth, which is what they are for. */
export class Banners {
  readonly group = new T.Group();
  constructor(list: readonly Banner[]) {
    // Placed in the shader, because a material that moves its own points would lose the matrix of an instance.
    const n = list.length, plane = new T.PlaneGeometry(1, 1, 22, 8).translate(0.5, 0, 0), cloth = new T.InstancedBufferGeometry(); cloth.index = plane.index; for (const [k, v] of Object.entries(plane.attributes)) cloth.setAttribute(k, v); cloth.instanceCount = n;
    const own = new Float32Array(n * 4), stand = new Float32Array(n * 4);
    cloth.setAttribute('own', new T.InstancedBufferAttribute(own, 4)); cloth.setAttribute('stand', new T.InstancedBufferAttribute(stand, 4));
    const o: Node = attribute('own', 'vec4'), s_: Node = attribute('stand', 'vec4'), cloths = painted(), map: Node = texture(cloths, vec2(uv().x, uv().y.add(float(DESIGNS - 1).sub(o.y)).div(DESIGNS)));
    const m = new T.MeshStandardNodeMaterial({ side: T.DoubleSide, roughness: 0.95 });
    const at = (time: Node): Node => {
      const p: Node = positionGeometry, x: Node = p.x, a = time.mul(5.1).add(o.x), slow = sin(time.mul(0.7).add(o.x)).mul(0.5).add(0.5);
      const wave = sin(x.mul(7.5).sub(a)).mul(0.085).add(sin(x.mul(13).sub(a.mul(1.45)).add(p.y.mul(2.4))).mul(0.034)).mul(x.pow(0.8));
      // The free end hangs when the wind lets go of it, and the lower corner lags behind.
      const X = x.mul(mix(float(0.86), float(0.97), slow)).add(p.y.mul(0.05).mul(x)).mul(1.5).mul(o.z), Y = p.y.sub(x.mul(x).mul(mix(float(0.42), float(0.08), slow))).mul(o.z), Z = wave.mul(o.z), c = s_.w.cos(), k = s_.w.sin();
      return s_.xyz.add(vec3(X.mul(c).add(Z.mul(k)), Y, Z.mul(c).sub(X.mul(k))));
    };
    // The side that faces the camera, from the bent cloth itself.
    const lie: Node = Fn(() => { const a = dFdx(positionWorld).cross(dFdy(positionWorld)).normalize().toConst(); return a.mul(a.dot(cameraPosition.sub(positionWorld)).sign()); })();
    m.positionNode = moving(at(environment.time), at(environment.timePrevious)); m.colorNode = map.rgb; m.normalNode = cameraViewMatrix.transformDirection(lie); m.userData.nearFade = false; m.userData.lean = { kind: 'banner', map: cloths };
    m.emissiveNode = Fn(() => {
      const behind = lie.dot(environment.sunDirection).negate().max(0), sun = render.sun ? render.sun.sunAtPoint(positionWorld) : float(1);
      return map.rgb.mul(map.rgb.add(0.12)).mul(environment.sunColor).mul(sun).mul(behind.mul(0.8).add(0.06)).mul(0.62 / Math.PI);
    })();
    const flags = new T.Mesh(cloth, surface(m, { porosity: 0.8, puddles: 0 })), poles = new T.InstancedMesh(new T.CylinderGeometry(0.022, 0.032, 1, 8).translate(0, 0.5, 0), surface(new T.MeshStandardNodeMaterial({ color: 0x4a3827, roughness: 0.85 }), { porosity: 0.7 }), n), tips = new T.InstancedMesh(new T.ConeGeometry(0.045, 0.24, 6), new T.MeshStandardNodeMaterial({ color: 0x9a9689, metalness: 1, roughness: 0.42 }), n);
    const q = new T.Quaternion(), e = new T.Euler(), s = new T.Vector3(), p = new T.Vector3(), M = new T.Matrix4(), up = new T.Vector3();
    list.forEach((b, i) => {
      const size = b.size ?? 1.7, pole = b.pole ?? 4.6, tilt = b.tilt ?? Math.sin(i * 7.3) * 0.05; q.setFromEuler(e.set(tilt, b.wind, tilt * 0.6, 'YXZ')); up.set(0, 1, 0).applyQuaternion(q);
      p.fromArray(b.at); poles.setMatrixAt(i, M.compose(p, q, s.set(1, pole, 1)));
      tips.setMatrixAt(i, M.compose(p.fromArray(b.at).addScaledVector(up, pole + 0.1), q, s.set(1, 1, 1)));
      p.fromArray(b.at).addScaledVector(up, pole - size * 0.52); stand.set([p.x, p.y, p.z, b.wind], i * 4); own.set([i * 1.7 + (b.at[0] % 3), b.design ?? i % DESIGNS, size, 0], i * 4);
    });
    for (const x of [flags, poles, tips]) { x.castShadow = x !== tips; x.receiveShadow = true; x.frustumCulled = false; this.group.add(x); } this.group.name = 'Banners';
  }
  dispose() { this.group.traverse((o) => { if (o instanceof T.Mesh) { o.geometry.dispose(); (o.material as T.Material).dispose(); } }); this.group.removeFromParent(); }
}
