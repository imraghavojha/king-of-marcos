import type { Opening } from '../../../src/client/world/buildings/look.ts';
import type { BuildId } from '../../../src/shared/city.ts';
import type { Estate } from './estates.ts';

// The firms that put up the student flats, and how each of them built. One estate has one of these looks; its houses
// differ only in the accent and the colour of the doors, as they do where one architect drew everything.

interface Cover { build: BuildId; thickness: number; layer: string; colors: readonly string[] }
export interface EstateLook {
  id: string;
  kinds: readonly Estate['kind'][];
  wall: Cover;
  /** One entry for each variant inside the estate. */
  accent: { layer: string; colors: readonly string[] };
  accentOn: 'none' | 'ground' | 'gable' | 'bays' | 'base';
  window: Opening;
  trim: string; rail: string;
  doors: readonly string[];
  /** How people reach the upper flats: an open gallery along the court, stairs in a passage through the house, or their own door. */
  access: 'gallery' | 'passage' | 'doors';
  shutters: boolean; bay: number; overhang: number;
  shingles: string | null;
}

const lap = (colors: readonly string[], layer = 'lapSiding'): Cover => ({ build: 'studSiding', thickness: 0.18, layer, colors }), brick = (colors: readonly string[], layer = 'brickRed'): Cover => ({ build: 'studBrick', thickness: 0.24, layer, colors });
const stucco = (colors: readonly string[]): Cover => ({ build: 'studStucco', thickness: 0.2, layer: 'stucco', colors }), stone = (colors: readonly string[], layer: string): Cover => ({ build: 'studStone', thickness: 0.27, layer, colors });

export const ESTATE_LOOKS: readonly EstateLook[] = [
  // About 1974: dark boards over brown brick, black rails along the court, doors in three loud colours.
  { id: 'court74', kinds: ['flats'], wall: lap(['#7a6350', '#6f5a47'], 'boardBatten'), accent: { layer: 'brickTan', colors: ['#a9805c', '#b08a66'] }, accentOn: 'ground', window: 'slider', trim: '#5a4636', rail: '#2c2a28', doors: ['#a4552e', '#3a6a6a', '#c79a3c'], access: 'gallery', shutters: false, bay: 3.6, overhang: 0.7, shingles: '#6b5b4b' },
  // About 1985: tan boards, white trim, stairs in a passage.
  { id: 'tan85', kinds: ['flats'], wall: lap(['#c8b898', '#bfae8c']), accent: { layer: 'lapSiding', colors: ['#e2d8bf', '#a8977a'] }, accentOn: 'gable', window: 'pair', trim: '#e6e3da', rail: '#e2dfd5', doors: ['#5b3b26', '#6b5643'], access: 'passage', shutters: false, bay: 3.4, overhang: 0.45, shingles: null },
  // About 1996: grey-blue boards on a foot of ledgestone.
  { id: 'blue96', kinds: ['flats'], wall: lap(['#8c9aa3', '#7f8d97']), accent: { layer: 'ledgestone', colors: ['#d2c4a8', '#c9b896'] }, accentOn: 'ground', window: 'pair', trim: '#e6e3da', rail: '#e6e3da', doors: ['#2d3e55', '#3a3a3c'], access: 'passage', shutters: true, bay: 3.3, overhang: 0.4, shingles: '#5e5a54' },
  // About 2005: warm stucco with red-brown bays, thin dark rails.
  { id: 'stucco05', kinds: ['flats'], wall: stucco(['#d6c3a0', '#cdb48e']), accent: { layer: 'stucco', colors: ['#a8674f', '#9c7a5c', '#8f9a7c'] }, accentOn: 'bays', window: 'pair', trim: '#e2d8bf', rail: '#3b3a38', doors: ['#4a3b30', '#7a2f28'], access: 'gallery', shutters: false, bay: 3.5, overhang: 0.5, shingles: '#7a5a48' },
  // About 1968: red brick all over, white galleries like a motel that stayed.
  { id: 'brick68', kinds: ['flats'], wall: brick(['#985b48', '#8c5444']), accent: { layer: 'lapSiding', colors: ['#e6e3da'] }, accentOn: 'gable', window: 'sash', trim: '#e6e3da', rail: '#e6e3da', doors: ['#2f4a3c', '#1f2a24'], access: 'gallery', shutters: true, bay: 3.2, overhang: 0.5, shingles: '#6f6c66' },
  // About 1979: weathered cedar, green rails, rubble stone below.
  { id: 'cedar79', kinds: ['flats'], wall: lap(['#8b7762', '#94806a'], 'boardBatten'), accent: { layer: 'fieldstone', colors: ['#d2c4a8', '#c4b495'] }, accentOn: 'ground', window: 'slider', trim: '#4f6353', rail: '#4f6353', doors: ['#2f4a3c', '#a4552e'], access: 'gallery', shutters: false, bay: 3.8, overhang: 0.8, shingles: '#54605a' },
  // About 1990: sage boards, its own door for everybody, brick to the window sill.
  { id: 'sage90', kinds: ['flats', 'cottages'], wall: lap(['#9aa58f', '#a8ae98']), accent: { layer: 'brickTan', colors: ['#c3a583', '#b99a78'] }, accentOn: 'base', window: 'pair', trim: '#e9e7e1', rail: '#e9e7e1', doors: ['#7a2f28', '#e2d8bf', '#2f4a3c'], access: 'doors', shutters: true, bay: 3.3, overhang: 0.4, shingles: null },
  // About 1962, painted over so often that the joints have gone: white brick, sea-green metal.
  { id: 'painted62', kinds: ['flats'], wall: brick(['#ddd8ca', '#d3d6cf'], 'brickPainted'), accent: { layer: 'boardBatten', colors: ['#54787a', '#6b8a88'] }, accentOn: 'gable', window: 'slider', trim: '#54787a', rail: '#54787a', doors: ['#c98f6a', '#d9a86a'], access: 'gallery', shutters: false, bay: 3.4, overhang: 0.6, shingles: '#8a8378' },
  // About 2014: charcoal boards, one bright bay in four, every flat with its own front door.
  { id: 'grey14', kinds: ['flats', 'cottages'], wall: lap(['#7e8786', '#6f7a7c']), accent: { layer: 'lapSiding', colors: ['#c79a3c', '#a4552e', '#5f7f86'] }, accentOn: 'bays', window: 'pair', trim: '#d8d4c8', rail: '#2c2a28', doors: ['#c79a3c', '#a4552e', '#d8d4c8'], access: 'doors', shutters: false, bay: 3.2, overhang: 0.35, shingles: '#54514d' },
  // Cottages let by the room: one plan, five friendly colours.
  { id: 'cottage08', kinds: ['cottages'], wall: lap(['#c9b27c', '#a9b6a0', '#9fb0b8', '#c9a48c', '#dddcd1']), accent: { layer: 'shake', colors: ['#e2d8bf', '#8b7762'] }, accentOn: 'gable', window: 'pair', trim: '#e9e7e1', rail: '#e9e7e1', doors: ['#7a2f28', '#2d3e55', '#2f4a3c', '#c79a3c'], access: 'doors', shutters: false, bay: 3, overhang: 0.45, shingles: null },
  { id: 'cottage76', kinds: ['cottages'], wall: brick(['#b99a78', '#a9805c', '#c0a17c'], 'brickTan'), accent: { layer: 'boardBatten', colors: ['#6f5a45', '#54666f', '#5f6a5c'] }, accentOn: 'gable', window: 'slider', trim: '#5a4636', rail: '#2c2a28', doors: ['#a4552e', '#3a6a6a', '#5b3b26'], access: 'doors', shutters: false, bay: 3.3, overhang: 0.6, shingles: '#7d766b' },
  { id: 'cottageStone', kinds: ['cottages'], wall: stone(['#d2c4a8', '#cbb997'], 'ledgestone'), accent: { layer: 'boardBatten', colors: ['#c9c2b1', '#8d9290'] }, accentOn: 'gable', window: 'sash', trim: '#e2d8bf', rail: '#7e8786', doors: ['#54666f', '#7a2f28'], access: 'doors', shutters: false, bay: 3.1, overhang: 0.4, shingles: '#8a8378' },
];

/** Deals the looks out so that estates in sight of each other differ, and all of them get used. */
export function dealLooks(estates: readonly Estate[]): void {
  const used = ESTATE_LOOKS.map(() => 0), done: Estate[] = [];
  for (const e of [...estates].sort((a, b) => b.size - a.size || (a.id < b.id ? -1 : 1))) {
    let best = 0, least = Infinity;
    ESTATE_LOOKS.forEach((look, i) => {
      if (e.kind !== 'park' && !look.kinds.includes(e.kind)) return;
      const cost = used[i] * 0.4 + (e.kind === 'cottages' && look.kinds[0] !== 'cottages' ? 0.7 : 0) + (e.kind === 'flats' && look.access !== 'gallery' ? 0.9 : 0) + done.reduce((n, o) => { if (o.look !== i) return n; const d = Math.hypot(o.middle[0] - e.middle[0], o.middle[1] - e.middle[1]); return n + (d < 700 ? 12 * (1 - d / 700) : 0); }, 0);
      if (cost < least - 1e-9) { least = cost; best = i; }
    });
    e.look = best; used[best]++; done.push(e);
  }
}
