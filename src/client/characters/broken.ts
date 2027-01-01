// Bodies that came out of a picture with something in them that is no number, or with their hips metres away from them. The net that catches them (Animator.keeps, Hook, ArmyBodies)
// leaves the last good pose on the screen, so nobody sees it: here it is counted, by name and time, for the lab, the films and the page test. One is one too many.
export interface Broken { /** 'player raghav', 'soldier 41'. */ who: string; what: string; /** performance.now(). */ at: number }
export const broken: Broken[] = [];
/** The page says each of the first ones aloud as an error; a body that breaks in every picture must not cost the pictures as well. */
export function breaks(who: string, what: string) { if (broken.length < 500) broken.push({ who, what, at: performance.now() }); if (broken.length <= 20) console.error(`Broken body: ${who}, ${what}`); }

/** What belongs to everybody and is only looked at: the world, the skeleton, the recordings. Searching these took half a second a picture. */
const OTHERS = new Set(['rig', 'seen', 'world', 'moves', 'data', 'db']);
/** Here no number means 'not yet' (motion/drop.ts, feet.ts, strides.ts), and whoever reads them asks. */
const NOT_YET = new Set(['top', 'lastY', 'extra', 'rides']);
/** Whatever a body carries from one picture to the next and is no number becomes 0. Says where it was. Only when something has gone wrong. */
export function cleans(o: unknown, at = '', out: string[] = [], seen = new Set<unknown>(), deep = 0): string[] {
  if (!o || typeof o !== 'object' || seen.has(o) || deep > 5 || o instanceof Map || o instanceof Set) return out; seen.add(o);
  if (ArrayBuffer.isView(o)) { const a = o as unknown as number[]; let told = false; for (let i = 0; i < a.length; i++) if (Number.isNaN(a[i])) { a[i] = 0; if (!told) out.push(`${at}[${i}]`); told = true; } return out; }
  const all = o as Record<string, unknown>; for (const k in all) { if (OTHERS.has(k) || NOT_YET.has(k)) continue; const v = all[k], name = at ? `${at}.${k}` : k; if (typeof v === 'number') { if (Number.isNaN(v)) { all[k] = 0; out.push(name); } } else cleans(v, name, out, seen, deep + 1); }
  return out;
}
/** All numbers of these are numbers. */
export function sound(...lists: ArrayLike<number>[]) { let n = 0; for (const a of lists) for (let i = 0; i < a.length; i++) n += a[i] * 0; return n === 0; }
