import { UNITS } from './constants.ts';
import type { UnitId } from './types.ts';

// What a soldier wears and carries, worked out from a unit type and a 16-bit seed.
// The simulation reads it for protection and reach, the client reads it to draw. Same input, same answer everywhere.
//
// Seed layout: bits 0-9 the individual, bits 10-13 the house (livery and device), bits 14-15 the campaign stage.
// The house also decides the contingent: see HOUSES_OF. Soldiers spawned as one group should share a house.
// For the unit 'boss' the low bits are an index into BOSSES. Use packLook() to build a seed.

export const CONTINGENTS = ['pilgrims', 'redBoar', 'orsola', 'guild', 'lantern', 'household'] as const;
export const HELMETS = [
  'none', 'cap', 'hood', 'coif', 'skullcap', 'nasal', 'kettle', 'great', 'bascinet', 'crown', 'bandage', 'pilgrimHat', 'leatherHood', 'sallet', 'openBascinet',
] as const;
export const CRESTS = ['none', 'plume', 'horsehair', 'horns', 'fan', 'feather'] as const;
export const BODIES = ['tunic', 'gambeson', 'mail', 'coatOfPlates', 'plate', 'robe'] as const;
export const OVERS = ['none', 'surcoat', 'tabard', 'hoodie', 'apron', 'scapular', 'mattress'] as const;
export const ARMS = ['cloth', 'padded', 'mail', 'plate'] as const;
export const HANDS = ['bare', 'leather', 'mitten', 'gauntlet'] as const;
export const LEGS = ['hose', 'wrapped', 'mail', 'plate'] as const;
export const FEET = ['shoes', 'boots', 'sabatons', 'barefoot'] as const;
export const SHIELDS = ['none', 'kite', 'heater', 'round', 'signOctagon', 'signDiamond', 'signRect', 'pavise', 'buckler', 'carDoor', 'manhole'] as const;
export const HELD = [
  'none', 'sword', 'axe', 'mace', 'spear', 'halberd', 'poleaxe', 'crossbow', 'longbow', 'firePot', 'lance', 'signAxe',
  'greatsword', 'pick', 'mallet', 'staff', 'drumsticks', 'banner', 'cleaver', 'torch',
  'scythe', 'flail', 'pitchfork', 'hook', 'net', 'falcon', 'siphon', 'grapple', 'horn', 'censer', 'longsword', 'mirrorLamp', 'surgeonSaw', 'gun', 'dagger',
] as const;
/** Things on the back or slung from the shoulder. */
export const PACKS = [
  'none', 'quiver', 'pavise', 'tank', 'rope', 'ladder', 'bedroll', 'drum', 'potSack', 'lootSack', 'surgeonBag', 'netBag', 'backBanner', 'lanternPole',
  // What only one commander carries or wears.
  'quartermaster', 'champion', 'championFoot', 'herald', 'archivist', 'king', 'pilgrimCaptain', 'boarCaptain', 'orsolaCaptain', 'guildCaptain', 'lanternCaptain',
] as const;
export const HAIRSTYLES = ['bald', 'tonsure', 'cropped', 'short', 'long', 'receding'] as const;
export const BEARDS = ['none', 'stubble', 'moustache', 'short', 'full', 'long'] as const;
/** The first five are the mission bosses, the rest lead the contingents. */
export const BOSSES = [
  'quartermaster', 'champion', 'herald', 'archivist', 'king', 'pilgrimCaptain', 'boarCaptain', 'orsolaCaptain', 'guildCaptain', 'lanternCaptain',
] as const;
/** Ordinary heads. Commanders have their own, numbered after these in the order of BOSSES. */
export const HEADS = 16;
/** How the field of a coat of arms is divided. */
export const DIVISIONS = ['plain', 'pale', 'fess', 'quarterly', 'bend', 'chevron', 'barry', 'chief', 'saltire', 'bordure'] as const;
/** Invented devices, one per house. The order matches the layers of the client's heraldry texture. */
export const CHARGES = [
  'sunOverWater', 'heron', 'stagHead', 'wingedKey', 'tower', 'oakLeaf', 'thornRing', 'wolfHead',
  'twinFish', 'lantern', 'gauntlet', 'antlerCrown', 'threeDrops', 'boar', 'moth', 'ladder',
] as const;

export type Contingent = (typeof CONTINGENTS)[number];
export type Crest = (typeof CRESTS)[number];
export type Pack = (typeof PACKS)[number];
export type Hair = (typeof HAIRSTYLES)[number];
export type Beard = (typeof BEARDS)[number];
export type Helmet = (typeof HELMETS)[number];
export type BodyArmor = (typeof BODIES)[number];
export type Over = (typeof OVERS)[number];
export type ArmArmor = (typeof ARMS)[number];
export type HandArmor = (typeof HANDS)[number];
export type LegArmor = (typeof LEGS)[number];
export type Footwear = (typeof FEET)[number];
export type Shield = (typeof SHIELDS)[number];
export type Held = (typeof HELD)[number];
export type Boss = (typeof BOSSES)[number];
export type Division = (typeof DIVISIONS)[number];
export type Charge = (typeof CHARGES)[number];
export type Protection = 'none' | 'cloth' | 'mail' | 'plate';

export interface House {
  /** sRGB, 0xRRGGBB. */
  field: number;
  second: number;
  charge: number;
  device: Charge;
  division: Division;
}

export interface Look {
  unit: UnitId;
  boss: Boss | null;
  contingent: Contingent;
  stage: number;
  house: House;
  houseIndex: number;
  helmet: Helmet;
  crest: Crest;
  /** Mail or padded hood worn under the helmet, hanging over the neck. */
  aventail: boolean;
  /** The face can be seen: no closed visor or great helm. */
  faceVisible: boolean;
  body: BodyArmor;
  over: Over;
  /** Football shoulder pads under the top layer. */
  pads: boolean;
  cloak: boolean;
  /** He wears his contingent's one strong colour. Everybody else is earth, linen and steel. */
  bright: boolean;
  /** A wool scarf in the livery, for a bright man with nothing else to show it on. */
  scarf: boolean;
  arms: ArmArmor;
  hands: HandArmor;
  legs: LegArmor;
  feet: Footwear;
  shield: Shield;
  held: Held;
  /** Sheathed side arm. */
  sidearm: 'none' | 'sword' | 'knife';
  pack: Pack;
  pouches: number;
  /** A small lamp on the belt. */
  beltLamp: boolean;
  /** Favours one leg. 0 none, 1 badly. */
  limp: number;
  /** -1 bent and tired, 1 upright and proud. */
  posture: number;
  /** 1 is 1.76 m. */
  height: number;
  /** 1 is average, 0.88 lean to 1.16 heavy. */
  girth: number;
  /** 0 to HEADS - 1, or HEADS + index in BOSSES. */
  head: number;
  /** 0 is 18, 1 is 70. */
  age: number;
  hairstyle: Hair;
  beard: Beard;
  /** 0 none, else which scar. */
  scar: number;
  /** Everything below is 0..1 unless it is a colour (sRGB 0xRRGGBB). */
  skin: number;
  hair: number;
  cloth: number;
  under: number;
  leather: number;
  dirt: number;
  wear: number;
  rust: number;
  tear: number;
  mount: { coat: number; barding: 'none' | 'cloth' | 'mail' | 'plate' } | null;
  dog: { coat: number; collar: 'none' | 'spiked' | 'coat' } | null;
}

/** Rough reach of the held weapon in metres from the soldier's centre. */
export const REACH: Record<Held, number> = {
  none: 0.8, sword: 1.5, axe: 1.35, mace: 1.3, spear: 2.7, halberd: 2.3, poleaxe: 2.1, crossbow: 1, longbow: 1, firePot: 1,
  lance: 3.6, signAxe: 1.7, greatsword: 1.9, pick: 1.5, mallet: 1.6, staff: 1.9, drumsticks: 0.8, banner: 1.2, cleaver: 1.2, torch: 1.2,
  scythe: 2, flail: 1.8, pitchfork: 2.2, hook: 3.1, net: 1, falcon: 0.8, siphon: 1.4, grapple: 1.2, horn: 0.8, censer: 1.6,
  longsword: 1.75, mirrorLamp: 0.9, surgeonSaw: 1, gun: 1, dagger: 1.05,
};

const TWO_HANDED = new Set<Held>([
  'halberd', 'poleaxe', 'crossbow', 'longbow', 'signAxe', 'greatsword', 'pick', 'mallet', 'drumsticks', 'banner',
  'scythe', 'flail', 'pitchfork', 'hook', 'net', 'siphon', 'gun', 'lance',
]);
export const isTwoHanded = (held: Held): boolean => TWO_HANDED.has(held);

export function packLook(stage: number, house: number, individual: number): number {
  return ((stage & 3) << 14) | ((house & 15) << 10) | (individual & 1023);
}

/** The seed for a commander. `onFoot` is for the two who ride: the same person once the horse is gone. */
export const bossLook = (stage: number, boss: Boss, onFoot = false): number => packLook(stage, 0, BOSSES.indexOf(boss) + (onFoot ? BOSSES.length : 0));

/** Improvised kit appears over the campaign: 0 to Jan 1, 1 to Jan 5, 2 to Jan 9, 3 after that. `day` counts from Dec 29 = 0. */
export const stageForDay = (day: number): number => (day < 4 ? 0 : day < 8 ? 1 : day < 12 ? 2 : 3);

const RED = 0x7c1d1a, MADDER = 0x8a4a38, BLUE = 0x1f3354, BLACK = 0x1d1c1e, WHITE = 0xcfc4ab, GOLD = 0xb98a34,
  OCHRE = 0x96682c, RUSSET = 0x6b3d24, GREY = 0x6d6c68, INDIGO = 0x1a1d30, SKY = 0x6b8396, OLIVE = 0x4b4a2c, UNDYED = 0x9a8a6c;

/** Index into CHARGES for each house. The boar belongs to the Red Boar Company, the lantern to the Lantern Brothers, and so on. */
const HOUSE_DEVICES = [12, 14, 5, 13, 7, 10, 1, 2, 8, 4, 15, 6, 9, 3, 0, 11];

// A light charge sits on a dark field or the other way round, as in real heraldry, so devices read at distance.
export const HOUSES: readonly (House & { contingent: Contingent })[] = ([
  [UNDYED, UNDYED, RUSSET, 'plain', 'pilgrims'], [MADDER, UNDYED, WHITE, 'pale', 'pilgrims'], [UNDYED, MADDER, BLACK, 'chief', 'pilgrims'],
  [RED, BLACK, OCHRE, 'pale', 'redBoar'], [BLACK, RED, WHITE, 'quarterly', 'redBoar'], [RED, RED, WHITE, 'plain', 'redBoar'],
  [WHITE, BLUE, GOLD, 'chief', 'orsola'], [BLUE, WHITE, WHITE, 'chevron', 'orsola'], [SKY, WHITE, WHITE, 'bend', 'orsola'],
  [OCHRE, OLIVE, BLACK, 'fess', 'guild'], [OLIVE, OCHRE, WHITE, 'barry', 'guild'], [GREY, OCHRE, WHITE, 'saltire', 'guild'],
  [INDIGO, INDIGO, GOLD, 'plain', 'lantern'], [BLACK, INDIGO, GOLD, 'bordure', 'lantern'], [INDIGO, GREY, WHITE, 'chief', 'lantern'],
  [WHITE, GOLD, RED, 'bordure', 'household'],
] as const).map(([field, second, charge, division, contingent], i) => ({ field, second, charge, division, contingent, device: CHARGES[HOUSE_DEVICES[i]] }));

/** House indexes belonging to a contingent, for packLook(). */
export const HOUSES_OF = Object.fromEntries(CONTINGENTS.map((c) => [c, HOUSES.flatMap((h, i) => (h.contingent === c ? [i] : []))])) as Record<Contingent, number[]>;

const SKINS = [0xd9ab8e, 0xcf9d7c, 0xc48f6c, 0xb67f5b, 0x9c6b4a, 0x7d5239, 0x5d3b2a];
const HAIRS = [0x15110e, 0x241a13, 0x3a2a1d, 0x54402b, 0x766044, 0x55331f];
// A contingent has to be told from another at sixty metres, and a man from his neighbour at five. So each has three cloths of its
// own, far apart in brightness: one dark, one in its colour, one pale. How many wear which is the same everywhere (see DYED).
const CLOTHS: Record<Contingent, { dark: readonly number[]; dyed: readonly number[]; pale: readonly number[] }> = {
  // Rust and bleached linen.
  pilgrims: { dark: [0x3a2a1f, 0x44342a, 0x2f2620], dyed: [0x743f2a, 0x663528, 0x855a36], pale: [0xd2c7a8, 0xc6b996, 0xb9a985] },
  // Blood red and black.
  redBoar: { dark: [0x211c1b, 0x2b2220, 0x191616], dyed: [0x7d1c18, 0x6b1715, 0x8c2620], pale: [0xb8ab90, 0xa3937a] },
  // Blue and white.
  orsola: { dark: [0x1f2734, 0x262c36, 0x2b2b2e], dyed: [0x2a4a7c, 0x223d69, 0x37598c], pale: [0xd6cfba, 0xcac3b0, 0xbdb7a8] },
  // Moss green, ochre, brown hide.
  guild: { dark: [0x2c2a1e, 0x33291d, 0x26221b], dyed: [0x4c5a2a, 0x5a6432, 0x8c6526], pale: [0xb8a679, 0xa8946a] },
  // Night and brass: nearly nobody is pale here.
  lantern: { dark: [0x17171f, 0x1d1b26, 0x141418], dyed: [0x35294c, 0x2a2542, 0x3c3050], pale: [0x77736e, 0x6a655f] },
  // White and gold, with wine red.
  household: { dark: [0x33181a, 0x3a2420, 0x2a1f1c], dyed: [0x9c7426, 0x7a1f22, 0x8b6620], pale: [0xdcd3ba, 0xd2c6a6, 0xc7baa0] },
};
/** Of a hundred men this many are dark and this many wear the colour. The rest are pale. */
const DYED: Record<Contingent, readonly [dark: number, dyed: number]> = {
  pilgrims: [0.26, 0.34], redBoar: [0.38, 0.46], orsola: [0.26, 0.42], guild: [0.34, 0.44], lantern: [0.6, 0.34], household: [0.2, 0.36],
};
/** Wool anybody's mother could have woven. Mixed with a contingent's own. */
const PLAIN_WOOL = [0x9b8f76, 0x8b887f, 0x80613a, 0x5c4c3a];
/** One strong colour per contingent, each its own hue, so a crowd of two contingents still reads as two. */
const BRIGHT: Record<Contingent, readonly [field: number, second: number, charge: number]> = {
  pilgrims: [0x9c4520, 0xc2b697, 0xd8cdb0], redBoar: [0x991d17, 0x2a2422, 0xd8cdb0], orsola: [0x23467f, 0xd8cdb0, 0xe0d6bb],
  guild: [0x4a6a2c, 0xb08430, 0xe0d6bb], lantern: [0x46305f, 0x26242e, 0xd2a03c], household: [0xc98c22, 0xd8cdb0, 0x8f1a18],
};
const BRIGHT_UNIT: Partial<Record<UnitId, number>> = { bearer: 1, sergeant: 0.7, knight: 0.5, cavalry: 0.5, hornblower: 0.7, drummer: 0.55, falconer: 0.5 };
const LEATHERS = [0x4a2c19, 0x6b4224, 0x2a1d15, 0x8a5a30, 0x5a3218];
const HOODIES = [0x55585c, 0x1b1c20, 0x5a1f22, 0x24324a, 0x7a7466, 0x31402f];
const HORSES = [0x3b2418, 0x53301c, 0x1c1613, 0x6d4a2c, 0x8a8379, 0x2a1c16];
const DOGS = [0x4a3b2c, 0x1f1b19, 0x6e5d48, 0x574f49];
/** Everyday wool, so a contingent hangs together even where no livery shows. */
const WOOLS: Record<Contingent, readonly number[]> = {
  pilgrims: [0x6b5a44, 0x7a6850, 0x5d4a34, 0x584038, 0x857660, 0x6a4a35], redBoar: [0x4a1c1a, 0x2a2422, 0x5a2a20, 0x3c2f28, 0x6a4a2a],
  orsola: [0x3a4148, 0x2c3850, 0x6a6d70, 0x4d4a44, 0x53606c], guild: [0x4d4a30, 0x5d4a34, 0x3c3a35, 0x6a563a, 0x43493a],
  lantern: [0x2e303c, 0x3b3a42, 0x24252d, 0x4c4a50], household: [0x5a1c20, 0x4a3a2a, 0x6d6450, 0x2f2a28],
};

/** What each ordinary head was modelled as: age, darkest and lightest skin (index into SKINS), and whether it grows a beard. */
const HEAD_KIND: readonly (readonly [age: number, light: number, dark: number, beard: 0 | 1])[] = [
  [0.08, 0, 1.6, 1], [0.2, 0, 1.8, 1], [0.4, 0.5, 2.4, 1], [0.48, 0, 1.8, 1], [0.9, 0, 1.5, 1], [0.8, 0.3, 2.2, 1], [0.14, 1.6, 3.4, 1], [0.46, 1.8, 3.6, 1],
  [0.12, 5, 6, 1], [0.44, 4.8, 6, 1], [0.86, 5, 6, 1], [0.35, 1, 2.8, 1], [0.02, 0, 1, 0], [0.18, 0.5, 2.2, 0], [0.5, 1, 3, 0], [0.9, 0, 1.6, 0],
];

type Weighted<T> = readonly (readonly [T, number])[];

interface Kit {
  helmet: Weighted<Helmet>;
  body: Weighted<BodyArmor>;
  over: Weighted<Over>;
  arms?: Weighted<ArmArmor>;
  hands: Weighted<HandArmor>;
  legs: Weighted<LegArmor>;
  shield?: Weighted<Shield>;
  held: Weighted<Held>;
  pack?: Weighted<Pack>;
  cloak?: number;
  sidearm?: number;
  /** Added to dirt, wear and tear. */
  rough?: number;
  /** Shifts height and girth. */
  size?: readonly [number, number];
  posture?: number;
  /** Set for units whose gear is the point of them: the contingent never changes their outline. */
  fixed?: true;
}

const BARE: Weighted<HandArmor> = [['bare', 1]], LEATHER: Weighted<HandArmor> = [['leather', 1]];
const PLAIN_LEGS: Weighted<LegArmor> = [['hose', 5], ['wrapped', 5]];

const KITS: Record<UnitId, Kit> = {
  levy: {
    helmet: [['none', 1], ['cap', 5], ['hood', 4], ['bandage', 1], ['skullcap', 2], ['kettle', 1]], body: [['tunic', 7], ['gambeson', 3]], over: [['none', 8], ['tabard', 1]],
    hands: [['bare', 7], ['leather', 2]], legs: PLAIN_LEGS, shield: [['none', 7], ['round', 3]],
    held: [['axe', 3], ['spear', 4], ['pitchfork', 3], ['flail', 2], ['scythe', 2], ['cleaver', 2]], pack: [['none', 6], ['bedroll', 3]], sidearm: 0.3, rough: 0.2, posture: -0.4,
  },
  manAtArms: {
    helmet: [['nasal', 4], ['kettle', 3], ['sallet', 2], ['openBascinet', 3], ['bascinet', 1], ['great', 1], ['coif', 3]], body: [['mail', 6], ['coatOfPlates', 3], ['gambeson', 1]],
    over: [['surcoat', 6], ['tabard', 2], ['none', 2]], hands: [['leather', 4], ['mitten', 4], ['gauntlet', 1]], legs: [['wrapped', 3], ['mail', 4], ['hose', 3]],
    shield: [['heater', 6], ['kite', 4], ['round', 2]], held: [['sword', 6], ['axe', 3], ['mace', 2]], cloak: 0.08, sidearm: 0.5, posture: 0.2,
  },
  spearman: {
    helmet: [['kettle', 5], ['nasal', 3], ['coif', 3], ['skullcap', 2]], body: [['gambeson', 6], ['mail', 4]], over: [['none', 4], ['surcoat', 3], ['tabard', 3]],
    hands: [['leather', 5], ['bare', 3], ['mitten', 1]], legs: [['wrapped', 5], ['hose', 4], ['mail', 1]], shield: [['none', 3], ['kite', 3], ['round', 4]],
    held: [['spear', 8], ['halberd', 2]], sidearm: 0.4,
  },
  crossbowman: {
    helmet: [['kettle', 6], ['skullcap', 2], ['coif', 2], ['sallet', 2]], body: [['gambeson', 6], ['mail', 2], ['coatOfPlates', 2]], over: [['tabard', 4], ['none', 5]],
    hands: [['leather', 5], ['bare', 3]], legs: PLAIN_LEGS, held: [['crossbow', 1]], pack: [['quiver', 1]], sidearm: 0.7,
  },
  longbowman: {
    helmet: [['hood', 4], ['none', 1], ['skullcap', 3], ['cap', 3]], body: [['gambeson', 5], ['tunic', 5]], over: [['tabard', 3], ['none', 6]],
    hands: [['bare', 3], ['leather', 5]], legs: PLAIN_LEGS, held: [['longbow', 1]], pack: [['quiver', 1]], sidearm: 0.7,
  },
  knight: {
    helmet: [['bascinet', 4], ['great', 4], ['openBascinet', 4], ['sallet', 2]], body: [['plate', 6], ['coatOfPlates', 4]], over: [['surcoat', 5], ['none', 4], ['tabard', 2]], arms: [['plate', 1]],
    hands: [['gauntlet', 1]], legs: [['plate', 1]], shield: [['none', 5], ['heater', 5]], held: [['sword', 4], ['poleaxe', 4], ['greatsword', 3], ['mace', 1]], cloak: 0.2, sidearm: 0.6, rough: -0.15, posture: 0.7,
  },
  penitent: {
    helmet: [['none', 3], ['bandage', 4], ['hood', 5]], body: [['tunic', 7], ['robe', 3]], over: [['none', 1]],
    hands: BARE, legs: [['hose', 4], ['wrapped', 5]], held: [['flail', 4], ['axe', 3], ['mace', 3], ['cleaver', 2]], rough: 0.35, posture: -0.2,
  },
  cavalry: {
    helmet: [['bascinet', 2], ['great', 3], ['openBascinet', 4], ['nasal', 3]], body: [['mail', 4], ['plate', 3], ['coatOfPlates', 3]], over: [['surcoat', 8], ['none', 2]],
    hands: [['gauntlet', 4], ['mitten', 3]], legs: [['mail', 4], ['plate', 4]], shield: [['heater', 6], ['none', 3]], held: [['lance', 7], ['sword', 3]], cloak: 0.25, sidearm: 0.9, rough: -0.05, posture: 0.5,
  },
  sapper: {
    helmet: [['leatherHood', 5], ['skullcap', 3], ['kettle', 3]], body: [['gambeson', 6], ['tunic', 3]], over: [['apron', 6], ['none', 3]],
    hands: LEATHER, legs: [['wrapped', 6], ['hose', 3]], held: [['pick', 6], ['mallet', 3], ['torch', 2]], pack: [['rope', 4], ['none', 3], ['potSack', 3]], sidearm: 0.5, rough: 0.3, posture: -0.2,
  },
  firePot: {
    helmet: [['leatherHood', 4], ['kettle', 3], ['coif', 3]], body: [['gambeson', 6], ['mail', 2]], over: [['apron', 5], ['none', 4]],
    hands: [['leather', 5], ['mitten', 2]], legs: PLAIN_LEGS, held: [['firePot', 1]], pack: [['potSack', 1]], sidearm: 0.7, rough: 0.2,
  },
  dog: { helmet: [['none', 1]], body: [['tunic', 1]], over: [['none', 1]], hands: BARE, legs: [['hose', 1]], held: [['none', 1]] },
  drummer: {
    helmet: [['cap', 5], ['none', 3], ['hood', 2]], body: [['gambeson', 6], ['tunic', 4]], over: [['tabard', 7], ['none', 2]],
    hands: [['bare', 5], ['leather', 3]], legs: [['hose', 6], ['wrapped', 3]], held: [['drumsticks', 1]], pack: [['drum', 1]], sidearm: 0.4,
  },
  priest: {
    helmet: [['none', 6], ['hood', 3]], body: [['robe', 1]], over: [['scapular', 7], ['none', 2]],
    hands: BARE, legs: [['hose', 1]], held: [['staff', 1]], cloak: 0.4, rough: -0.1, posture: 0.4,
  },
  bearer: {
    helmet: [['nasal', 4], ['openBascinet', 3], ['coif', 3]], body: [['mail', 6], ['coatOfPlates', 3]], over: [['surcoat', 7], ['tabard', 2]],
    hands: [['leather', 4], ['mitten', 3]], legs: [['mail', 4], ['wrapped', 3]], held: [['banner', 1]], cloak: 0.2, sidearm: 1, posture: 0.6,
  },
  sergeant: {
    helmet: [['openBascinet', 4], ['nasal', 3], ['sallet', 2], ['kettle', 3]], body: [['mail', 5], ['coatOfPlates', 5]], over: [['surcoat', 7], ['tabard', 2]],
    hands: [['mitten', 3], ['gauntlet', 4]], legs: [['mail', 5], ['plate', 3]], shield: [['heater', 5], ['none', 4]], held: [['sword', 5], ['mace', 3], ['axe', 3]], cloak: 0.7, sidearm: 0.8, rough: -0.05, posture: 0.8,
  },
  engineer: {
    helmet: [['cap', 5], ['none', 4], ['leatherHood', 3], ['skullcap', 2]], body: [['tunic', 5], ['gambeson', 5]], over: [['apron', 7], ['none', 3]],
    hands: [['leather', 6], ['bare', 3]], legs: PLAIN_LEGS, held: [['mallet', 5], ['none', 5]], pack: [['none', 4], ['rope', 4]], sidearm: 0.5, rough: 0.15,
  },
  boss: { helmet: [['none', 1]], body: [['plate', 1]], over: [['surcoat', 1]], hands: [['gauntlet', 1]], legs: [['plate', 1]], held: [['sword', 1]] },
  pavise: {
    helmet: [['kettle', 5], ['sallet', 4]], body: [['gambeson', 3], ['coatOfPlates', 5]], over: [['none', 4], ['tabard', 4]], hands: LEATHER, legs: PLAIN_LEGS,
    shield: [['pavise', 1]], held: [['crossbow', 1]], pack: [['quiver', 1]], sidearm: 0.8, size: [0.01, 0.05], posture: -0.2, fixed: true,
  },
  hookman: {
    helmet: [['none', 4], ['sallet', 3], ['bandage', 3]], body: [['gambeson', 6], ['mail', 3]], over: [['none', 1]], hands: LEATHER, legs: [['wrapped', 1]],
    held: [['hook', 1]], pack: [['rope', 1]], sidearm: 0.8, rough: 0.1, size: [0.04, -0.05], fixed: true,
  },
  netter: {
    helmet: [['pilgrimHat', 5], ['none', 4]], body: [['tunic', 7], ['gambeson', 3]], over: [['none', 1]], hands: BARE, legs: [['wrapped', 1]],
    held: [['net', 1]], pack: [['netBag', 1]], sidearm: 1, rough: 0.15, size: [-0.01, -0.03], fixed: true,
  },
  falconer: {
    helmet: [['none', 4], ['cap', 6]], body: [['tunic', 5], ['gambeson', 5]], over: [['tabard', 1]], hands: LEATHER, legs: [['hose', 1]],
    held: [['falcon', 1]], cloak: 1, sidearm: 1, rough: -0.1, size: [0.02, -0.06], posture: 0.7, fixed: true,
  },
  siphoneer: {
    helmet: [['leatherHood', 1]], body: [['gambeson', 1]], over: [['apron', 1]], hands: LEATHER, legs: [['wrapped', 1]],
    held: [['siphon', 1]], pack: [['tank', 1]], rough: 0.2, size: [-0.01, 0.07], posture: -0.5, fixed: true,
  },
  climber: {
    helmet: [['none', 6], ['cap', 3]], body: [['tunic', 1]], over: [['none', 1]], hands: BARE, legs: [['wrapped', 1]], held: [['grapple', 1]],
    pack: [['ladder', 5], ['rope', 5]], sidearm: 1, size: [-0.03, -0.09], fixed: true,
  },
  hornblower: {
    helmet: [['none', 5], ['cap', 4]], body: [['gambeson', 1]], over: [['tabard', 1]], hands: BARE, legs: [['hose', 1]], held: [['horn', 1]],
    pack: [['backBanner', 1]], sidearm: 0.8, posture: 0.5, fixed: true,
  },
  censer: {
    helmet: [['hood', 6], ['none', 4]], body: [['robe', 1]], over: [['scapular', 1]], hands: BARE, legs: [['hose', 1]], held: [['censer', 1]], size: [0.01, -0.02], posture: 0.2, fixed: true,
  },
  duelist: {
    helmet: [['none', 1]], body: [['coatOfPlates', 5], ['gambeson', 4]], over: [['none', 1]], hands: [['gauntlet', 1]], legs: [['hose', 1]],
    shield: [['buckler', 1]], held: [['longsword', 1]], sidearm: 1, rough: -0.2, size: [0.03, -0.05], posture: 1, fixed: true,
  },
  lantern: {
    helmet: [['hood', 1]], body: [['mail', 5], ['robe', 5]], over: [['scapular', 1]], hands: LEATHER, legs: [['wrapped', 1]],
    held: [['mirrorLamp', 6], ['dagger', 4]], pack: [['none', 5], ['lanternPole', 5]], sidearm: 1, rough: -0.1, posture: 0.1, fixed: true,
  },
  porter: {
    helmet: [['none', 6], ['bandage', 3]], body: [['tunic', 6], ['gambeson', 3]], over: [['none', 1]], hands: BARE, legs: [['wrapped', 1]],
    shield: [['carDoor', 6], ['manhole', 4]], held: [['none', 1]], rough: 0.2, size: [0.13, 0.24], posture: -0.3, fixed: true,
  },
  surgeon: {
    helmet: [['none', 4], ['cap', 6]], body: [['tunic', 1]], over: [['apron', 1]], hands: BARE, legs: [['hose', 1]], held: [['surgeonSaw', 1]],
    pack: [['surgeonBag', 1]], size: [-0.01, 0], posture: -0.3, fixed: true,
  },
  looter: {
    helmet: [['none', 4], ['cap', 3], ['kettle', 2]], body: [['tunic', 5], ['gambeson', 4]], over: [['hoodie', 6], ['none', 3]], hands: [['bare', 6], ['leather', 3]], legs: PLAIN_LEGS,
    held: [['cleaver', 5], ['dagger', 5]], pack: [['lootSack', 1]], sidearm: 0.6, rough: 0.2, size: [-0.02, -0.05], posture: -0.6, fixed: true,
  },
};

/** How a contingent changes the ordinary units. An entry replaces the unit's own choice with the given chance. */
interface Habit { chance: number; helmet: Weighted<Helmet>; over?: Weighted<Over>; body?: Weighted<BodyArmor>; /** For men whose unit leaves the back free. */ pack?: Weighted<Pack>; crest: number; cloak: number; barefoot: number; lamp: number; rough: number }
const HABITS: Record<Contingent, Habit> = {
  // Read from the skyline: straw brims and bedrolls, red coats under kettle brims, tall crests and cloaks, ladders and aprons, hoods and lamps.
  pilgrims: { chance: 0.85, helmet: [['pilgrimHat', 6], ['none', 1], ['hood', 5], ['cap', 3], ['bandage', 1]], over: [['none', 4], ['mattress', 1]], body: [['tunic', 7], ['gambeson', 2]], pack: [['bedroll', 5], ['none', 5]], crest: 0, cloak: 0.12, barefoot: 0.8, lamp: 0, rough: 0.15 },
  redBoar: { chance: 0.75, helmet: [['kettle', 8], ['sallet', 3], ['cap', 1]], over: [['tabard', 7], ['none', 2]], body: [['coatOfPlates', 5], ['gambeson', 4]], crest: 0.25, cloak: 0, barefoot: 0, lamp: 0, rough: 0.05 },
  orsola: { chance: 0.75, helmet: [['openBascinet', 6], ['nasal', 3]], over: [['surcoat', 1]], crest: 1, cloak: 0.8, barefoot: 0, lamp: 0, rough: -0.1 },
  guild: { chance: 0.85, helmet: [['leatherHood', 7], ['cap', 2], ['skullcap', 2]], over: [['apron', 1]], pack: [['ladder', 3], ['rope', 3], ['potSack', 2], ['none', 3]], crest: 0, cloak: 0, barefoot: 0, lamp: 0.15, rough: 0.12 },
  lantern: { chance: 0.95, helmet: [['hood', 1]], over: [['scapular', 1]], body: [['mail', 5], ['robe', 4]], pack: [['lanternPole', 4], ['none', 5]], crest: 0, cloak: 0.25, barefoot: 0, lamp: 0.7, rough: -0.1 },
  household: { chance: 0.7, helmet: [['openBascinet', 5], ['bascinet', 2], ['great', 1]], over: [['surcoat', 1]], crest: 0.6, cloak: 0.5, barefoot: 0, lamp: 0, rough: -0.2 },
};
const CREST_FOR: Record<Contingent, Weighted<Crest>> = {
  pilgrims: [['none', 1]], redBoar: [['horns', 1], ['feather', 3]], orsola: [['plume', 4], ['horsehair', 6]], guild: [['none', 1]], lantern: [['none', 1]], household: [['plume', 1], ['fan', 5]],
};
/** Who can afford a breastplate over his mail: the share among men-at-arms. Combat goes by unit, so this is looks only. */
const HARNESS: Record<Contingent, number> = { pilgrims: 0.05, redBoar: 0.42, orsola: 0.45, guild: 0.14, lantern: 0.14, household: 0.6 };
const HARNESS_UNIT: Partial<Record<UnitId, number>> = { manAtArms: 1, bearer: 1, sergeant: 1.35, spearman: 0.3, pavise: 0.5 };
const METAL_HATS = new Set<Helmet>(['kettle', 'sallet', 'nasal', 'openBascinet', 'bascinet', 'great', 'skullcap']);

type BossKit = Partial<Look> & { house: House; contingent: Contingent };
const arms = (field: number, second: number, charge: number, division: Division, name: Charge): House => ({ field, second, charge, division, device: name });
/** Skin and hair of the ten commanders, matched to their heads. */
const BOSS_COLOURS: Record<Boss, readonly [skin: number, hair: number]> = {
  quartermaster: [0xcf9d7c, 0x7d6a58], champion: [0xd2a183, 0x8f6b41], herald: [0xcf9d7c, 0x2a1c13], archivist: [0xd9ab8e, 0xa8a297], king: [0xcf9d7c, 0x8b8378],
  pilgrimCaptain: [0xc08a66, 0x9a958c], boarCaptain: [0xc99473, 0x7a3b1e], orsolaCaptain: [0xd9ab8e, 0x6b4a2c], guildCaptain: [0x6a4631, 0x3a3431], lanternCaptain: [0xb67f5b, 0x15110e],
};
const BOSS_KITS: Record<Boss, BossKit> = {
  quartermaster: { contingent: 'household', helmet: 'cap', body: 'coatOfPlates', over: 'apron', arms: 'mail', hands: 'leather', legs: 'wrapped', feet: 'boots', held: 'cleaver', height: 1.06, girth: 1.3, age: 0.65, hairstyle: 'receding', beard: 'full', pouches: 3, posture: 0.3, house: arms(RUSSET, WHITE, GOLD, 'chief', 'lantern') },
  champion: { contingent: 'orsola', helmet: 'great', body: 'plate', over: 'none', cloth: 0x2a6e62, arms: 'plate', hands: 'gauntlet', legs: 'plate', feet: 'sabatons', shield: 'heater', held: 'lance', height: 1.09, girth: 1.1, age: 0.3, hairstyle: 'cropped', beard: 'stubble', scar: 2, posture: 1, sidearm: 'sword', house: arms(WHITE, BLACK, RED, 'quarterly', 'stagHead') },
  herald: { contingent: 'household', helmet: 'cap', body: 'gambeson', over: 'tabard', cloth: 0x24386b, arms: 'padded', hands: 'leather', legs: 'hose', feet: 'boots', held: 'staff', cloak: true, height: 1.02, girth: 0.9, age: 0.4, hairstyle: 'long', beard: 'moustache', posture: 1, house: arms(GOLD, RED, RED, 'quarterly', 'sunOverWater') },
  archivist: { contingent: 'lantern', helmet: 'cap', body: 'robe', over: 'scapular', arms: 'cloth', hands: 'bare', legs: 'hose', feet: 'shoes', held: 'staff', height: 1.05, girth: 0.86, age: 0.95, hairstyle: 'bald', beard: 'long', posture: -0.6, house: arms(BLACK, BLACK, WHITE, 'plain', 'wingedKey') },
  // He has laid the harness down. What he wears stops nothing.
  king: { contingent: 'household', helmet: 'crown', body: 'robe', over: 'none', cloth: 0x6b2a24, arms: 'cloth', hands: 'bare', legs: 'hose', feet: 'shoes', held: 'greatsword', cloak: true, height: 1.04, girth: 1.03, age: 0.7, hairstyle: 'receding', beard: 'short', posture: 0.3, sidearm: 'knife', house: arms(WHITE, GOLD, GOLD, 'bordure', 'antlerCrown') },
  pilgrimCaptain: { contingent: 'pilgrims', helmet: 'none', body: 'robe', over: 'scapular', arms: 'cloth', hands: 'bare', legs: 'hose', feet: 'barefoot', held: 'staff', height: 0.97, girth: 0.92, age: 0.8, hairstyle: 'long', beard: 'none', posture: 0.4, house: arms(UNDYED, MADDER, RUSSET, 'chief', 'threeDrops') },
  boarCaptain: { contingent: 'redBoar', helmet: 'sallet', body: 'coatOfPlates', over: 'none', arms: 'plate', hands: 'gauntlet', legs: 'wrapped', feet: 'boots', held: 'axe', shield: 'none', height: 1.05, girth: 1.14, age: 0.45, hairstyle: 'bald', beard: 'moustache', scar: 1, posture: 0.4, sidearm: 'sword', house: arms(RED, BLACK, OCHRE, 'pale', 'boar') },
  orsolaCaptain: { contingent: 'orsola', helmet: 'openBascinet', body: 'plate', over: 'surcoat', arms: 'plate', hands: 'gauntlet', legs: 'plate', feet: 'sabatons', held: 'sword', shield: 'heater', cloak: true, height: 1, girth: 0.95, age: 0.4, hairstyle: 'cropped', beard: 'none', posture: 1, sidearm: 'knife', house: arms(BLUE, WHITE, WHITE, 'chevron', 'heron') },
  guildCaptain: { contingent: 'guild', helmet: 'leatherHood', body: 'gambeson', over: 'apron', arms: 'mail', hands: 'leather', legs: 'wrapped', feet: 'boots', held: 'mallet', height: 0.96, girth: 1.15, age: 0.6, hairstyle: 'cropped', beard: 'long', posture: 0.1, pouches: 3, scar: 3, house: arms(OCHRE, OLIVE, BLACK, 'fess', 'tower') },
  lanternCaptain: { contingent: 'lantern', helmet: 'hood', body: 'mail', over: 'scapular', arms: 'mail', hands: 'leather', legs: 'mail', feet: 'boots', held: 'longsword', cloak: true, height: 1.07, girth: 0.97, age: 0.5, hairstyle: 'bald', beard: 'short', posture: 0.9, beltLamp: true, house: arms(INDIGO, INDIGO, GOLD, 'plain', 'lantern') },
};

/** Small integer hash. `n` picks an independent stream for the same soldier. */
function roll(key: number, n: number): number {
  let h = Math.imul(key ^ Math.imul(n + 1, 0x9e3779b1), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 16), 0x27d4eb2f);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

function pick<T>(options: Weighted<T>, r: number): T {
  let total = 0;
  for (const [, weight] of options) total += weight;
  let left = r * total;
  for (const [value, weight] of options) { left -= weight; if (left < 0) return value; }
  return options[options.length - 1][0];
}
const from = <T>(list: readonly T[], r: number): T => list[Math.min(list.length - 1, Math.floor(r * list.length))];
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

const HEAD_ODDS: Weighted<number> = [[0, 4], [1, 4], [2, 4], [3, 4], [4, 3], [5, 3], [6, 3], [7, 3], [8, 2], [9, 2], [10, 1.5], [11, 2.5], [12, 2.5], [13, 1.2], [14, 1.4], [15, 0.9]];
const ARMS_FOR: Record<BodyArmor, ArmArmor> = { tunic: 'cloth', robe: 'cloth', gambeson: 'padded', mail: 'mail', coatOfPlates: 'mail', plate: 'plate' };
const COVERED = new Set<Helmet>(['great', 'bascinet']);
/** Units that carry a contingent's look rather than their own. */
const RANK_AND_FILE = new Set<UnitId>(['levy', 'manAtArms', 'spearman', 'crossbowman', 'longbowman', 'sapper', 'firePot', 'drummer', 'bearer', 'sergeant', 'engineer', 'knight', 'cavalry']);

function blend(a: number, b: number, t: number): number {
  const mix = (shift: number) => Math.round(((a >> shift) & 255) * (1 - t) + ((b >> shift) & 255) * t) << shift;
  return mix(16) | mix(8) | mix(0);
}

/** One of his contingent's cloths: `r` decides between dark, dyed and pale, `r2` which bolt it was cut from. */
function clothOf(contingent: Contingent, r: number, r2: number): number {
  const [dark, dyed] = DYED[contingent], c = CLOTHS[contingent];
  return from(r < dark ? c.dark : r < dark + dyed ? c.dyed : c.pale, r2);
}

/**
 * The livery as this man wears it. Fresh for some, washed out for most, but it stays the livery: the coat is what tells a contingent
 * apart from far away. The device is always light on dark or dark on light.
 */
function worn(house: House & { contingent: Contingent }, bright: boolean, r: number, r2: number): House {
  const [field, second, charge] = BRIGHT[house.contingent];
  if (bright) return { ...house, field, second: house.second === house.field ? field : second, charge };
  // Whoever has no new coat wears the old one: the same colours, or the pale one his contingent marches in.
  const c = CLOTHS[house.contingent], pale = r > (house.contingent === 'orsola' || house.contingent === 'household' ? 0.55 : 0.75) && house.contingent !== 'lantern',
    coat = pale ? from(c.pale, r2) : from(r < 0.22 ? c.dark : c.dyed, r2);
  return { ...house, field: coat, second: house.second === house.field ? coat : pale ? from(c.dyed, r2) : from(c.pale, r2), charge: pale ? blend(field, 0x1d1714, 0.25) : blend(charge, 0x8a7a5c, 0.2) };
}

export function lookOf(unit: UnitId | number, seed: number): Look {
  const name = typeof unit === 'number' ? UNITS[unit] : unit;
  const kit = KITS[name];
  const stage = (seed >> 14) & 3;
  const houseIndex = (seed >> 10) & 15;
  const house = HOUSES[houseIndex];
  const habit = HABITS[house.contingent];
  const key = (seed & 0xffff) | ((UNITS.indexOf(name) + 1) << 16);
  const r = (n: number) => roll(key, n);
  const rank = RANK_AND_FILE.has(name);
  const armored = name === 'knight' || name === 'cavalry';
  const footman = rank && !armored;
  const rough = (kit.rough ?? 0) + habit.rough;

  let body = pick(kit.body, r(1));
  let helmet = pick(kit.helmet, r(2));
  let over = pick(kit.over, r(3));
  if (footman) {
    if (habit.body && r(40) < habit.chance) body = pick(habit.body, r(41));
    if (r(42) < habit.chance) helmet = pick(habit.helmet, r(43));
    if (habit.over && r(44) < habit.chance) over = pick(habit.over, r(45));
  } else if (armored && r(42) < habit.chance * 0.5 && house.contingent !== 'pilgrims' && house.contingent !== 'guild') helmet = pick(habit.helmet, r(43));
  // Steel is what the eye should find first. These rolls are their own, so nothing else about the man changes.
  let harness: ArmArmor | null = null;
  if (name === 'knight') {
    if (body === 'coatOfPlates' && r(63) < 0.65) body = 'plate';
    if (r(66) < 0.4) over = 'none';
  } else if (name === 'cavalry') {
    if (r(63) < 0.4) { body = 'plate'; harness = 'plate'; }
  } else if (r(63) < HARNESS[house.contingent] * (HARNESS_UNIT[name] ?? 0)) {
    body = 'plate';
    harness = r(64) < 0.6 ? 'plate' : 'mail';
    if (r(66) < 0.62 || (over !== 'surcoat' && over !== 'tabard' && over !== 'scapular')) over = 'none';
    if (!METAL_HATS.has(helmet) && house.contingent !== 'lantern') helmet = pick([['sallet', 4], ['kettle', 3], ['openBascinet', 4], ['bascinet', 1]] as const, r(67));
  }
  let shield = kit.shield ? pick(kit.shield, r(5)) : 'none';
  let held = pick(kit.held, r(6));
  const legs = harness === 'plate' && r(65) < 0.6 ? 'plate' : pick(kit.legs, r(7));

  // Texas kit creeps in as the days pass.
  if (footman) {
    if (shield !== 'none' && r(20) < [0, 0.12, 0.28, 0.42][stage]) shield = from(['signOctagon', 'signDiamond', 'signRect'] as const, r(21));
    if ((held === 'axe' || held === 'halberd') && r(22) < [0, 0.06, 0.16, 0.26][stage]) held = 'signAxe';
    if (over === 'mattress' && stage === 0) over = 'none';
    if ((over === 'none' || over === 'tabard') && body !== 'coatOfPlates' && body !== 'plate' && r(23) < [0, 0.1, 0.25, 0.38][stage]) over = 'hoodie';
  } else if (over === 'hoodie' && stage === 0) over = 'none';
  if (name === 'looter' && stage >= 2 && r(46) < 0.4) held = 'gun';
  if (over === 'hoodie' && helmet === 'hood') helmet = 'cap';
  if (isTwoHanded(held) || held === 'firePot') { if (shield !== 'pavise') shield = 'none'; }
  const pads = footman && (body === 'mail' || body === 'gambeson') && r(24) < [0, 0.05, 0.14, 0.22][stage];

  // The host came from many lands, but most of it marched from one side of the sea.
  const head = pick(HEAD_ODDS, r(18));
  const [headAge, light, dark, bearded] = HEAD_KIND[head];
  const age = clamp01(headAge + (r(47) - 0.5) * 0.12);
  const skinTone = light + (dark - light) * r(26);
  const grey = clamp01((age - 0.45) * 1.7) * (0.6 + r(48) * 0.4);
  const crested = METAL_HATS.has(helmet) && helmet !== 'skullcap' && (armored || name === 'sergeant' || name === 'manAtArms') && r(49) < habit.crest * (armored || name === 'sergeant' ? 1 : 0.35);
  const [tall, wide] = kit.size ?? [0, 0];
  let pack = kit.pack ? pick(kit.pack, r(50)) : 'none';
  if (footman && pack === 'none' && habit.pack && held !== 'banner' && r(61) < habit.chance) pack = pick(habit.pack, r(62));
  const bright = r(70) < (BRIGHT_UNIT[name] ?? 0.24),
    cloth = over === 'hoodie' ? from(HOODIES, r(28)) : clothOf(house.contingent, r(28), r(75));
  const look: Look = {
    unit: name, boss: null, contingent: house.contingent, stage, houseIndex, house: worn(house, bright, r(71), r(74)), bright, scarf: false,
    helmet, crest: crested ? pick(CREST_FOR[house.contingent], r(51)) : 'none', body, over, pads,
    arms: harness ?? (kit.arms ? pick(kit.arms, r(4)) : ARMS_FOR[body]), legs, shield, held,
    aventail: (METAL_HATS.has(helmet) && helmet !== 'skullcap') && (body === 'mail' || body === 'coatOfPlates' || body === 'plate'),
    faceVisible: true,
    cloak: r(8) < Math.max(kit.cloak ?? 0, rank && over !== 'hoodie' && (pack === 'none') ? habit.cloak * (armored || name === 'sergeant' ? 1 : 0.4) : 0),
    hands: harness === 'plate' ? 'gauntlet' : pick(kit.hands, r(9)),
    feet: legs === 'plate' ? 'sabatons' : (rank || name === 'penitent') && r(52) < habit.barefoot ? 'barefoot' : name === 'penitent' && r(10) < 0.7 ? 'barefoot' : r(10) < (name === 'levy' ? 0.35 : 0.8) ? 'boots' : 'shoes',
    sidearm: r(11) < (kit.sidearm ?? 0) ? (held !== 'sword' && held !== 'longsword' && r(12) < 0.45 ? 'sword' : 'knife') : 'none',
    pack, pouches: name === 'surgeon' ? 1 : Math.floor(r(13) * 3), beltLamp: r(53) < habit.lamp,
    limp: r(54) < 0.08 + clamp01(rough) * 0.12 ? 0.3 + r(55) * 0.7 : 0,
    posture: Math.max(-1, Math.min(1, (kit.posture ?? 0) + (r(56) - 0.5) * 0.7 - age * 0.35)),
    height: 1 + (r(14) + r(15) - 1) * 0.075 + tall + (name === 'knight' ? 0.015 : 0),
    girth: 1 + (r(16) + r(17) - 1) * 0.13 + wide + (house.contingent === 'pilgrims' && !kit.fixed ? -0.04 : 0),
    head, age,
    hairstyle: r(57) < clamp01(age - 0.35) * 0.45 ? pick([['bald', 2], ['receding', 6]] as const, r(58)) : house.contingent === 'lantern' || name === 'priest' || name === 'censer' ? pick([['tonsure', 7], ['cropped', 3]] as const, r(58)) : pick([['cropped', 3], ['short', 5], ['long', 3]] as const, r(58)),
    beard: !bearded ? 'none' : pick([['none', 2], ['stubble', 3], ['moustache', 1], ['short', 3], ['full', 3], ['long', house.contingent === 'pilgrims' ? 2 : 0.6]] as const, r(19)),
    scar: r(59) < 0.22 ? 1 + Math.floor(r(60) * 4) : 0,
    skin: blend(SKINS[Math.floor(skinTone)], SKINS[Math.min(SKINS.length - 1, Math.floor(skinTone) + 1)], skinTone % 1),
    hair: blend(from(HAIRS, skinTone > 1.8 ? r(27) * 0.34 : r(27)), 0x9a958c, grey),
    cloth,
    under: r(72) < 0.4 ? from(PLAIN_WOOL, r(73)) : from(WOOLS[house.contingent], r(29)),
    // A surgeon works in canvas, not hide, and it shows.
    leather: name === 'surgeon' ? 0xb3a68c : from(LEATHERS, r(30)),
    dirt: clamp01(0.25 + r(31) * 0.4 + rough + stage * 0.07),
    wear: clamp01(0.2 + r(32) * 0.5 + rough * 0.7 + stage * 0.08),
    rust: clamp01(r(33) * r(34) * 0.8 + rough * 0.4 + stage * 0.05),
    tear: clamp01(r(35) * r(36) + rough * 0.5 + stage * 0.06),
    mount: name === 'cavalry' ? { coat: from(HORSES, r(37)), barding: pick([['cloth', 5], ['none', 3], ['mail', 2], ['plate', 2]] as const, r(38)) } : null,
    dog: name === 'dog' ? { coat: from(DOGS, r(37)), collar: pick([['spiked', 5], ['coat', 3], ['none', 2]] as const, r(38)) } : null,
  };

  // The cape of a hood and a cloak want the same place on the shoulders.
  if (helmet === 'hood' || helmet === 'leatherHood') look.cloak = false;

  // His colour has to be somewhere. A coat, a cloak or a painted shield will do, otherwise he ties it round his neck.
  look.scarf = bright && rank && over !== 'surcoat' && over !== 'tabard' && over !== 'scapular' && over !== 'hoodie' && !look.cloak && body !== 'coatOfPlates' && helmet !== 'hood';

  if (name === 'boss') {
    const index = (seed & 1023) % BOSSES.length;
    const boss = BOSSES[index];
    Object.assign(look, {
      bright: false, scarf: false, crest: 'none', shield: 'none', pads: false, cloak: false, sidearm: 'none', pack: 'none', pouches: 0, beltLamp: false, limp: 0, scar: 0, dirt: 0.25, wear: 0.3, rust: 0.05, tear: 0.05,
    }, BOSS_KITS[boss], { boss, head: HEADS + index });
    const [skin, hair] = BOSS_COLOURS[boss];
    look.skin = skin;
    look.hair = hair;
    look.under = WOOLS[look.contingent][index % WOOLS[look.contingent].length];
    look.leather = LEATHERS[(index * 3) % LEATHERS.length];
    if (look.pack === 'none') look.pack = boss;
    // The Champion and the captain of Saint Orsola ride. Ten added to the index is the same person after losing the horse.
    const rides = boss === 'champion' || boss === 'orsolaCaptain', onFoot = (seed & 1023) >= BOSSES.length;
    if (rides && !onFoot) look.mount = { coat: boss === 'champion' ? 0x1c1613 : 0x8a8379, barding: boss === 'champion' ? 'plate' : 'cloth' };
    if (boss === 'champion' && onFoot) Object.assign(look, { helmet: 'cap', held: 'greatsword', shield: 'none', pack: 'championFoot', dirt: 0.75, wear: 0.6, tear: 0.5 });
    look.aventail = look.helmet === 'great' || look.helmet === 'openBascinet' || look.helmet === 'sallet';
  }
  look.faceVisible = !COVERED.has(look.helmet);
  return look;
}

/** What a hit on this part meets first. The shield is separate because it depends on where the soldier is facing. */
export function protection(look: Look, part: 'head' | 'torso' | 'arm' | 'leg'): Protection {
  if (part === 'head') {
    if (METAL_HATS.has(look.helmet)) return 'plate';
    if (look.helmet === 'coif') return 'mail';
    return look.helmet === 'none' || look.helmet === 'crown' ? 'none' : 'cloth';
  }
  if (part === 'torso') return look.body === 'plate' || look.body === 'coatOfPlates' ? 'plate' : look.body === 'mail' ? 'mail' : look.body === 'gambeson' || look.pads || look.over === 'mattress' ? 'cloth' : 'none';
  if (part === 'arm') return look.arms === 'plate' ? 'plate' : look.arms === 'mail' ? 'mail' : look.arms === 'padded' ? 'cloth' : 'none';
  return look.legs === 'plate' ? 'plate' : look.legs === 'mail' ? 'mail' : look.legs === 'wrapped' ? 'cloth' : 'none';
}
