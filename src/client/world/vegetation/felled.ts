/** Leaves out the plants a mission says are gone (`felled` in src/sim/mission.ts): each is the one nearest to its place, within half a metre. Eight floats a plant, the fifth its width. No three.js here. */
export function fell(rows: Float32Array, places: readonly (readonly [number, number])[] = []): number[] {
  return places.flatMap(([x, z]) => {
    let best = -1, near = 0.5;
    for (let i = 0; i < rows.length; i += 8) { const d = Math.hypot(rows[i] - x, rows[i + 2] - z); if (d < near) { near = d; best = i; } }
    if (best < 0) return [];
    // Too small for every way of drawing it, near and far, and for its share of the ground.
    rows[best + 4] = rows[best + 5] = 0;
    return [best / 8];
  });
}
