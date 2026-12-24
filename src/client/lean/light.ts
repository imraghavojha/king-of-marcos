import type { AssetStore } from '../core/context.ts';

/** Everything the weather and the hour decide, in the units of the full renderer. */
export interface Light {
  sunDirection: number[]; sun: number[]; skyUp: number[]; skySide: number[]; bounce: number[]; fog: number[]; fogSun: number[];
  /** Thickness of the fog a metre, how fast it thins out upwards, the height it starts from, haze a metre. Then the mist that lies on the ground: thickness, height of its surface, softness, how much lower it gets dense. */
  air: number[]; mist: number[]; exposure: number; /** How much brighter each sky is shown than it was photographed. */ gains: number[]; night: number; wind: number;
  /** The last step of the picture, before a mission adds its grade: contrast, its share in the dark, colour, how far shade loses and warm light turns its colour, how far skies come down and shade comes up. */
  look: number[]; hazed: number; /** White balance. */ balance: number[];
}
/** The full renderer's numbers for one hour, see tools/lean/sky.mjs. */
export interface Taken { weather: string; hour: number; picture: string; sunDirection: number[]; sun: number[]; up: number[]; side: number[]; down: number[]; settled: number[]; gain: number[]; fogColor: number[]; fogDensity: number; fogHeight: number; haze: number; mist: number[] | null; exposure: number; look: { contrast: number; foot: number; saturation: number; drain: number[]; calm: number[] }; balance: number[]; hazed: number }

/** What the lean picture multiplies light with, for an hour whose full picture was exposed like this. */
export const EXPOSED = 1.72;
export function lightFrom(t: Taken, base: number, wind = 0.6): Light {
  // The full renderer counts part of a clouded sky as a key light from above, takes some blue out of it and balances its white at the end.
  const by = (a: number[], k: number): number[] => a.map((v, i) => v * k * t.balance[i] * (a === t.sun || a === t.fogColor ? 1 : t.settled[i] / Math.max(t.up[i], 1e-6))), sky = 1 / Math.PI, open = (t.up[0] + t.up[1] + t.up[2]) / 3 / Math.PI, exposure = t.exposure * EXPOSED;
  // With a low sun the full renderer lets the light from all around step back, so that everything has a bright and a dark side.
  const low = Math.max(0, 1 - Math.abs(t.sunDirection[1] - 0.06) / 0.3) * Math.min(1, t.sun[1] / 5000), soft = 1 - low * 0.62, haze = by(t.fogColor, 1 - low * 0.55).map((v, i) => v + t.sun[i] * t.balance[i] * 0.006);
  return { sunDirection: [...t.sunDirection], sun: by(t.sun, sky), skyUp: by(t.up, sky * soft), skySide: by(t.side, sky * soft * 0.8), bounce: by(t.up, sky * 0.12).map((v, i) => v + t.sun[i] * sky * 0.02), fog: haze, fogSun: haze.map((v, i) => v + t.sun[i] * t.balance[i] * 0.03), air: [t.fogDensity, 1 / Math.max(t.fogHeight, 5), base, t.haze], mist: t.mist?.[0] ? [t.mist[0], base + t.mist[1], t.mist[2], t.mist[3]] : [0, base - 9, 0.4, 2.6], exposure, gains: [exposure / t.exposure, exposure / t.exposure], night: open * 6, wind, look: [t.look.contrast, t.look.foot, t.look.saturation, ...t.look.drain, ...t.look.calm], hazed: t.hazed, balance: t.balance };
}
/** Light doubles and halves at dawn, so it passes from one hour to the next in steps of that kind. */
const between = (x: number, y: number, k: number): number => (x > 1e-7 && y > 1e-7 ? x * (y / x) ** k : x + (y - x) * k);
const mixed = (a: Light, b: Light, k: number): Light => {
  const out = {} as Record<string, number | number[]>; for (const key of Object.keys(a) as (keyof Light)[]) { const x = a[key], y = b[key]; out[key] = Array.isArray(x) ? x.map((v, i) => (key === 'sunDirection' || key === 'air' || key === 'mist' || key === 'look' ? v + ((y as number[])[i] - v) * k : between(v, (y as number[])[i], k))) : between(x as number, y as number, k); }
  const d = out.sunDirection as number[], l = Math.hypot(...d); out.sunDirection = d.map((v) => v / l); out.gains = [a.gains[0], b.gains[0]]; return out as unknown as Light;
};
/** Roughly what a grey thing in the open sends to the eye. */
export const openAir = (l: Light): number => { const m = (a: number[]): number => a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722; return 0.2 * (m(l.skyUp) * 0.5 + m(l.skySide) * 0.5 + m(l.sun) * Math.max(0.12, l.sunDirection[1])) + m(l.fog) * 0.35; };
/** Weather that has no picture of its own borrows one. */
const INSTEAD: Record<string, string[]> = { sunrise: ['clear', 'mist'], sunset: ['clear'], clear: ['sunrise', 'sunset', 'overcast'], mist: ['overcast', 'clear'], overcast: ['mist', 'clear'], rain: ['overcast', 'storm', 'mist'], storm: ['rain', 'overcast', 'mist'], snow: ['overcast', 'mist', 'clear'], night: ['clear'] };

/** Finds the light for an hour between two that were taken, and lets one weather pass into the next. */
export class Hours {
  private readonly list: Taken[]; private readonly made = new Map<Taken, Light>(); private readonly base: number; private shown: Light | null = null; private weather = ''; private from: Light | null = null; private passed = 1;
  /** The two skies to show and how much of the second. */
  skies: [string, string] = ['', '']; mix = 0; private before: [string, string, number] = ['', '', 0];
  constructor(list: Taken[], base: number) { this.list = list; this.base = base; }
  static async open(assets: AssetStore, base: number): Promise<Hours> { return new Hours(await assets.json<Taken[]>('lean/sky/index.json'), base); }
  private of(t: Taken): Light { let l = this.made.get(t); if (!l) this.made.set(t, l = lightFrom(t, this.base)); return l; }
  private pair(weather: string, hour: number): [Taken, Taken, number] {
    let all = this.list.filter((t) => t.weather === weather); for (const w of INSTEAD[weather] ?? []) if (!all.length) all = this.list.filter((t) => t.weather === w); if (!all.length) all = this.list;
    all = [...all].sort((a, b) => a.hour - b.hour); const next = all.findIndex((t) => t.hour >= hour); if (next < 0) return [all[all.length - 1], all[all.length - 1], 0]; if (!next) return [all[0], all[0], 0]; const a = all[next - 1], b = all[next]; return [a, b, (hour - a.hour) / (b.hour - a.hour)];
  }
  update(weather: string, hour: number, dt: number, snap: boolean, seconds: number): Light {
    const [a, b, k] = this.pair(weather, hour), goal = a === b ? this.of(a) : mixed(this.of(a), this.of(b), k);
    if (snap || !this.shown) this.passed = 1; else if (weather !== this.weather) { this.from = this.shown; this.before = [...this.skies, this.mix] as [string, string, number]; this.passed = 0; } this.weather = weather;
    if (this.passed < 1) {
      this.passed = Math.min(1, this.passed + dt / Math.max(seconds, 0.1)); const s = this.passed * this.passed * (3 - 2 * this.passed), was = this.before[2] > 0.5 ? this.before[1] : this.before[0], now = k > 0.5 ? b.picture : a.picture; this.shown = mixed(this.from!, goal, s); this.shown.gains = [this.from!.gains[0], goal.gains[0]]; this.skies = [was, now]; this.mix = s;
      if (this.passed === 1) { this.skies = [a.picture, b.picture]; this.mix = k; }
    } else { this.shown = goal; this.skies = [a.picture, b.picture]; this.mix = k; }
    return this.shown;
  }
}
