import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import { markShadowOnly, moving, surface } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';
import { BONES, type ArmyData, type MotionData } from './data.ts';
import { bone, Rig } from './rig.ts';
import { PartFlag, type Outfit } from './outfit.ts';
import { pose, type Man } from './march.ts';
import { simple, type Model } from './standin.ts';
const { Fn, vec3, vec4, attribute, positionGeometry, normalGeometry, normalLocal, dot, ivec2, int, textureLoad, select } = tsl;
const stride = BONES * 12;

/** One representative mesh per stance on GL. The same per-man clip matrices drive the stand-ins. */
function model(data: MotionData, kit: number, outfit: Outfit | undefined, level: number) {
  const speech: number[] = [];
  const dst: Model = { p: [], n: [], i: [], j: [], t: [] };
  if ('vertices' in data) {
    const pack = data as ArmyData,
      words = pack.vertices,
      indices = new Uint16Array(pack.indices.buffer, pack.indices.byteOffset);
    const names = outfit
      ? outfit.parts.filter((p, i) => !(outfit.flags[i] & PartFlag.cards) || p.name === 'horse_mane').map((p) => p.name)
      : [
          'head_0' + kit,
          'body_mail',
          'arms_mail',
          'hands_leather',
          'legs_hose',
          'feet_boots',
          'over_surcoat',
          'helmet_' + ['nasal', 'kettle', 'sallet', 'skullcap'][kit],
          ['held_sword', 'held_sword', 'held_spear', 'held_crossbow'][kit],
        ];
    if (!outfit && kit === 1) names.push('shield_heater');
    for (const name of names) {
      const p = data.part.get(name);
      if (!p) continue;
      const [begin, n] = p.lods[level],
        remap = new Int32Array(p.vertexCount).fill(-1);
      for (let i = begin; i < begin + n; i++) {
        const k = indices[i],
          v = (p.vertexBase + k) * 6;
        if (remap[k] < 0) {
          remap[k] = dst.j.length;
          for (const q of [words[v] & 65535, words[v] >>> 16, words[v + 1] & 65535]) dst.p.push(((q / 65535) * 2 - 1) * pack.range);
          let x = ((words[v + 1] >>> 16) & 255) / 127.5 - 1,
            y = (words[v + 1] >>> 24) / 127.5 - 1;
          const z = 1 - Math.abs(x) - Math.abs(y);
          if (z < 0) [x, y] = [(1 - Math.abs(y)) * Math.sign(x), (1 - Math.abs(x)) * Math.sign(y)];
          dst.n.push(x, y, z);
          if (outfit?.look.boss && p.morphBase >= 0) {
            const delta = pack.morphs[(p.morphBase + k) * 6 + 5];
            for (let j = 0; j < 3; j++) speech.push((((delta >>> (j * 10)) & 1023) / 511.5 - 1) * 0.04);
          } else speech.push(0, 0, 0);
          dst.j.push(words[v + 3] & 255);
          dst.t.push((words[v + 5] >>> 21) & 31);
        }
        dst.i.push(remap[k]);
      }
    }
  } else simple(dst, kit);
  const g = new T.InstancedBufferGeometry();
  g.setIndex(dst.i);
  g.setAttribute('position', new T.Float32BufferAttribute(dst.p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(dst.n, 3));
  g.setAttribute('joint', new T.Float32BufferAttribute(dst.j, 1));
  g.setAttribute('jawOffset', new T.Float32BufferAttribute(speech.length ? speech : new Float32Array(dst.p.length), 3));
  g.setAttribute('dye', new T.Float32BufferAttribute(dst.t, 1));
  return g;
}

/** Metres up to which a man keeps the finer mesh, and the slack that stops him from changing back and forth. */
const CLOSE = 8,
  SLACK = 1.5;

/** `level` 1 is the finer mesh. Its shadow, and everybody farther away, gets by with a fifth of the triangles. */
class Kit {
  readonly shade?: T.Mesh<T.InstancedBufferGeometry, T.MeshStandardNodeMaterial>;
  readonly mesh: T.Mesh<T.InstancedBufferGeometry, T.MeshStandardNodeMaterial>;
  readonly tint: T.InstancedBufferAttribute;
  readonly face: T.InstancedBufferAttribute;
  count = 0;
  constructor(
    ctx: ClientContext,
    data: MotionData,
    kit: number,
    capacity: number,
    material: T.MeshStandardNodeMaterial,
    outfit?: Outfit,
    level = 1
  ) {
    const g = model(data, kit, outfit, level);
    this.tint = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(T.DynamicDrawUsage);
    this.face = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(T.DynamicDrawUsage);
    g.setAttribute('livery', this.tint);
    g.setAttribute('faceColor', this.face);
    this.mesh = new T.Mesh(g, material);
    this.mesh.name = kit === 0 ? 'Army' : 'Army kit';
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.receiveShadow = true;
    ctx.scene.add(this.mesh);
    // The stand-ins have one level only.
    if (level === 1 && 'vertices' in data) {
      const s = model(data, kit, outfit, 2);
      s.setAttribute('livery', this.tint);
      s.setAttribute('faceColor', this.face);
      this.shade = new T.Mesh(s, material);
      this.shade.name = this.mesh.name;
      this.shade.frustumCulled = this.shade.visible = false;
      markShadowOnly(this.shade);
      ctx.scene.add(this.shade);
    } else this.mesh.castShadow = true;
  }
}

export class TextureCrowd {
  /** Metres up to which a crowd draws men itself. Only the lean renderer's crowd says so. */
  readonly reach: number | undefined;
  private kits: Kit[] = [];
  private distant: Kit[] = [];
  private horse?: Kit;
  private unique = new Map<number, Kit>();
  private rows: number;
  private raw: Float32Array<ArrayBuffer>;
  private texture: T.DataTexture;
  private rig: Rig;
  private color = new T.Color();
  readonly commands = new Uint32Array(36);
  readonly data: MotionData;
  private count = 0;
  readonly capacity: number;
  constructor(ctx: ClientContext, data: MotionData) {
    this.data = data;
    this.capacity = ctx.tier === 'low' ? 60 : ctx.tier === 'medium' ? 120 : 220;
    this.rows = this.capacity + 48;
    this.rig = new Rig(data);
    this.raw = new Float32Array(stride * 2 * this.rows);
    const tex = (this.texture = new T.DataTexture(this.raw, BONES * 6, this.rows, T.RGBAFormat, T.FloatType));
    tex.needsUpdate = true;
    const m = new T.MeshStandardNodeMaterial({ side: T.DoubleSide });
    const tint = attribute('livery', 'vec4'),
      face = attribute('faceColor', 'vec4'),
      dye = attribute('dye', 'float');
    const skin = (old: boolean): Node =>
      Fn(() => {
        const base = int(attribute('joint', 'float'))
            .mul(3)
            .add(old ? BONES * 3 : 0),
          id = int(tint.w);
        const row = (r: number) => textureLoad(tex, ivec2(base.add(r), id)).toVar();
        const a = row(0),
          b = row(1),
          c = row(2),
          p = vec4(positionGeometry.add(attribute('jawOffset', 'vec3').mul(face.w)), 1);
        if (!old)
          normalLocal.assign(vec3(dot(a.xyz, normalGeometry), dot(b.xyz, normalGeometry), dot(c.xyz, normalGeometry)).normalize());
        return vec3(dot(a, p), dot(b, p), dot(c, p));
      }, 'vec3')();
    m.positionNode = moving(skin(false), skin(true));
    const metal = dye.equal(5).or(dye.equal(9));
    m.colorNode = select(
      metal,
      vec3(0.48, 0.46, 0.43),
      select(dye.equal(6).or(dye.equal(11)), face.rgb, select(dye.lessThan(4), tint.rgb, vec3(0.071, 0.039, 0.023)))
    );
    m.metalnessNode = select(metal, 0.95, 0);
    m.roughnessNode = select(metal, 0.41, 0.84);
    surface(m, { puddles: 0, snow: 0.6 });
    for (let i = 0; i < 4; i++) this.kits.push(new Kit(ctx, data, i, this.capacity, m));
    if ('vertices' in data) for (let i = 0; i < 4; i++) this.distant.push(new Kit(ctx, data, i, this.capacity, m, undefined, 2));
  }
  addHorse(ctx: ClientContext, outfit: Outfit, rows: Float32Array, previous: Float32Array) {
    if (this.count >= this.rows || !this.data.part.has('horse_body')) return false;
    if (!this.horse) {
      this.horse = new Kit(ctx, this.data, 5, this.rows, this.kits[0].mesh.material, outfit);
      this.kits.push(this.horse);
    }
    const k = this.horse,
      j = k.count++,
      row = this.count++,
      o = row * stride * 2,
      c = this.color.setHex(outfit.look.house.field);
    k.tint.setXYZW(j, c.r, c.g, c.b, row);
    c.setHex(outfit.look.mount!.coat);
    k.face.setXYZW(j, c.r, c.g, c.b, 0);
    this.raw.set(rows, o);
    this.raw.set(previous, o + stride);
    return true;
  }
  available(m: Man) {
    return this.count < (m.unit >= 16 ? this.rows : this.capacity);
  }
  add(m: Man, ctx: ClientContext, dt: number, time: number, fresh: boolean, seat: number) {
    const l = m.outfit.look;
    let k: Kit;
    if (m.unit >= 16 && 'vertices' in this.data) {
      const key = m.unit === 16 ? 100 + (m.seed & 1023) : m.unit;
      let cached = this.unique.get(key);
      if (!cached) {
        cached = new Kit(ctx, this.data, 4 + this.unique.size, this.rows, this.kits[0].mesh.material, m.outfit);
        this.unique.set(key, cached);
        this.kits.push(cached);
      }
      k = cached;
    } else {
      const close = m.distance < (m.level === 1 ? CLOSE + SLACK : CLOSE),
        kind = l.shield !== 'none' && m.shield ? 1 : l.held === 'spear' ? 2 : l.held === 'crossbow' ? 3 : 0;
      m.level = close ? 1 : 2;
      k = (!close && this.distant[kind]) || this.kits[kind];
    }
    const j = k.count++,
      row = this.count++,
      o = row * stride * 2;
    const tint = this.color.setHex(l.house.field);
    k.tint.setXYZW(j, tint.r, tint.g, tint.b, row);
    tint.setHex(l.skin);
    k.face.setXYZW(j, tint.r, tint.g, tint.b, m.speech);
    pose(this, m, 0, ctx, dt, time, fresh, true, seat);
    const rig = this.rig;
    rig.sample(m, time);
    const saved = (m.saved ??= new Float32Array(stride));
    if (!fresh) this.raw.set(saved, o + stride);
    for (let b = 0; b < BONES; b++) bone(saved, b * 12, rig.q[b], rig.p[b], rig.rest[b], l.height);
    this.raw.set(saved, o);
    if (fresh) this.raw.set(saved, o + stride);
    rig.p[5].toArray(m.head);
    rig.p[3].toArray(m.chest);
  }
  flush() {
    if (this.count) this.texture.needsUpdate = true;
    for (const k of [...this.kits, ...this.distant]) {
      k.mesh.visible = k.count > 0;
      k.mesh.geometry.instanceCount = k.count;
      if (k.shade) {
        k.shade.visible = k.count > 0;
        k.shade.geometry.instanceCount = k.count;
      }
      if (k.count) k.face.needsUpdate = k.tint.needsUpdate = true;
      k.count = 0;
    }
    this.count = 0;
  }
}
