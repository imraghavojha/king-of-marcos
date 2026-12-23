import * as T from 'three/webgpu';
import { moving, surface } from '../../render/api.ts';
import { tsl } from '../../render/tsl.ts';
import type { Man } from './march.ts';

const { Fn, attribute, vec3, vec4, uv, texture, normalLocal, positionGeometry, mix } = tsl;

/** Tiny figures have little more than a pixel across a leg. Store coverage and material masks, never baked illumination. */
function atlas() {
  const canvas = new OffscreenCanvas(8 * 96, 4 * 128),
    pen = canvas.getContext('2d')!;
  for (let kit = 0; kit < 4; kit++)
    for (let f = 0; f < 8; f++) {
      pen.save();
      pen.translate(f * 96 + 48, kit * 128 + 124);
      const a = Math.sin(f * Math.PI * 0.25),
        b = Math.cos(f * Math.PI * 0.25);
      const line = (color: string, w: number, ...xy: number[]) => {
        pen.strokeStyle = color;
        pen.lineCap = 'round';
        pen.lineWidth = w;
        pen.beginPath();
        pen.moveTo(xy[0], xy[1]);
        for (let i = 2; i < xy.length; i += 2) pen.lineTo(xy[i], xy[i + 1]);
        pen.stroke();
      };
      for (const s of [-1, 1]) {
        const dx = s * (5 + 5 * a);
        line('#000000', 5.5, s * 5, -34, s * 6 + s * b * 4, -17, dx, -4 - Math.max(0, s * a) * 4);
        line('#000000', 4, dx, -2 - Math.max(0, s * a) * 4, dx + s * 2, -2 - Math.max(0, s * a) * 4);
      }
      pen.translate(0, 1.7 * Math.abs(a));
      line('#ff0000', 18, 0, -33, 0, -53);
      line('#ff0000', 11, -6, -54, 6, -54);
      line('#000000', 3, -9, -42, 9, -42);
      line('#0000ff', 9, 0, -61, 0, -68);
      line('#00ff00', 10, 0, -68, 0, -70);
      line('#00ff00', 2, -7, -68, 7, -68);
      for (const s of [-1, 1]) line('#7f0000', 6, s * 10, -54, s * 12, -44, s * (13 + 3 * b), -40 - s * 3 * b);
      if (kit === 1) {
        line('#ff0000', 19, 10, -38, 10, -54);
        line('#00ff00', 2, 2, -49, 18, -49);
      }
      const x = -13 - 3 * b;
      line(kit === 0 || kit === 1 ? '#00ff00' : '#000000', 1.8, x, -37, x - 6, kit === 0 || kit === 1 ? -71 : -109);
      if (kit === 3) {
        pen.fillStyle = '#ff0000';
        pen.fillRect(x - 6, -107, 31, 18);
      }
      pen.restore();
    }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.NoColorSpace;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  return map;
}

export class Ranks {
  readonly mesh: T.Mesh<T.InstancedBufferGeometry, T.MeshStandardNodeMaterial>;
  private now: T.InstancedBufferAttribute;
  private then: T.InstancedBufferAttribute;
  private tint: T.InstancedBufferAttribute;
  private state: T.InstancedBufferAttribute;
  private color = new T.Color();
  count = 0;
  constructor(capacity: number) {
    const geometry = new T.InstancedBufferGeometry();
    const quad = new T.PlaneGeometry(2.32, 3.1);
    geometry.setIndex(quad.index);
    geometry.setAttribute('position', quad.attributes.position);
    geometry.setAttribute('normal', quad.attributes.normal);
    geometry.setAttribute('uv', quad.attributes.uv);
    const attr = (name: string) => {
      const a = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(T.DynamicDrawUsage);
      geometry.setAttribute(name, a);
      return a;
    };
    this.now = attr('armyCurrent');
    this.then = attr('armyBefore');
    this.tint = attr('armyColor');
    this.state = attr('armyState');
    const m = new T.MeshStandardNodeMaterial({ side: T.DoubleSide, alphaTest: 0.38 });
    const state = attribute('armyState', 'vec4'),
      tone = attribute('armyColor', 'vec4');
    const point = (name: string) =>
      Fn(() => {
        const a = attribute(name, 'vec4');
        const r = tsl.cameraWorldMatrix.element(0).xyz;
        const local = positionGeometry.y.add(1.45).mul(state.z);
        normalLocal.assign(vec3(r.z.negate(), 0.18, r.x).normalize());
        return a.xyz
          .add(r.mul(positionGeometry.x.mul(tone.w)))
          .add(vec3(0, local, 0))
          .sub(vec3(0, local, 0).mul(a.w))
          .add(vec3(r.z, 0, r.x.negate()).mul(local.sub(0.9).mul(a.w)))
          .add(vec3(0, a.w.mul(0.18), 0));
      }, 'vec3')();
    m.positionNode = moving(point('armyCurrent'), point('armyBefore'));
    const mask = texture(atlas(), uv().add(tsl.vec2(state.x, state.y)).div(tsl.vec2(8, 4)));
    const pattern = tsl.screenCoordinate.xy.floor().dot(tsl.vec2(0.06711056, 0.00583715)).fract().mul(52.982).fract();
    m.colorNode = vec4(
      vec3(0.047, 0.036, 0.029)
        .add(tone.rgb.mul(mask.r))
        .add(vec3(0.32, 0.31, 0.29).mul(mask.g))
        .add(vec3(0.24, 0.14, 0.085).mul(mask.b)),
      pattern.lessThan(state.w).select(mask.a, 0)
    );
    m.roughnessNode = mix(0.85, 0.45, mask.g);
    m.metalnessNode = mask.g.mul(0.75);
    this.mesh = new T.Mesh(geometry, surface(m, { puddles: 0, snow: 0.55 }));
    this.mesh.frustumCulled = false;
    this.mesh.name = 'Distant ranks';
    this.mesh.visible = false;
  }
  add(m: Man, coverage = 1) {
    const i = this.count++,
      p = m.position,
      l = m.outfit.look,
      prev = m.last,
      fall = m.alive ? 0 : Math.min(1, m.elapsed * 1.25);
    const kit = l.held === 'banner' ? 3 : l.shield !== 'none' && m.shield ? 1 : l.held === 'spear' || l.held === 'halberd' ? 2 : 0;
    this.now.setXYZW(i, p[0], p[1] + m.seatY, p[2], fall);
    this.then.setXYZW(i, prev[0], prev[1] + m.seatY, prev[2], m.lastFall);
    const c = this.color.setHex(l.over === 'none' ? l.under : l.house.field);
    this.tint.setXYZW(i, c.r, c.g, c.b, l.girth);
    this.state.setXYZW(i, m.anim === 0 ? 0 : Math.floor((m.phase + m.offset) * 8) & 7, 3 - kit, l.height, coverage);
  }
  flush() {
    this.mesh.geometry.instanceCount = this.count;
    this.mesh.visible = this.count > 0;
    if (this.count) this.now.needsUpdate = this.then.needsUpdate = this.tint.needsUpdate = this.state.needsUpdate = true;
    this.count = 0;
  }
}
