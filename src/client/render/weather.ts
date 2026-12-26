import type { WeatherId } from '../../shared/types.ts';

export interface Weather {
  /** Share of the sky covered by the main cloud layer, and how thick it is. */
  cover: number; density: number;
  /** Cloud base and top in metres. */
  base: number; top: number;
  /** Thin high cloud. */
  cirrus: number;
  /** Direct sun that reaches the ground, 0..1. */
  sun: number;
  /** Dust and moisture high in the air, as a multiple of a clean day. */
  haze: number;
  /** Fog at ground level per metre, and the height in metres over which it thins out. */
  fog: number; fogHeight: number;
  /** Mist lying on the ground, per metre. It pools in low places. */
  mist: number;
  /** Height of its surface above the ground where the mission starts, in metres. */
  mistTop: number;
  /** 1: fog takes the colour of the sky behind it. 0: evenly lit grey. */
  fogSky: number;
  /** 1: the blue of an hour without sun, which the eye does not call white. */
  blue: number;
  rain: number; snow: number;
  gust: number;
  lightning: number;
  /** Exposure compensation in stops, and saturation. */
  stops: number; saturation: number;
  /** How wet and how white the ground gets if this weather lasts. */
  wet: number; white: number;
}

/** Fog visibility in metres is about 3.9 / fog. */
/**
 * Lightning a mission asks for, for both renderers. `asked` counts up with every stroke. It stands in the direction `x`, `z` as seen from the lens, `up` in
 * radians above the ground, and lasts `long` seconds: a hard one is over in 0.4 s. While `kept`, the storm sends none of its own.
 */
export const bolt = { asked: 0, kept: false, x: 0, z: -1, up: 0.3, long: 0.4 };
/** Strength of such a stroke after `t` of `long` seconds. A hard one stands for a quarter of a second and flickers once. A long one runs through the clouds, never quite dark. */
export const struck = (t: number, long: number): number => t >= long ? 0 : long < 1
  ? (t < 0.1 ? 1 : Math.exp((0.1 - t) / 0.03)) + (t < 0.17 ? 0 : 0.6 * (t < 0.23 ? 1 : Math.exp((0.23 - t) / 0.05)))
  : Math.min(1, (long - t) / 0.35) * (0.3 + [[0, 0.7], [0.55, 0.45], [1.15, 0.6]].reduce((n, [at, k]) => n + (t < at ? 0 : k * Math.min(1, (t - at) / 0.05) * Math.exp((at - t) / 0.16)), 0));

export const WEATHER: Record<WeatherId | 'mist', Weather> = {
  clear: { cover: 0.49, density: 1.35, base: 1000, top: 3100, cirrus: 0.22, sun: 1, haze: 2.3, fog: 0.00022, fogHeight: 90, mist: 0, mistTop: 1.3, fogSky: 1, blue: 0, rain: 0, snow: 0, gust: 0.2, lightning: 0, stops: 0, saturation: 1, wet: 0, white: 0 },
  overcast: { cover: 0.93, density: 0.9, base: 800, top: 1900, cirrus: 0.6, sun: 0.05, haze: 2.5, fog: 0.0007, fogHeight: 70, mist: 0, mistTop: 1.3, fogSky: 0.8, blue: 0, rain: 0, snow: 0, gust: 0.35, lightning: 0, stops: 0.15, saturation: 0.94, wet: 0.08, white: 0 },
  rain: { cover: 0.98, density: 1.1, base: 600, top: 2100, cirrus: 0.6, sun: 0.015, haze: 4, fog: 0.0017, fogHeight: 55, mist: 0, mistTop: 1.3, fogSky: 0.6, blue: 0, rain: 0.5, snow: 0, gust: 0.5, lightning: 0, stops: -0.1, saturation: 0.86, wet: 0.88, white: 0 },
  storm: { cover: 1, density: 1.5, base: 500, top: 3200, cirrus: 0.8, sun: 0.004, haze: 5, fog: 0.0025, fogHeight: 55, mist: 0, mistTop: 1.3, fogSky: 0.5, blue: 0, rain: 1, snow: 0, gust: 1, lightning: 1, stops: -0.45, saturation: 0.8, wet: 1, white: 0 },
  // Filled in below, because it changes with the hour.
  mist: null as unknown as Weather,
  fog: { cover: 0.88, density: 0.8, base: 700, top: 1500, cirrus: 0.4, sun: 0.1, haze: 5, fog: 0.032, fogHeight: 26, mist: 0, mistTop: 1.3, fogSky: 0.25, blue: 0, rain: 0, snow: 0, gust: 0.05, lightning: 0, stops: -0.1, saturation: 0.84, wet: 0.4, white: 0 },
  // The sun has just come over the edge: thin cloud, dust and wet air in front of it, mist only knee to roof high.
  sunrise: { cover: 0.56, density: 1.3, base: 1000, top: 3000, cirrus: 0.3, sun: 1, haze: 4.2, fog: 0.0008, fogHeight: 30, mist: 0.03, mistTop: -3.4, fogSky: 1, blue: 0, rain: 0, snow: 0, gust: 0.35, lightning: 0, stops: -0.35, saturation: 1, wet: 0.74, white: 0 },
  lightSnow: { cover: 0.95, density: 0.85, base: 700, top: 1800, cirrus: 0.5, sun: 0.04, haze: 3, fog: 0.0022, fogHeight: 65, mist: 0, mistTop: 1.3, fogSky: 0.6, blue: 0, rain: 0, snow: 0.55, gust: 0.3, lightning: 0, stops: 0.4, saturation: 0.88, wet: 0.3, white: 0.55 },
};

/**
 * `mist` is a morning, not a state: a dark dawn with mist on the ground that lifts while the sun comes up. The hours are those of
 * mission 1. The sun crosses the horizon at 6.95 and clears the roofs at about 7.28.
 */
const MIST: [hour: number, weather: Weather][] = [
  [6.7, { cover: 0.95, density: 0.8, base: 900, top: 1800, cirrus: 0.5, sun: 0, haze: 2.4, fog: 0.0012, fogHeight: 45, mist: 0.06, mistTop: 1.4, fogSky: 0.5, blue: 1, rain: 0, snow: 0, gust: 0.05, lightning: 0, stops: -3.1, saturation: 1, wet: 0.8, white: 0 }],
  [6.82, { cover: 0.95, density: 0.8, base: 900, top: 1800, cirrus: 0.5, sun: 0, haze: 2.4, fog: 0.0012, fogHeight: 45, mist: 0.06, mistTop: 1.4, fogSky: 0.5, blue: 1, rain: 0, snow: 0, gust: 0.05, lightning: 0, stops: -3.2, saturation: 1, wet: 0.8, white: 0 }],
  [6.95, { cover: 0.95, density: 0.8, base: 900, top: 1800, cirrus: 0.5, sun: 0, haze: 2.4, fog: 0.0012, fogHeight: 45, mist: 0.06, mistTop: 2, fogSky: 0.5, blue: 1, rain: 0, snow: 0, gust: 0.05, lightning: 0, stops: -3.4, saturation: 1, wet: 0.8, white: 0 }],
  [7.12, { cover: 0.88, density: 0.8, base: 950, top: 1900, cirrus: 0.45, sun: 0, haze: 2.4, fog: 0.0009, fogHeight: 45, mist: 0.06, mistTop: 2.9, fogSky: 0.6, blue: 0.9, rain: 0, snow: 0, gust: 0.05, lightning: 0, stops: -2.3, saturation: 1, wet: 0.8, white: 0 }],
  [7.2, { cover: 0.72, density: 0.9, base: 950, top: 2100, cirrus: 0.4, sun: 0.1, haze: 2.4, fog: 0.0005, fogHeight: 45, mist: 0.045, mistTop: -0.6, fogSky: 0.75, blue: 0.5, rain: 0, snow: 0, gust: 0.05, lightning: 0, stops: -2.8, saturation: 1, wet: 0.8, white: 0 }],
  [7.28, { cover: 0.5, density: 1, base: 1000, top: 2400, cirrus: 0.35, sun: 0.9, haze: 2.4, fog: 0.00024, fogHeight: 50, mist: 0.05, mistTop: -3.2, fogSky: 0.9, blue: 0.12, rain: 0, snow: 0, gust: 0.1, lightning: 0, stops: -1.0, saturation: 0.95, wet: 0.76, white: 0 }],
  [7.48, { cover: 0.48, density: 1.2, base: 1000, top: 2800, cirrus: 0.3, sun: 1, haze: 2.4, fog: 0.0004, fogHeight: 60, mist: 0.03, mistTop: -4.6, fogSky: 1, blue: 0, rain: 0, snow: 0, gust: 0.15, lightning: 0, stops: -0.4, saturation: 1, wet: 0.74, white: 0 }],
];
WEATHER.mist = { ...MIST[0][1] };
const KEYS = Object.keys(WEATHER.clear) as (keyof Weather)[];

/** Moves `now` toward `goal`. Slow things such as cloud cover and fast things such as rain share one clock on purpose. */
export function approach(now: Weather, goal: Weather, share: number): void {
  for (const key of KEYS) now[key] += (goal[key] - now[key]) * share;
}

/** What a weather looks like at this hour. Only `mist` changes during the morning. */
export function weatherAt(id: WeatherId | 'mist', hour: number): Weather {
  const look = WEATHER[id];
  if (id !== 'mist') return look;
  let i = 0; while (i < MIST.length - 2 && hour > MIST[i + 1][0]) i++;
  const [from, a] = MIST[i], [to, b] = MIST[i + 1], t = Math.min(1, Math.max(0, (hour - from) / (to - from)));
  for (const key of KEYS) look[key] = a[key] + (b[key] - a[key]) * t;
  return look;
}
