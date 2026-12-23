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
}

export const NEUTRAL: Grade = { warmth: 0, tint: 0, contrast: 1.06, saturation: 1.02, stops: 0, shadows: [0, 0, 0], highlights: [0, 0, 0], bloom: 1, vignette: 0.22, grain: 0.35 };
const grade = (part: Partial<Grade>): Grade => ({ ...NEUTRAL, ...part });

/** Keyed by the first part of the mission folder name. */
export const GRADES: Record<string, Grade> = {
  '01': grade({ warmth: 0.1, contrast: 1.12, saturation: 0.94, shadows: [-0.006, 0, 0.012], highlights: [0.02, 0.008, -0.012] }),
  '02': grade({ warmth: -0.12, contrast: 1.1, saturation: 0.86, shadows: [-0.004, 0.002, 0.006] }),
  '03': grade({ warmth: 0.04, contrast: 1.14, saturation: 1.12, shadows: [-0.004, 0, 0.01], bloom: 1.5 }),
  '04': grade({ warmth: -0.06, contrast: 1.16, saturation: 0.98, shadows: [-0.004, 0, 0.012], bloom: 1.4 }),
  '05': grade({ warmth: -0.16, tint: 0.06, contrast: 0.96, saturation: 0.74, shadows: [0, 0.004, 0.006], bloom: 1.3 }),
  '06': grade({ warmth: -0.04, contrast: 1.1, saturation: 0.88 }),
  '07': grade({ warmth: -0.14, tint: 0.05, contrast: 1.16, saturation: 0.78, shadows: [-0.004, 0.002, 0.008] }),
  '08': grade({ warmth: 0.14, contrast: 1.12, saturation: 1.04, shadows: [-0.004, 0, 0.012], highlights: [0.02, 0.006, -0.01] }),
  '09': grade({ warmth: -0.1, contrast: 1.12, saturation: 0.82 }),
  '10': grade({ warmth: -0.08, contrast: 1.04, saturation: 0.84, highlights: [0, 0.002, 0.008] }),
  '11': grade({ warmth: 0.08, contrast: 1.12, saturation: 0.98, highlights: [0.014, 0.006, -0.008] }),
  '12': grade({ warmth: 0.2, contrast: 1.16, saturation: 0.96, shadows: [-0.002, 0, 0.006], bloom: 1.4 }),
  '13': grade({ warmth: -0.1, tint: 0.04, contrast: 1.12, saturation: 0.8 }),
  '14': grade({ warmth: 0.02, contrast: 1.12, saturation: 0.9 }),
  '15': grade({ warmth: 0.12, contrast: 1.1, saturation: 1.04, highlights: [0.016, 0.008, -0.01] }),
};
