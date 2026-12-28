import type { TierName } from '../../shared/types.ts';

export interface Quality {
  /** Most pixels rendered before upscaling, and most pixels shown. */
  internalPixels: number;
  outputPixels: number;
  /** Lowest share of the internal width that dynamic resolution may fall to. */
  minScale: number;
  gpuBudgetMs: number;
  cascades: { half: number; every: number }[];
  shadowSize: number;
  shadowTaps: number;
  softShadows: boolean;
  contactShadows: boolean;
  coverSize: number;
  aoSlices: number;
  aoSteps: number;
  bounce: boolean;
  reflectionSteps: number;
  shaftSteps: number;
  columnSteps: number;
  motionBlurTaps: number;
  cloudSize: number;
  cloudSteps: number;
  /** Glare: the first step shrinks the picture by 2 to this power. */
  bloomStart: number; bloomLevels: number;
  /** Averages occlusion over time in its own pass. Without it the antialiasing does the job alone. */
  settleOcclusion: boolean;
  /** Height lookups per pixel for open sky and for how much sky is visible. */
  coverTaps: [open: number, sky: number];
  /** Frames between pieces of new sky. */
  skyEvery: number;
  decals: number;
  rain: number;
  maxLights: number;
  /** Local lights that may cast shadows at the same moment, and the size of each map. */
  lampShadows: { count: number; size: number };
}

/** Effects switched back to their simple form with ?plain=edges,lamps,rim, so that their cost can be timed on one build. Read once, at the start.
 * For the gate as well: faint, sky, mirrors, shafts (README). */
export const PLAIN = new Set<string>();

export const QUALITY: Record<TierName, Quality> = {
  low: {
    internalPixels: 1280 * 800, outputPixels: 1920 * 1200, minScale: 0.6, gpuBudgetMs: 13,
    cascades: [{ half: 24, every: 1 }, { half: 130, every: 3 }],
    shadowSize: 1536, shadowTaps: 4, softShadows: false, contactShadows: false, coverSize: 512,
    aoSlices: 1, aoSteps: 3, bounce: false, reflectionSteps: 9, shaftSteps: 8, columnSteps: 8, motionBlurTaps: 0,
    cloudSize: 640, cloudSteps: 36, bloomStart: 2, bloomLevels: 4, settleOcclusion: false, coverTaps: [2, 3], skyEvery: 2, decals: 2048, rain: 3000, maxLights: 128, lampShadows: { count: 1, size: 512 },
  },
  medium: {
    internalPixels: 1600 * 1000, outputPixels: 2560 * 1600, minScale: 0.6, gpuBudgetMs: 13,
    cascades: [{ half: 16, every: 1 }, { half: 60, every: 2 }, { half: 240, every: 4 }],
    shadowSize: 2048, shadowTaps: 6, softShadows: false, contactShadows: false, coverSize: 1024,
    aoSlices: 2, aoSteps: 3, bounce: false, reflectionSteps: 12, shaftSteps: 12, columnSteps: 12, motionBlurTaps: 6,
    cloudSize: 1024, cloudSteps: 56, bloomStart: 1, bloomLevels: 6, settleOcclusion: true, coverTaps: [3, 4], skyEvery: 1, decals: 4096, rain: 7000, maxLights: 256, lampShadows: { count: 2, size: 768 },
  },
  high: {
    // Side by side at full size nobody tells 1600x1000 from 1920x1200, nor 1408x880 from 1600x1000 (28 December, indoors, standing and moving; not compared outdoors), which runs 39 instead of 34 pictures a second in the opening of mission 1. The floor stays where it was, at 1248 pixels across.
    internalPixels: 1408 * 880, outputPixels: 2880 * 1800, minScale: 0.886, gpuBudgetMs: 13.5,
    cascades: [{ half: 12, every: 1 }, { half: 40, every: 1 }, { half: 130, every: 2 }, { half: 420, every: 4 }],
    shadowSize: 2048, shadowTaps: 8, softShadows: true, contactShadows: true, coverSize: 1024,
    aoSlices: 2, aoSteps: 5, bounce: true, reflectionSteps: 20, shaftSteps: 16, columnSteps: 18, motionBlurTaps: 8,
    cloudSize: 1536, cloudSteps: 72, bloomStart: 1, bloomLevels: 6, settleOcclusion: true, coverTaps: [4, 4], skyEvery: 1, decals: 8192, rain: 12000, maxLights: 384, lampShadows: { count: 4, size: 1024 },
  },
};
