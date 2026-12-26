/** Alkek's north flight is a separate model above the terrain. The terrain
 * planter put two crowns through the steps and two shrubs through the rail.
 * Move them to the beds beside the flights, and set the oak at the foot back
 * in its own bed. Shift the head-high thicket off the approach.
 * Match original feet in metres, independent of row order.
 * Both plant lists and trunk collision must move before their cells are built. */
const beds = [
  // old x, z                       new x, y, z
  [-377.890625, 35.390625,         -377.673, -0.382, 59.344], // red oak
  [-377.078125, 36.843750,         -373.391, -0.802, 60.362], // elm
  [-366.640625, 21.000000,         -367.674, -3.451, 16.653], // live oak
  [-371.734375, 36.796875,         -370.121, -3.160, 25.173],
  [-368.296875, 37.062500,         -367.686, -3.265, 24.530],
  [-361.265625, 32.187500,         -362.889, -3.516, 23.457], // thicket
] as const;

export function clearSteps(rows: Float32Array, stride: 6 | 8): void {
  for (let i = 0; i < rows.length; i += stride) {
    const x = rows[i], z = rows[i + 2];
    if (x < -378 || x > -361 || z < 20 || z > 38) continue;
    // Instance coordinates are quantised to 1/64 m. Trunks retain the survey precision.
    for (const [fromX, fromZ, a, y, b] of beds) {
      if (Math.abs(x - fromX) > 0.012 || Math.abs(z - fromZ) > 0.012) continue;
      rows[i] = a; rows[i + 1] = y; rows[i + 2] = b;
      break;
    }
  }
}
