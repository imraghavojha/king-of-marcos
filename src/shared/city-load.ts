import { furnishRooms } from './room.ts';
import { BUILDS, CITY_ROOT, CITY_VERSION, PANEL_KINDS, isFlat, type CityIndex, type CompiledBuilding, type GroundCut, type Panel } from './city.ts';
import { SURFACES } from './constants.ts';
import type { Vec3 } from './types.ts';

// Tile file, little-endian, every block 4-byte aligned:
//   header     16 u32: magic, bytes, version, buildings, panels, supports, floats, extraOffset, extraBytes
//   buildings  12 words each: id u32, flags u32, firstPanel u32, panelCount u32, min 3 f32, max 3 f32, nameOffset u32, nameBytes u32
//   panels     PANEL_BYTES each, see readPanel
//   supports   u16 each, panel ids inside the same building, padded to 4 bytes
//   floats     f32 pool for outlines, then openings
//   names      utf-8
//   extra      looks and dressing, including the room seed
export const TILE_MAGIC = 0x31424d4b;
export const HEADER_WORDS = 16;
export const BUILDING_WORDS = 12;
export const PANEL_BYTES = 52;
// Optional V1 extension. Header words 9 and 10 hold offset and count.
// Each row holds tile panel index, surface/flags, centre, half sizes and yaw.
export const FURNITURE_WORDS = 9;
/** Flags beside the surface: 256 the panel itself is furniture, these two a stair rail and its bars. A rail keeps its tilt in the upper half of the word. */
export const RAIL = 512, OPEN = 1024, RAIL_TILT = 20000;

export const INDEX_PATH = `${CITY_ROOT}/index.json`;
export const tilePath = (tile: string) => `${CITY_ROOT}/tiles/${tile}.bin`;

export interface CityTile {
  buildings: CompiledBuilding[];
  /** The city worker also uses these bytes for its meshes. */
  extra: Uint8Array;
}

export function loadCityTile(data: ArrayBufferLike): CityTile {
  const tile = readCityTile(data);
  furnishRooms(tile.buildings, tile.extra, new Uint32Array(data, 0, HEADER_WORDS)[4]);
  return tile;
}

/** The city before adding client dressing. For audits and repacking, so a round trip never bakes it twice. */
export function readCityTile(data: ArrayBufferLike): CityTile {
  if (data.byteLength < HEADER_WORDS * 4) throw new Error('Truncated city tile');
  const header = new Uint32Array(data, 0, HEADER_WORDS);
  if (header[0] !== TILE_MAGIC || header[1] !== data.byteLength) throw new Error('Invalid city tile');
  if (header[2] !== CITY_VERSION) throw new Error(`City tile version ${header[2]}, expected ${CITY_VERSION}`);
  const [, , , buildingCount, panelCount, supportCount, floatCount, extraOffset, extraBytes] = header;
  const table = HEADER_WORDS * 4;
  const panels = table + buildingCount * BUILDING_WORDS * 4;
  const supportsAt = panels + panelCount * PANEL_BYTES;
  const floatsAt = supportsAt + Math.ceil(supportCount / 2) * 4;
  const u8 = new Uint8Array(data);
  const u16 = new Uint16Array(data, 0, data.byteLength >> 1);
  const u32 = new Uint32Array(data, 0, data.byteLength >> 2);
  const f32 = new Float32Array(data, 0, data.byteLength >> 2);
  const supports = new Uint16Array(data, supportsAt, supportCount);
  const floats = new Float32Array(data, floatsAt, floatCount);
  const text = new TextDecoder();

  const readPanel = (at: number): Panel => {
    const w = at >> 2;
    const supportStart = u32[w + 11], floatStart = u32[w + 12];
    const supportTotal = u8[at + 41], outlineTotal = u8[at + 42], hasOpening = u8[at + 43];
    const outlineEnd = floatStart + outlineTotal;
    return {
      kind: PANEL_KINDS[u8[at]], surface: SURFACES[u8[at + 1]], build: BUILDS[u8[at + 2]], storey: u8[at + 3],
      center: [f32[w + 1], f32[w + 2], f32[w + 3]],
      half: [f32[w + 4], f32[w + 5], f32[w + 6]],
      yaw: f32[w + 7], pitch: f32[w + 8],
      health: u16[(at >> 1) + 18], mass: u16[(at >> 1) + 19],
      need: u8[at + 40] / 255,
      supports: Array.from(supports.subarray(supportStart, supportStart + supportTotal)),
      outline: outlineTotal ? Array.from(floats.subarray(floatStart, outlineEnd)) : null,
      opening: hasOpening ? [floats[outlineEnd], floats[outlineEnd + 1], floats[outlineEnd + 2], floats[outlineEnd + 3]] : null,
    };
  };

  const fixtureAt = header[9], fixtureCount = header[10];
  if (fixtureCount && (fixtureAt % 4 || fixtureAt < extraOffset + extraBytes || fixtureAt + fixtureCount * FURNITURE_WORDS * 4 > data.byteLength))
    throw new Error('Invalid furniture table');
  const buildings: CompiledBuilding[] = [];
  for (let b = 0; b < buildingCount; b++) {
    const w = (table >> 2) + b * BUILDING_WORDS;
    const first = u32[w + 2], count = u32[w + 3];
    buildings.push({
      id: u32[w], hero: (u32[w + 1] & 1) !== 0, enterable: (u32[w + 1] & 2) !== 0,
      min: [f32[w + 4], f32[w + 5], f32[w + 6]], max: [f32[w + 7], f32[w + 8], f32[w + 9]],
      name: u32[w + 11] ? text.decode(u8.slice(u32[w + 10], u32[w + 10] + u32[w + 11])) : null,
      panels: Array.from({ length: count }, (_, i) => readPanel(panels + (first + i) * PANEL_BYTES)),
    });
  }
  if (fixtureCount) {
    const owners = buildings.flatMap(b => b.panels);
    for (let j = 0; j < fixtureCount; j++) {
      const w = fixtureAt / 4 + j * FURNITURE_WORDS, panel = owners[u32[w]], flags = u32[w + 1];
      if (!panel) throw new Error('Invalid furniture owner');
      if (flags & 256) { panel.furnishing = true; continue; }
      const rail = (flags & RAIL) !== 0, surface = SURFACES[flags & 255], center: Vec3 = [f32[w+2], f32[w+3], f32[w+4]], half: Vec3 = [f32[w+5], f32[w+6], f32[w+7]], yaw = f32[w+8];
      if (!surface || !center.every(Number.isFinite) || !half.every(v => Number.isFinite(v) && v > 0) || !Number.isFinite(yaw)) throw new Error('Invalid furniture hull');
      (panel.furniture ??= []).push({ surface, center, half, yaw, ...(rail && { rail, pitch: (flags >> 16) / RAIL_TILT, ...(flags & OPEN && { open: true }) }) });
    }
  }
  // The recreation centre's packed treadmills are single 1.10 m high
  // blocks. Match the belt and grips in landmark-rec/gear/gymMill.py.
  // Keep the console and handles attached to the destructible deck.
  const gym = buildings.find(b => b.name === 'Student Recreation Center (SRC)');
  if (gym) for (const p of gym.panels) {
    const [w, h, d] = p.half;
    if (p.kind !== 'partition' || p.build !== 'metalSheet' || p.furniture ||
        Math.abs(w - 0.425) > 0.001 || Math.abs(h - 0.55) > 0.001 || Math.abs(d - 0.95) > 0.001) continue;
    const { yaw, surface, center: [x, y, z] } = p, cs = Math.cos(yaw), sn = Math.sin(yaw);
    const at = (u: number, up: number, v: number): Vec3 => [x + u * cs + v * sn, y - h + up, z - u * sn + v * cs];
    p.center = at(0, 0.088, 0);
    p.half = [w, 0.088, d];
    p.furniture = [{ surface, yaw, center: at(0, 1.2, -0.72), half: [0.43, 0.14, 0.11] }];
    for (const side of [-1, 1]) {
      p.furniture.push({ surface, yaw, center: at(side * 0.39, 0.66, -0.61), half: [0.045, 0.53, 0.1] });
      p.furniture.push({ surface, yaw, center: at(side * 0.385, 1, -0.37), half: [0.03, 0.04, 0.31] });
    }
  }
  // Arba's kitchen_run packs only the 2.10 × 0.62 × 0.92 m base, inset
  // by dress.py. A soldier could climb onto it through the wall cupboards.
  // Keep the slot over the range open and attach the upper to the same floor.
  for (const b of buildings) if (/^Arba Building [1-4]$/.test(b.name ?? '')) {
    for (const p of b.panels) if (p.kind === 'floor' && p.furniture) {
      for (const { half: [w, h, d], center: [x, y, z], yaw, surface } of p.furniture) {
        if (surface !== 'wood' || Math.abs(w - 1.015) > 0.001 || Math.abs(h - 0.435) > 0.001 || Math.abs(d - 0.275) > 0.001) continue;
        // Packed yaw gives the axis but can face either way. Use the inset
        // along that axis, inside the face of the microwave on either side.
        p.furniture.push({ surface, center: [x, y + 1.35, z], half: [w, 0.4, 0.09], yaw });
      }
    }
  }
  // The packed strip-tapo kit repeats the pedestal as its own child. Replace that
  // duplicate with the oak slab (model.py, Court and vinyl booths). Keep its owner
  // so each quarter falls with its own foot, for prediction and simulation alike.
  const hall = buildings.find(b => b.id === 1965);
  if (hall) for (const p of hall.panels.slice(8, 12)) {
    const foot = p.furniture?.[0];
    if (!p.furnishing || !foot || foot.half[0] >= 0.23 || foot.half[2] >= 0.32) continue;
    const [x, y, z] = p.center;
    foot.center = [x, y - p.half[1] + 0.77, z];
    foot.half = [0.68, 0.045, 0.646];
    foot.yaw = p.yaw;
  }
  const extra = u8.subarray(extraOffset, extraOffset + extraBytes);
  return { buildings, extra };
}

export function loadCityIndex(index: CityIndex): CityIndex {
  if (index.version !== CITY_VERSION) throw new Error(`City index version ${index.version}, expected ${CITY_VERSION}`);
  return index;
}

/** Tiles holding any building whose bounds come within `radius` of a point. */
export function tilesNear(index: CityIndex, x: number, z: number, radius: number): string[] {
  const tiles = new Set<string>();
  for (const b of index.buildings) {
    if (b.panels === 0) continue; // Removed footprints keep their ids but produce no tile file.
    const dx = Math.max(b.min[0] - x, 0, x - b.max[0]), dz = Math.max(b.min[2] - z, 0, z - b.max[2]);
    if (dx * dx + dz * dz <= radius * radius) tiles.add(b.tile);
  }
  return [...tiles];
}

/** World to panel-local, as a direction (no translation). Inverse of Ry(yaw) * Rx(pitch). */
function toLocal(panel: Panel, x: number, y: number, z: number): Vec3 {
  const cy = Math.cos(panel.yaw), sy = Math.sin(panel.yaw), cp = Math.cos(panel.pitch), sp = Math.sin(panel.pitch);
  const u = x * cy - z * sy, v = x * sy + z * cy;
  return [u, y * cp + v * sp, v * cp - y * sp];
}
export function toWorld(panel: Panel, x: number, y: number, z: number): Vec3 {
  const cy = Math.cos(panel.yaw), sy = Math.sin(panel.yaw), cp = Math.cos(panel.pitch), sp = Math.sin(panel.pitch);
  const h = y * cp - z * sp, v = y * sp + z * cp;
  return [panel.center[0] + x * cy + v * sy, panel.center[1] + h, panel.center[2] - x * sy + v * cy];
}

/** Is a point on the panel's face solid? `a` is local x; `b` is local y for upright panels and local z for flat ones. */
export function panelCovers(panel: Panel, a: number, b: number): boolean {
  const { opening, outline } = panel;
  if (Math.abs(a) > panel.half[0] || Math.abs(b) > panel.half[isFlat(panel.kind) ? 2 : 1]) return false;
  if (opening && a > opening[0] && a < opening[2] && b > opening[1] && b < opening[3]) return false;
  if (!outline) return true;
  let sign = 0;
  for (let i = 0, j = outline.length - 2; i < outline.length; j = i, i += 2) {
    const cross = (outline[i] - outline[j]) * (b - outline[j + 1]) - (outline[i + 1] - outline[j + 1]) * (a - outline[j]);
    if (Math.abs(cross) < 1e-9) continue;
    if (sign && Math.sign(cross) !== sign) return false;
    sign = Math.sign(cross);
  }
  return true;
}

const keep = (value: number, most: number) => Math.max(-most, Math.min(most, value));
/** The same for a point that has already been found on the panel. A hit on its thin end lies exactly at half its size, where the last
 * decimal would decide, and a ray would go on through the whole wall. So the point is first brought back onto the panel. */
export function faceCovers(panel: Panel, a: number, b: number): boolean {
  return panelCovers(panel, keep(a, panel.half[0]), keep(b, panel.half[isFlat(panel.kind) ? 2 : 1]));
}

/**
 * Distance along a unit ray to a panel, or -1. Respects openings and outlines on the two broad faces and ignores
 * the thin edges, which neighbouring panels cover. Writes the world normal into `normal` when given.
 */
export function rayPanel(panel: Panel, origin: Vec3, direction: Vec3, maxDistance: number, normal?: Vec3): number {
  const o = toLocal(panel, origin[0] - panel.center[0], origin[1] - panel.center[1], origin[2] - panel.center[2]);
  const d = toLocal(panel, direction[0], direction[1], direction[2]);
  const flat = isFlat(panel.kind), n = flat ? 1 : 2, v = flat ? 2 : 1;
  if (Math.abs(d[n]) < 1e-7) return -1;
  const side = d[n] > 0 ? -1 : 1;
  const t = (side * panel.half[n] - o[n]) / d[n];
  if (t < 0 || t > maxDistance || !panelCovers(panel, o[0] + d[0] * t, o[v] + d[v] * t)) return -1;
  if (normal) {
    const w = toWorld(panel, 0, flat ? side : 0, flat ? 0 : side);
    for (let i = 0; i < 3; i++) normal[i] = w[i] - panel.center[i];
  }
  return t;
}

/** Which panels of one building still stand. The sim owns it; the client keeps a copy to draw from. */
export class Structure {
  readonly building: CompiledBuilding;
  readonly standing: Uint8Array;
  private readonly held: number[][];

  constructor(building: CompiledBuilding) {
    this.building = building;
    this.standing = new Uint8Array(building.panels.length).fill(1);
    this.held = building.panels.map(() => []);
    building.panels.forEach((p, i) => { for (const s of p.supports) this.held[s].push(i); });
  }

  /** Removes panels and returns every other panel that then falls, lowest first, in a fixed order. */
  remove(ids: readonly number[]): number[] {
    const { panels } = this.building;
    const queue: number[] = [], fallen: number[] = [];
    for (const id of ids) if (this.standing[id]) { this.standing[id] = 0; queue.push(id); }
    for (let q = 0; q < queue.length; q++) {
      for (const id of this.held[queue[q]]) {
        if (!this.standing[id]) continue;
        const { supports, need } = panels[id];
        let left = 0;
        for (const s of supports) left += this.standing[s];
        if (left > 0 && left >= need * supports.length - 1e-3) continue;
        this.standing[id] = 0;
        queue.push(id);
        fallen.push(id);
      }
    }
    return fallen.sort((a, b) => panels[a].center[1] - panels[b].center[1] || a - b);
  }
}

/** Numeric building id of a hero, or -1. */
export function heroId(index: CityIndex, slug: string): number {
  const source = Object.entries(index.heroes ?? {}).find(([, s]) => s === slug)?.[0];
  return index.buildings.findIndex((b) => b.source === source);
}
/** Panel ids of one named set. Throws on a name the hero does not have, so a typo cannot pass unnoticed. */
export function setPanels(index: CityIndex, slug: string, set: string): number[] {
  const runs = index.sets?.[slug]?.[set];
  if (!runs) throw new Error(`${slug} has no set "${set}". It has: ${Object.keys(index.sets?.[slug] ?? {}).join(', ') || 'none'}`);
  return runs.flatMap(([first, count]) => Array.from({ length: count }, (_, i) => first + i));
}

/** The part of the sim's World that sets touch. */
export interface PanelStore { hiddenHp?: Map<number,number>; boxes: readonly { b: number; base: number; panel: Panel }[]; hp: Float32Array; revision: number }
/** Where each building's panels begin. A mission switches dozens of sets at a restart, and looking through the whole town each time took 60 ms. */
const starts = new WeakMap<object, Map<number, number>>();
function baseOf(world: PanelStore, building: number): number | undefined {
  let known = starts.get(world.boxes); if (!known) starts.set(world.boxes, known = new Map());
  let base = known.get(building);
  // The box is asked again, because a world may still have been growing when it was first looked up.
  if (base === undefined || world.boxes[base]?.b !== building) { base = world.boxes.find((box) => box.b === building)?.base; if (base !== undefined) known.set(building, base); }
  return base;
}
/** Puts panels in place or takes them away without breaking anything. Used by the sim and by client prediction. */
export function placePanels(world: PanelStore, building: number, panels: readonly number[], present: boolean): void {
  const base = baseOf(world, building);
  if (base === undefined) return;
  let changed = false;
  for (const p of panels) {
    const i = base + p;
    if (world.boxes[i]?.b !== building) throw Error('Panel outside building '+building);
    if (!world.hiddenHp) world.hp[i] = present ? world.boxes[i].panel.health : 0;
    else if (!present) {
      if (!world.hiddenHp.has(i)) world.hiddenHp.set(i,world.hp[i]);
      world.hp[i] = 0;
    } else {
      const hp=world.hiddenHp.get(i);
      if (hp===undefined) continue;
      world.hp[i]=hp;
      world.hiddenHp.delete(i);
    }
    changed=true;
  }
  if(changed)world.revision++;
}

/** Lowers the ground under hero buildings. Call once on the decoded HeightField, before meshes, chunks or a World use it. */
export function cutGround(field: { fine: { x: number; z: number; width: number; height: number; step: number; values: Int16Array } }, cuts: readonly GroundCut[] | undefined): void {
  const g = field.fine;
  for (const { outline, top } of cuts ?? []) {
    const xs = outline.map((p) => p[0]), zs = outline.map((p) => p[1]), limit = Math.round(top * 100);
    const column = (x: number) => Math.min(Math.max(Math.ceil((x - g.x) / g.step), 0), g.width - 1), row = (z: number) => Math.min(Math.max(Math.ceil((z - g.z) / g.step), 0), g.height - 1);
    for (let j = row(Math.min(...zs)); j <= row(Math.max(...zs)); j++) for (let i = column(Math.min(...xs)); i <= column(Math.max(...xs)); i++) {
      const x = g.x + i * g.step, z = g.z + j * g.step;
      let odd = false;
      for (let a = 0, b = outline.length - 1; a < outline.length; b = a++) if (outline[a][1] > z !== outline[b][1] > z && x < ((outline[b][0] - outline[a][0]) * (z - outline[a][1])) / (outline[b][1] - outline[a][1]) + outline[a][0]) odd = !odd;
      if (odd) g.values[i + j * g.width] = Math.min(g.values[i + j * g.width], limit);
    }
  }
}
