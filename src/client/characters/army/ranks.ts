import * as T from 'three/webgpu';
import { moving, surface } from '../../render/api.ts';
import { tsl } from '../../render/tsl.ts';
import type { Look } from '../../../shared/look.ts';
import type { WorldQuery } from '../../core/context.ts';
import { Incline } from './incline.ts';
import type { Man } from './march.ts';

const { Fn, attribute, vec2, vec3, vec4, uv, texture, normalLocal, positionGeometry, mix, varying } = tsl;

/** Outlines for the far ranks. A body is his headgear and skirt, a load is what he carries. Both are chosen from what he really wears. */
const BODY = { plain: 0, straw: 1, kettle: 2, robe: 3, plume: 4, helm: 5, apron: 6, fan: 7 } as const;
const LOAD = {
  none: 0, blade: 1, shield: 2, pavise: 3, pole: 4, hook: 5, crossbow: 6, banner: 7,
  lamp: 8, ladder: 9, shieldPole: 10, scythe: 11, fork: 12, great: 13, sack: 14, bow: 15,
} as const;
const BODIES = 8, ROWS = BODIES + 2, W = 72, H = 96;

/** Tiny figures have little more than a pixel across a leg. Store coverage and material masks, never baked illumination.
 * Red is his cloth, green steel, blue skin, black leather and wood. In a load, red is his house colour. */
function atlas() {
  const canvas = new OffscreenCanvas(8 * W, ROWS * H),
    pen = canvas.getContext('2d')!;
  const cloth = '#ff0000', steel = '#00ff00', skin = '#0000ff', dark = '#000000', dim = '#7f0000';
  const line = (color: string, w: number, ...xy: number[]) => {
    pen.strokeStyle = color;
    pen.lineCap = 'round';
    pen.lineWidth = w;
    pen.beginPath();
    pen.moveTo(xy[0], xy[1]);
    for (let i = 2; i < xy.length; i += 2) pen.lineTo(xy[i], xy[i + 1]);
    pen.stroke();
  };
  const shape = (color: string, ...xy: number[]) => {
    pen.fillStyle = color;
    pen.beginPath();
    pen.moveTo(xy[0], xy[1]);
    for (let i = 2; i < xy.length; i += 2) pen.lineTo(xy[i], xy[i + 1]);
    pen.fill();
  };
  /** Origin between the soles, 41 units to the metre, up is negative. */
  const cell = (column: number, row: number, draw: () => void) => {
    pen.save();
    pen.beginPath();
    pen.rect(column * W, row * H, W, H);
    pen.clip();
    pen.translate(column * W + W / 2, row * H + H - 3);
    pen.scale(0.75, 0.75);
    draw();
    pen.restore();
  };
  for (let kind = 0; kind < BODIES; kind++)
    for (let f = 0; f < 8; f++)
      cell(f, kind, () => {
        const a = Math.sin(f * Math.PI * 0.25),
          b = Math.cos(f * Math.PI * 0.25),
          robe = kind === BODY.robe,
          bare = kind === BODY.straw,
          caped = kind === BODY.plume || kind === BODY.fan;
        for (const s of [-1, 1]) {
          const dx = s * (5 + 5 * a);
          line(bare ? skin : dark, bare ? 4 : 5.5, s * 5, -34, s * 6 + s * b * 4, -17, dx, -4 - Math.max(0, s * a) * 4);
          line(bare ? skin : dark, 4, dx, -2 - Math.max(0, s * a) * 4, dx + s * 2, -2 - Math.max(0, s * a) * 4);
        }
        pen.translate(0, 1.7 * Math.abs(a));
        // A cloak widens a man to the knees, a robe closes him to the ground.
        if (caped) shape(dim, -8, -58, 8, -58, 16, -18, 9, -15, -9, -15, -16, -18);
        const hem = robe ? -4 : kind === BODY.apron ? -19 : bare ? -27 : -23,
          wide = robe ? 11.5 : kind === BODY.apron ? 10 : bare ? 9 : 11;
        shape(cloth, -9, -57, 9, -57, 7.5, -42, wide, hem, -wide, hem, -7.5, -42);
        if (kind === BODY.apron) shape(dark, -5.5, -54, 5.5, -54, 8, -17, -8, -17);
        line(dark, 2.4, -8, -42, 8, -42);
        for (const s of [-1, 1]) line(kind === BODY.helm || caped ? steel : dim, 5.5, s * 9.5, -54, s * 12, -45, s * (12 + 3 * b), -39 - s * 3 * b);
        line(skin, 8, 0, -61, 0, -67);
        if (kind === BODY.plain) line(dark, 7.5, 0, -69, 0, -70);
        else if (kind === BODY.straw) {
          shape('#9c4a00', -15, -67, 15, -67, 6, -71, 4.5, -75, -4.5, -75, -6, -71);
        } else if (kind === BODY.kettle) {
          line(steel, 8, 0, -69, 0, -71);
          line(steel, 2.6, -10, -67.5, 10, -67.5);
        } else if (robe) {
          shape(dim, -9, -57, -6.5, -69, 0, -79, 6.5, -69, 9, -57);
          line(skin, 4.5, 0, -63, 0, -66);
        } else if (kind === BODY.apron) {
          line(dark, 9.5, 0, -67, 0, -68);
          line(skin, 5, 0, -62.5, 0, -64);
          line(dark, 8, -4, -57, 4, -57);
        } else {
          line(steel, 9, 0, -66, 0, -69);
          shape(steel, -4.5, -69, 0, -78, 4.5, -69);
          if (kind === BODY.plume) line(cloth, 4.5, 0, -78, 4, -87, 11, -86, 15, -77);
          if (kind === BODY.fan) shape(cloth, -2, -75, -12, -85, -5, -91, 5, -91, 12, -85, 2, -75);
        }
      });
  const board = (x0: number, y0: number, x1: number, y1: number) => {
    shape(cloth, x0, y0, x1, y0, x1, y1, x0, y1);
  };
  const heater = () => {
    shape(cloth, 1, -55, 21, -55, 20, -40, 11, -27, 2, -40);
    line(steel, 2.5, 11, -46, 11, -45);
  };
  const pole = (top: number) => line(dark, 2, -13, -6, -18, top);
  const loads: Record<keyof typeof LOAD, () => void> = {
    none: () => {},
    blade: () => line(steel, 2.2, -15, -39, -23, -68),
    shield: () => { heater(); line(steel, 2.2, -15, -39, -23, -68); },
    pavise: () => { board(-3, -50, 22, -2); line(dark, 2, 9.5, -50, 9.5, -2); },
    pole: () => { pole(-104); line(steel, 3, -17.4, -98, -18, -106); },
    hook: () => { pole(-106); line(steel, 2.4, -18, -104, -14, -114, -6, -113, -5, -106); },
    crossbow: () => { line(dark, 3.4, -4, -47, 16, -50); line(steel, 2.4, 11, -60, 15.5, -50, 13, -39); },
    banner: () => { pole(-116); shape(cloth, -17.5, -115, 19, -113, 12, -104, 19, -94, -16.6, -93); },
    lamp: () => { line(dark, 2, 9, -40, 10, -100, 17, -102, 19, -98); shape('#ff00ff', 15, -97, 23, -97, 22, -86, 16, -86); },
    ladder: () => { for (const d of [0, 9]) line(dark, 2.2, 1 + d, -28, 9 + d, -110); for (let k = 0; k < 8; k++) line(dark, 1.6, 2 + k, -38 - k * 10, 11 + k, -38 - k * 10); },
    shieldPole: () => { heater(); pole(-104); line(steel, 3, -17.4, -98, -18, -106); },
    scythe: () => { pole(-88); line(steel, 3, -18, -88, -6, -93, 6, -87); },
    fork: () => { pole(-84); line(steel, 1.8, -23, -98, -22, -86, -13, -86, -14, -98); line(steel, 1.8, -18, -86, -18.6, -100); },
    great: () => { line(steel, 3, -8, -46, -26, -88); line(dark, 2.4, -15, -48, -5, -52); },
    sack: () => { pen.fillStyle = '#5a3000'; pen.beginPath(); pen.ellipse(9, -56, 9, 11, 0.3, 0, 7); pen.fill(); line(dark, 2, -15, -39, -20, -56); },
    bow: () => line(dark, 2, -10, -20, -19, -38, -20, -60, -13, -80),
  };
  for (const [name, at] of Object.entries(LOAD)) cell(at & 7, BODIES + (at >> 3), loads[name as keyof typeof LOAD]);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.NoColorSpace;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  return map;
}

/** Which outline a man has from far away. */
export function outline(l: Look, shielded: boolean): { body: number; load: number } {
  const body =
    l.crest === 'fan' || l.helmet === 'crown'
      ? BODY.fan
      : l.crest !== 'none' || (l.cloak && l.helmet !== 'hood')
        ? BODY.plume
        : l.helmet === 'pilgrimHat'
          ? BODY.straw
          : l.body === 'robe' || l.over === 'scapular'
            ? BODY.robe
            : l.over === 'apron' || l.helmet === 'leatherHood'
              ? BODY.apron
              : l.helmet === 'kettle'
                ? BODY.kettle
                : l.helmet === 'none' || l.helmet === 'cap' || l.helmet === 'bandage' || l.helmet === 'hood'
                  ? l.feet === 'barefoot'
                    ? BODY.straw
                    : BODY.plain
                  : BODY.helm;
  const long = l.held === 'spear' || l.held === 'halberd' || l.held === 'poleaxe' || l.held === 'lance' || l.held === 'staff';
  const load =
    l.held === 'banner'
      ? LOAD.banner
      : l.pack === 'lanternPole'
        ? LOAD.lamp
        : l.pack === 'ladder'
          ? LOAD.ladder
          : shielded && l.shield === 'pavise'
            ? LOAD.pavise
            : shielded && l.shield !== 'none'
              ? long
                ? LOAD.shieldPole
                : LOAD.shield
              : l.held === 'hook'
                ? LOAD.hook
                : l.held === 'scythe' || l.held === 'pick'
                  ? LOAD.scythe
                  : l.held === 'pitchfork'
                    ? LOAD.fork
                    : long || l.held === 'flail'
                      ? LOAD.pole
                      : l.held === 'crossbow' || l.held === 'gun'
                        ? LOAD.crossbow
                        : l.held === 'longbow'
                          ? LOAD.bow
                          : l.held === 'greatsword' || l.held === 'longsword'
                            ? LOAD.great
                            : l.pack === 'tank' || l.pack === 'lootSack' || l.pack === 'potSack' || l.pack === 'bedroll'
                              ? LOAD.sack
                              : l.held === 'none'
                                ? LOAD.none
                                : LOAD.blade;
  return { body, load };
}
/** The colour he is from far away, which is what covers most of him. */
function bulk(l: Look): number {
  if (l.over === 'surcoat' || l.over === 'tabard') return l.house.field;
  if (l.over === 'scapular') return l.contingent === 'lantern' ? l.house.field : l.under;
  if (l.body === 'plate') return 0x7d8288;
  if (l.body === 'mail') return 0x55585c;
  if (l.body === 'coatOfPlates') return l.house.field;
  if (l.body === 'robe') return l.under;
  return l.cloth;
}

export interface Far {
  whole: number;
  broken: number;
  tint: [number, number, number];
}
const color = new T.Color();
/** Everything that never changes about a man far away, worked out once. */
export function outlined(l: Look): Far {
  const code = (o: { body: number; load: number }) => o.body + o.load * 16;
  // Dust and distance take a third of the light out of cloth.
  const c = color.setHex(bulk(l)).multiplyScalar(0.72).toArray(),
    h = color.setHex(l.house.field).multiplyScalar(0.72).toArray();
  return {
    whole: code(outline(l, true)),
    broken: code(outline(l, false)),
    tint: [0, 1, 2].map((k) => Math.round(c[k] * 255) + Math.min(0.996, h[k])) as [number, number, number],
  };
}

// An outline has no bones. It still needs the same plane as the full
// figure when the camera crosses the LOD boundary. The atlas frame uses
// only three bits of an exact float integer, leaving room for two grades.
export function rankFrame(frame: number, bed?: Incline) {
  if (!bed) return frame;
  const grade = (s: number) => Math.max(0, Math.min(255, Math.round(s * 100) + 128));
  return frame + 8 * (grade(bed.dx) + 256 * grade(bed.dz));
}

export class Ranks {
  readonly mesh: T.Mesh<T.InstancedBufferGeometry, T.MeshStandardNodeMaterial>;
  private now: T.InstancedBufferAttribute;
  private then: T.InstancedBufferAttribute;
  private tint: T.InstancedBufferAttribute;
  private state: T.InstancedBufferAttribute;
  count = 0;
  private readonly world?: WorldQuery;
  constructor(capacity: number, world?: WorldQuery) {
    this.world = world;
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
        const plane = state.x.div(8).floor();
        const grade = vec2(plane.mod(256), plane.div(256).floor()).sub(128).mul(0.01);
        const across = r.mul(positionGeometry.x.mul(tone.w));
        const along = vec3(r.z, 0, r.x.negate()).mul(local.sub(0.9).mul(a.w));
        const rise = across.xz.add(along.xz).dot(grade).mul(a.w);
        return a.xyz
          .add(across)
          .add(vec3(0, local, 0))
          .sub(vec3(0, local, 0).mul(a.w))
          .add(along)
          .add(vec3(0, a.w.mul(0.18).add(rise), 0));
      }, 'vec3')();
    m.positionNode = moving(point('armyCurrent'), point('armyBefore'));
    // Row, and above it the load. Each colour channel holds his cloth in whole steps and his house colour in the fraction.
    const load = state.y.div(16).floor(),
      body = state.y.sub(load.mul(16)),
      row = (r: ReturnType<typeof uv>) => tsl.float(ROWS - 1).sub(r);
    const map = atlas();
    const at = varying(uv().add(vec2(state.x.mod(8), row(body))).div(vec2(8, ROWS))),
      loadAt = varying(uv().add(vec2(load.mod(8), row(load.div(8).floor().add(BODIES)))).div(vec2(8, ROWS)));
    const cloth = varying(tone.rgb.floor().div(255)),
      house = varying(tone.rgb.fract());
    const figure = texture(map, at).toVar(),
      held = texture(map, loadAt).toVar();
    // Canvas colours come premultiplied out of the mip chain edges. The load lies over the body.
    const steel = mix(figure.g, held.g, held.a),
      colours = mix(cloth.mul(figure.r).add(vec3(0.2, 0.115, 0.07).mul(figure.b)), house.mul(held.r).add(vec3(0.6, 0.34, 0.1).mul(held.b)), held.a);
    const pattern = tsl.screenCoordinate.xy.floor().dot(vec2(0.06711056, 0.00583715)).fract().mul(52.982).fract();
    m.colorNode = vec4(
      vec3(0.036, 0.028, 0.022).add(colours).add(vec3(0.2, 0.2, 0.195).mul(steel)),
      pattern.lessThan(state.w).select(figure.a.max(held.a), 0)
    );
    m.roughnessNode = mix(0.88, 0.5, steel);
    m.metalnessNode = steel.mul(0.7);
    m.userData.lean = { kind: 'rank', map };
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
    this.now.setXYZW(i, p[0], p[1] + m.seatY, p[2], fall);
    this.then.setXYZW(i, prev[0], prev[1] + m.seatY, prev[2], m.lastFall);
    m.far ??= outlined(l);
    const seen = m.shield || l.shield === 'none' ? m.far.whole : m.far.broken,
      t = m.far.tint;
    this.tint.setXYZW(i, t[0], t[1], t[2], l.girth);
    const frame = m.anim === 0 ? 0 : Math.floor((m.phase + m.offset) * 8) & 7;
    if (!m.alive && this.world) {
      const bed = m.outlineFloor ??= new Incline();
      if (bed.moved(p[0], p[1], p[2])) bed.read(this.world, p[0], p[1], p[2]);
    }
    this.state.setXYZW(i, rankFrame(frame, m.outlineFloor), seen, l.height, coverage);
  }
  flush() {
    this.mesh.geometry.instanceCount = this.count;
    this.mesh.visible = this.count > 0;
    if (this.count) this.now.needsUpdate = this.then.needsUpdate = this.tint.needsUpdate = this.state.needsUpdate = true;
    this.count = 0;
  }
}
