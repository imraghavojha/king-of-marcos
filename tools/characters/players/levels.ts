// Does somebody look like the same person at every level of detail? Draws each level from behind and from the front, as large as the game shows it where that level
// begins, and compares what is seen of every garment, and in which colour, with the finest one. Used by whole.mjs.
import { still } from './stunts.ts';

/** Height of the picture for levels 1 to 3: a body 7, 20 and 55 metres away on High is about 130, 60 and 25 points tall. Drawn larger, so that a fault has room. */
const TALL = [0, 260, 200, 130];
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
    for (const g of SEEN) {
      const was = (a.share[g] ?? 0) / a.whole, now = (b.share[g] ?? 0) / b.whole; if (was < 0.012) { if (now > was + 0.012) say(`${g} shows where there was none`); continue; }
      if (now < was * 0.8 || now > was * 1.25) { say(`${g} covers ${(now * 100).toFixed(1)}% instead of ${(was * 100).toFixed(1)}%`); if (!b.colour[g]) continue; }
      const off = Math.max(...a.colour[g].map((v, k) => Math.abs(v - b.colour[g][k]))) / 255; if (off > 0.05) say(`${g} has another colour, by ${(off * 100).toFixed(0)}%`);
      if (b.dark[g] > a.dark[g] * 1.35 + 6) say(`${g} is patchy: light and dark differ by ${b.dark[g].toFixed(0)} instead of ${a.dark[g].toFixed(0)}`);
    }
  }
  return out;
}
