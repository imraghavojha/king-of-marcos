import type { Vec3 } from '../../../src/shared/types.ts';

import fence from '../../../tools/city/heroes/arba-club/names.json' with { type: 'json' };

// c36334, Building 2. Local +z faces the clubhouse. The floor three opening and two half-turn flights follow the compiled Arba survey.
const yaw = -2.343226412426047;
function home(x: number, z: number, up = 0): Vec3 {
  return [
    3522.29 + x * Math.cos(yaw) + z * Math.sin(yaw),
    -31.86 + up,
    -273.05 - x * Math.sin(yaw) + z * Math.cos(yaw),
  ];
}
export const look = yaw + Math.PI;
export const start = home(-15.95, 13, 6.5);
export const areas = {
  wall: { center: home(-15.95, 21.05, 7.75), radius: 2 },
  strand: { center: [3520.34,-25.36,-296.52] as Vec3, radius:1.55,height:1.35 },
  couchEnd: { center: [3522.16,-25.36,-295.54] as Vec3, radius:1.4 },
  sofaGap: { center: [3523.34,-25.36,-294.95] as Vec3, radius:1.2 },
  sill: { center: [3517.58,-25.36,-300.01] as Vec3, radius:1.5 },
  stone: { center: home(-15.2, 17.6, 6.9), radius: 0.65 },
  threshold: { center: home(-17.1, 12.15, 6.5), radius: 0.45 },
  front: { center: home(-17.1, 10.8, 6.5), radius: 0.5 },
  hall: { center: home(-17.1, 9.68, 6.5), radius: 1.05 },
  landingLight: { center: home(-7, 9.7, 6.5), radius: 2.5 },
  neighbour: { center: home(-1.5, 10.8, 7.3), radius: 2.1 },
  tenant: { center: home(-1.5, 11.7, 6.5), radius: 1 },
  mat: { center: home(-1.5, 9.75, 6.5), radius: 1 },
  stairDoor: { center: home(6.74, 9.7, 6.5), radius: 1 },
  stair: { center: home(6.74, 11.85, 6.5), radius: 1.1, height: 1.2 },
  upperTurn: { center: home(6.74, 17.22, 4.875), radius: 0.8 },
  upperReturn: { center: home(8.95, 17.22, 4.875), radius: 0.8 },
  landing: { center: home(8.95, 11.85, 3.25), radius: 1.2, height: 1 },
  middle: { center: home(6.74, 11.85, 3.25), radius: 0.8 },
  lowerTurn: { center: home(6.74, 17.22, 1.625), radius: 0.8 },
  lowerReturn: { center: home(8.95, 17.22, 1.625), radius: 0.8 },
  bottom: { center: home(8.95, 11.85), radius: 0.85 },
  corridor: { center: home(4.55, 11.85), radius: 0.8 },
  passage: { center: home(4.55, 15.79), radius: 1.2 },
  impact: { center: [3503, -23.86, -282.49] as Vec3, radius: 1 },
  rail: { center: [3502.93, -27.61, -282.56] as Vec3, radius: 2 },
  out: { center: home(4.6, 22.6, -0.31), radius: 2, height: 1.6 },
  ladder: { center: home(6.7, 21.35, -0.26), radius: 1.5 },
  farLadder: { center: home(-15.95, 23.2, -0.36), radius: 1.5 },
  southExit: { center: [3541.62, -32.11, -260.5] as Vec3, radius: 3, height: 1.5 },
  sedan: { center: [3475, -32.63, -295] as Vec3, radius: 5 },
  bonnet: { center: [3476, -31.83, -295] as Vec3, radius: 2 },
  gap: { center: [3493, -32.66, -307] as Vec3, radius: 6 },
  fence: { center: [3508, -32.37, -314] as Vec3, radius: 5 },
  hose: { center: [3529.6, -31.24, -322.4] as Vec3, radius: 5 },
  // The post is solid. Put both releases on the near face of the chain.
  clasp: { center: [3529.46, -31.24, -322.16] as Vec3, radius: 0.8 },
  paving: { center: [3510, -32.51, -325] as Vec3, radius: 6 },
  turn: { center: [3527.1, -31.88, -331.94] as Vec3, radius: 6 },
  flagstones: { center: [3533.36, -31.91, -340.45] as Vec3, radius: 6 },
  rear: { center: [3490, -32.8, -309] as Vec3, radius: 5 },
  carport: { center: [3484.4, -32.56, -319.3] as Vec3, radius: 4 },
  carportIn: { center: [3497.2, -32.5, -300.2] as Vec3, radius: 1 },
  carportAcross: { center: [3500.25, -32.6, -300.2] as Vec3, radius: 1 },
  carportTurn: { center: [3500.25, -32.6, -310.7] as Vec3, radius: 1.1 },
  breezeway: { center: [3499.85, -32.48, -303.3] as Vec3, radius: 4 },
  grill: { center: [3525, -32, -320] as Vec3, radius: 4 },
  court: { center: [3526, -32, -332] as Vec3, radius: 14 },
  // Leave the south gate clear. A rout from the far edge drives the
  // file into the narrow return behind the building-four pool fence.
  east: { center: [3534.2, -31.92, -341.8] as Vec3, radius: 6 },
  sideStreet: { center: [3502, -32.48, -329] as Vec3, radius: 4 },
  street: { center: [3501, -32.54, -313] as Vec3, radius: 4 },
  west: { center: [3501, -32.74, -317] as Vec3, radius: 6 },
  road: { center: [3498, -32.79, -328] as Vec3, radius: 7 },
  gateApproach: { center: [3528.94, -32.04, -321.21] as Vec3, radius: 0.7 },
  gateIn: { center: [3528.65, -31.88, -323.48] as Vec3, radius: 0.8 },
  gateOut: { center: [3532.06, -31.88, -336.56] as Vec3, radius: 0.9 },
  gateDeck: { center: [3533.36, -31.91, -340.45] as Vec3, radius: 0.8 },
  deck: { center: [3528.11, -31.9, -344.45] as Vec3, radius: 1.6 },
  clubDoor: { center: [3522.52, -31.9, -346.05] as Vec3, radius: 1.3 },
  clinic: { center: [3524, -31.91, -344] as Vec3, radius: 3.5 },
};
// Adjacent sports and pool fences meet at the survey's second gate.
export const breachGate = { collapse: 355, panels: [fence['cf.11'], fence['cf.12'], fence['pf.3'], fence['pf.4']] };
export const ladders = [
  { id: 'rail', foot: areas.ladder.center, height: 4.4 },
  { id: 'kitchen', foot: areas.farLadder.center, height: 7.6 },
];
