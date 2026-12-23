import type { SurfaceId } from '../../../shared/types.ts';

// Things that stand around buildings. The compiler gives each one a breakable box of this size, and yard.ts draws
// it inside that box. Append only: the order is stored in the tiles.

/** Width, height, depth in metres, surface, health, and the smallest size that still shows at the middle distance. */
export const YARD = {
  bin: [0.6, 1.08, 0.72, 'metal', 60], recycling: [0.6, 1.08, 0.72, 'metal', 60], dumpster: [1.95, 1.35, 1.35, 'metal', 1400], pallets: [1.22, 0.85, 1.05, 'wood', 120], crates: [0.9, 0.8, 0.5, 'wood', 60],
  woodpile: [2.1, 1.05, 0.5, 'wood', 420], mailbox: [0.24, 1.18, 0.5, 'metal', 60], kayak: [3.3, 0.72, 0.8, 'metal', 80], swing: [3.1, 2.1, 1.7, 'metal', 160], trampoline: [3.1, 0.85, 3.1, 'metal', 140],
  grill: [1.1, 1.12, 0.6, 'metal', 90], couch: [2, 0.88, 0.92, 'cloth', 110], chairs: [1.7, 0.95, 0.85, 'wood', 60], bikes: [1.75, 1.05, 0.7, 'metal', 70], ponger: [2.44, 0.78, 0.62, 'wood', 60],
  planter: [0.56, 0.75, 0.56, 'stucco', 70], reindeer: [0.45, 1.3, 1.05, 'metal', 30], inflatable: [1.5, 0.34, 1.2, 'cloth', 20], bench: [1.6, 0.88, 0.62, 'wood', 120], picnic: [1.85, 0.78, 1.6, 'wood', 160],
  toolShed: [2.44, 2.35, 1.85, 'wood', 420], tyres: [1.3, 0.92, 0.7, 'cloth', 220], propane: [2.4, 1.2, 0.95, 'metal', 500], freezer: [1.9, 2, 0.82, 'metal', 380], rack: [2, 0.88, 0.7, 'metal', 200],
  rentSign: [0.75, 1.25, 0.08, 'wood', 24], mower: [0.6, 1.02, 1.35, 'metal', 70], firepit: [2.3, 0.5, 2.3, 'limestone', 160], doghouse: [0.8, 0.85, 1, 'wood', 90], slide: [0.7, 1.45, 1.9, 'metal', 60],
  washing: [3.4, 1.95, 0.5, 'cloth', 40], boat: [4.6, 1.5, 1.8, 'metal', 420], ladder: [0.45, 2.8, 0.5, 'metal', 50], cooler: [0.75, 0.42, 0.42, 'metal', 40], transformer: [1.05, 0.95, 1, 'metal', 900], greaseBin: [1.1, 1.15, 0.9, 'metal', 500],
  hay: [1.05, 0.95, 0.5, 'grass', 160], cornhole: [0.61, 0.42, 1.22, 'wood', 40], cactus: [0.9, 1.15, 0.8, 'foliage', 60], newsBox: [0.5, 1.15, 0.45, 'metal', 140],
} as const satisfies Record<string, readonly [number, number, number, SurfaceId, number]>;
export type YardId = keyof typeof YARD;
export const YARD_IDS = Object.keys(YARD) as YardId[];

export const FENCES = ['chainLink', 'picket', 'cedar', 'dryStone', 'iron'] as const;
export type FenceId = (typeof FENCES)[number];
export const FENCE_SIZE: Record<FenceId, readonly [height: number, half: number, surface: SurfaceId, health: number]> = {
  chainLink: [1.2, 0.03, 'metal', 60], picket: [0.95, 0.03, 'wood', 34], cedar: [1.8, 0.04, 'wood', 70], dryStone: [0.62, 0.17, 'limestone', 480], iron: [1.05, 0.025, 'metal', 160],
};
