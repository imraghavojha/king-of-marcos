import type { PlayerState, Vec3, VehicleId } from '../shared/types.ts';
import { handling, integrateVehicle } from '../shared/vehicle.ts';
export { handling } from '../shared/vehicle.ts';
import { unit, dist } from './state.ts';
import type { Game } from './index.ts';
import { carryDeck } from './water.ts';
import { wound } from './combat.ts';

export function addVehicle(g: Game, kind: VehicleId, at: Vec3, yaw = 0, tag?: string) {
  g.s.vehicles.push({
    id: g.s.vehicles.length,
    kind,
    tag,
    position: [...at],
    yaw,
    speed: 0,
    steer: 0,
    wheelSpin: 0,
    velocity: [0, 0, 0],
    rotation: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)],
    health: handling[kind].hp,
    occupants: [],
  });
}
export function enter(g: Game, p: PlayerState) {
  if (p.vehicle !== null || !p.health) return;
  let best = Infinity;
  for (const v of g.s.vehicles) {
    const h = handling[v.kind],
      d = dist(p.position, v.position);
    if (
      v.health > 0 &&
      v.occupants.length < h.seats &&
      d < (h.width + 2.1) ** 2 &&
      d < best &&
      !g.world.covered(p.position[0], p.position[1] + 1, p.position[2], v.position[0], v.position[1] + 1, v.position[2])
    ) {
      p.vehicle = v.id;
      best = d;
    }
  }
  if (p.vehicle !== null) {
    g.s.vehicles[p.vehicle].occupants.push(p.id);
    p.stance = 'driving';
    delete p.deck;
    p.swimming = false;
  }
}
export function exit(g: Game, p: PlayerState) {
  if (p.vehicle === null) return;
  const v = g.s.vehicles[p.vehicle],
    h = handling[v.kind];
  const index = v.occupants.indexOf(p.id);
  if (index >= 0) v.occupants.splice(index, 1);
  if (v.kind === 'glassBoat' && v.health) {
    p.position = [v.position[0], v.position[1] + 0.45, v.position[2]];
    p.deck = v.id;
    p.vehicle = null;
    p.stance = 'stand';
    p.velocity = [0, 0, 0];
    return;
  }
  for (let side = -1; side <= 1; side += 2) {
    const x = v.position[0] + side * (h.width + 0.58) * Math.cos(v.yaw);
    const z = v.position[2] - side * (h.width + 0.58) * Math.sin(v.yaw);
    const y = g.world.groundHeight(x, z, v.position[1] + 0.4);
    if (!g.world.blocked(x, y, z, 0.31, 1.75)) {
      p.position = [x, y, z];
      break;
    }
  }
  p.vehicle = null;
  p.stance = 'stand';
  p.velocity = [0, 0, 0];
}
function patrol(g: Game, v: Game['s']['vehicles'][number]) {
  if (!v.route?.length || !v.health) return null;
  let j = v.waypoint ?? 0;
  if (dist(v.position, v.route[j]) < 6) j = v.waypoint = (j + 1) % v.route.length;
  const at = v.route[j],
    heading = Math.atan2(v.position[0] - at[0], v.position[2] - at[2]);
  const error = Math.atan2(Math.sin(v.yaw - heading), Math.cos(v.yaw - heading));
  const f = g.autoDrive;
  f.moveX = Math.min(1, Math.max(-1, error * 2));
  f.moveY = v.speed < (Math.abs(error) > 1 ? 1.6 : (v.cruise ?? 2.5)) ? 1 : 0;
  return f;
}
export function drive(g: Game) {
  const s = g.s,
    a = s.army,
    b = a.view,
    W = g.world;
  for (const v of s.vehicles) {
    const h = handling[v.kind],
      p = v.position,
      boat = v.kind === 'glassBoat';
    const oldX = p[0],
      oldZ = p[2],
      oldYaw = v.yaw;
    const driver = g.playerIndex(v.occupants[0]),
      f = driver < 0 ? patrol(g, v) : s.kit[driver].frame;
    integrateVehicle(v, f, W, (body, dx, dz, vx, vz) => {
      const sign = Math.sign(v.speed);
      for (let edge = 0; edge < 3; edge++) {
        const offset = (edge === 0 ? 0 : edge === 1 ? -0.8 : 0.8) * h.width;
        const j = W.ray(p[0] - dz * offset, p[1] + 0.7, p[2] + dx * offset, dx * sign, 0, dz * sign, h.length + 1.5);
        if (j < 0) continue;
        const panel = W.boxes[j].panel;
        const loss = panel.surface === 'glass' ? 0.96 : panel.kind === 'rail' || panel.surface === 'wood' ? 0.86 : 0.66;
        if (W.damage(g, j, v.speed * v.speed, [vx, 2, vz], panel.center)) {
          v.health = Math.max(0, v.health - Math.abs(v.speed) * (1 - loss) * 3);
          v.speed *= loss;
        }
      }
    });
    const dx = -Math.sin(v.yaw),
      dz = -Math.cos(v.yaw);
    if (boat) carryDeck(g, v, oldX, oldZ, oldYaw);

    let load = 0;
    for (let i = 0; i < b.count; i++)
      if (a.drag[i] === v.id + 1) {
        const side = a.dragSide[i],
          fore = (h.length + 0.15) * Math.sign(v.speed) - 0.25 * load;
        const tx = p[0] + dx * fore - dz * side,
          tz = p[2] + dz * fore + dx * side;
        if (!a.dragTime[i]-- || Math.abs(v.speed) < 2 || W.blocked(tx, p[1], tz, 0.24, 0.6)) {
          a.drag[i] = a.dragTime[i] = 0;
          a.pile[i] = 90;
          continue;
        }
        b.x[i] = tx;
        b.z[i] = tz;
        b.y[i] = p[1] + Math.min(0.42, 0.085 * load++);
      }
    v.speed *= Math.max(0.9, 1 - 0.006 * load);

    if (Math.abs(v.speed) > 3) {
      s.noise = Math.max(s.noise, Math.abs(v.speed) * 2);
      for (let i = 0; i < b.count; i++) {
        if (a.drag[i] || a.deck[i] || a.stun[i] || (!a.hp[i] && !a.pile[i]) || Math.abs(b.y[i] - p[1]) > 1.8) continue;
        const u = b.x[i] - p[0],
          t = b.z[i] - p[2];
        if (Math.abs(u * dz - t * dx) > h.width + 0.32 || Math.abs(u * dx + t * dz) > h.length + 0.35) continue;
        if (b.unit[i] === unit.spearman && Math.cos(b.yaw[i] - v.yaw) * Math.sign(v.speed) < -0.3) {
          v.speed = 0;
          v.health = Math.max(0, v.health - 100);
          break;
        }
        if (!a.hp[i]) {
          v.speed *= 0.94;
          a.pile[i] = 0;
          continue;
        }
        if (b.unit[i] === unit.pavise && b.shield[i]) {
          v.speed *= 0.68;
          v.health = Math.max(0, v.health - 28);
          b.shield[i] = 0;
          b.flags[i] &= ~1;
        }
        const speed = v.speed;
        wound(g, i, Math.abs(speed) * 11, [dx * speed, Math.abs(speed) * 0.58, dz * speed], 'vehicle');
        if (!a.hp[i]) {
          a.pile[i] = 90;
          if (Math.abs(u * dz - t * dx) < h.width * 0.74 && load < 5) {
            a.drag[i] = v.id + 1;
            a.dragTime[i] = 10 + (b.look[i] % 18);
            a.dragSide[i] = t * dx - u * dz;
            load++;
          }
        }
        v.speed *= v.kind === 'bus' ? 0.979 : v.kind === 'pickup' || v.kind === 'suburban' ? 0.925 : 0.875;
        if (Math.abs(v.speed) < 3) break;
      }
    }
    v.driveSpeed = v.speed;
    for (let j = v.occupants.length - 1; j >= 0; j--) {
      const rider = s.players[g.playerIndex(v.occupants[j])];
      if (!rider) continue;
      if (!v.health) {
        exit(g, rider);
        continue;
      }
      const side = h.width * (j % 2 ? 1 : -1) * 0.48,
        fore = j > 1 ? -0.7 : 0.4;
      rider.position[0] = p[0] - dz * side + dx * fore;
      rider.position[2] = p[2] + dx * side + dz * fore;
      rider.position[1] = p[1] + 0.15;
      for (let k = 0; k < 3; k++) rider.velocity[k] = v.velocity[k];
    }
  }
}
