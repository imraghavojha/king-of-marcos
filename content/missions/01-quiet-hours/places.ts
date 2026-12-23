import type { Vec3 } from '../../../src/shared/types.ts';

// c36334, Building 2. Local +z faces the clubhouse. Replace the upper
// landing marks together when the playable stairs ship.
const yaw = -2.343226412426047;
function home(x: number, z: number, up = 0): Vec3 {
  return [
    3522.29 + x * Math.cos(yaw) + z * Math.sin(yaw),
    -32.08 + up,
    -273.05 - x * Math.sin(yaw) + z * Math.cos(yaw),
  ];
}
export const look = yaw + Math.PI;
export const start = home(-12, 14, 6.5);
export const areas = {
  wall: { center: home(-12, 21.1, 7.7), radius: 2 },
  hall: { center: home(-7, 14.8, 6.5), radius: 2.2 },
  neighbour: { center: home(-2, 14.8, 7.3), radius: 2.1 },
  stair: { center: home(11.5, 14.8, 6.5), radius: 1.3 },
  landing: { center: home(8, 17.8, 3.25), radius: 2.5 },
  impact: { center: home(8.364, 20.812, 8.39), radius: 3 },
  rail: { center: home(8.364, 20.812, 5.14), radius: 2 },
  out: { center: home(8.5, 25.5), radius: 2.5 },
  ladder: { center: home(11, 22.3), radius: 1.5 },
  farLadder: { center: home(-12, 22.3), radius: 1.5 },
  sedan: { center: [3475, -31.9, -295] as Vec3, radius: 5 },
  bonnet: { center: [3476, -31.4, -295] as Vec3, radius: 2 },
  gap: { center: [3493, -32, -307] as Vec3, radius: 6 },
  fence: { center: [3508, -32, -314] as Vec3, radius: 5 },
  hose: { center: [3531, -31.6, -325] as Vec3, radius: 5 },
  paving: { center: [3510, -32, -325] as Vec3, radius: 6 },
  turn: { center: [3543, -32, -333] as Vec3, radius: 6 },
  flagstones: { center: [3522, -32, -339] as Vec3, radius: 6 },
  rear: { center: [3490, -32, -309] as Vec3, radius: 5 },
  carport: { center: [3478, -31.9, -302] as Vec3, radius: 4 },
  breezeway: { center: [3503, -32, -300] as Vec3, radius: 4 },
  grill: { center: [3525, -32, -320] as Vec3, radius: 4 },
  court: { center: [3526, -32, -332] as Vec3, radius: 14 },
  east: { center: [3545, -32, -349] as Vec3, radius: 6 },
  west: { center: [3494, -32, -317] as Vec3, radius: 6 },
  road: { center: [3487, -32, -326] as Vec3, radius: 7 },
  clinic: { center: [3516, -32, -334] as Vec3, radius: 3.5 },
};
export const ladders = [
  { id: 'rail', foot: areas.ladder.center, height: 3.4 },
  { id: 'kitchen', foot: areas.farLadder.center, height: 6.6 },
];
