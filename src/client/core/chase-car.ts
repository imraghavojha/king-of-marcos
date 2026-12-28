import type { Snapshot, Vec3 } from '../../shared/types.ts';

/** Outside the square the route follows the stolen truck. At the kerb
 * the hazards and horn need to come from the same usable car. */
export function chaseCar(s: Snapshot, bonnet: Vec3) {
  if (s.players.some(p => p.health > 0 && p.vehicle !== null)) return;
  return s.vehicles.find(v => v.kind === 'suburban' && v.health > 0 && !v.occupants.length &&
    v.held === undefined && !v.throttleLocked && Math.hypot(...v.velocity) < 0.8 &&
    s.players.some(({ health, position: [x, , z] }) => health > 0 &&
      Math.hypot(x - bonnet[0], z - bonnet[2]) < 32 && Math.hypot(x - v.position[0], z - v.position[2]) < 28));
}
