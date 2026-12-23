import overrides from './overrides.json' with { type: 'json' };
import { hash } from './style.ts';

/** Fixed spellings, for names people will look for. */
const FIXED: Record<string, string> = overrides.signs;
const VOWELS = 'AEIOU', OTHERS = 'BCDFGHKLMNPRSTVW';
/** Words that a single swap could turn into something rude, or that must not appear by accident. */
const AVOID = /FUC|SHI[TZ]|CUN|COC|DIC|TIT|CUM|FAG|NIG|SLU|WHO?R|RAP|ASS|ANU|PIS|POO|SEX|NAZ|KKK|JAP|SPI[CK]|GOO[KC]|TAR[DT]|HOM|PUS|TWA|WAN|DYK|KIK|JEW|JIZ|GAY|DAM|HEL+$/;

/** The brand on a sign: the first business named, in capitals, plain characters only. Null data gives ''. */
export function brandOf(name: string | null): string {
  const first = (name ?? '').normalize('NFKD').split(/[/,;(]/)[0].toUpperCase().replace(/[^A-Z0-9 &'.-]/g, '').replace(/ (BLDG|BUILDING) ?[A-Z0-9]?$| BY .*$/, '').replace(/\s+/g, ' ').trim();
  if (!first || /^(VACANT|BUILDING|WAREHOUSE|OFFICE BLDG|RETAIL|MINI STORAGE)\b/.test(first) || !/[A-Z]{3}/.test(first)) return '';
  return first.length <= 26 ? first : first.slice(0, 26).replace(/ [^ ]*$/, '');
}

/** Changes exactly one letter, the same way every time for the same brand. */
export function changeLetter(brand: string): string {
  if (FIXED[brand]) return FIXED[brand];
  const letters = [...brand].map((c, i) => ({ c, i })).filter(({ c, i }) => /[A-Z]/.test(c) && /[A-Z]/.test(brand[i - 1] ?? '') && brand[i - 1] !== "'");
  const h = hash(brand);
  for (let n = 0; n < letters.length * 16; n++) {
    const { c, i } = letters[(h + n) % letters.length], set = VOWELS.includes(c) ? VOWELS : OTHERS, to = set[(h + n * 7) % set.length];
    const next = brand.slice(0, i) + to + brand.slice(i + 1);
    if (to !== c && !(AVOID.test(next) && !AVOID.test(brand))) return next;
  }
  return '';
}
export const signText = (name: string | null) => { const brand = brandOf(name); return brand ? changeLetter(brand) : ''; };
