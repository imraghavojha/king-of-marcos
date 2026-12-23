import { NAMES } from '../../../content/names.ts';

/** The brand on a sign: the first business named, in capitals, plain characters only. Null data gives ''. */
export function brandOf(name: string | null): string {
  const first = (name ?? '')
    .normalize('NFKD')
    .split(/[/,;(]/)[0]
    .toUpperCase()
    .replace(/[^A-Z0-9 &'.-]/g, '')
    .replace(/ (BLDG|BUILDING) ?[A-Z0-9]?$| BY .*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (Object.hasOwn(NAMES, first)) return first;
  if (!first || /^(VACANT|BUILDING|WAREHOUSE|OFFICE BLDG|RETAIL|MINI STORAGE)\b/.test(first) || !/[A-Z]{3}/.test(first))
    return '';
  return first.length <= 26 ? first : first.slice(0, 26).replace(/ [^ ]*$/, '');
}

// Longest registered name wins, even with a use or location after the brand.
// Preserve road names, building names and civic text. Unlisted identities are
// reported by the sign audit instead of acquiring a second procedural spelling.
const names = Object.entries(NAMES).sort(([a], [b]) => b.length - a.length);
export function changeLetter(brand: string): string {
  if (/^BOBCAT TRAIL\b/.test(brand)) return brand;
  for (const [real, game] of names) {
    if (brand === real || brand.startsWith(real + ' ')) return game + brand.slice(real.length);
  }
  return brand;
}
export const signText = (name: string | null) => changeLetter(brandOf(name));
