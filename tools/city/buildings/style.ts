import { layerOf } from '../../../src/client/world/buildings/mesh.ts';
import type { Opening, Skin } from '../../../src/client/world/buildings/look.ts';
import type { BuildId } from '../../../src/shared/city.ts';
import { ESTATE_LOOKS, type EstateLook } from './builders.ts';
import type { Estate } from './estates.ts';
import { choose, type Profile } from './places.ts';

export interface Source {
  id: string; name: string | null; use: string; footprint: [number, number][][];
  groundMin: number; groundMax: number; groundY: number; eave: number; ridge: number;
  roof: 'flat' | 'hip' | 'gable' | 'shed' | 'complex'; ridgeDir: [number, number]; storeys: number | null; roofColor: string;
  underground: boolean;
}

export const FAMILIES = [
  'bungalow', 'victorian', 'ranch', 'suburban', 'trailer', 'shed', 'duplex', 'garden', 'midrise', 'campusStone', 'campusBrick',
  'motel', 'bigBox', 'strip', 'downtown', 'fastFood', 'fuel', 'deck', 'church', 'warehouse', 'office', 'canopy', 'site', 'crane',
] as const;
export type Family = (typeof FAMILIES)[number];

export interface Style {
  family: Family;
  build: BuildId; roofBuild: BuildId; floorBuild: BuildId;
  thickness: number; bay: number;
  /** wall, lower wall or gable accent, trim, roof, frame, door, base, inside, floor, ceiling */
  skins: Record<'wall' | 'accent' | 'trim' | 'roof' | 'frame' | 'door' | 'base' | 'inside' | 'floor' | 'ceiling', Skin>;
  /** Where the accent goes. */
  accentOn: 'none' | 'base' | 'gable' | 'ground' | 'bays';
  window: Opening;
  pitched: 'gable' | 'hip' | 'flat';
  overhang: number;
  shutters: boolean;
  /** Width, height and sill of its windows against the usual ones. */
  grid: [number, number, number];
  /** Flats only: how the upper ones are reached, and the paint on their rails. */
  access: EstateLook['access'];
  rail: Skin | null;
}

/** Small seeded generator, the same everywhere. */
export function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const hash = (text: string) => { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); return h >>> 0; };

/** Moves a colour a little, so two buildings from one swatch still differ. */
export function vary(color: string, r: () => number, amount = 0.06): string {
  const n = parseInt(color.slice(1), 16), all = 1 + (r() - 0.5) * 2 * amount;
  return `#${[n >> 16, n >> 8 & 255, n & 255].map((c) => Math.round(Math.min(Math.max(c * all * (1 + (r() - 0.5) * amount * 0.6), 8), 238)).toString(16).padStart(2, '0')).join('')}`;
}

export interface Place { street: string; square: number; historic: boolean; dunbar: boolean; campus: boolean; highway: boolean; area: number }

const HOUSE = new Set(['house', 'residential', 'clubhouse', 'day_care_facility', 'barn', 'rental_hall']);

export function familyOf(b: Source, p: Place, r: () => number): Family {
  const { use } = b, storeys = b.storeys ?? 1;
  if (use === 'construction') return 'site';
  if (use === 'crane') return 'crane';
  if (use === 'construction_hall') return 'campusStone';
  if (use === 'mobile_home') return 'trailer';
  if (['roof', 'carport', 'shelter', 'pavilion', 'park'].includes(use)) return 'canopy';
  // What the survey calls a petrol station is the roof over the pumps. The shop beside it is a building of its own.
  if (use === 'fuel') return 'canopy';
  if (['shed', 'greenhouse', 'utility', 'water_tower'].includes(use) || (HOUSE.has(use) && p.area < 38)) return 'shed';
  // A deck has a second floor. A body shop is one hall, however large.
  if (use === 'garage') return p.area > 900 && b.eave > 6 ? 'deck' : p.area > 160 ? 'warehouse' : 'shed';
  if (use === 'church') return 'church';
  if (use === 'warehouse' || use === 'service' || use === 'car_wash' || use === 'transportation') return 'warehouse';
  if (use === 'motel' || (use === 'hotel' && storeys <= 2)) return 'motel';
  if (['academic', 'dorm', 'txstate', 'stadium', 'sports', 'school'].includes(use)) return p.area < 130 ? 'ranch' : r() < 0.45 ? 'campusStone' : 'campusBrick';
  if (use === 'apartment' || use === 'terrace' || use === 'hotel') {
    if (storeys >= 4 || b.eave > 12.5) return 'midrise';
    if (storeys >= 2) return p.area > 330 ? 'garden' : 'duplex';
    return p.historic ? 'bungalow' : 'duplex';
  }
  if (HOUSE.has(use)) {
    if (p.historic && (storeys >= 2 || b.ridge > 7)) return 'victorian';
    if (p.historic || p.dunbar) return 'bungalow';
    return storeys >= 2 || b.ridge > 7.2 ? 'suburban' : 'ranch';
  }
  if (p.square < 250 && ['retail', 'restaurant', 'bar', 'cafe', 'office', 'commercial', 'mixed_use', 'bank', 'entertainment', 'civic', 'courthouse', 'fast_food'].includes(use)) return 'downtown';
  if (use === 'fast_food') return 'fastFood';
  if (use === 'retail' && p.area > 1500) return 'bigBox';
  if (['office', 'bank', 'medical', 'civic', 'federal', 'state', 'military', 'train_station', 'courthouse'].includes(use)) return 'office';
  // Small shops along the older streets are converted houses.
  if (p.area < 260 && b.roof !== 'flat' && !p.highway) return 'bungalow';
  return 'strip';
}

const pick = <T>(r: () => number, list: readonly T[]): T => list[Math.floor(r() * list.length)];
const CLAPBOARD = ['#dddcd1', '#d3d6cf', '#c9d0cc', '#b8c2bb', '#d8cfb4', '#a9b6bd', '#c7b99a', '#8fa08f', '#9aa7b4', '#e0d9c6', '#b5a58d', '#7f8f98', '#cdb9a2'];
const FIBRE = ['#b9ae98', '#a3a69c', '#c9c2b1', '#8c8f8a', '#9a8a74', '#d2cbbb', '#7e8786', '#ad9c85'];
const BRICK = ['#985b48', '#a8674f', '#bc8863', '#8c5444', '#b07a5c', '#9c6a55', '#7f4a3d'];
const TAN = ['#c3a583', '#b99a78', '#cbb08c', '#b8a084'];
const STONE = ['#d2c4a8', '#c9b896', '#d8ccb2', '#c4b495'];
const STUCCO = ['#d6cbb4', '#c9b89b', '#bfae98', '#d9d2c4', '#b9a488', '#c4b8a8'];
const TRIM = ['#e6e3da', '#dedacd', '#e9e7e1', '#cfc8b8'];
const DARK = ['#3b3a38', '#4a4038', '#2f3a40', '#51443a'];
const DOORS = ['#7a2f28', '#2f4a3c', '#2d3e55', '#5b3b26', '#d8d4c8', '#8a6a48', '#3a3a3c', '#a4552e'];
const ROOMS = ['#d9d4c8', '#d2c9b6', '#cfd2cd', '#ddd6c4', '#c8c4ba', '#d5c7b0'];

export function styleOf(family: Family, b: Source, p: Place, r: () => number): Style {
  const c = (list: readonly string[], amount?: number) => vary(pick(r, list), r, amount);
  const skin = (layer: string, color: string, dirt = 0.25 + r() * 0.3): Skin => [layerOf(layer), color, Math.round(dirt * 100) / 100];
  const white = c(TRIM, 0.03), roofTone = vary(b.roofColor === '#000000' ? '#7d786f' : b.roofColor, r, 0.03);
  // The aerial colour includes sunlight, so bring it back to what the material reflects.
  const shade = (color: string, by: number) => { const n = parseInt(color.slice(1), 16); return `#${[n >> 16, n >> 8 & 255, n & 255].map((v) => Math.round(v * by).toString(16).padStart(2, '0')).join('')}`; };
  const base: Style = {
    family, build: 'studSiding', roofBuild: 'trussShingle', floorBuild: 'woodFloor', thickness: 0.16, bay: 3.2,
    skins: {
      wall: skin('lapSiding', c(CLAPBOARD)), accent: skin('shake', c(CLAPBOARD)), trim: skin('paint', white), roof: skin('shingle', shade(roofTone, 0.72), 0.4),
      frame: skin('paint', white), door: skin('paint', c(DOORS)), base: skin('concreteWorn', '#a49d90', 0.6), inside: skin('drywall', c(ROOMS)),
      floor: skin(r() < 0.55 ? 'woodFloor' : 'carpet', c(['#8f6a47', '#7a5a40', '#a5835c', '#9a8f80'])), ceiling: skin('drywall', '#dcd9d2'),
    },
    accentOn: 'none', window: 'sash', pitched: b.roof === 'hip' ? 'hip' : b.roof === 'gable' ? 'gable' : r() < 0.6 ? 'gable' : 'hip', overhang: 0.45, shutters: false, grid: [1, 1, 0], access: 'passage', rail: null,
  };
  const s = base.skins, steep = b.ridge - b.eave;
  const masonry = (build: BuildId, thickness: number, layer: string, color: string) => { base.build = build; base.thickness = thickness; s.wall = skin(layer, color); };
  const flatRoof = () => {
    base.pitched = 'flat'; base.roofBuild = 'steelDeck'; base.overhang = 0;
    const n = parseInt(b.roofColor.slice(1), 16), bright = (n >> 16) + (n >> 8 & 255) + (n & 255) > 480;
    s.roof = skin(bright ? 'membrane' : 'gravelRoof', shade(roofTone, bright ? 0.9 : 0.75), 0.5);
  };
  switch (family) {
    case 'bungalow':
      if (r() < 0.25) { s.wall = skin('boardBatten', c(CLAPBOARD)); }
      base.accentOn = 'gable'; base.window = r() < 0.6 ? 'pair' : 'sash'; base.overhang = 0.6; base.bay = 3;
      s.base = r() < 0.4 ? skin('brickOld', '#94604b', 0.6) : skin(r() < 0.5 ? 'block' : 'concreteWorn', c(['#a8a296', '#9c968a']), 0.6);
      if (p.dunbar && r() < 0.45) { base.roofBuild = 'trussMetal'; s.roof = skin('corrugated', c(['#92948d', '#a3a49e', '#8a7f74']), 0.7); }
      break;
    case 'victorian':
      base.accentOn = 'gable'; base.window = 'sash'; base.bay = 2.7; base.overhang = 0.5; base.shutters = r() < 0.35;
      if (r() < 0.3) { base.roofBuild = 'trussMetal'; s.roof = skin('seamMetal', c(['#a3a49e', '#8d9290', '#7c4a3c']), 0.4); }
      break;
    case 'ranch': case 'suburban': case 'duplex': {
      const kind = r();
      base.window = r() < 0.5 ? 'slider' : 'pair'; base.shutters = r() < 0.3;
      if (kind < 0.42) { masonry('studBrick', 0.24, r() < 0.6 ? 'brickRed' : 'brickTan', c(r() < 0.6 ? BRICK : TAN)); base.accentOn = 'gable'; s.accent = skin(r() < 0.6 ? 'lapSiding' : 'boardBatten', c(FIBRE)); }
      else if (kind < 0.62) { masonry('studStone', 0.26, r() < 0.5 ? 'fieldstone' : 'ledgestone', c(STONE)); base.accentOn = 'gable'; s.accent = skin('lapSiding', c(FIBRE)); }
      else { s.wall = skin(r() < 0.75 ? 'lapSiding' : 'boardBatten', c(FIBRE)); if (r() < 0.45) { base.accentOn = 'base'; s.accent = r() < 0.5 ? skin('ledgestone', c(STONE)) : skin('brickRed', c(BRICK)); } }
      if (r() < 0.13) { base.roofBuild = 'trussMetal'; s.roof = skin('seamMetal', c(['#a9aba6', '#8d9290', '#5d6a5c', '#7b6a58']), 0.3); }
      break;
    }
    case 'trailer':
      base.build = 'metalSheet'; base.thickness = 0.1; base.window = 'slider'; base.bay = 3; base.overhang = 0.12; base.pitched = 'gable';
      s.wall = skin(r() < 0.6 ? 'lapSiding' : 'corrugated', c(['#dedbd0', '#cfc9b8', '#b9c0bd', '#c9b99c', '#a9b5ba'])); s.base = r() < 0.75 ? skin('boardBatten', c(['#dedbd2', '#e2dfd5'], 0.02), 0.5) : skin('corrugated', c(['#d8d5cb', '#c4c0b4']), 0.7);
      if (steep < 1.1 || r() < 0.4) { base.roofBuild = 'trussMetal'; s.roof = skin('seamMetal', c(['#c4c4bd', '#a9aaa4']), 0.6); }
      break;
    case 'shed': case 'warehouse':
      base.build = 'metalSheet'; base.thickness = 0.12; base.window = 'small'; base.bay = family === 'shed' ? 2.6 : 4; base.overhang = 0.15; base.roofBuild = 'trussMetal';
      s.wall = skin(r() < 0.6 ? 'corrugated' : 'seamMetal', c(['#b9b6aa', '#a7aca9', '#c9c2ae', '#8e9a92', '#9c6f58', '#7f8c96'])); s.roof = skin('seamMetal', shade(roofTone, 0.85), 0.5);
      if (family === 'shed' && r() < 0.55) { base.build = 'studSiding'; s.wall = skin(r() < 0.5 ? 'boardBatten' : 'planks', c([...FIBRE, '#8b7762'])); base.roofBuild = 'trussShingle'; s.roof = skin('shingle', shade(roofTone, 0.72), 0.5); }
      if (family === 'warehouse' && r() < 0.4) masonry('block', 0.22, 'block', c(['#b8b2a5', '#c9c3b4', '#a9a498']));
      s.floor = skin('concreteWorn', '#928d84', 0.7); s.inside = skin(base.build === 'block' ? 'block' : 'corrugated', c(['#b4b1a8', '#a8aaa6']));
      if (steep < 0.7 && family === 'warehouse') flatRoof(); else base.pitched = 'gable';
      // A hall this wide has wide frames, and stays within the panel budget.
      if (b.use === 'garage' && p.area > 900) base.bay = 8;
      break;
    case 'garden':
      base.window = r() < 0.5 ? 'slider' : 'pair'; base.bay = 3.4; base.accentOn = 'ground'; base.overhang = 0.5;
      s.wall = skin(r() < 0.7 ? 'lapSiding' : 'stucco', c(FIBRE)); s.accent = r() < 0.5 ? skin('ledgestone', c(STONE)) : skin('brickRed', c([...BRICK, ...TAN]));
      base.shutters = r() < 0.35; if (steep < 1.3) flatRoof();
      break;
    case 'midrise':
      masonry('studStucco', 0.26, 'stucco', c(STUCCO)); base.floorBuild = 'slab'; base.window = r() < 0.5 ? 'pair' : 'slider'; base.bay = 3.3; base.accentOn = r() < 0.6 ? 'bays' : 'ground';
      s.accent = r() < 0.5 ? skin('brickTan', c([...TAN, ...BRICK])) : skin('lapSiding', c(['#6f7a7c', '#8a6f58', '#9c9384', '#5b6166'])); s.frame = skin('paint', c(DARK)); flatRoof();
      break;
    case 'campusStone': case 'campusBrick':
      if (family === 'campusStone') masonry('limestone', 0.42, 'ashlar', c(STONE, 0.03)); else masonry('brick', 0.38, r() < 0.6 ? 'brickTan' : 'brickRed', c(r() < 0.6 ? TAN : BRICK, 0.04));
      base.floorBuild = 'slab'; base.window = r() < 0.6 ? 'pair' : 'ribbon'; base.bay = 3.6; base.accentOn = 'ground'; s.accent = skin('ashlar', c(STONE, 0.03)); s.frame = skin('paint', c(['#4a4038', '#d8d2c2', '#5a4a3c']));
      s.floor = skin(r() < 0.5 ? 'tileFloor' : 'carpet', c(['#a8a294', '#8d8a86'])); s.ceiling = skin('ceilingTile', '#dcdad4');
      if (steep > 1.4) { base.pitched = 'hip'; base.roofBuild = 'trussTile'; s.roof = skin('clayTile', c(['#a4553a', '#ad5f42', '#9b5038'], 0.04), 0.35); base.overhang = 0.8; } else flatRoof();
      break;
    case 'motel':
      masonry(r() < 0.5 ? 'studStucco' : 'studBrick', 0.24, base.build === 'studStucco' ? 'stucco' : 'brickRed', c(r() < 0.6 ? STUCCO : TAN));
      s.wall = base.build === 'studStucco' ? skin('stucco', c(STUCCO)) : skin('brickTan', c([...TAN, ...BRICK]));
      base.window = 'picture'; base.bay = 4; base.overhang = 0.5; s.floor = skin('carpet', c(['#6b5a4a', '#5a6068'])); if (steep < 1) flatRoof();
      break;
    case 'bigBox':
      masonry(r() < 0.6 ? 'tiltUp' : 'block', 0.25, r() < 0.5 ? 'stucco' : 'block', c(['#cbbfa6', '#b9ab92', '#d2cabb', '#a89c88'])); base.bay = 5; base.window = 'none'; base.accentOn = 'base';
      s.accent = skin('brickRed', c([...BRICK, ...TAN])); s.floor = skin('tileFloor', '#b9b4aa', 0.2); s.ceiling = skin('steel', '#a5a6a4'); s.frame = skin('steel', '#6a6c6e'); flatRoof();
      break;
    case 'strip': case 'office': case 'fastFood': {
      const kind = r();
      if (kind < 0.4) masonry('studStucco', 0.24, 'stucco', c(STUCCO)); else if (kind < 0.75) masonry('studBrick', 0.26, r() < 0.5 ? 'brickRed' : 'brickTan', c([...BRICK, ...TAN])); else masonry('studStone', 0.28, 'ledgestone', c(STONE));
      base.window = family === 'office' ? (r() < 0.5 ? 'pair' : 'ribbon') : 'storefront'; base.bay = 3.8; base.accentOn = 'base'; s.accent = r() < 0.6 ? skin('ledgestone', c(STONE)) : skin('brickRed', c(BRICK)); s.frame = skin('steel', c(['#3a3a3c', '#8c8f90', '#5b4a3a']));
      s.floor = skin('tileFloor', c(['#b4ab9c', '#8f8a82'])); s.ceiling = skin('ceilingTile', '#dcdad4');
      if (steep < 1.5 || family === 'fastFood') flatRoof(); else if (r() < 0.4) { base.roofBuild = 'trussMetal'; s.roof = skin('seamMetal', shade(roofTone, 0.85), 0.3); }
      break;
    }
    case 'downtown': {
      const kind = r();
      if (kind < 0.55) masonry('brick', 0.42, r() < 0.65 ? 'brickOld' : 'brickRed', c(BRICK)); else if (kind < 0.8) masonry('brick', 0.42, 'brickPainted', c(['#d9d2c0', '#a8b0a4', '#c4a27e', '#8e3f30', '#cfc6b2', '#8b98a0'])); else masonry('limestone', 0.45, r() < 0.5 ? 'ashlar' : 'fieldstone', c(STONE));
      base.window = r() < 0.5 ? 'arched' : 'sash'; base.bay = 2.5; base.accentOn = 'none'; s.accent = skin('paint', c(['#2f4a3c', '#3d3a36', '#7a2f28', '#2d3e55', '#c9bfa6', '#5b4a3a'])); s.trim = skin('paint', c([...TRIM, '#6a6f68', '#8c8576']));
      s.floor = skin('woodFloor', c(['#6f4f36', '#86623f'])); flatRoof();
      break;
    }
    case 'fuel': case 'canopy':
      if (family === 'fuel') masonry('block', 0.22, 'stucco', c(STUCCO)); base.window = 'storefront'; base.bay = 4; s.floor = skin('concreteWorn', '#98938a', 0.6);
      if (family === 'canopy' && steep > 0.8 && b.use !== 'fuel') { base.roofBuild = 'trussMetal'; s.roof = skin('seamMetal', shade(roofTone, 0.85), 0.4); s.wall = skin('planks', '#8b7762'); } else flatRoof();
      if (b.use === 'fuel') { s.accent = skin('paint', c(['#8f3a30', '#2f5478', '#b08a34', '#3f6a4c', '#c9c4b6'])); s.trim = skin('paint', '#d2cec2', 0.45); }
      break;
    case 'deck':
      masonry('concrete', 0.25, 'concrete', c(['#b4aea2', '#a9a59c'])); base.floorBuild = 'slab'; base.window = 'none'; base.bay = 5.5; base.accentOn = 'none'; s.floor = skin('concreteWorn', '#8d8982', 0.7); s.ceiling = skin('concrete', '#a5a198'); s.inside = skin('concrete', '#a5a198'); flatRoof(); base.roofBuild = 'slab'; s.roof = skin('concreteWorn', '#98938b', 0.6);
      break;
    case 'site':
      masonry('concrete', 0.24, 'stucco', '#8e5a4c'); base.floorBuild = 'slab'; base.window = 'sash'; base.bay = 3.3; base.accentOn = 'bays'; s.accent = skin('stucco', '#dccfb4'); s.trim = skin('osb', '#c9a53c', 0.4);
      s.frame = skin('paint', '#2f2e2c'); s.floor = skin('concrete', '#a6a196', 0.6); s.ceiling = skin('concrete', '#9d988e', 0.4); s.inside = skin('drywall', '#c4c0b6'); flatRoof(); s.roof = skin('concrete', '#a9a49a', 0.6); base.roofBuild = 'slab';
      break;
    case 'crane':
      base.build = 'steelColumn'; s.frame = skin('steel', '#d9dad6', 0.4); s.wall = skin('concrete', '#a39e94', 0.6); flatRoof();
      break;
    case 'church':
      if (r() < 0.45) s.wall = skin('lapSiding', c(['#e2dfd4', '#dddcd1'])); else if (r() < 0.6) masonry('studBrick', 0.3, 'brickRed', c([...BRICK, ...TAN])); else masonry('limestone', 0.42, 'fieldstone', c(STONE));
      base.window = 'arched'; base.bay = 3.4; base.pitched = steep < 0.9 && p.area > 500 ? 'flat' : 'gable'; if (base.pitched === 'flat') flatRoof(); s.floor = skin('woodFloor', '#7d5a3c');
      break;
  }
  return base;
}

const HOMES = new Set<Family>(['bungalow', 'victorian', 'ranch', 'suburban', 'duplex']);

/** A building's family and style: what the survey says, then what its street is made of. `salt` picks another roll. */
export function styleFor(b: Source, p: Place, profile: Profile, salt: number, estate: Estate | null = null): { family: Family; style: Style } {
  const seed = hash(b.id), usual = familyOf(b, p, random(seed)), family: Family = estate && estate.kind !== 'park' && usual === 'duplex' && (b.storeys ?? 1) >= 2 && p.area > 190 ? 'garden' : usual, r = random(seed ^ Math.imul(salt + 1, 0x9e3779b1)), style = styleOf(family, b, p, r), s = style.skins;
  const c = (list: readonly string[]) => vary(list[Math.floor(r() * list.length)], r), skin = (layer: string, color: string, dirt = 0.25 + r() * 0.35): Skin => [layerOf(layer), color, Math.round(dirt * 100) / 100];
  style.grid = [0.84 + r() * 0.3, 0.86 + r() * 0.3, (r() - 0.5) * 0.24];
  const small = ['office', 'strip', 'garden'].includes(family) && p.area < 700;
  if (HOMES.has(family) || small) {
    const wall = choose(r, profile.walls), trim = c(profile.trim);
    style.build = wall.build; style.thickness = wall.thickness; s.wall = skin(wall.layer, c(wall.colors));
    s.trim = skin('paint', trim); s.frame = small && family !== 'garden' ? s.frame : skin('paint', r() < 0.75 ? trim : c(profile.trim)); s.door = skin('paint', c(profile.doors));
    style.accentOn = profile.accent; style.shutters = r() < profile.shutters; style.overhang = profile.overhang * (0.8 + r() * 0.4);
    // Gables and lower walls take a second material from the same street.
    const other = choose(r, profile.walls);
    s.accent = other.layer === wall.layer ? skin(wall.build === 'studSiding' ? 'shake' : 'lapSiding', c(wall.build === 'studSiding' ? wall.colors : profile.trim)) : skin(other.layer, c(other.colors));
    if (!small) style.window = profile.windows[Math.floor(r() * profile.windows.length)];
    if (style.pitched !== 'flat') {
      const roof = choose(r, profile.roofs);
      if (roof.colors) { style.roofBuild = roof.build; s.roof = skin(roof.layer, c(roof.colors), 0.3 + r() * 0.4); }
    }
  }
  if ((estate && estate.kind !== 'park' && ['garden', 'duplex'].includes(family)) || family === 'garden') oneBuilder(style, b, estate, seed, salt);
  // Sheet metal belongs to yards and industry. In the old streets a shed is boards and a workshop is block.
  const old = ['belvin', 'hopkinsWest', 'sanAntonio', 'hutchison', 'holland', 'sessom'].includes(profile.id);
  if (family === 'shed' && style.build === 'metalSheet' && r() < (old ? 0.85 : 0.5)) { style.build = 'studSiding'; s.wall = skin(r() < 0.6 ? 'boardBatten' : 'planks', c(['#8b7762', '#6f5a45', '#a3a69c', '#b9ae98'])); }
  if (family === 'warehouse' && style.build === 'metalSheet' && (old || p.square < 500 || !['warehouse', 'service', 'transportation', 'garage'].includes(b.use))) { style.build = 'block'; style.thickness = 0.22; s.wall = skin(r() < 0.6 ? 'block' : 'stucco', c(['#b8b2a5', '#c9c3b4', '#c9a878', '#a8b0a4'])); s.inside = skin('block', '#b4b1a8'); }
  return { family, style };
}

/** Flats look as their builder left them. Inside an estate only the accent and the doors change; a block that stands alone picks a builder of its own. */
function oneBuilder(style: Style, b: Source, estate: Estate | null, seed: number, salt: number): void {
  const flats = ESTATE_LOOKS.filter((l) => l.kinds.includes('flats')), look = estate ? ESTATE_LOOKS[estate.look] : flats[(seed + salt) % flats.length];
  const shared = random(hash(estate?.id ?? b.id)), own = random(seed ^ 0x2c1b3c6d), s = style.skins, dirt = 0.25 + shared() * 0.25;
  const skin = (layer: string, color: string): Skin => [layerOf(layer), vary(color, own, 0.015), Math.round((dirt + own() * 0.08) * 100) / 100];
  const base = shared(), variant = seed >>> 3, walls = look.wall.colors, many = walls.length > 2;
  style.build = look.wall.build; style.thickness = look.wall.thickness;
  s.wall = skin(look.wall.layer, walls[(many ? variant : Math.floor(base * walls.length)) % walls.length]);
  s.accent = skin(look.accent.layer, look.accent.colors[variant % look.accent.colors.length]);
  s.trim = skin('paint', look.trim); s.frame = skin('paint', look.trim); s.door = skin('paint', look.doors[(variant >>> 2) % look.doors.length]);
  s.inside = [layerOf('drywall'), '#d9d4c8', 0.3];
  if (style.pitched !== 'flat') { style.roofBuild = 'trussShingle'; s.roof = [layerOf('shingle'), look.shingles ?? '#7d766b', 0.45]; }
  Object.assign(style, { accentOn: look.accentOn, window: look.window, shutters: look.shutters, bay: look.bay, overhang: look.overhang, access: look.access, rail: skin('steel', look.rail), grid: [0.94 + base * 0.12, 0.96 + base * 0.1, (base - 0.5) * 0.12] });
}

/** A skin as somebody across the street would name it: material, rough hue, rough brightness. */
export function tone([layer, color]: Skin): string {
  const n = parseInt(color.slice(1), 16), [a, b, c] = [n >> 16, n >> 8 & 255, n & 255], high = Math.max(a, b, c), low = Math.min(a, b, c), d = high - low;
  const hue = d < high * 0.14 ? 'grey' : Math.floor((((high === a ? (b - c) / d : high === b ? 2 + (c - a) / d : 4 + (a - b) / d) + 6) % 6) / 0.75);
  return `${layer}/${hue}/${Math.floor(high / 44)}`;
}
/** Window grid, wall colour and roof, coarse enough to say whether two houses look alike. */
export function likeness(style: Style): [string, string, string] {
  return [`${style.window}/${Math.round(style.grid[0] * 5)}`, tone(style.skins.wall), tone(style.skins.roof)];
}
