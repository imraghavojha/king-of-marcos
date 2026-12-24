import type { Opening } from '../../../src/client/world/buildings/look.ts';
import type { BuildId } from '../../../src/shared/city.ts';

// What each street is made of. From refs/places/_streetscape/dossier.md and the survey's uses, roofs and setbacks.
// Colours are what the material reflects, as sRGB.

export type FenceKind = 'chainLink' | 'picket' | 'cedar' | 'dryStone' | 'iron' | 'none';
export type Household = 'family' | 'student' | 'old' | 'rural' | 'office' | 'shop' | 'service';
/** How a house meets its street: a deep gallery, a low gable on stout posts, a narrow tin-roofed porch, a landing with a
 *  hood, a paved strip under the eaves, or only a step. */
export type Porch = 'gallery' | 'craftsman' | 'narrow' | 'stoop' | 'terrace';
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
  porches: readonly [Porch, number][];
  /** Share of lots with an old raised kerb along the pavement, and with a concrete drive up to the house. */
  kerb: number; drive: number;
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
    front: [['iron', 0.26], ['picket', 0.3], ['dryStone', 0.18], ['none', 0.26]], back: [['cedar', 0.6], ['picket', 0.2], ['none', 0.2]], households: [['old', 0.75], ['family', 0.25]], porch: 0.96, carport: 0.05, shutters: 0.35, strings: 0.36, porches: [['gallery', 1]], kerb: 0.3, drive: 0.2, overhang: 0.55, accent: 'gable' },
  // Large old houses, many now offices, on a busy road: low walls, clipped edges, signs in the yard.
  hopkinsWest: { id: 'hopkinsWest', walls: [siding(HERITAGE, 5), brick(['#9c5f49', '#b07a5c', '#a0684f'], 3), stone(LIMESTONE, 1.6), render(CREAM, 0.8)], windows: ['sash', 'pair', 'sash'], roofs: [shingle(['#6f6c66', '#7a4a3c', '#5e5a54', '#6b6f60'], 6), seam(TIN, 1.4)], trim: WHITE, doors: ['#7a2f28', '#2f4a3c', '#5b3b26', '#2d3e55'],
    front: [['dryStone', 0.34], ['picket', 0.18], ['iron', 0.12], ['none', 0.36]], back: [['cedar', 0.55], ['chainLink', 0.2], ['none', 0.25]], households: [['old', 0.4], ['office', 0.4], ['student', 0.2]], porch: 0.9, carport: 0.06, shutters: 0.25, strings: 0.2, porches: [['gallery', 0.72], ['narrow', 0.16], ['stoop', 0.12]], kerb: 0.4, drive: 0.2, overhang: 0.6, accent: 'gable' },
  // Craftsman: wide low gables, three-part windows, tapered posts, earth colours, raised yard edges.
  sanAntonio: { id: 'sanAntonio', walls: [siding(['#8a9a83', '#a88f6a', '#6f7f6c', '#c2ae84', '#7f8f98', '#9c7a5c', '#d3c7a6'], 7), siding(['#8b7762', '#7a6a55', '#6f7f6c'], 2, 'shake'), brick(RED, 1)], windows: ['picture', 'pair', 'pair'], roofs: [shingle(['#5e5a54', '#6b5b4b', '#54605a', '#7a5a48'], 7), seam(TIN, 1)], trim: [...CREAM, ...BROWN], doors: ['#5b3b26', '#7a2f28', '#a4552e', '#2f4a3c'],
    front: [['dryStone', 0.42], ['picket', 0.2], ['none', 0.38]], back: [['cedar', 0.62], ['chainLink', 0.2], ['none', 0.18]], households: [['old', 0.35], ['family', 0.35], ['student', 0.3]], porch: 0.95, carport: 0.08, shutters: 0.05, strings: 0.28, porches: [['craftsman', 0.86], ['gallery', 0.14]], kerb: 0.62, drive: 0.25, overhang: 0.75, accent: 'gable' },
  // Small limestone cottages and plain shops with tin roofs near the tracks.
  hutchison: { id: 'hutchison', walls: [stone(LIMESTONE, 5), stone(LIMESTONE, 2, 'ashlar'), siding(HERITAGE, 2.6), render(CREAM, 1)], windows: ['sash', 'sash', 'pair'], roofs: [corrugated(TIN, 4), seam(TIN, 2), shingle(GREY, 3)], trim: [...CREAM, '#6b7a70', '#54666f'], doors: ['#2f4a3c', '#54666f', '#7a2f28', '#6b5643'],
    front: [['dryStone', 0.4], ['picket', 0.22], ['chainLink', 0.1], ['none', 0.28]], back: [['cedar', 0.45], ['chainLink', 0.35], ['none', 0.2]], households: [['office', 0.34], ['old', 0.36], ['student', 0.3]], porch: 0.85, carport: 0.06, shutters: 0.15, strings: 0.14, porches: [['narrow', 0.62], ['gallery', 0.2], ['stoop', 0.18]], kerb: 0.3, drive: 0.1, overhang: 0.4, accent: 'none' },
  // Hilltop ranches of the 1960s: long and low, Roman brick and limestone under wide hips, half of them student rentals.
  holland: { id: 'holland', walls: [brick(ROMAN, 4.5, 'brickTan'), stone(LIMESTONE, 2.4, 'ledgestone'), brick(['#8c5a48', '#a3705a'], 1.6), siding(['#9aa39a', '#c9c2b1', '#7f8a86', '#b5a58d'], 2)], windows: ['slider', 'picture', 'ribbon', 'slider'], roofs: [shingle(['#8a8378', '#6f6c66', '#a09a8e', '#5e5a54'], 8)], trim: [...CREAM, ...BROWN, '#7e8786'], doors: ['#a4552e', '#3a6a6a', '#c79a3c', '#5b3b26', '#d8d4c8'],
    front: [['none', 0.82], ['dryStone', 0.12], ['chainLink', 0.06]], back: [['chainLink', 0.42], ['cedar', 0.44], ['none', 0.14]], households: [['student', 0.58], ['family', 0.42]], porch: 0.35, carport: 0.55, shutters: 0.12, strings: 0.18, porches: [['terrace', 0.72], ['stoop', 0.28]], kerb: 0.05, drive: 0.75, overhang: 0.85, accent: 'gable' },
  // Student country: fourplexes, chopped-up houses, tired paint, gravel yards, chain link.
  lbjNorth: { id: 'lbjNorth', walls: [siding(WORN, 4), brick(['#a9795f', '#b88f70', '#94604b'], 3, 'brickTan'), render(['#c9b89b', '#b4a58c', '#8f9a94', '#c4a27e'], 2), stone(LIMESTONE, 1)], windows: ['slider', 'pair', 'small', 'slider'], roofs: [shingle(['#6f6c66', '#7b6a58', '#8a8378'], 6), seam(['#7c4a3c', '#5d6a5c'], 1)], trim: [...WHITE, ...BROWN], doors: ['#7a2f28', '#2d3e55', '#3a3a3c', '#d8d4c8', '#a4552e'],
    front: [['none', 0.66], ['chainLink', 0.2], ['picket', 0.06], ['cedar', 0.08]], back: [['chainLink', 0.5], ['cedar', 0.32], ['none', 0.18]], households: [['student', 0.86], ['family', 0.14]], porch: 0.6, carport: 0.12, shutters: 0.15, strings: 0.22, porches: [['narrow', 0.4], ['craftsman', 0.25], ['stoop', 0.35]], kerb: 0.12, drive: 0.55, overhang: 0.45, accent: 'base' },
  // Small brick offices, tyre shops and stucco storefronts, bars on back windows.
  guadalupe: { id: 'guadalupe', walls: [brick(RED, 3), brick(['#c3a583', '#b99a78'], 2.4, 'brickTan'), render(['#d6cbb4', '#c9a878', '#a8b0a4', '#c98f6a'], 2.4), brick(['#d9d2c0', '#8e3f30', '#8b98a0'], 1.4, 'brickPainted')], windows: ['pair', 'small', 'picture'], roofs: [shingle(GREY, 3), seam(['#5d6a5c', '#7c4a3c', '#a3a49e'], 2)], trim: [...CREAM, '#3a3a3c', '#5b4a3a'], doors: ['#3a3a3c', '#7a2f28', '#5b4a3a'],
    front: [['none', 0.8], ['chainLink', 0.12], ['iron', 0.08]], back: [['chainLink', 0.7], ['cedar', 0.2], ['none', 0.1]], households: [['office', 0.55], ['shop', 0.3], ['service', 0.15]], porch: 0.25, carport: 0.04, shutters: 0.05, strings: 0.08, porches: [['stoop', 0.6], ['narrow', 0.4]], kerb: 0.1, drive: 0.1, overhang: 0.4, accent: 'base' },
  // Built into the hill: rough limestone, dark stained cedar, wide glass, low roofs.
  sessom: { id: 'sessom', walls: [stone(LIMESTONE, 4, 'ledgestone'), siding(['#5f4b3a', '#6f5a45', '#7a6a58', '#4f463c'], 4, 'boardBatten'), brick(ROMAN, 1.6, 'brickTan')], windows: ['picture', 'ribbon', 'slider'], roofs: [shingle(['#5e5a54', '#54514d', '#6b5b4b'], 5), seam(['#5d6a5c', '#8d9290'], 1.6)], trim: BROWN, doors: ['#a4552e', '#c79a3c', '#3a6a6a'],
    front: [['dryStone', 0.36], ['none', 0.64]], back: [['cedar', 0.4], ['none', 0.6]], households: [['student', 0.55], ['old', 0.45]], porch: 0.4, carport: 0.45, shutters: 0, strings: 0.14, porches: [['terrace', 0.6], ['stoop', 0.4]], kerb: 0, drive: 0.6, overhang: 0.9, accent: 'none' },
  // Narrow frame houses, some a century old, with tin roofs, chain link and gardens.
  dunbar: { id: 'dunbar', walls: [siding([...WORN, '#7fa3a0', '#d9a86a', '#c98f8a'], 7), siding(WORN, 1.6, 'boardBatten'), render(CREAM, 0.6)], windows: ['sash', 'sash', 'small'], roofs: [corrugated(['#92948d', '#a3a49e', '#8a6f5c'], 4), shingle(['#6f6c66', '#7a5a48', '#5a6a5e'], 4)], trim: [...WHITE, '#4f6f78', '#7a4a3c'], doors: ['#d8d4c8', '#4f6f78', '#7a2f28', '#c79a3c'],
    front: [['chainLink', 0.55], ['picket', 0.14], ['none', 0.31]], back: [['chainLink', 0.66], ['cedar', 0.16], ['none', 0.18]], households: [['old', 0.55], ['family', 0.45]], porch: 0.92, carport: 0.22, shutters: 0.1, strings: 0.24, porches: [['narrow', 0.82], ['gallery', 0.18]], kerb: 0.08, drive: 0.15, overhang: 0.35, accent: 'gable' },
  // Tract houses of the 1990s and later: brick faces, fibre sides, six-foot cedar everywhere.
  tract: { id: 'tract', walls: [brick([...ROMAN, '#b07a5c', '#9c6a55'], 5, 'brickRed'), stone(LIMESTONE, 2.4, 'ledgestone'), siding(FIBRE, 2.4)], windows: ['pair', 'slider', 'pair'], roofs: [shingle(['#7d766b', '#6b6257', '#5e5a54', '#8a8378'], 9)], trim: [...CREAM, ...WHITE], doors: ['#5b3b26', '#2f3a40', '#7a2f28', '#3a3a3c'],
    front: [['none', 0.97], ['picket', 0.03]], back: [['cedar', 0.94], ['none', 0.06]], households: [['family', 0.85], ['student', 0.15]], porch: 0.55, carport: 0.02, shutters: 0.35, strings: 0.32, porches: [['stoop', 0.65], ['terrace', 0.35]], kerb: 0, drive: 0.9, overhang: 0.4, accent: 'gable' },
  // River flats and county roads: duplexes, trailers, sheds, propane tanks, boats.
  river: { id: 'river', walls: [siding(WORN, 4), siding(['#8b7762', '#6f5a45', '#9aa39a'], 2, 'boardBatten'), brick(['#a9795f', '#94604b'], 1.6), render(CREAM, 0.8)], windows: ['slider', 'small', 'pair'], roofs: [seam([...TIN, '#5d6a5c'], 3), shingle(['#7d766b', '#6f6c66'], 4)], trim: [...WHITE, ...BROWN], doors: ['#d8d4c8', '#7a2f28', '#2d3e55'],
    front: [['chainLink', 0.3], ['cedar', 0.06], ['none', 0.64]], back: [['chainLink', 0.5], ['cedar', 0.3], ['none', 0.2]], households: [['rural', 0.6], ['student', 0.25], ['family', 0.15]], porch: 0.6, carport: 0.35, shutters: 0.08, strings: 0.15, porches: [['narrow', 0.5], ['stoop', 0.5]], kerb: 0, drive: 0.1, overhang: 0.35, accent: 'none' },
  // Two- and four-family houses of the 1970s on flat ground by the stadium: plain brick below, siding above, every door the same.
  fourplex: { id: 'fourplex', walls: [brick(['#b08a66', '#a9795f', '#c0a17c'], 5, 'brickTan'), brick(['#8c5a48', '#9c6a55'], 2), siding(['#a89a82', '#8f8a7a', '#b8ab93'], 2.4, 'boardBatten'), brick(['#ddd8ca', '#b9c0bd'], 1, 'brickPainted')], windows: ['slider', 'slider', 'small'], roofs: [shingle(['#7d766b', '#6b5b4b', '#5e5a54'], 7)], trim: [...BROWN, '#cfc8b8'], doors: ['#a4552e', '#3a6a6a', '#5b3b26', '#c79a3c'],
    front: [['none', 0.9], ['chainLink', 0.1]], back: [['cedar', 0.5], ['chainLink', 0.3], ['none', 0.2]], households: [['student', 0.9], ['family', 0.1]], porch: 0.8, carport: 0.12, shutters: 0.04, strings: 0.14, porches: [['stoop', 1]], kerb: 0, drive: 0.35, overhang: 0.5, accent: 'gable' },
  // Small square houses put up fast in the 1940s for families from the air base: pale shakes, low hips, one step, wire fences.
  wartime: { id: 'wartime', walls: [siding(['#dddcd1', '#c9d0cc', '#d8cfb4', '#a9b6bd', '#cdb9a2'], 5, 'shake'), siding(['#dddcd1', '#b7c4b4', '#d9c9a0'], 3), render(['#d6cbb4', '#c4a27e'], 1)], windows: ['sash', 'pair', 'sash'], roofs: [shingle(['#7d766b', '#6f6c66', '#7a5a48', '#5a6a5e'], 6), corrugated(TIN, 1.4)], trim: [...WHITE, '#4f6f78', '#2f4a3c'], doors: ['#7a2f28', '#4f6f78', '#2f4a3c', '#d8d4c8'],
    front: [['chainLink', 0.5], ['picket', 0.08], ['none', 0.42]], back: [['chainLink', 0.72], ['cedar', 0.14], ['none', 0.14]], households: [['old', 0.4], ['family', 0.4], ['student', 0.2]], porch: 0.85, carport: 0.4, shutters: 0.3, strings: 0.24, porches: [['stoop', 0.65], ['narrow', 0.35]], kerb: 0, drive: 0.3, overhang: 0.3, accent: 'none' },
  // The strip and the interstate: painted block, stucco bands, brown brick; wire behind, nothing in front.
  highway: { id: 'highway', walls: [render(['#d6cbb4', '#c9b89b', '#c98f6a', '#b4a58c'], 4), brick(['#c3a583', '#a9795f'], 2.4, 'brickTan'), brick(['#e0dccf', '#9fb0b8', '#c4a27e'], 2, 'brickPainted'), stone(LIMESTONE, 1.4, 'ledgestone')], windows: ['slider', 'pair', 'picture'], roofs: [shingle(GREY, 3), seam(['#5d6a5c', '#7c4a3c', '#54666f', '#a3a49e'], 3)], trim: [...CREAM, '#3a3a3c', '#7a2f28', '#54666f'], doors: ['#3a3a3c', '#7a2f28', '#54666f'],
    front: [['none', 0.94], ['chainLink', 0.06]], back: [['chainLink', 0.75], ['cedar', 0.15], ['none', 0.1]], households: [['student', 0.6], ['family', 0.4]], porch: 0.5, carport: 0.1, shutters: 0.05, strings: 0.06, porches: [['stoop', 1]], kerb: 0, drive: 0.3, overhang: 0.4, accent: 'base' },
  // The quiet end of the hill: long ranches kept as they were built, pale brick, clipped beds, a mailbox on a post.
  hillside: { id: 'hillside', walls: [brick(['#d8ccb2', '#cdb491', '#e0d6c0'], 4, 'brickTan'), brick(['#a8674f', '#985b48', '#b07a5c'], 2.6), stone(LIMESTONE, 2, 'ashlar'), siding(['#e3ddc8', '#b7c4b4', '#c9d0cc'], 1.6)], windows: ['picture', 'pair', 'slider'], roofs: [shingle(['#8a8378', '#7a6a58', '#6f6c66', '#9a9488'], 8), seam(['#a3a49e'], 0.7)], trim: WHITE, doors: ['#7a2f28', '#2f4a3c', '#2d3e55', '#c79a3c'],
    front: [['none', 0.9], ['picket', 0.05], ['dryStone', 0.05]], back: [['cedar', 0.62], ['chainLink', 0.3], ['none', 0.08]], households: [['old', 0.62], ['family', 0.22], ['student', 0.16]], porch: 0.6, carport: 0.3, shutters: 0.55, strings: 0.28, porches: [['terrace', 0.8], ['stoop', 0.2]], kerb: 0.04, drive: 0.92, overhang: 0.8, accent: 'gable' },
  // Duplexes let to students by the room, under oaks and on slopes: stained boards, half-timber stucco, bikes and bins.
  forest: { id: 'forest', walls: [siding(['#7a6a55', '#6f5a45', '#8b7762', '#5f6a5c'], 5, 'boardBatten'), siding(['#a3a69c', '#8c8f8a', '#b5a58d'], 2.4), brick(ROMAN, 1.8, 'brickTan'), render(['#c9b89b', '#b4a58c'], 1)], windows: ['slider', 'ribbon', 'slider', 'small'], roofs: [shingle(['#5e5a54', '#54514d', '#6b5b4b', '#54605a'], 8)], trim: BROWN, doors: ['#a4552e', '#c79a3c', '#3a6a6a', '#7a2f28'],
    front: [['none', 0.84], ['cedar', 0.1], ['dryStone', 0.06]], back: [['cedar', 0.6], ['chainLink', 0.16], ['none', 0.24]], households: [['student', 0.94], ['family', 0.06]], porch: 0.75, carport: 0.3, shutters: 0, strings: 0.16, porches: [['stoop', 0.75], ['terrace', 0.25]], kerb: 0, drive: 0.6, overhang: 0.6, accent: 'gable' },
  // Craftsman again, a class smaller and painted by people who meant it.
  burleson: { id: 'burleson', walls: [siding(['#8fa3a8', '#c9a48c', '#9fb0b8', '#a4b08c', '#d9c08a', '#b06f58'], 6), siding(['#dddcd1', '#c9d0cc'], 2, 'boardBatten'), stone(LIMESTONE, 1.4)], windows: ['picture', 'pair', 'sash'], roofs: [shingle(['#6f6c66', '#5a6a5e', '#7a4a3c'], 6), seam(TIN, 2.4)], trim: WHITE, doors: ['#c79a3c', '#7a2f28', '#2d3e55', '#3a6a6a'],
    front: [['picket', 0.36], ['dryStone', 0.16], ['none', 0.48]], back: [['cedar', 0.6], ['chainLink', 0.22], ['none', 0.18]], households: [['family', 0.4], ['student', 0.35], ['old', 0.25]], porch: 0.95, carport: 0.1, shutters: 0.05, strings: 0.32, porches: [['craftsman', 0.6], ['narrow', 0.4]], kerb: 0.4, drive: 0.2, overhang: 0.65, accent: 'gable' },
  // Small houses the university and its neighbours turned into offices: white or cream, dark trim, a sign, parking behind.
  college: { id: 'college', walls: [siding(['#e3ddc8', '#dddcd1', '#d9c9a0'], 5), stone(LIMESTONE, 2.4, 'ashlar'), brick(['#a8674f', '#b07a5c'], 2)], windows: ['sash', 'pair', 'sash'], roofs: [shingle(['#5e5a54', '#6f6c66', '#54605a'], 6), seam(['#7c4a3c', '#5d6a5c'], 1.6)], trim: ['#5a2f2c', '#2f4a3c', '#4a3b30', ...WHITE], doors: ['#5a2f2c', '#2f4a3c', '#3a3a3c'],
    front: [['none', 0.62], ['dryStone', 0.22], ['iron', 0.16]], back: [['none', 0.6], ['cedar', 0.28], ['chainLink', 0.12]], households: [['office', 0.74], ['student', 0.26]], porch: 0.9, carport: 0, shutters: 0.2, strings: 0.06, porches: [['narrow', 0.5], ['stoop', 0.3], ['gallery', 0.2]], kerb: 0.3, drive: 0.15, overhang: 0.45, accent: 'none' },
  // Between the tracks and the river: one-storey frame houses, tin over a porch hardly deep enough for a chair.
  tracks: { id: 'tracks', walls: [siding(['#d5d1c3', '#c6b594', '#a9b3ad', '#cfae7c', '#9fb0a0'], 5, 'boardBatten'), siding(['#dddcd1', '#8fa3a8', '#c98f8a', '#d9a86a'], 4), siding(['#a89a82', '#8b7762'], 1, 'planks')], windows: ['sash', 'small', 'sash'], roofs: [corrugated(['#92948d', '#a3a49e', '#9a7560', '#8a6f5c'], 7), seam(TIN, 2), shingle(['#6f6c66'], 1.4)], trim: [...WHITE, '#7a4a3c', '#54666f'], doors: ['#7a2f28', '#d8d4c8', '#54666f', '#6b5643'],
    front: [['chainLink', 0.34], ['picket', 0.1], ['cedar', 0.06], ['none', 0.5]], back: [['chainLink', 0.5], ['cedar', 0.3], ['none', 0.2]], households: [['old', 0.35], ['family', 0.35], ['rural', 0.3]], porch: 0.95, carport: 0.26, shutters: 0.05, strings: 0.2, porches: [['narrow', 1]], kerb: 0.04, drive: 0.1, overhang: 0.3, accent: 'none' },
  // Everywhere else in town.
  town: { id: 'town', walls: [siding([...WORN, ...HERITAGE], 4), brick(RED, 2), brick(ROMAN, 1.6, 'brickTan'), stone(LIMESTONE, 1.4)], windows: ['sash', 'pair', 'slider'], roofs: [shingle(null, 6), seam(TIN, 1.2)], trim: [...WHITE, ...CREAM], doors: ['#7a2f28', '#2f4a3c', '#2d3e55', '#5b3b26', '#d8d4c8'],
    front: [['none', 0.56], ['chainLink', 0.2], ['picket', 0.14], ['dryStone', 0.1]], back: [['cedar', 0.45], ['chainLink', 0.35], ['none', 0.2]], households: [['family', 0.45], ['student', 0.3], ['old', 0.25]], porch: 0.7, carport: 0.2, shutters: 0.2, strings: 0.2, porches: [['narrow', 0.35], ['craftsman', 0.25], ['stoop', 0.25], ['terrace', 0.15]], kerb: 0.1, drive: 0.3, overhang: 0.45, accent: 'gable' },
};

/** First match wins. The box, if there is one, is west, east, north, south: several streets change on the way through town. */
const RULES: [RegExp, string, (readonly [number, number, number, number])?][] = [
  // East of the river.
  [/^Haynes|^Field|^Sycamore|^Eastwood|^Meiners|^Rachel|^Mill Street|^Zunker|^Cheatham|^Rio Vista|^Post Road/, 'wartime', [560, 9000, -9000, 9000]],
  [/^Stadium Drive|^Jackson|^West Jackson|^Davis|^West Avenue|^Warden|^Bobcat|^Peques/, 'fourplex', [100, 9000, -9000, 9000]],
  [/^Aquarena|^Thorpe|^Springtown|Interstate|I-35|Highway 80|^Long Street|^Short Street|^Robbie|^McCoy|^Charles Austin|^East Hopkins/, 'highway', [560, 9000, -9000, 9000]],
  [/^Trestle|^Rush Haven|^Conway|^Barbara|^Newberry|^Miller Trace|^Elm Hill|^Riviera|^Linda Drive|Shadow$/, 'tract'], [/River Road|^Uhland|^Smith Lane|^Advance|^Riverside|^Gil |^$/, 'river', [560, 9000, -9000, 9000]],
  // Up the hill.
  [/Holland|^Alamo|^Ridgewood|^Franklin|^Oak|^Hughson|^Mimosa|^Sierra|^Perkins|^Hillyer|^Harper|^Buena Vista|^Orchard/, 'holland'],
  [/^Yale|^Harvard|^Walnut|^Ridgeway|Bluebonnet|^Barclay|^Joshua|Hillcrest/, 'hillside'], [/^Forest|^Peach Tree|^Windmill|^Hummingbird|^Chestnut|^Peques|^Quail Creek|^Covey/, 'forest'],
  [/Sessom|Ranch Road 12|^Canyon|^Loquat|^Acorn/, 'sessom'], [/North LBJ|^Thorpe|^Post Road|^Mill Street/, 'lbjNorth'],
  // West of the Square, and the blocks the university leans on.
  [/^Belvin/, 'belvin'], [/^West Hopkins/, 'hopkinsWest'], [/^North Street|^Academy|Woods|^Lindsey|^Pat Garrison|^North Comanche|^North Fredericksburg|^Student Center/, 'college', [-1000, 0, -200, 700]],
  [/^Burleson|^Mary|^Harvey|^Moore/, 'burleson'], [/San Antonio|^Rogers|^Scott|^Blanco Street|^Bishop/, 'sanAntonio'],
  [/Hutchison|^Lindsey|^North Comanche|Fredericksburg|^Pat Garrison|^North Edward Gar|^North Street|^Academy/, 'hutchison', [-9000, 9000, -9000, 880]],
  // South of it.
  [/^South LBJ|Guadalupe|^East Hopkins|Interstate|I-35/, 'guadalupe'], [/Martin Luther King|^Centre|^Comal|^Valley|^Herndon/, 'dunbar'],
  [/Grove|^Jackman|^McKie|^Shady|^Porter|^Encino|^Nicola|^McGehee|^Cheatham|Fredericksburg|^Comanche|Edward Gar|^South C M Allen|^Haynes|^Field/, 'tracks'],
  [/River Road|^Uhland|^Smith Lane|^Advance|^Riverside|Post/, 'river'], [/^Aquarena|^Thorpe|Highway/, 'highway'],
];
export function profileOf(street: string, x = 0, z = 0): Profile {
  for (const [rule, id, box] of RULES) if (rule.test(street) && (!box || (x > box[0] && x < box[1] && z > box[2] && z < box[3]))) return PROFILES[id];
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
