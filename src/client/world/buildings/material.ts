import * as THREE from 'three/webgpu';
import type { TierName } from '../../../shared/types.ts';
import type { AssetStore } from '../../core/context.ts';
import { nits, surface, surfaceNoise } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';
import { LAYERS, UV_SCALE } from './mesh.ts';
import { expand512 } from '../terrain/fallback.ts';

const { Discard, Fn, If, attribute, cameraPosition, cameraViewMatrix, dFdx, dFdy, float, floor, fract, int, ivec2, max, min, mix, normalGeometry, normalWorldGeometry, positionGeometry, positionLocal, positionWorld, screenCoordinate, select, smoothstep, step, texture, textureLoad, uniform, uniformArray, varying, vec2, vec3, vec4 } = tsl;

/** Must match MEAN in tools/city/buildings/textures.py. */
const MEAN = 0.35;
const ROOT = 'city/buildings/textures';

/** One texel per building: r near fade, g mid fade, b share of lit rooms, a soot. */
export class States {
  static readonly width = 128;
  readonly data = new Uint8Array(States.width * 128 * 4);
  readonly map = new THREE.DataTexture(this.data, States.width, 128, THREE.RGBAFormat);
  constructor() { this.map.needsUpdate = true; }
  set(id: number, channel: 0 | 1 | 2 | 3, value: number) {
    const v = Math.round(Math.min(Math.max(value, 0), 1) * 255), at = id * 4 + channel;
    if (this.data[at] !== v) { this.data[at] = v; this.map.needsUpdate = true; }
  }
  get(id: number, channel: number) { return this.data[id * 4 + channel] / 255; }
}

async function loadArrays(assets: AssetStore, tier: TierName, renderer: THREE.WebGPURenderer): Promise<[THREE.Texture, THREE.Texture]> {
  const size = tier === 'low' ? 512 : 1024, bc = renderer.hasFeature('texture-compression-bc'), depth = LAYERS.length;
  const one = async (key: 'a' | 'b') => {
    const bytes = new Uint8Array(await assets.buffer(`${ROOT}/${size === 512 ? 'low' : 'medium/high'}/${key}.bc7`));
    let map: THREE.Texture;
    if (bc) {
      const mips: { data: Uint8Array; width: number; height: number }[] = [];
      for (let s = size, at = 0; at < bytes.length; s = Math.max(1, s >> 1)) {
        const length = Math.max(1, s >> 2) ** 2 * 16 * depth;
        mips.push({ data: bytes.subarray(at, at + length), width: s, height: s });
        at += length;
      }
      map = new THREE.CompressedArrayTexture(mips as never, size, size, depth, THREE.RGBA_BPTC_Format as never);
      map.minFilter = THREE.LinearMipmapLinearFilter;
    } else {
      map = new THREE.DataArrayTexture(expand512(bytes.buffer, depth, size), 512, 512, depth);
      map.generateMipmaps = true;
      map.minFilter = THREE.LinearMipmapLinearFilter;
    }
    map.magFilter = THREE.LinearFilter;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = tier === 'low' ? 4 : 8;
    map.colorSpace = key === 'a' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    map.needsUpdate = true;
    return map;
  };
  return Promise.all([one('a'), one('b')]);
}

/** Words for signs, one row each. A row is held while any mesh shows it, and only then given to other words. */
export class SignSheet {
  static readonly rows = 256;
  private readonly canvas = document.createElement('canvas');
  private readonly held = new Map<string, { row: number; users: number }>();
  private readonly free = Array.from({ length: SignSheet.rows }, (_, i) => SignSheet.rows - 1 - i);
  readonly map: THREE.CanvasTexture;
  constructor() {
    this.canvas.width = 512; this.canvas.height = SignSheet.rows * 32;
    this.map = new THREE.CanvasTexture(this.canvas);
    this.map.anisotropy = 4;
  }
  take(text: string): number {
    const known = this.held.get(text);
    if (known) { known.users++; return known.row; }
    let row = this.free.pop();
    if (row === undefined) {
      // Full: take back a row nobody shows. With every row in use, this sign stays blank rather than showing the wrong name.
      const idle = [...this.held].find(([, h]) => h.users === 0);
      if (!idle) return SignSheet.rows - 1;
      this.held.delete(idle[0]);
      row = idle[1].row;
    }
    this.held.set(text, { row, users: 1 });
    const g = this.canvas.getContext('2d')!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#000';
    g.fillRect(0, row * 32, 512, 32);
    g.fillStyle = '#fff';
    g.font = '700 27px "Helvetica Neue", Arial, sans-serif';
    g.textBaseline = 'middle';
    g.setTransform(500 / Math.max(1, g.measureText(text).width), 0, 0, 1, 6, 0);
    g.fillText(text, 0, row * 32 + 17);
    this.map.needsUpdate = true;
    return row;
  }
  release(text: string) { const h = this.held.get(text); if (h) h.users--; }
}

export interface Materials {
  states: States; signs: SignSheet;
  /** Plain versions, and ones that can dissolve between levels of detail. */
  solid: THREE.Material; solidFading: THREE.Material;
  glass: THREE.Material; glassFading: THREE.Material;
  /** For loose pieces: no building state, moved by the mesh. */
  loose: THREE.Material;
  /** 0 by day to 1 at night. */
  night: { value: number };
}

/** Turns a normal from texture space to view space, using how the texture lies on the surface. */
const bend = Fn(([tilt, at]: Node[]) => {
  const n = normalWorldGeometry.normalize().toConst(), px = dFdx(positionWorld).toConst(), py = dFdy(positionWorld).toConst(), ux = dFdx(at).toConst(), uy = dFdy(at).toConst();
  const a = py.cross(n).toConst(), b = n.cross(px).toConst();
  const t = a.mul(ux.x).add(b.mul(uy.x)).toConst(), s = a.mul(ux.y).add(b.mul(uy.y)).toConst();
  const scale = max(t.dot(t), s.dot(s)).max(1e-12).inverseSqrt();
  const z = tilt.dot(tilt).oneMinus().max(0.05).sqrt();
  return cameraViewMatrix.transformDirection(t.mul(tilt.x.mul(scale)).add(s.mul(tilt.y.mul(scale))).add(n.mul(z)).normalize());
});

export async function createMaterials(assets: AssetStore, tier: TierName, renderer: THREE.WebGPURenderer): Promise<Materials> {
  const [mapA, mapB] = await loadArrays(assets, tier, renderer), states = new States(), signs = new SignSheet(), night: Node = uniform(0);
  const metres = uniformArray(LAYERS.map((l) => l.metres)), metals = uniformArray(LAYERS.map((l) => (l as { metal?: number }).metal ?? 0));

  // Shared vertex work. slot.x is the building, slot.y the level of detail: 0 near, 1 mid, 2 far, 3 always shown.
  const slot = floor(attribute('slot', 'vec2').mul(65535).add(0.5)), id = int(slot.x);
  const state = textureLoad(states.map, ivec2(id.mod(States.width), id.div(States.width))), level = slot.y;
  const flat = (node: Node) => { const v = varying(node); v.setInterpolation?.('flat'); return v; };
  const shown = select(level.lessThan(0.5), state.r, select(level.lessThan(1.5), min(state.r.oneMinus(), state.g), select(level.lessThan(2.5), state.g.oneMinus(), 1)));
  const position = Fn(() => select(shown.lessThan(0.004), vec3(0, -1e5, 0), positionLocal))();
  const vState = flat(state), vLevel = flat(level);
  const rawTint = attribute('tint', 'vec4'), layerValue = floor(rawTint.a.mul(255).add(0.5));
  const metre = attribute('uv', 'vec2').mul(65535 / UV_SCALE), vTint = varying(rawTint.rgb.mul(rawTint.rgb)), vLayer = flat(layerValue), vInfo = varying(attribute('info', 'vec4'));
  const vMetre = varying(metre), vCoord = varying(metre.div(metres.element(int(layerValue.min(LAYERS.length - 1))))), vMetal = flat(metals.element(int(layerValue.min(LAYERS.length - 1))));

  const dissolve = () => {
    // Near and mid use the two sides of one threshold, so together they always cover the pixel exactly once.
    const h = fract(fract(screenCoordinate.x.mul(0.06711056).add(screenCoordinate.y.mul(0.00583715))).mul(52.9829189)).mul(0.996).add(0.002);
    const keep = select(vLevel.lessThan(0.5), h.lessThan(vState.r), select(vLevel.lessThan(1.5), h.greaterThanEqual(vState.r).and(h.lessThan(vState.g)), h.greaterThanEqual(vState.g)));
    Discard(keep.not().and(vLevel.lessThan(2.5)));
  };

  const makeSolid = (fading: boolean, loose = false) => {
    if (loose) {
      // Pieces carry colour, layer and true size per instance. The texture is laid on along the flattest axis.
      const look = attribute('look', 'vec4'), at = positionGeometry.mul(attribute('size', 'vec3')), n = normalGeometry.abs();
      const plane = select(n.x.greaterThan(max(n.y, n.z)), at.zy, select(n.y.greaterThan(n.z), at.xz, at.xy)).add(64).add(look.x.mul(9));
      return paint(false, true, { tint: varying(look.rgb), layer: flat(look.a), info: vec4(0.95, 0.35, 0, 0), metre: varying(plane), coord: varying(plane.div(metres.element(int(look.a)))), metal: flat(metals.element(int(look.a))), state: vec4(1, 1, 0, 0) });
    }
    return paint(fading, false, { tint: vTint, layer: vLayer, info: vInfo, metre: vMetre, coord: vCoord, metal: vMetal, state: vState });
  };
  const paint = (fading: boolean, loose: boolean, { tint: vTint, layer: vLayer, info: vInfo, metre: vMetre, coord: vCoord, metal: vMetal, state: vState }: Record<string, Node>) => {
    const m = new THREE.MeshStandardNodeMaterial(), depth = int(vLayer.add(0.5));
    const a = texture(mapA, vCoord).depth(depth), b = texture(mapB, vCoord).depth(depth);
    m.colorNode = Fn(() => {
      if (fading) dissolve();
      const p = positionWorld, wall = normalWorldGeometry.y.abs().oneMinus().smoothstep(0.35, 0.8).toConst();
      const broad = surfaceNoise(vec2(p.x.add(p.z), p.y).mul(0.11)).toConst(), fine = surfaceNoise(vec2(p.x.add(p.z), p.y).mul(0.9)).toConst();
      const color = a.rgb.mul(vTint).div(MEAN).mul(broad.r.sub(0.5).mul(0.16).add(1)).toVar();
      // Water: streaks run down from edges, splashes rise from the ground, and low spots in the material hold the dirt.
      const streak = surfaceNoise(vec2(p.x.add(p.z).mul(1.7), p.y.mul(0.09))).a.toConst(), dirt = vInfo.y;
      const run = smoothstep(0.52, 0.9, streak.mul(0.75).add(broad.g.mul(0.35))).mul(wall).mul(0.55);
      const splash = smoothstep(0.85, 0, vMetre.y.sub(fine.g.mul(0.5))).mul(wall).mul(loose ? 0 : 0.8);
      const settled = wall.oneMinus().mul(broad.b.mul(0.7).add(fine.r.mul(0.3))).mul(0.45);
      const grime = run.add(splash).add(settled).mul(dirt).mul(a.a.oneMinus().mul(0.6).add(0.7)).clamp(0, 0.85);
      color.mulAssign(mix(vec3(1), vec3(0.52, 0.47, 0.4), grime));
      color.assign(mix(color, color.mul(0.09).add(0.004), smoothstep(vState.a.oneMinus().sub(0.25), vState.a.oneMinus().add(0.25), broad.r.mul(0.6).add(fine.b.mul(0.4))).mul(step(0.01, vState.a))));
      return color.clamp(0.015, 0.85);
    })();
    m.roughnessNode = b.b; m.metalnessNode = vMetal.mul(0.85);
    m.aoNode = b.a.mul(vInfo.x);
    m.normalNode = bend(b.rg.mul(2).sub(1).mul(1.15), vMetre);
    m.emissiveNode = nits(vTint, vInfo.z.mul(mix(500, 3200, night)).mul(step(0.05, vState.b)));
    if (!loose) m.positionNode = position;
    return surface(m, { porosity: 0.7, height: a.a });
  };

  const makeGlass = (fading: boolean) => {
    const m = new THREE.MeshStandardNodeMaterial(), sign = step(200, vLayer), pick = vInfo.w;
    const sheet = texture(signs.map, vec2(vMetre.x.sub(64), vMetre.y.sub(64).clamp(0.04, 0.96).add(float(SignSheet.rows - 1).sub(floor(pick.mul(255).add(0.5)))).div(SignSheet.rows))).r;
    const seed = fract(pick.mul(255 * 0.618034).add(slotSeed())), other = fract(seed.mul(17.37)), third = fract(seed.mul(41.71));
    const lit = flat(step(seed, state.b.mul(0.8)));
    // A box room behind every pane: follow the view ray to the wall it meets.
    const room = () => {
      const n = normalWorldGeometry.normalize().toConst(), right = vec3(0, 1, 0).cross(n).normalize().toConst(), view = positionWorld.sub(cameraPosition).normalize().toConst();
      const d = vec3(view.dot(right), view.y, view.dot(n).negate().max(0.02)).toConst(), o = vec3(vMetre.x.sub(64), vMetre.y.sub(64), 0).toConst();
      const low = vec3(-2.3, -0.95, 0).toConst(), high = vec3(2.3, 1.85, 4.2).toConst(), far = select(d.greaterThan(0), high, low).sub(o).div(select(d.abs().lessThan(1e-4), vec3(1e-4), d)).toConst();
      const t = min(far.x, min(far.y, far.z)).toConst(), hit = o.add(d.mul(t)).toConst();
      const paint = mix(vec3(0.62, 0.56, 0.46), vec3(0.5, 0.54, 0.55), other).toConst(), wood = mix(vec3(0.23, 0.15, 0.09), vec3(0.32, 0.29, 0.25), third);
      const color = select(far.y.lessThanEqual(t), select(d.y.lessThan(0), wood, vec3(0.72)), paint).toVar();
      // Something against the back wall: a shelf, a sofa, a door.
      const back = step(far.z, t).toConst(), w = fract(hit.x.mul(0.43).add(other.mul(3))).toConst();
      color.assign(mix(color, mix(vec3(0.12, 0.09, 0.07), vec3(0.25, 0.23, 0.26), third), back.mul(step(w, 0.45)).mul(step(hit.y, mix(-0.3, 1.1, third)))));
      const fall = hit.z.mul(0.22).add(0.35).toConst(), glow = vec2(hit.x, hit.y.sub(1.85)).length().add(hit.z.sub(2).abs().mul(0.5)).mul(0.55).add(0.6).reciprocal().toConst();
      return { color, day: color.div(fall.mul(fall).mul(3).add(1)), night: color.mul(glow) };
    };
    const picture = () => {
      const r = room(), slat = fract(vMetre.y.mul(26)).toConst(), flatView = smoothstep(18, 45, positionWorld.sub(cameraPosition).length()).toConst();
      const kind = third.toConst(), drop = select(kind.lessThan(0.34), 9, select(kind.lessThan(0.62), mix(0.3, 1.1, other), -9)).toConst();
      const top = fract(other.mul(7.3)).toConst(), blind = step(vMetre.y.sub(64), 9).mul(step(float(1.45).sub(drop), vMetre.y.sub(64))).toConst();
      const louvre = mix(smoothstep(0.08, 0.3, slat).mul(0.55).add(0.4), 0.78, flatView);
      return { shade: vec3(0.6, 0.57, 0.5).mul(top.mul(0.3).add(0.75)).mul(louvre), blind, r };
    };
    m.colorNode = Fn(() => {
      if (fading) dissolve();
      const p = picture(), plain = mix(p.r.day.mul(0.32), p.shade, p.blind), dust = surfaceNoise(positionWorld.xy.add(positionWorld.z).mul(0.7)).r.mul(0.03);
      If(sign.greaterThan(0.5), () => { Discard(sheet.lessThan(0.42)); });
      return mix(plain.add(dust), vTint, sign).clamp(0.012, 0.85);
    })();
    m.emissiveNode = Fn(() => {
      const p = picture(), warm = mix(vec3(1, 0.74, 0.46), vec3(0.9, 0.95, 1), step(0.82, other));
      const inside = mix(p.r.night, p.shade.mul(0.55), p.blind).mul(warm).mul(lit).mul(mix(28, 62, night));
      return mix(inside, vTint.mul(mix(60, 260, night)).mul(step(0.05, vState.b)), sign);
    })();
    m.roughnessNode = mix(0.045, 0.5, sign); m.metalnessNode = float(0);
    // Real panes are never quite flat, which is what makes their reflections look like glass.
    m.normalNode = Fn(() => cameraViewMatrix.transformDirection(normalWorldGeometry.add(surfaceNoise(vec2(positionWorld.x.add(positionWorld.z), positionWorld.y).mul(0.35)).rgb.sub(0.5).mul(0.022)).normalize()))();
    m.positionNode = position;
    return surface(m, { porosity: 0, snow: 0, puddles: 0 });
  };
  const slotSeed = () => fract(slot.x.mul(0.7548777));
  return { states, signs, night: night as { value: number }, solid: makeSolid(false), solidFading: makeSolid(true), glass: makeGlass(false), glassFading: makeGlass(true), loose: makeSolid(false, true) };
}
