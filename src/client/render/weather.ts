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
  /** 1: fog takes the colour of the sky behind it. 0: evenly lit grey. */
  fogSky: number;
  rain: number; snow: number;
  gust: number;
  lightning: number;
  /** Exposure compensation in stops, and saturation. */
  stops: number; saturation: number;
  /** How wet and how white the ground gets if this weather lasts. */
  wet: number; white: number;
}

/** Fog visibility in metres is about 3.9 / fog. */
export const WEATHER: Record<WeatherId | 'mist', Weather> = {
  clear: { cover: 0.49, density: 1.35, base: 1000, top: 3100, cirrus: 0.22, sun: 1, haze: 2.3, fog: 0.00022, fogHeight: 90, fogSky: 1, rain: 0, snow: 0, gust: 0.2, lightning: 0, stops: 0, saturation: 1, wet: 0, white: 0 },
  overcast: { cover: 0.93, density: 0.9, base: 800, top: 1900, cirrus: 0.6, sun: 0.05, haze: 2.5, fog: 0.0007, fogHeight: 70, fogSky: 0.8, rain: 0, snow: 0, gust: 0.35, lightning: 0, stops: -0.15, saturation: 0.92, wet: 0.08, white: 0 },
  rain: { cover: 0.98, density: 1.1, base: 600, top: 2100, cirrus: 0.6, sun: 0.015, haze: 4, fog: 0.0019, fogHeight: 70, fogSky: 0.6, rain: 0.5, snow: 0, gust: 0.5, lightning: 0, stops: -0.35, saturation: 0.86, wet: 0.88, white: 0 },
  storm: { cover: 1, density: 1.5, base: 500, top: 3200, cirrus: 0.8, sun: 0.004, haze: 5, fog: 0.0032, fogHeight: 80, fogSky: 0.5, rain: 1, snow: 0, gust: 1, lightning: 1, stops: -0.7, saturation: 0.8, wet: 1, white: 0 },
  fog: { cover: 0.88, density: 0.8, base: 700, top: 1500, cirrus: 0.4, sun: 0.1, haze: 5, fog: 0.032, fogHeight: 26, fogSky: 0.25, rain: 0, snow: 0, gust: 0.05, lightning: 0, stops: -0.1, saturation: 0.84, wet: 0.4, white: 0 },
  // First version, so that the name works. The ground layer of its own is on its way.
  mist: { cover: 0.8, density: 0.8, base: 900, top: 1900, cirrus: 0.5, sun: 0.6, haze: 3.2, fog: 0.006, fogHeight: 9, fogSky: 0.6, rain: 0, snow: 0, gust: 0.05, lightning: 0, stops: -0.7, saturation: 0.86, wet: 0.25, white: 0 },
  // The sun has just come over the edge: thin cloud, dust and wet air in front of it, mist only knee to roof high.
  sunrise: { cover: 0.34, density: 0.9, base: 1000, top: 2700, cirrus: 0.55, sun: 1, haze: 4.2, fog: 0.0034, fogHeight: 8, fogSky: 1, rain: 0, snow: 0, gust: 0.35, lightning: 0, stops: -0.35, saturation: 1, wet: 0.2, white: 0 },
  lightSnow: { cover: 0.95, density: 0.85, base: 700, top: 1800, cirrus: 0.5, sun: 0.04, haze: 3, fog: 0.0022, fogHeight: 65, fogSky: 0.6, rain: 0, snow: 0.55, gust: 0.3, lightning: 0, stops: 0, saturation: 0.88, wet: 0.3, white: 0.55 },
};

const KEYS = Object.keys(WEATHER.clear) as (keyof Weather)[];

/** Moves `now` toward `goal`. Slow things such as cloud cover and fast things such as rain share one clock on purpose. */
export function approach(now: Weather, goal: Weather, share: number): void {
  for (const key of KEYS) now[key] += (goal[key] - now[key]) * share;
}
