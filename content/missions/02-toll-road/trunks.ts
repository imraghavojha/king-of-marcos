import type { CompiledBuilding, Panel } from '../../../src/shared/city.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

// The four trees that stood where the household built its ramp, one of them grown into its side (`felled` in index.ts takes them out of the town). They cut them with axes, dragged
// two trunks and a crown to the side of the road, south of the ramp, and left the one stump one can see, under the high end. One list, read twice:
// here for what stands in the way, and by src/client/stage/missions/02.ts for what it looks like. Beside every way: tests/missions/toll-road-trees.test.ts.
export const FELLED: readonly (readonly [number, number])[] = [[2687.17, -427.03], [2703.95, -432.11], [2715.53, -426.29], [2703.62, -422.71]];

export interface Trunk { id: string; look: 'tollTrunk' | 'tollCrown' | 'tollStump'; at: Vec3; yaw: number; half: Vec3 }
export const trunks: Trunk[] = [
  { id: 'stump', look: 'tollStump', at: [FELLED[0][0], -32.17, FELLED[0][1]], yaw: 0.7, half: [0.4, 0.24, 0.4] },
  { id: 'first', look: 'tollTrunk', at: [2690.4, -32.17, -418.7], yaw: 0.11, half: [3.45, 0.34, 0.33] },
  { id: 'thin', look: 'tollCrown', at: [2697.9, -32.17, -420.1], yaw: -0.42, half: [2.4, 0.42, 0.3] },
  { id: 'second', look: 'tollTrunk', at: [2712, -32.12, -419.6], yaw: Math.PI - 0.16, half: [3.45, 0.34, 0.33] },
];
/** Three tons of oak. A car stops at one, and nothing here breaks it. */
const solid = ({ at: [x, y, z], yaw, half }: Trunk): Panel => ({
  kind: 'rail', surface: 'wood', build: 'woodPost', storey: 0, center: [x, y + half[1], z], half, yaw, pitch: 0, health: 9000, mass: 3000, need: 0, supports: [], outline: null, opening: null,
});
export const lying: CompiledBuilding = {
  id: 20007, name: 'Felled for the ramp', hero: false, enterable: false, min: [2684, -34, -430], max: [2718, -30, -414], panels: trunks.map(solid),
};
