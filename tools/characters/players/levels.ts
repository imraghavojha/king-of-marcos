// Does somebody look like the same person at every level of detail? Draws each level from behind and from the front, as large as the game shows it where that level
// begins, and compares what is seen of every garment, and in which colour, with the finest one. Used by whole.mjs.
import { still } from './stunts.ts';

/** Height of the picture for levels 1 to 3: a body 7, 20 and 55 metres away on High is about 130, 60 and 25 points tall. Drawn larger, so that a fault has room. */
const TALL = [0, 260, 200, 130];
/** How many small squares may differ: edges of straps and stripes always do. */
const LIMIT = [0, 0.04, 0.1, 0.16];
/** Garments worth a name: the rest is too small to be seen from there. */
const SEEN = ['body', 'hat', 'hair', 'pack', 'shoes'];
export interface Look { share: Record<string, number>; colour: Record<string, [number, number, number]>; whole: number; dark: Record<string, number> }

export function look(folder: string, who: string, level: number, from: 'behind' | 'front', tall: number, pose = 'stand'): Look & { width: number; height: number; pixels: Buffer } {
  const r = still({ folder, who, pose, view: from === 'behind' ? '0.35,0.10,3.6' : '3.4,0.05,3.6', size: Math.round(tall / 1.25), level, middle: 0.92 }), n = r.width * r.height, share: Look['share'] = {}, colour: Look['colour'] = {}, dark: Look['dark'] = {}; let whole = 0;
  const name = (t: number) => { const g = r.groups[t - 1]; return g === 'hairfar' ? 'hair' : g; };
  for (let i = 0; i < n; i++) { const t = r.tag[i]; if (!t) continue; whole++; const g = name(t), c = (colour[g] ??= [0, 0, 0]); share[g] = (share[g] ?? 0) + 1; for (let k = 0; k < 3; k++) c[k] += r.pixels[i * 3 + k]; }
  for (const g in colour) colour[g] = colour[g].map((v) => v / share[g]) as [number, number, number];
  // How uneven a garment is: black and white patches keep the mean and still look wrong.
  for (let i = 0; i < n; i++) { const t = r.tag[i]; if (!t) continue; const g = name(t), m = (colour[g][0] + colour[g][1] + colour[g][2]) / 3, v = (r.pixels[i * 3] + r.pixels[i * 3 + 1] + r.pixels[i * 3 + 2]) / 3; dark[g] = (dark[g] ?? 0) + (v - m) ** 2; }
  for (const g in dark) dark[g] = Math.sqrt(dark[g] / share[g]); return { share, colour, whole, dark, width: r.width, height: r.height, pixels: r.pixels };
}

export function levels(folder: string, who: string): string[] {
  const out: string[] = [];
  for (const from of ['behind', 'front'] as const) for (const level of [1, 2, 3]) {
    const a = look(folder, who, 0, from, TALL[level]), b = look(folder, who, level, from, TALL[level]), say = (t: string) => out.push(`${who}: level ${level} seen from ${from === 'behind' ? 'behind' : 'the front'}: ${t}`);
    if (Math.abs(b.whole / a.whole - 1) > 0.05) say(`the body is ${Math.round((b.whole / a.whole - 1) * 100)}% larger or smaller than at level 0`);
    const wrong = tiles(a, b, Math.max(3, Math.round(TALL[level] / 26))); if (wrong > LIMIT[level]) say(`${(wrong * 100).toFixed(0)}% of the small squares have clearly another colour`);
    for (const g of SEEN) {
      const was = (a.share[g] ?? 0) / a.whole, now = (b.share[g] ?? 0) / b.whole; if (was < 0.012) { if (now > was + 0.012) say(`${g} shows where there was none`); continue; }
      // Hair is strands near by and a sheet far away; its edge may differ a little more.
      const give = g === 'hair' ? 1.45 : 1.25; if (now < was / give || now > was * give) { say(`${g} covers ${(now * 100).toFixed(1)}% instead of ${(was * 100).toFixed(1)}%`); if (!b.colour[g]) continue; }
      // At the farthest level a shoe is three points of the picture, a dark upper on a pale sole, and may be off a little more.
      const off = Math.max(...a.colour[g].map((v, k) => Math.abs(v - b.colour[g][k]))) / 255; if (off > (g === 'shoes' && level === 3 ? 0.08 : 0.05)) say(`${g} has another colour, by ${(off * 100).toFixed(0)}%`);
      if (b.dark[g] > a.dark[g] * 1.35 + 6) say(`${g} is patchy: light and dark differ by ${b.dark[g].toFixed(0)} instead of ${a.dark[g].toFixed(0)}`);
    }
  }
  return out;
}

/** The share of small squares of the picture (a hand wide) whose colour is clearly another one than at level 0: smeared stripes, linings that come through, holes. */
export function tiles(a: Look & { width: number; height: number; pixels: Buffer }, b: typeof a, size: number): number {
  let bad = 0, all = 0; const back = a.pixels.subarray(0, 3);
  for (let y = 0; y + size <= a.height; y += size) for (let x = 0; x + size <= a.width; x += size) {
    const p = [0, 0, 0], q = [0, 0, 0]; let body = 0; for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const at = ((y + j) * a.width + x + i) * 3; if (a.pixels[at] !== back[0] || a.pixels[at + 1] !== back[1] || a.pixels[at + 2] !== back[2]) body++; for (let k = 0; k < 3; k++) { p[k] += a.pixels[at + k]; q[k] += b.pixels[at + k]; } }
    if (body < size * size * 0.9) continue; all++; if (Math.max(...p.map((v, k) => Math.abs(v - q[k]))) / (size * size) > 40) bad++;
  }
  return bad / (all || 1);
}
