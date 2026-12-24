import type { TierName } from '../../../shared/types.ts';

export interface Tier {
  /** Metres at which a tree drops to the next mesh, and finally to its impostor. */
  lod: [number, number, number];
  /** The same for shadows, which can step down much earlier. */
  shadowLod: [number, number];
  undergrowth: number; frame: number; foliage: number; bark: number; normals: boolean;
  /** Grass rings in metres, and blades per square metre in each. */
  grass: { range: number; blades: number; width: number; segments: number }[];
  litter: number; leaves: number;
}
export const TIERS: Record<TierName, Tier> = {
  low: { lod: [11, 34, 78], shadowLod: [10, 34], undergrowth: 42, frame: 128, foliage: 512, bark: 512, normals: false, litter: 7, leaves: 160,
    grass: [{ range: 7, blades: 190, width: 1.4, segments: 1 }, { range: 18, blades: 48, width: 2.6, segments: 1 }] },
  medium: { lod: [14, 50, 120], shadowLod: [16, 50], undergrowth: 65, frame: 128, foliage: 512, bark: 1024, normals: true, litter: 10, leaves: 320,
    grass: [{ range: 8, blades: 330, width: 1.15, segments: 2 }, { range: 26, blades: 75, width: 2.1, segments: 1 }] },
  high: { lod: [15, 48, 125], shadowLod: [9, 40], undergrowth: 95, frame: 128, foliage: 1024, bark: 1024, normals: true, litter: 13, leaves: 600,
    grass: [{ range: 7.5, blades: 620, width: 0.95, segments: 2 }, { range: 20, blades: 170, width: 1.6, segments: 1 }, { range: 40, blades: 46, width: 3.1, segments: 1 }] },
};
