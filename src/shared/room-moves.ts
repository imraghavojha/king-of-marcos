import changes from './room-moves.json' with { type: 'json' };

// tools/furniture/arrange.mjs. Ordinary floors use [panel, floor in 128ths, dx?, dz?].
// Packed interiors also need the old footprint to identify the triangles on that panel.
// No dx means that no placement would fit this floor clear of both walls and doorways.
export type Move = number[];
// `also`: the next build of the same named building, with the same furniture. See furnishPacked in room.ts.
export const moves = changes as unknown as Record<number, { seed: string | number; also?: string; changes: Move[] }>;
export const movesOf = (id: number, build: string | undefined) => {
  const plan = moves[id];
  return plan && build !== undefined && (plan.seed === build || plan.also === build) ? plan.changes : [];
};
