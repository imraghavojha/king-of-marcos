import type { Opening } from '../../../src/client/world/buildings/look.ts';
import type { BuildId } from '../../../src/shared/city.ts';

// What each street is made of. From refs/places/_streetscape/dossier.md and the survey's uses, roofs and setbacks.
// Colours are what the material reflects, as sRGB.

export type FenceKind = 'chainLink' | 'picket' | 'cedar' | 'dryStone' | 'iron' | 'none';
export type Household = 'family' | 'student' | 'old' | 'rural' | 'office' | 'shop' | 'service';
export interface WallKind { build: BuildId; thickness: number; layer: string; colors: readonly string[]; share: number }
export interface Profile {
  id: string;
  walls: readonly WallKind[];
  windows: readonly Opening[];
  /** null keeps the colour seen from the air. */
  roofs: readonly { layer: string; build: BuildId; colors: readonly string[] | null; share: number }[];
  trim: readonly string[];
  doors: readonly string[];
  /** Kind and share of lots, along the street and round the back. */
  front: readonly [FenceKind, number][];
  back: readonly [FenceKind, number][];
  households: readonly [Household, number][];
  porch: number; carport: number; shutters: number; strings: number;
  overhang: number;
  accent: 'gable' | 'base' | 'none';
}

const siding = (colors: readonly string[], share: number, layer = 'lapSiding'): WallKind => ({ build: 'studSiding', thickness: 0.16, layer, colors, share });
const brick = (colors: readonly string[], share: number, layer = 'brickRed'): WallKind => ({ build: 'studBrick', thickness: 0.24, layer, colors, share });
const stone = (colors: readonly string[], share: number, layer = 'fieldstone'): WallKind => ({ build: 'studStone', thickness: 0.27, layer, colors, share });
const render = (colors: readonly string[], share: number): WallKind => ({ build: 'studStucco', thickness: 0.2, layer: 'stucco', colors, share });
const shingle = (colors: readonly string[] | null, share: number) => ({ layer: 'shingle', build: 'trussShingle' as BuildId, colors, share });
const seam = (colors: readonly string[], share: number) => ({ layer: 'seamMetal', build: 'trussMetal' as BuildId, colors, share });
const corrugated = (colors: readonly string[], share: number) => ({ layer: 'corrugated', build: 'trussMetal' as BuildId, colors, share });

const LIMESTONE = ['#d2c4a8', '#cbb997', '#d8ccb2', '#bfae8c'], ROMAN = ['#c2a27c', '#b8946c', '#cdb491', '#a98660'], RED = ['#985b48', '#a8674f', '#8c5444', '#7f4a3d'];
const HERITAGE = ['#dddcd1', '#e3ddc8', '#b7c4b4', '#9fb0b8', '#d9c9a0', '#8a9a83', '#c9a48c', '#6f8291', '#e0d2bd'], WORN = ['#d5d1c3', '#b9b7a4', '#a9b3ad', '#c6b594', '#bfa893', '#8fa3a8', '#cfae7c'];
const FIBRE = ['#b9ae98', '#a3a69c', '#c9c2b1', '#8c8f8a', '#9a8a74', '#d2cbbb', '#7e8786'], WHITE = ['#e6e3da', '#dedacd', '#e9e7e1'], CREAM = ['#e2d8bf', '#d8ccae', '#e9e2cf'], BROWN = ['#5a4636', '#4a3b30', '#6b5643'];
const GREY = ['#6f6c66', '#5e5a54', '#7d766b', '#54514d'], TIN = ['#a3a49e', '#92948d', '#b3b2a9', '#8a7f74'];

export const PROFILES: Record<string, Profile> = {
  // Painted clapboard with deep galleries, tall paired sashes, iron and picket fences.
  belvin: { id: 'belvin', walls: [siding(HERITAGE, 8), siding(HERITAGE, 1, 'boardBatten'), stone(LIMESTONE, 1.5)], windows: ['sash', 'pair'], roofs: [shingle(null, 5), seam(['#a3a49e', '#7c4a3c', '#8d9290'], 3)], trim: WHITE, doors: ['#7a2f28', '#2f4a3c', '#2d3e55', '#1f2a24'],
    front: [['iron', 0.26], ['picket', 0.3], ['dryStone', 0.18], ['none', 0.26]], back: [['cedar', 0.6], ['picket', 0.2], ['none', 0.2]], households: [['old', 0.75], ['family', 0.25]], porch: 0.96, carport: 0.05, shutters: 0.35, strings: 0.55, overhang: 0.55, accent: 'gable' },
  // Large old houses, many now offices, on a busy road: low walls, clipped edges, signs in the yard.
  hopkinsWest: { id: 'hopkinsWest', walls: [siding(HERITAGE, 5), brick(['#9c5f49', '#b07a5c', '#a0684f'], 3), stone(LIMESTONE, 1.6), render(CREAM, 0.8)], windows: ['sash', 'pair', 'sash'], roofs: [shingle(['#6f6c66', '#7a4a3c', '#5e5a54', '#6b6f60'], 6), seam(TIN, 1.4)], trim: WHITE, doors: ['#7a2f28', '#2f4a3c', '#5b3b26', '#2d3e55'],
    front: [['dryStone', 0.34], ['picket', 0.18], ['iron', 0.12], ['none', 0.36]], back: [['cedar', 0.55], ['chainLink', 0.2], ['none', 0.25]], households: [['old', 0.4], ['office', 0.4], ['student', 0.2]], porch: 0.9, carport: 0.06, shutters: 0.25, strings: 0.3, overhang: 0.6, accent: 'gable' },
  // Craftsman: wide low gables, three-part windows, tapered posts, earth colours, raised yard edges.
  sanAntonio: { id: 'sanAntonio', walls: [siding(['#8a9a83', '#a88f6a', '#6f7f6c', '#c2ae84', '#7f8f98', '#9c7a5c', '#d3c7a6'], 7), siding(['#8b7762', '#7a6a55', '#6f7f6c'], 2, 'shake'), brick(RED, 1)], windows: ['picture', 'pair', 'pair'], roofs: [shingle(['#5e5a54', '#6b5b4b', '#54605a', '#7a5a48'], 7), seam(TIN, 1)], trim: [...CREAM, ...BROWN], doors: ['#5b3b26', '#7a2f28', '#a4552e', '#2f4a3c'],
    front: [['dryStone', 0.42], ['picket', 0.2], ['none', 0.38]], back: [['cedar', 0.62], ['chainLink', 0.2], ['none', 0.18]], households: [['old', 0.35], ['family', 0.35], ['student', 0.3]], porch: 0.95, carport: 0.08, shutters: 0.05, strings: 0.45, overhang: 0.75, accent: 'gable' },
  // Small limestone cottages and plain shops with tin roofs near the tracks.
  hutchison: { id: 'hutchison', walls: [stone(LIMESTONE, 5), stone(LIMESTONE, 2, 'ashlar'), siding(HERITAGE, 2.6), render(CREAM, 1)], windows: ['sash', 'sash', 'pair'], roofs: [corrugated(TIN, 4), seam(TIN, 2), shingle(GREY, 3)], trim: [...CREAM, '#6b7a70', '#54666f'], doors: ['#2f4a3c', '#54666f', '#7a2f28', '#6b5643'],
    front: [['dryStone', 0.4], ['picket', 0.22], ['chainLink', 0.1], ['none', 0.28]], back: [['cedar', 0.45], ['chainLink', 0.35], ['none', 0.2]], households: [['office', 0.34], ['old', 0.36], ['student', 0.3]], porch: 0.85, carport: 0.06, shutters: 0.15, strings: 0.35, overhang: 0.4, accent: 'none' },
  // Hilltop ranches of the 1960s: long and low, Roman brick and limestone under wide hips, half of them student rentals.
  holland: { id: 'holland', walls: [brick(ROMAN, 4.5, 'brickTan'), stone(LIMESTONE, 2.4, 'ledgestone'), brick(['#8c5a48', '#a3705a'], 1.6), siding(['#9aa39a', '#c9c2b1', '#7f8a86', '#b5a58d'], 2)], windows: ['slider', 'picture', 'ribbon', 'slider'], roofs: [shingle(['#8a8378', '#6f6c66', '#a09a8e', '#5e5a54'], 8)], trim: [...CREAM, ...BROWN, '#7e8786'], doors: ['#a4552e', '#3a6a6a', '#c79a3c', '#5b3b26', '#d8d4c8'],
    front: [['none', 0.82], ['dryStone', 0.12], ['chainLink', 0.06]], back: [['chainLink', 0.42], ['cedar', 0.44], ['none', 0.14]], households: [['student', 0.58], ['family', 0.42]], porch: 0.35, carport: 0.55, shutters: 0.12, strings: 0.35, overhang: 0.85, accent: 'gable' },
  // Student country: fourplexes, chopped-up houses, tired paint, gravel yards, chain link.
  lbjNorth: { id: 'lbjNorth', walls: [siding(WORN, 4), brick(['#a9795f', '#b88f70', '#94604b'], 3, 'brickTan'), render(['#c9b89b', '#b4a58c', '#8f9a94', '#c4a27e'], 2), stone(LIMESTONE, 1)], windows: ['slider', 'pair', 'small', 'slider'], roofs: [shingle(['#6f6c66', '#7b6a58', '#8a8378'], 6), seam(['#7c4a3c', '#5d6a5c'], 1)], trim: [...WHITE, ...BROWN], doors: ['#7a2f28', '#2d3e55', '#3a3a3c', '#d8d4c8', '#a4552e'],
    front: [['none', 0.66], ['chainLink', 0.2], ['picket', 0.06], ['cedar', 0.08]], back: [['chainLink', 0.5], ['cedar', 0.32], ['none', 0.18]], households: [['student', 0.86], ['family', 0.14]], porch: 0.6, carport: 0.12, shutters: 0.15, strings: 0.6, overhang: 0.45, accent: 'base' },
  // Small brick offices, tyre shops and stucco storefronts, bars on back windows.
  guadalupe: { id: 'guadalupe', walls: [brick(RED, 3), brick(['#c3a583', '#b99a78'], 2.4, 'brickTan'), render(['#d6cbb4', '#c9a878', '#a8b0a4', '#c98f6a'], 2.4), brick(['#d9d2c0', '#8e3f30', '#8b98a0'], 1.4, 'brickPainted')], windows: ['pair', 'small', 'picture'], roofs: [shingle(GREY, 3), seam(['#5d6a5c', '#7c4a3c', '#a3a49e'], 2)], trim: [...CREAM, '#3a3a3c', '#5b4a3a'], doors: ['#3a3a3c', '#7a2f28', '#5b4a3a'],
    front: [['none', 0.8], ['chainLink', 0.12], ['iron', 0.08]], back: [['chainLink', 0.7], ['cedar', 0.2], ['none', 0.1]], households: [['office', 0.55], ['shop', 0.3], ['service', 0.15]], porch: 0.25, carport: 0.04, shutters: 0.05, strings: 0.2, overhang: 0.4, accent: 'base' },
  // Built into the hill: rough limestone, dark stained cedar, wide glass, low roofs.
  sessom: { id: 'sessom', walls: [stone(LIMESTONE, 4, 'ledgestone'), siding(['#5f4b3a', '#6f5a45', '#7a6a58', '#4f463c'], 4, 'boardBatten'), brick(ROMAN, 1.6, 'brickTan')], windows: ['picture', 'ribbon', 'slider'], roofs: [shingle(['#5e5a54', '#54514d', '#6b5b4b'], 5), seam(['#5d6a5c', '#8d9290'], 1.6)], trim: BROWN, doors: ['#a4552e', '#c79a3c', '#3a6a6a'],
    front: [['dryStone', 0.36], ['none', 0.64]], back: [['cedar', 0.4], ['none', 0.6]], households: [['student', 0.55], ['old', 0.45]], porch: 0.4, carport: 0.45, shutters: 0, strings: 0.35, overhang: 0.9, accent: 'none' },
  // Narrow frame houses, some a century old, with tin roofs, chain link and gardens.
  dunbar: { id: 'dunbar', walls: [siding([...WORN, '#7fa3a0', '#d9a86a', '#c98f8a'], 7), siding(WORN, 1.6, 'boardBatten'), render(CREAM, 0.6)], windows: ['sash', 'sash', 'small'], roofs: [corrugated(['#92948d', '#a3a49e', '#8a6f5c'], 4), shingle(['#6f6c66', '#7a5a48', '#5a6a5e'], 4)], trim: [...WHITE, '#4f6f78', '#7a4a3c'], doors: ['#d8d4c8', '#4f6f78', '#7a2f28', '#c79a3c'],
    front: [['chainLink', 0.55], ['picket', 0.14], ['none', 0.31]], back: [['chainLink', 0.66], ['cedar', 0.16], ['none', 0.18]], households: [['old', 0.55], ['family', 0.45]], porch: 0.92, carport: 0.22, shutters: 0.1, strings: 0.5, overhang: 0.35, accent: 'gable' },
  // Tract houses of the 1990s and later: brick faces, fibre sides, six-foot cedar everywhere.
  tract: { id: 'tract', walls: [brick([...ROMAN, '#b07a5c', '#9c6a55'], 5, 'brickRed'), stone(LIMESTONE, 2.4, 'ledgestone'), siding(FIBRE, 2.4)], windows: ['pair', 'slider', 'pair'], roofs: [shingle(['#7d766b', '#6b6257', '#5e5a54', '#8a8378'], 9)], trim: [...CREAM, ...WHITE], doors: ['#5b3b26', '#2f3a40', '#7a2f28', '#3a3a3c'],
    front: [['none', 0.97], ['picket', 0.03]], back: [['cedar', 0.94], ['none', 0.06]], households: [['family', 0.85], ['student', 0.15]], porch: 0.55, carport: 0.02, shutters: 0.35, strings: 0.55, overhang: 0.4, accent: 'gable' },
  // River flats and county roads: duplexes, trailers, sheds, propane tanks, boats.
  river: { id: 'river', walls: [siding(WORN, 4), siding(['#8b7762', '#6f5a45', '#9aa39a'], 2, 'boardBatten'), brick(['#a9795f', '#94604b'], 1.6), render(CREAM, 0.8)], windows: ['slider', 'small', 'pair'], roofs: [seam([...TIN, '#5d6a5c'], 3), shingle(['#7d766b', '#6f6c66'], 4)], trim: [...WHITE, ...BROWN], doors: ['#d8d4c8', '#7a2f28', '#2d3e55'],
    front: [['chainLink', 0.3], ['cedar', 0.06], ['none', 0.64]], back: [['chainLink', 0.5], ['cedar', 0.3], ['none', 0.2]], households: [['rural', 0.6], ['student', 0.25], ['family', 0.15]], porch: 0.6, carport: 0.35, shutters: 0.08, strings: 0.4, overhang: 0.35, accent: 'none' },
  // Everywhere else in town.
  town: { id: 'town', walls: [siding([...WORN, ...HERITAGE], 4), brick(RED, 2), brick(ROMAN, 1.6, 'brickTan'), stone(LIMESTONE, 1.4)], windows: ['sash', 'pair', 'slider'], roofs: [shingle(null, 6), seam(TIN, 1.2)], trim: [...WHITE, ...CREAM], doors: ['#7a2f28', '#2f4a3c', '#2d3e55', '#5b3b26', '#d8d4c8'],
    front: [['none', 0.56], ['chainLink', 0.2], ['picket', 0.14], ['dryStone', 0.1]], back: [['cedar', 0.45], ['chainLink', 0.35], ['none', 0.2]], households: [['family', 0.45], ['student', 0.3], ['old', 0.25]], porch: 0.7, carport: 0.2, shutters: 0.2, strings: 0.45, overhang: 0.45, accent: 'gable' },
};

const RULES: [RegExp, string][] = [
  [/^Belvin/, 'belvin'], [/^West Hopkins/, 'hopkinsWest'], [/San Antonio|^Burleson|^Rogers|^Scott|^Moore|^Blanco Street|^Bishop/, 'sanAntonio'], [/Hutchison|^Lindsey|^Comanche|^Fredericksburg|^Pat Garrison|^Edward Gary|^North Street/, 'hutchison'],
  [/Holland|^Alamo|^Ridgewood|^Franklin|^Oak|^Hughson|^Mimosa|^Sierra|^Perkins|^Hillyer|^Harper/, 'holland'], [/North LBJ|^Chestnut|^Academy|^Thorpe|^Sycamore|^Post Road|^Mill Street/, 'lbjNorth'], [/Guadalupe|^South LBJ|^East Hopkins|^Interstate|I-35|^Grove/, 'guadalupe'],
  [/Sessom|^Old Ranch Road 12|^Ranch Road 12|^Canyon/, 'sessom'], [/Martin Luther King|^Centre|^Comal|^Valley|^Jackman|^Herndon|^Cheatham|^Haynes|^Field/, 'dunbar'],
  [/Trestle|Rush Haven|Conway|Barbara|Newberry|Miller Trace|Elm Hill|Quail Creek|Riviera|Linda Drive/, 'tract'], [/River Road|Uhland|Smith Lane|Advance|Riverside|Post/, 'river'],
];
export function profileOf(street: string): Profile {
  for (const [rule, id] of RULES) if (rule.test(street)) return PROFILES[id];
  return PROFILES.town;
}

export function choose<T extends { share: number }>(r: () => number, list: readonly T[]): T {
  let at = r() * list.reduce((n, x) => n + x.share, 0);
  for (const x of list) { at -= x.share; if (at <= 0) return x; }
  return list[list.length - 1];
}
export function chooseShare<T>(r: () => number, list: readonly (readonly [T, number])[]): T {
  let at = r() * list.reduce((n, x) => n + x[1], 0);
  for (const [x, share] of list) { at -= share; if (at <= 0) return x; }
  return list[list.length - 1][0];
}
