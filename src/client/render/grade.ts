import type { Column } from './smoke.ts';
import type { Weather } from './weather.ts';
/** Colour treatment of a mission. All values are relative to neutral. */
export interface Grade {
  /** Warm above 0, cool below, about -1 to 1. Green above 0, magenta below. */
  warmth: number; tint: number;
  contrast: number; saturation: number;
  /** Exposure in stops. */
  stops: number;
  /** Colour pushed into the dark and bright parts, as RGB offsets around 0. */
  shadows: [number, number, number]; highlights: [number, number, number];
  bloom: number; vignette: number; grain: number;
  /** Pushes small brightness differences apart. 0.08 is natural, 0.2 is harsh. */
  clarity: number;
  /** Multiplies the fog and mist of the weather. */
  haze: number;
  /** Outdoors: 1 leaves the shade as blue as before sunrise, 0 lets the eye call it grey. Lamps stay warm against it. */
  navy: number;
}

export const NEUTRAL: Grade = { warmth: 0, tint: 0, contrast: 1.06, saturation: 1.02, stops: 0, shadows: [0, 0, 0], highlights: [0, 0, 0], bloom: 1, vignette: 0.24, grain: 0.35, clarity: 0.08, haze: 1, navy: 0 };
const grade = (part: Partial<Grade>): Grade => ({ ...NEUTRAL, ...part });

/** Keyed by the first part of the mission folder name. */
export const GRADES: Record<string, Grade> = {
  // Quiet Hours. Before sunrise: steel blue shade, the first light warm on the eaves.
  '01': grade({ warmth: 0.05, contrast: 1.16, saturation: 0.92, shadows: [-0.008, 0, 0.014], highlights: [0.024, 0.008, -0.014], clarity: 0.1, haze: 1.5 }),
  // Toll Road. Late afternoon in the rain: slate blue, headlights, one pale strip of sky ahead.
  '02': grade({ navy: 1, warmth: -0.2, contrast: 1.3, saturation: 1.06, stops: 0.2, shadows: [-0.018, 0, 0.03], highlights: [0.01, 0.004, -0.006], clarity: 0.15, haze: 1.1, vignette: 0.32 }),
  // Dine In. Neon in the wet: black and violet, red lamps.
  '03': grade({ navy: 0.8, warmth: -0.12, contrast: 1.24, saturation: 1.22, shadows: [0.003, -0.008, 0.028], highlights: [0.014, -0.006, 0.01], bloom: 1.8, haze: 1.3, vignette: 0.36 }),
  // New Year. The arena at night: black, torch orange, white masts through dust.
  '04': grade({ navy: 0.4, warmth: -0.05, contrast: 1.32, saturation: 1.08, shadows: [-0.006, 0, 0.014], highlights: [0.014, 0.004, -0.008], bloom: 1.6, haze: 2.4, vignette: 0.36 }),
  // Still Water. Lake fog: green grey, with the sun somewhere behind it.
  '05': grade({ warmth: -0.02, tint: 0.07, contrast: 1.14, saturation: 0.76, shadows: [-0.006, 0.003, 0.006], highlights: [0.022, 0.012, -0.012], bloom: 1.5, clarity: 0.12 }),
  // Home Court. Flat day outside, lamps and old gold inside.
  '06': grade({ warmth: 0.03, contrast: 1.2, saturation: 0.9, shadows: [-0.004, 0, 0.006], highlights: [0.01, 0.005, -0.008], clarity: 0.13 }),
  // High Water. Mud and torches under a storm: brown shade, orange light, the sky the only pale thing.
  '07': grade({ warmth: 0.05, contrast: 1.26, saturation: 0.8, stops: -0.2, shadows: [0.002, 0, -0.004], highlights: [0.022, 0.008, -0.014], bloom: 1.4, clarity: 0.14, haze: 1.6, vignette: 0.38 }),
  // Command Performance. Dusk outside, stage light within.
  '08': grade({ warmth: 0.08, contrast: 1.18, saturation: 1, shadows: [-0.008, 0, 0.016], highlights: [0.024, 0.008, -0.012], bloom: 1.3 }),
  // Top Down. Inside the cloud: pale, cold, a long way down.
  '09': grade({ warmth: -0.1, contrast: 1.22, saturation: 0.8, shadows: [-0.004, 0.001, 0.01], clarity: 0.15, haze: 1.7 }),
  // Epiphany. Snow: blue shade, warm windows.
  '10': grade({ warmth: -0.08, contrast: 1.2, saturation: 0.88, shadows: [-0.01, 0, 0.018], highlights: [0.012, 0.006, 0], clarity: 0.15, vignette: 0.3 }),
  // Last Mile. Cold sun: long blue shadows, everything sharp.
  '11': grade({ warmth: 0.02, contrast: 1.2, saturation: 0.92, shadows: [-0.008, 0, 0.012], highlights: [0.016, 0.008, -0.008], clarity: 0.12 }),
  // Quiet Floor. Candles.
  '12': grade({ stops: 0.35, warmth: 0.1, contrast: 1.2, saturation: 0.96, shadows: [-0.004, 0, 0.008], highlights: [0.016, 0.006, -0.01], bloom: 1.6, haze: 2, vignette: 0.38 }),
  // Bus Loop. Hard rain at dusk: navy, with lamps and one torn strip of sky.
  '13': grade({ navy: 0.9, warmth: -0.08, contrast: 1.3, saturation: 0.95, stops: -0.35, shadows: [-0.012, 0, 0.022], highlights: [0.014, 0.004, -0.01], bloom: 1.3, clarity: 0.16, haze: 1.2, vignette: 0.36 }),
  // Office Hours. Overcast, clearing.
  '14': grade({ warmth: 0.05, contrast: 1.22, saturation: 0.92, shadows: [-0.006, 0, 0.008], highlights: [0.022, 0.01, -0.012], clarity: 0.13, haze: 1.5 }),
  // Open Gym. Low winter sun after the rain.
  '15': grade({ warmth: 0.05, contrast: 1.2, saturation: 0.94, shadows: [-0.006, 0, 0.01], highlights: [0.018, 0.008, -0.01], haze: 1.5 }),
  // First Day of Class. Bright winter morning.
  '16': grade({ warmth: 0.07, contrast: 1.18, saturation: 1, shadows: [-0.006, 0, 0.01], highlights: [0.02, 0.01, -0.01], haze: 1.6 }),
};

/**
 * Where a film crew would have come back at another hour. The road in mission 1 runs west, so the rising sun stands behind the truck and
 * lights everything flat. Until the title, which begins with a cut, it stands turned by so many degrees clockwise, low in front of the
 * windscreen or beside it. Height and colour stay those of the hour. `until` is the hour the mission sets at that cut.
 */
export const SUN_TURN: Record<string, { degrees: number; until: number; sunrise: Partial<Weather> }> = {
  // Against the light the ground needs a little more of it, and the mist stands to the axles so that the sun has something to shine through.
  '01': { degrees: 165, until: 7.4, sunrise: { mist: 0.05, mistTop: -2.3, stops: 0.1 } },
};

/** A torn strip of bright sky under a closed deck. `bearing` in degrees from north (-z) clockwise, `width` in degrees, `bright` in times the deck. */
export interface Rift { bearing: number; width: number; bright: number; color: [number, number, number] }
/** Something black needs something bright behind it. Only shows under a closed grey deck. */
export const RIFTS: Record<string, Rift> = {
  // Ahead on the road and on toward the sunset.
  '02': { bearing: 230, width: 110, bright: 3, color: [1.2, 1, 0.78] },
  // Behind the siege tower while it is docked and falls, seen from where the players stand on the garage, and over part of the drive.
  '13': { bearing: 20, width: 150, bright: 5, color: [1.45, 1, 0.55] },
};

/** How far black is lifted before sunrise, always cold. An act with great fires in the picture keeps more of it, or its blacks turn to milk beside them. */
export const BLACK = -0.045;
export const BLACKS: Record<string, number> = { '01/run': -0.03, '01/armed': -0.03, '01/truck': -0.03 };

/**
 * Acts in which the eye takes its time to open in the dark, in seconds. Mission 7: carried from the burning camp out under the evening sky, it opened
 * within a second, and a night with fires in it became a grey day.
 */
export const STEADY: Record<string, number> = { '07/water': 25 };

// Keep the same fire in world space, even when the camera crosses the bridge.
export const bridgeFire: Column = { position: [2578, -25.5, -428], width: 40, height: 375, soot: 0.95, seed: 0.47, beacon: true };

/** Fires burning out of sight, as [degrees to the right of the sun's bearing at the start, metres away, width, height, soot]. */
export const FIRES: Record<string, [number, number, number, number, number][]> = {
  '01': [[16, 760, 3, 6, 0.9], [174, 1700, 4, 6, 0.95], [140, 1900, 4, 6, 0.9], [58, 980, 3, 6, 0.85], [-82, 1350, 3, 6, 0.8]],
  '02': [[24, 900, 68, 262, 0.6]],
  '07': [[-30, 820, 57, 212, 0.6]],
  '08': [[20, 1100, 78, 325, 0.8]],
  '09': [[12, 640, 62, 262, 0.85], [-52, 900, 78, 325, 0.7], [120, 760, 62, 238, 0.8]],
  '10': [[22, 700, 62, 238, 0.7], [-64, 1000, 78, 300, 0.8]],
  '11': [[18, 1100, 88, 375, 0.9], [-70, 1500, 104, 450, 0.7], [150, 900, 68, 288, 0.85]],
  '13': [[-24, 760, 62, 225, 0.6]],
  '14': [[14, 620, 73, 300, 0.95], [-26, 940, 94, 412, 0.9], [88, 1100, 78, 325, 0.7]],
  '16': [[20, 780, 73, 312, 0.95], [-32, 1150, 99, 438, 0.85], [150, 900, 73, 288, 0.8]],
};
