import changes from './room-moves.json' with { type: 'json' };

// tools/furniture/arrange.mjs. Ordinary floors use [panel, floor in 128ths, dx?, dz?].
// Packed interiors also need the old footprint to identify the triangles on that panel.
// No dx means that no placement would fit this floor clear of both walls and doorways.
export type Move = number[];
export const moves = changes as unknown as Record<number, { seed: string | number; changes: Move[] }>;
