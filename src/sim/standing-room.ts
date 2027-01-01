import type { Game } from './index.ts';
import type { Vec3 } from '../shared/types.ts';
import { support } from '../shared/movement.ts';
import { vehicleHeight, withinVehicle } from '../shared/vehicle.ts';

/** A request to stand on a particular floor. A point on a roof never resolves
 * to the street below it. Search outwards and reserve each friend's place. */
export function standingRoom(g: Game, at: Vec3, reserved: readonly Vec3[], reach = 4, on?: number): Vec3 | undefined {
  const [x,y,z] = at, w = g.world;
  const walk = g.s.players.length ? w.walk(g.s.players[0]) : w;
  for (let n = 0; n <= (reach / 0.36) ** 2; n++) {
    const r = Math.sqrt(n)*0.36, X = x + Math.cos(n*2.4)*r, Z = z + Math.sin(n*2.4)*r;
    const Y = support(w, X, Z, y + 0.6);
    if (!Number.isFinite(Y) || Math.abs(Y-y) > 1.6) continue;
    if (on !== undefined && w.course?.under([X,Y,Z], g.s.time) !== on) continue;
    if (reserved.some(p => Math.abs(p[1]-Y) < 1.7 && Math.hypot(p[0]-X,p[2]-Z) < 0.9)) continue;
    if (g.s.vehicles.some(v => v.position[1] < Y+1.75 && v.position[1]+vehicleHeight[v.kind] > Y+0.05 && withinVehicle(v,X,Z,0.36))) continue;
    // A cart is moved by a prop action and has no vehicle collider.
    // Spawning at the previous beacon can otherwise put a body in its load.
    if (g.s.props.some((p,i) => g.mission.props?.[i].heavy && Math.abs(p.position[1]-Y) < 1.7 &&
        Math.hypot(p.position[0]-X,p.position[2]-Z) < 1.6)) continue;
    if (g.s.people.some(p => Math.abs(p.position[1]-Y) < 1.7 && Math.hypot(p.position[0]-X,p.position[2]-Z) < 0.7)) continue;
    if (walk.blocked?.(X,Y,Z,0.34,1.75)) continue;
    const army = g.s.army, v = army.view;
    let busy = false;
    for (let i = 0; i < v.count; i++) {
      if (army.hp[i] > 0 && Math.abs(v.y[i]-Y) < 1.7 && Math.hypot(v.x[i]-X,v.z[i]-Z) < 0.75) { busy = true; break; }
    }
    if (busy) continue;
    return [X,Y,Z];
  }
}
