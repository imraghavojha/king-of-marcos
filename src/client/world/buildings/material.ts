import * as THREE from 'three/webgpu';
import type { TierName } from '../../../shared/types.ts';
import type { AssetStore } from '../../core/context.ts';
import { nits, surface, surfaceNoise } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';
import { GRAINED, LAYERS, layerOf, PAINTED, UV_SCALE, WALL_HEIGHT } from './mesh.ts';
import { loadArray } from '../texture-array.ts';
import { lived } from './paint.ts';
import { across, ceilings, floors, inside } from './decks.ts';
import { roofing } from './roof.ts';

const { Discard, Fn, If, renderGroup, attribute, cameraPosition, cameraViewMatrix, dFdx, dFdy, float, floor, fract, int, ivec2, max, min, mix, normalGeometry, normalWorldGeometry, positionGeometry, positionLocal, positionWorld, screenCoordinate, select, smoothstep, step, texture, textureLoad, uniform, uniformArray, varying, vec2, vec3, vec4 } = tsl;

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
    const map = await loadArray(assets, `${ROOT}/${size === 512 ? 'low' : 'medium/high'}/${key}.bc7`, `${ROOT}/preview/${key}.bc7`, size, depth, bc);
    map.minFilter = THREE.LinearMipmapLinearFilter;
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
  /** For whole pieces of a building that move. Stains stay where they are on them. */
  moving: THREE.Material;
  /** 0 by day to 1 at night. */
  night: { value: number };
}

/** Flat roofs: sheets of felt with gravel on them. */
const ROOF = LAYERS.findIndex((l) => l.name === 'membrane'), GRAVEL = LAYERS.findIndex((l) => l.name === 'gravelRoof');

const STUCCO = layerOf('stucco'), PAINT = layerOf('paint');
const TILE = layerOf('ceilingTile'), PILE = layerOf('carpet'), FABRIC = layerOf('canvas');
const WORN = LAYERS.findIndex((l) => l.name === 'concreteWorn'), CAST = LAYERS.findIndex((l) => l.name === 'concrete');

/** Turns a normal from texture space to view space, using how the texture lies on the surface. */
export const bend = Fn(([tilt, at]: Node[]) => {
  const n = normalWorldGeometry.normalize().toConst(), px = dFdx(positionWorld).toConst(), py = dFdy(positionWorld).toConst(), ux = dFdx(at).toConst(), uy = dFdy(at).toConst();
  const a = py.cross(n).toConst(), b = n.cross(px).toConst();
  const t = a.mul(ux.x).add(b.mul(uy.x)).toConst(), s = a.mul(ux.y).add(b.mul(uy.y)).toConst();
  const scale = max(t.dot(t), s.dot(s)).max(1e-12).inverseSqrt();
  const z = tilt.dot(tilt).oneMinus().max(0.05).sqrt();
  return cameraViewMatrix.transformDirection(t.mul(tilt.x.mul(scale)).add(s.mul(tilt.y.mul(scale))).add(n.mul(z)).normalize());
});

export async function createMaterials(assets: AssetStore, tier: TierName, renderer: THREE.WebGPURenderer): Promise<Materials> {
  const [mapA, mapB] = await loadArrays(assets, tier, renderer), states = new States(), signs = new SignSheet(), night: Node = uniform(0);
  // Wall layers are common to every chunk. Keep one copy per render
  // group instead of uploading both tables with each object's uniforms.
  const metres = uniformArray(LAYERS.map((l) => l.metres)).setGroup(renderGroup);
  const metals = uniformArray(LAYERS.map((l) => (l as { metal?: number }).metal ?? 0)).setGroup(renderGroup);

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
  /** Lamps right at the lens go away. Pressed against the wall of the dressing room in Mission 8 it stood between the bulbs of the mirrors: half the picture was white, cut open by the near plane. Only for houses in `BULBS` of index.ts, see there. */
  const clear = () => {
    const h = fract(fract(screenCoordinate.x.mul(0.06711056).add(screenCoordinate.y.mul(0.00583715))).mul(52.9829189)).mul(0.98).add(0.01);
    Discard(vInfo.z.greaterThan(0.05).and(smoothstep(0.75, 1.3, positionWorld.sub(cameraPosition).length()).lessThan(h)));
  };

  const makeSolid = (fading: boolean, loose = false, own = false) => {
    if (own) return paint(false, true, { tint: vTint, layer: vLayer, info: vInfo, metre: vMetre, coord: vCoord, metal: vMetal, state: vec4(1, 1, 0, 0) }, true);
    if (loose) {
      // Pieces carry colour, layer and true size per instance. The texture is laid on along the flattest axis.
      const look = attribute('look', 'vec4'), at = positionGeometry.mul(attribute('size', 'vec3')), n = normalGeometry.abs();
      const other = select(n.x.greaterThan(max(n.y, n.z)), at.zy, select(n.y.greaterThan(n.z), at.xz, at.xy)).add(64).add(look.x.mul(9));
      // Boards are long along y, and wood has its grain along the length: there the texture lies the other way round, in the middle of one board.
      const along = select(n.x.greaterThan(max(n.y, n.z)), at.yz, select(n.y.greaterThan(n.z), at.xz, at.yx)).add(vec2(look.x.mul(9).add(64), 65.07));
      const plane = select([...GRAINED].map((l) => look.a.sub(l).abs().lessThan(0.5)).reduce((p, q) => p.or(q)), along, other);
      return paint(false, true, { tint: varying(look.rgb), layer: flat(look.a), info: vec4(0.95, 0.35, 0, 0), metre: varying(plane), coord: varying(plane.div(metres.element(int(look.a)))), metal: flat(metals.element(int(look.a))), state: vec4(1, 1, 0, 0) });
    }
    return paint(fading, false, { tint: vTint, layer: vLayer, info: vInfo, metre: vMetre, coord: vCoord, metal: vMetal, state: vState });
  };
  const paint = (fading: boolean, loose: boolean, { tint: vTint, layer: vLayer, info: vInfo, metre: vMetre, coord: vCoord, metal: vMetal, state: vState }: Record<string, Node>, own = false) => {
    // The packed drywall scan loses its relief at a few steps. Use the finer-grained plaster scan
    // at board scale, including its filtered normals, instead of drawing close-up bumps separately.
    const m = new THREE.MeshStandardNodeMaterial(), board = vLayer.equal(PAINTED[0]), painted = board.or(vLayer.equal(PAINTED[1]));
    const depth = int(select(board, STUCCO, vLayer.add(0.5)));
    const a = texture(mapA, vCoord).depth(depth), b = texture(mapB, vCoord).depth(depth);
    // What lies on a flat roof here: x gravel, y water, z 1 on the smooth floors of a car park. Found with the colour, used by the roughness and the slope.
    const roof = tsl.property('vec4', 'kmRoof') as Node, slopeX = tsl.property('vec2', 'kmRoofX') as Node, slopeY = tsl.property('vec2', 'kmRoofY') as Node, stone = (map: THREE.Texture): Node => texture(map, vMetre.div(LAYERS[GRAVEL].metres)).depth(int(GRAVEL)).grad(slopeX.div(LAYERS[GRAVEL].metres), slopeY.div(LAYERS[GRAVEL].metres));
    m.colorNode = Fn(() => {
      if (fading) { dissolve(); clear(); }
      roof.assign(vec4(0)); slopeX.assign(dFdx(vMetre)); slopeY.assign(dFdy(vMetre));
      const p = own ? positionGeometry : positionWorld, wall = (own ? normalGeometry : normalWorldGeometry).y.abs().oneMinus().smoothstep(0.35, 0.8).toConst();
      // Floors and ceilings lie across the height: read like walls, every stain on them is a stripe from one end of the house to the other.
      const facing = (own ? normalGeometry : normalWorldGeometry).y.toConst(), place = select(facing.abs().greaterThan(0.5), p.xz, vec2(p.x.add(p.z), p.y)).toConst();
      const broad = surfaceNoise(place.mul(0.11)).toConst(), fine = surfaceNoise(place.mul(0.9)).toConst();
      // The picture of worn concrete has a few pale patches in it. On a floor or a ceiling they come back every three metres, all alike.
      const pale = a.rgb.dot(vec3(0.3, 0.55, 0.15)).div(MEAN).max(1).toConst(), even = select(vLayer.sub(WORN).abs().lessThan(0.5), mix(1, pale.reciprocal(), 0.8), 1);
      const color = a.rgb.mul(even).mul(vTint).div(MEAN).mul(broad.r.sub(0.5).mul(0.16).add(1)).toVar();
      const weather = () => {
        // Water: streaks run down from edges, splashes rise from the ground, and low spots in the material hold the dirt.
        const streak = surfaceNoise(vec2(p.x.add(p.z).mul(1.7), p.y.mul(0.09))).a.toConst(), dirt = vInfo.y;
        const run = smoothstep(0.52, 0.9, streak.mul(0.75).add(broad.g.mul(0.35))).mul(wall).mul(0.55);
        const splash = smoothstep(0.85, 0, vMetre.y.sub(fine.g.mul(0.5))).mul(wall).mul(loose ? 0 : 0.8);
        const settled = wall.oneMinus().mul(facing.greaterThan(-0.5).select(1, 0.25)).mul(broad.b.mul(0.7).add(fine.r.mul(0.3))).mul(0.45);
        const grime = run.add(splash).add(settled).mul(dirt).mul(a.a.oneMinus().mul(0.6).add(0.7)).clamp(0, 0.85);
        color.mulAssign(mix(vec3(1), vec3(0.52, 0.47, 0.4), grime));
      };
      // Rail and acoustic board differ in roughness even when flat light hides the relief.
      // Use that channel for the recess around the rail. It already has filtered mip levels.
      const rough = b.b.toConst();
      if (!loose || own) If(depth.equal(TILE), () => {
        const cell = floor(vCoord.mul(2)).toConst();
        const tone = fract(fract(cell.dot(vec2(0.06711056, 0.00583715))).mul(52.9829189));
        color.mulAssign(rough.sub(0.95).mul(1.1).add(0.93).add(tone.mul(0.14)));
      }).ElseIf(depth.equal(PILE).or(depth.equal(FABRIC)), () => {
        // A change of nap shows at the distance where individual threads no longer do.
        const nap = broad.g.sub(0.5).mul(0.26).add(fine.g.sub(0.5).mul(0.21));
        color.mulAssign(a.g.div(MEAN).sub(1).mul(0.65).add(nap).add(1).sub(vInfo.y.mul(0.08)).clamp(0.62, 1.4));
      }).Else(weather);
      else weather();
      if (!loose) If(painted.and(wall.greaterThan(0.5)).and(positionWorld.sub(cameraPosition).length().lessThan(16)), () => {
        // Change the pattern between floors without collapsing a diagonal wall onto a single column of noise.
        const up = select(vLevel.lessThan(0.5), vInfo.w.mul(WALL_HEIGHT), vMetre.y).toConst();
        const width = slopeX.y.abs().add(slopeY.y.abs()).mul(0.5).clamp(0.003, 0.06);
        const tooth = select(board, a.g.div(MEAN).sub(1).mul(0.85).add(1).clamp(0.82, 1.18), 1);
        const wear = lived(vMetre.x.add(p.y.sub(up)), up, width, broad, fine).mul(tooth);
        color.mulAssign(mix(vec3(1), wear, smoothstep(16, 11, positionWorld.sub(cameraPosition).length())));
      });
      if (!loose && tier !== 'low') If(vLayer.sub(ROOF).abs().lessThan(0.5).and(facing.greaterThan(0.9)).and(positionWorld.sub(cameraPosition).length().lessThan(80)), () => {
        const near = smoothstep(80, 45, positionWorld.sub(cameraPosition).length()).toConst(), laid = roofing(vMetre, stone(mapA), slopeX.abs().add(slopeY.abs()).length(), a.a).toConst();
        color.assign(mix(color, laid.rgb, near)); roof.assign(vec4(laid.a.fract().mul(1.02).min(1), laid.a.floor().div(100), 0, 0).mul(near));
      });
      if ((!loose || own) && tier !== 'low') If(vLayer.sub(WORN).abs().lessThan(0.5).and(facing.abs().greaterThan(0.9)).or(vLayer.sub(CAST).abs().lessThan(0.5).and(facing.lessThan(-0.9))), () => {
        const at = across(p).toConst();
        If(inside(at), () => {
          const wide = slopeX.abs().add(slopeY.abs()).length().max(0.002).toConst(), grain = a.rgb.dot(vec3(0.3, 0.55, 0.15)).div(MEAN).toConst(), laid = vec4(0, 0, 0, 0).toVar();
          If(facing.lessThan(0), () => { laid.assign(vec4(ceilings(at, wide, grain), 0)); }).Else(() => { laid.assign(floors(at, p.y, wide, grain)); });
          color.assign(laid.rgb); roof.assign(vec4(0, laid.a, 1, 0));
        });
      });
      color.assign(mix(color, color.mul(0.09).add(0.004), smoothstep(vState.a.oneMinus().sub(0.25), vState.a.oneMinus().add(0.25), broad.r.mul(0.6).add(fine.b.mul(0.4))).mul(step(0.01, vState.a))));
      return color.clamp(0.015, 0.85);
    })();
    m.roughnessNode = mix(b.b, mix(float(0.93), 0.05, roof.y), roof.x.max(roof.y).greaterThan(0).select(1, 0)); m.metalnessNode = vMetal.mul(0.85);
    m.aoNode = b.a.mul(vInfo.x);
    m.normalNode = Fn(() => {
      // The paint layer is enamel on casings, sashes, skirting and rails.
      // Keep its colour and satin finish, with just a trace of brush grain.
      const tilt = b.rg.mul(2).sub(1).mul(select(depth.equal(PAINT), 0.1, 1.15)).toVar();
      if (!loose && tier !== 'low') If(roof.x.greaterThan(0.02), () => { tilt.assign(mix(tilt, stone(mapB).rg.mul(2).sub(1).mul(1.5), roof.x)); });
      tilt.mulAssign(roof.y.oneMinus().mul(roof.z.mul(-0.88).add(1)));
      return bend(tilt, vMetre);
    })();
    m.emissiveNode = nits(vTint, vInfo.z.mul(mix(500, 3200, night)).mul(step(0.05, vState.b)));
    if (!loose) m.positionNode = position;
    return surface(m, { porosity: 0.7, height: a.a });
  };

  /**
   * Panes, signs and wire share one mesh. A pane says where it sits in its window: tint holds half width, height and
   * middle, glow its lower edge, and dirt above 0.85 marks a pane that says so (0.95 and up is a shop). Panes of authored
   * models carry none of that and get a room of ordinary size.
   */
  const makeGlass = (fading: boolean) => {
    const m = new THREE.MeshStandardNodeMaterial(), sign = step(254.5, vLayer), wire = step(253.5, vLayer).mul(sign.oneMinus()), pick = vInfo.w;
    const sheet = texture(signs.map, vec2(vMetre.x.sub(64), vMetre.y.sub(64).clamp(0.04, 0.96).add(float(SignSheet.rows - 1).sub(floor(pick.mul(255).add(0.5)))).div(SignSheet.rows))).r;
    const seed = fract(pick.mul(255 * 0.618034).add(slotSeed())), other = fract(seed.mul(17.37)), third = fract(seed.mul(41.71)), fourth = fract(seed.mul(93.13));
    const lit = flat(step(seed, state.b.mul(0.8))), sized = step(0.85, vInfo.y), shop = step(0.95, vInfo.y);
    // Where on the window, in metres: u from its middle, v from its sill.
    const u = mix(vMetre.x.sub(128), vMetre.x.sub(64), sized), v = mix(vMetre.y.sub(128).add(0.75), vMetre.y.sub(64), sized);
    const halfW = mix(0.55, vTint.r.mul(3), sized), tall = mix(1.5, vTint.g.mul(4), sized), middle = vTint.b.mul(6).sub(3).mul(sized), low = vInfo.z.mul(3).mul(sized);
    const dist = positionWorld.sub(cameraPosition).length();
    // Diffuse runs before roughness and emission. Trace the room once per
    // fragment and keep its glow and window dirt for those later stages.
    const windowLight = tsl.property('vec4', 'kmWindowLight') as Node;
    const picture = () => {
      const n = normalWorldGeometry.normalize().toConst(), right = vec3(0, 1, 0).cross(n).normalize().toConst(), view = positionWorld.sub(cameraPosition).normalize().toConst();
      const d = vec3(view.dot(right), view.y, view.dot(n).negate().max(0.02)).toConst(), safe = select(d.abs().lessThan(1e-4), vec3(1e-4), d).toConst(), o = vec3(u, v, 0).toConst(), store = shop.greaterThan(0.5);
      const boxLow = vec3(-2.6, select(store, -0.45, -0.85), 0).toConst(), boxHigh = vec3(2.6, select(store, 2.75, 1.75), select(store, 6.5, 4)).toConst();
      const far = select(d.greaterThan(0), boxHigh, boxLow).sub(o).div(safe).toConst(), t = min(far.x, min(far.y, far.z)).toConst(), hit = o.add(d.mul(t)).toConst(), onBack = step(far.z, t).toConst();
      const paint = mix(mix(vec3(0.66, 0.6, 0.49), vec3(0.52, 0.57, 0.56), step(0.5, other)), vec3(0.6, 0.47, 0.38), step(0.82, other)).toConst(), wood = mix(vec3(0.25, 0.16, 0.1), vec3(0.34, 0.31, 0.27), third).toConst();
      const color = select(far.y.lessThanEqual(t), select(d.y.lessThan(0), wood, vec3(0.74)), paint).toVar();
      // Back wall. At home a sofa, a picture and a doorway; in a shop, shelves of goods.
      const cell = vec2(hit.x.mul(2.6).add(other.mul(9)), hit.y.mul(2.4)).toConst(), item = floor(cell).toConst(), h = fract(item.x.mul(12.9898).add(item.y.mul(78.233)).add(seed.mul(31)).sin().mul(43758.5453)).toConst();
      const goods = mix(mix(vec3(0.42, 0.12, 0.09), vec3(0.1, 0.22, 0.34), step(0.35, h)), mix(vec3(0.62, 0.5, 0.2), vec3(0.6, 0.58, 0.52), step(0.8, h)), step(0.62, h)).mul(step(0.12, fract(cell.x))).mul(step(0.16, fract(cell.y))).add(0.03).toConst();
      const sofa = step(hit.y, -0.02).mul(step(hit.x.add(other.mul(2)).sub(1).abs(), 0.95)).toConst(), frameAt = vec2(hit.x.sub(third.mul(2)).add(1), hit.y.sub(0.75)).abs().toConst(), print = step(frameAt.x, 0.34).mul(step(frameAt.y, 0.25)).toConst(), doorway = step(hit.x.add(1.7).sub(third.mul(3)).abs(), 0.42).mul(step(hit.y, 1.15)).toConst();
      const home = mix(mix(mix(color, vec3(0.09, 0.08, 0.075), doorway), mix(vec3(0.16, 0.19, 0.22), vec3(0.26, 0.15, 0.1), fourth), sofa), mix(vec3(0.55, 0.5, 0.4), vec3(0.14, 0.24, 0.27), other), print).toConst();
      color.assign(mix(color, select(store, goods, home), onBack));
      // A low display just inside a shop window, in front of everything else.
      const near = o.add(d.mul(float(0.7).div(d.z))).toConst(), show = fract(near.x.mul(1.35).add(seed.mul(7))).toConst(), stock = fract(floor(near.x.mul(1.35).add(seed.mul(7))).mul(17.13).sin().mul(4375.8)).toConst();
      const counter = shop.mul(step(near.y, stock.mul(0.95).add(0.12))).mul(step(show.sub(0.5).abs(), 0.36)).mul(step(0.3, stock)).mul(step(near.x.abs(), 2.5)).toConst();
      color.assign(mix(color, mix(vec3(0.5, 0.42, 0.3), vec3(0.14, 0.2, 0.26), stock), counter));
      const deep = mix(hit.z, 0.7, counter).toConst(), fall = deep.mul(0.42).add(0.75).toConst(), bulb = vec2(hit.x, hit.y.sub(boxHigh.y)).length().add(hit.z.sub(2).abs().mul(0.5)).mul(0.5).add(0.65).reciprocal().toConst();
      // Curtains hang just inside the glass and draw to the sides. Blinds are slats that part when seen at a slant.
      const hang = o.x.add(d.x.mul(float(0.09).div(d.z))).toConst(), sided = sized.toConst(), reach = halfW.add(middle.abs()).toConst();
      const kind = third.toConst(), drawn = select(kind.lessThan(0.42), 1, select(kind.lessThan(0.62), mix(0.5, 0.86, other), 0)).toConst(), cloth = step(0.42, kind).mul(shop.oneMinus()).mul(step(reach.mul(select(kind.lessThan(0.8), 0.62, mix(0.04, 0.3, other))), hang.abs())).toConst();
      const folds = hang.mul(mix(38, 62, other)).sin().mul(0.5).add(0.5).toConst(), fabric = mix(mix(vec3(0.62, 0.58, 0.49), vec3(0.42, 0.2, 0.16), step(0.6, fourth)), vec3(0.24, 0.3, 0.33), step(0.82, fourth)).mul(folds.mul(0.4).add(0.6)).toConst();
      const down = float(1).sub(v.sub(low).div(tall)).toConst(), blindOn = shop.oneMinus().mul(cloth.oneMinus()).mul(step(down, drawn)).mul(step(kind, 0.62)).toConst(), pitch = v.mul(21).add(d.y.div(d.z).mul(0.6)).toConst(), blur = smoothstep(9, 26, dist).toConst();
      const slat = mix(smoothstep(0.1, 0.22, fract(pitch)), 0.86, blur).toConst(), slats = vec3(0.66, 0.63, 0.55).mul(fract(pitch).mul(0.3).mul(blur.oneMinus()).add(0.68)).toConst();
      void sided;
      const covered = max(blindOn.mul(slat), cloth).toConst(), front = mix(slats, fabric, cloth).toConst();
      return { inside: color.div(fall.mul(fall)).mul(mix(0.72, 0.95, shop)), front, covered, glow: color.mul(bulb) };
    };
    /** 1 where dirt gathers: along the putty, in the lower corners, and all over a few neglected panes. */
    const grime = Fn(() => {
      const x = u.sub(middle), y = v.sub(low), edge = min(halfW.sub(x.abs()), min(y, tall.sub(y))).toConst(), wob = surfaceNoise(vec2(u, v).mul(0.9).add(seed.mul(5))).toConst();
      const rim = smoothstep(wob.r.mul(0.07).add(0.035), 0, edge).mul(0.55), corner = smoothstep(0.34, 0.02, y.add(halfW.sub(x.abs()).mul(0.8)).add(wob.g.mul(0.12))).mul(0.5), film = smoothstep(0.86, 1, other).mul(wob.b).mul(0.4);
      return max(max(rim, corner), film).mul(sized).add(film.mul(sized.oneMinus())).clamp(0, 0.8);
    });
    m.colorNode = Fn(() => {
      if (fading) dissolve();
      If(sign.greaterThan(0.5), () => { Discard(sheet.lessThan(0.42)); });
      If(wire.greaterThan(0.5), () => {
        // Diamond mesh, two inches across. Far off it thins to a scatter of pixels, so it neither shimmers nor closes up.
        const a = vMetre.x.add(vMetre.y).div(0.075), b = vMetre.x.sub(vMetre.y).div(0.075), wide = max(dFdx(a).abs().add(dFdy(a).abs()), dFdx(b).abs().add(dFdy(b).abs())).toConst(), line = max(fract(a).sub(0.5).abs(), fract(b).sub(0.5).abs()).toConst();
        const h = fract(fract(screenCoordinate.x.mul(0.06711056).add(screenCoordinate.y.mul(0.00583715))).mul(52.9829189));
        Discard(select(wide.greaterThan(0.42), h.greaterThan(0.15), line.lessThan(float(0.5).sub(max(0.035, wide.mul(0.55))))));
      });
      const p = picture(), pane = mix(p.inside, p.front.mul(0.8), p.covered).toConst();
      windowLight.assign(vec4(mix(p.glow, p.front.mul(0.42), p.covered), grime()));
      return mix(mix(pane, vec3(0.34, 0.31, 0.26), windowLight.w), vTint, max(sign, wire)).clamp(0.012, 0.85);
    })();
    m.emissiveNode = Fn(() => {
      const warm = mix(vec3(1, 0.72, 0.43), vec3(0.88, 0.94, 1), max(step(0.86, other), shop.mul(step(0.5, other))));
      const room = windowLight.rgb.mul(warm).mul(lit).mul(mix(mix(150, 1100, shop), mix(34, 42, shop), night)).mul(windowLight.w.oneMinus());
      return mix(room, vTint.mul(mix(60, 150, night)).mul(step(0.05, vState.b)).mul(step(0.5, vInfo.z)), sign).mul(wire.oneMinus());
    })();
    m.roughnessNode = mix(mix(float(0.05), 0.5, windowLight.w), 0.55, max(sign, wire)); m.metalnessNode = wire.mul(0.6);
    // Every sheet hangs a little differently, so neighbouring panes catch different pieces of the sky.
    m.normalNode = Fn(() => {
      const n = normalWorldGeometry.normalize().toConst(), side = vec3(0, 1, 0).cross(n), own = fract(vec2(middle.mul(3.7).add(seed.mul(19.7)), seed.mul(57.3).add(low.mul(5.1)))).sub(0.5).mul(0.026), ripple = surfaceNoise(vec2(u.mul(0.22).add(seed), v.mul(0.16))).rg.sub(0.5).mul(mix(0.012, 0.004, shop));
      return cameraViewMatrix.transformDirection(n.add(side.mul(own.x.add(ripple.x))).add(vec3(0, own.y.add(ripple.y), 0)).normalize());
    })();
    // The far side of the street stands in the lower half of every reflection. Without it glass mirrors open sky.
    m.aoNode = Fn(() => {
      const r = positionWorld.sub(cameraPosition).normalize().reflect(normalWorldGeometry.normalize()).toConst(), round = r.x.atan(r.z).toConst();
      const roofs = surfaceNoise(vec2(round.mul(0.9), slot.x.mul(0)).add(0.13)).r.mul(0.26).add(surfaceNoise(vec2(round.mul(4.1), 0.7)).g.mul(0.13)).add(0.03);
      return mix(mix(0.16, 1, smoothstep(roofs.sub(0.02), roofs.add(0.025), r.y)), 1, max(sign, wire));
    })();
    m.positionNode = position;
    return surface(m, { porosity: 0, snow: 0, puddles: 0 });
  };
  const slotSeed = () => fract(slot.x.mul(0.7548777));
  return { states, signs, night: night as { value: number }, solid: makeSolid(false), solidFading: makeSolid(true), glass: makeGlass(false), glassFading: makeGlass(true), loose: makeSolid(false, true), moving: makeSolid(false, true, true) };
}
