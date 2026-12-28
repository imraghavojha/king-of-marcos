import { CHARGES, DIVISIONS, HEADS, isTwoHanded, type Look } from '../../../shared/look.ts';
import { riding } from './riding.ts';
import type { MotionData, Part } from './data.ts';

/** How a soldier holds himself, which decides his arm poses and attacks. */
export type Stance =
  | 'shield'
  | 'onehand'
  | 'pole'
  | 'spear'
  | 'aim'
  | 'bow'
  | 'great'
  | 'standard'
  | 'staff'
  | 'falcon'
  | 'drum'
  | 'lamp'
  | 'porter'
  | 'net'
  | 'censer'
  | 'free'
  | 'horn';

export const MAX_PARTS = 32;
/** Words per soldier in the dress buffer: parts first, then colours and numbers. */
export const DRESS_WORDS = 64;
export const PartFlag = {
  cards: 1 << 16,
  skull: 1 << 17,
  jaw: 1 << 18,
  held: 1 << 19,
  shield: 1 << 20,
  helmet: 1 << 21,
  morph: 1 << 22,
  worn: 1 << 23,
  drape: 1 << 24,
  /** Hidden below the belt by a skirted outer layer: drawn slimmer there, so a stride does not push plate through cloth. */
  under: 1 << 25,
  /** With `under`: a cloak hangs over it, so only the back gives way, and up to the ribs. */
  cloaked: 1 << 26,
  /** Livery on this part is drawn in his second wool. */
  homespun: 1 << 27,
  /** Loose front and back panels of the Brothers' calf-length scapular. */
  scapular: 1 << 28,
  hidden: 0x80000000,
} as const;

export interface Outfit {
  look: Look;
  stance: Stance;
  parts: Part[];
  flags: number[];
  dress: Uint32Array;
  /** Triangles per level of detail: solid, then hair cards. */
  solid: number[];
  cards: number[];
  helmet: number;
  shieldAt: number;
  heldAt: number;
}

const HELD_PART: Partial<Record<Look['held'], string>> = {};
const STANCE: Partial<Record<Look['held'], Stance>> = {
  halberd: 'pole',
  poleaxe: 'pole',
  signAxe: 'pole',
  pick: 'pole',
  mallet: 'pole',
  scythe: 'pole',
  flail: 'pole',
  pitchfork: 'pole',
  hook: 'pole',
  crossbow: 'aim',
  gun: 'aim',
  siphon: 'aim',
  longbow: 'bow',
  greatsword: 'great',
  banner: 'standard',
  staff: 'staff',
  falcon: 'falcon',
  drumsticks: 'drum',
  mirrorLamp: 'lamp',
  torch: 'lamp',
  net: 'net',
  censer: 'censer',
  horn: 'horn',
  grapple: 'free',
  lance: 'spear',
};

const linear = (c: number): number => {
  const f = (v: number) => {
    const s = v / 255;
    return Math.round((s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4) * 1023);
  };
  return (f((c >> 16) & 255) | (f((c >> 8) & 255) << 10) | (f(c & 255) << 20)) >>> 0;
};
const byte = (v: number): number => Math.max(0, Math.min(255, Math.round(v * 255)));

/** Which of the eight skin textures suits a head, and the average colour of that texture's face (sRGB). */
const SKIN_MEAN = [
  [0.871, 0.646, 0.521],
  [0.795, 0.608, 0.505],
  [0.818, 0.617, 0.499],
  [0.882, 0.647, 0.49],
  [0.745, 0.459, 0.316],
  [0.342, 0.217, 0.147],
  [0.406, 0.202, 0.111],
  [0.834, 0.65, 0.54],
];

/**
 * Pieces made for one commander. The look keeps saying what a thing is (plate, a cap, a robe), because the simulation, the sound and
 * the small renderer ask for that. Only here it becomes his own. A piece the pack does not have falls back to the ordinary one.
 */
type Own = Partial<Record<'helmet' | 'body' | 'arms' | 'over' | 'cloak' | 'feet', string>>;
const OWN: Partial<Record<NonNullable<Look['boss']>, Own>> = {
  champion: { helmet: 'champion', body: 'plateChampion', arms: 'plateChampion' },
  king: { body: 'king', arms: 'king', cloak: 'king' },
  herald: { helmet: 'herald', over: 'tabardHerald', cloak: 'herald' },
  archivist: { helmet: 'archivist', body: 'archivist', arms: 'archivist', over: 'scapularArchivist', feet: 'felt' },
};
/** The Champion once he has lost horse, helm and one shoulder. */
const BEATEN: Own = { helmet: 'championCap', body: 'plateChampion', arms: 'plateChampionBare' };

export function dressUp(data: MotionData, look: Look): Outfit {
  const parts: Part[] = [],
    flags: number[] = [];
  let helmetAt = -1,
    shieldAt = -1,
    heldAt = -1;
  const put = (name: string, flag = 0): number => {
    const part = data.part.get(name);
    if (!part || parts.length >= MAX_PARTS) return -1;
    parts.push(part);
    flags.push(flag | (part.morphBase >= 0 ? PartFlag.morph : 0));
    return parts.length - 1;
  };
  const own: Own = look.pack === 'championFoot' ? BEATEN : ((look.boss && OWN[look.boss]) ?? {}),
    piece = (kind: keyof Own, usual: string): string => {
      const his = own[kind] && `${kind}_${own[kind]}`;
      return his && data.part.has(his) ? his : usual;
    };
  const closed = look.helmet === 'great' || look.helmet === 'bascinet',
    wrapped =
      look.helmet === 'hood' || look.helmet === 'coif' || look.helmet === 'leatherHood' || (look.aventail && look.helmet !== 'crown');
  const bare = look.helmet === 'none' || look.helmet === 'crown' || look.helmet === 'bandage';
  put(`head_${String(look.head).padStart(2, '0')}`);
  if (!wrapped && !closed && look.hairstyle !== 'bald' && bare) put(`hair_${look.hairstyle}`, PartFlag.cards | PartFlag.skull);
  if (!closed && look.beard !== 'none' && look.beard !== 'stubble')
    put(`beard_${wrapped && look.beard !== 'moustache' ? 'short' : look.beard}`, PartFlag.cards | PartFlag.jaw);
  if (look.helmet !== 'none') helmetAt = put(piece('helmet', `helmet_${look.helmet}`), PartFlag.helmet | (look.helmet === 'cap' && !look.boss ? PartFlag.homespun : 0));
  if (look.aventail) put('helmet_coif');
  if (look.crest !== 'none') put(`crest_${look.crest}`, PartFlag.helmet);
  const body = look.body;
  if (look.over === 'hoodie') put('arms_hoodie');
  else put(piece('arms', `arms_${look.arms}`));
  const skirted = look.over === 'surcoat' || look.over === 'tabard' || look.over === 'scapular' || look.over === 'apron';
  put(piece('body', `body_${body}`), PartFlag.drape | (look.over === 'surcoat' || look.over === 'scapular' ? PartFlag.under : look.cloak ? PartFlag.under | PartFlag.cloaked : 0));
  put(`hands_${look.hands}`);
  put(`legs_${look.legs}`, skirted || body === 'robe' ? PartFlag.under : 0);
  put(piece('feet', `feet_${look.feet}`));
  if (look.over !== 'none') put(piece('over', `over_${look.over}`), PartFlag.drape | (look.over === 'scapular' ? PartFlag.scapular : 0) | (look.cloak ? PartFlag.under | PartFlag.cloaked : 0));
  if (look.pads) put('pads');
  if (look.cloak) { const long = piece('cloak', 'cloak'), short = riding(long); put(look.mount && data.part.has(short) ? short : long); }
  if (look.scarf) put('scarf');
  if (look.shield !== 'none') shieldAt = put(`shield_${look.shield}`, PartFlag.shield);
  if (look.held !== 'none') heldAt = put(HELD_PART[look.held] ?? `held_${look.held}`, PartFlag.held);
  if (look.pack !== 'none') put(`pack_${look.pack}`);
  if (look.sidearm !== 'none') put(`belt_${look.sidearm}`);
  if (look.pouches === 1) put('belt_pouch');
  else if (look.pouches > 1) put('belt_pouches');
  if (look.beltLamp) put('belt_lamp');

  const dress = new Uint32Array(DRESS_WORDS),
    h = look.house;
  parts.forEach((p, i) => {
    dress[i] = (p.id | flags[i] | PartFlag.worn) >>> 0;
  });
  const fade = (c: number, k: number) => {
    const m = (s: number) => Math.round(((c >> s) & 255) * k) << s;
    return m(16) | m(8) | m(0);
  };
  const skinLayer = look.head >= HEADS ? skinFor(look, look.head - HEADS) : skinFor(look, -1),
    mean = SKIN_MEAN[skinLayer];
  const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
    tint = [16, 8, 0].map((s, i) => Math.min(255, Math.round((lin(((look.skin >> s) & 255) / 255) / lin(mean[i])) * 96)));
  const colours = [
    h.field,
    h.second,
    h.charge,
    look.cloth,
    look.under,
    look.leather,
    look.hair,
    look.mount?.coat ?? look.dog?.coat ?? 0x5a4630,
    fade(0x8b6a45, 0.85 + look.wear * 0.3),
  ];
  colours.forEach((c, i) => {
    dress[32 + i] = linear(c);
  });
  dress[41] = (tint[0] | (tint[1] << 8) | (tint[2] << 16) | (skinLayer << 24)) >>> 0;
  dress[42] = (byte(look.dirt) | (byte(look.wear) << 8) | (byte(look.rust) << 16) | (byte(look.tear) << 24)) >>> 0;
  // A strap across the back, drawn by the material. Packs bring their own, and nobody wears one over a bare breastplate.
  const slung = look.pack === 'none' && !look.cloak && look.over !== 'hoodie' && look.over !== 'mattress' && (look.body !== 'plate' || look.over !== 'none') && (look.wear * 57.3) % 1 < 0.6;
  // Above 0.9 the material paints a whole beard under the strips.
  const stubble = look.beard === 'none' ? 0 : look.beard === 'stubble' ? 0.75 : look.beard === 'moustache' ? 0.6 : 1;
  dress[43] =
    (CHARGES.indexOf(h.device) |
      (DIVISIONS.indexOf(h.division) << 5) |
      (byte(stubble) << 9) |
      (look.head << 17) |
      ((look.hairstyle === 'bald' ? 1 : look.hairstyle === 'receding' ? 2 : look.hairstyle === 'tonsure' ? 3 : 0) << 23) |
      ((helmetAt >= 0 && !bare ? 1 : 0) << 25) |
      (look.scar << 26) |
      ((slung ? 1 : 0) << 29) |
      ((((look.wear * 173.1) % 1) < 0.5 ? 1 : 0) << 30)) >>>
    0;
  dress[44] = Math.floor((Math.sin(look.head * 91.7 + look.dirt * 1371 + look.wear * 733) * 0.5 + 0.5) * 0xffff) | (byte(look.age) << 16);
  // The low byte also picks the iris: above 0.55 it turns green or blue. Dark skin keeps brown eyes, and most others do too.
  const brown = ((look.skin >> 16) & 255) <= 0xb6 || (dress[44] & 0x300) !== 0;
  if (brown) dress[44] = (dress[44] & ~0xff) | Math.floor((dress[44] & 255) * 0.54);

  // The top byte is polish. Whoever owns a harness, or his page, rubs it with sand and oil. A borrowed helmet stays black.
  const polish = look.body === 'plate' || look.arms === 'plate' ? 0.62 + ((look.wear * 91.7) % 1) * 0.38 - look.dirt * 0.25 : 0.05 + ((look.wear * 91.7) % 1) * 0.3;
  dress[44] = (dress[44] | (byte(look.boss ? 0.9 : polish) << 24)) >>> 0;

  const count = (cards: boolean) =>
    [0, 1, 2, 3].map((l) => parts.reduce((n, p, i) => n + (((flags[i] & PartFlag.cards) !== 0) === cards ? p.lods[l][1] : 0), 0));
  const stance =
    STANCE[look.held] ??
    (look.shield === 'carDoor' || look.shield === 'manhole'
      ? 'porter'
      : look.held === 'spear'
        ? look.shield === 'none'
          ? 'pole'
          : 'spear'
        : look.shield !== 'none'
          ? 'shield'
          : look.held === 'none'
            ? 'free'
            : isTwoHanded(look.held)
              ? 'pole'
              : 'onehand');
  return { look, stance, parts, flags, dress, solid: count(false), cards: count(true), helmet: helmetAt, shieldAt, heldAt };
}

const COMMANDER_SKIN = [3, 0, 2, 4, 3, 7, 2, 7, 6, 2];
function skinFor(look: Look, commander: number): number {
  if (commander >= 0) return COMMANDER_SKIN[commander];
  const h = look.head;
  if (h === 8 || h === 9) return 5;
  if (h === 10) return 6;
  if (h === 13 || h === 14) return 7;
  if (h === 4 || h === 15) return 3;
  if (h === 5) return 4;
  return look.age > 0.55 ? 4 : look.age > 0.3 ? 2 : h % 2;
}
