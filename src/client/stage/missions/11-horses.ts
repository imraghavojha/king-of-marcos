import type { Snapshot, Vec3 } from '../../../shared/types.ts';
import { ANIMS, UNITS } from '../../../shared/constants.ts';
import { lookOf } from '../../../shared/look.ts';
import { withinVehicle } from '../../../shared/vehicle.ts';
import type { World } from '../../../sim/world.ts';
import type { StagedHorse } from '../../characters/army/index.ts';

type Ground = Pick<World, 'groundHeight' | 'blocked'>;
type Mount = StagedHorse & { previous: Vec3; side: number; seed: number; /** So far has it turned away from the truck. */ turned: number };
const cavalry = UNITS.indexOf('cavalry'), dead = ANIMS.indexOf('death');
/** An empty horse turns so far away from the truck, and so far in a tick. */
const VEERS = 0.7, TURNS = 0.05;

// A rider boards the truck under the same soldier id. Carry the horse on
// separately from his last stride. It never takes a seat or a vehicle slot.
export class LooseHorses {
  private tick = -1;
  private riding = new Map<number, Mount>();
  readonly horses = new Map<number, Mount>();

  reset() {
    this.tick = -1;
    this.riding.clear();
    this.horses.clear();
  }

  read(s: Snapshot, world: Ground) {
    if (s.tick === this.tick) return;
    if (s.tick < this.tick) this.reset();
    const v = s.soldiers, steps = Math.min(90, s.tick - this.tick);
    this.tick = s.tick;
    const seen = new Set<number>();
    for (let i = 0; i < v.count; i++) {
      const id = v.id[i], last = this.riding.get(id);
      if (v.flags[i] & 8 && v.unit[i] === cavalry && v.anim[i] !== dead) {
        seen.add(id);
        this.horses.delete(id);
        const position: Vec3 = [v.x[i], v.y[i], v.z[i]];
        const speed = last ? Math.min(20, 30 * Math.hypot(position[0] - last.position[0], position[2] - last.position[2]) / steps) : 0;
        this.riding.set(id, { position, previous: position, yaw: v.yaw[i], speed, seed: v.look[i], side: 0, turned: 0, graze: 0 });
      } else if (last) {
        this.riding.delete(id);
        if (v.flags[i] & 8 || v.anim[i] === dead) continue;
        // Shy away from the side of the truck he jumped towards.
        const [x, , z] = last.position;
        let near = 64;
        for (const car of s.vehicles) {
          const dx = car.position[0] - x, dz = car.position[2] - z, d = dx * dx + dz * dz;
          if (d >= near) continue;
          near = d;
          last.side = Math.sign(dx * Math.cos(last.yaw) - dz * Math.sin(last.yaw));
        }
        Object.assign(last, lookOf('cavalry', last.seed).mount);
        this.horses.set(id, last);
      }
    }
    for (const id of this.riding.keys()) if (!seen.has(id)) this.riding.delete(id);
    for (let k = 0; k < steps; k++) {
      for (const h of this.horses.values()) {
        h.previous = h.position;
        if (h.speed <= 0) continue;
        const [x, y, z] = h.position;
        /** Room for all of it there, and out of the way of whoever rides after him. */
        const go = (yaw: number) => {
          const dx = -Math.sin(yaw), dz = -Math.cos(yaw), X = x + dx * h.speed / 30, Z = z + dz * h.speed / 30, Y = world.groundHeight(X, Z, y + 0.55);
          const free = (f: number) => !world.blocked(X + f * dx, Y + 0.35, Z + f * dz, 0.39, 1.4)
            && !s.vehicles.some(car => Math.abs(car.position[1] - Y) < 2 && withinVehicle(car, X + f * dx, Z + f * dz, 0.39));
          if (Math.abs(y - Y) > 0.5 || !free(1.1) || !free(0) || !free(-1)) return false;
          h.yaw = yaw;
          h.position = [X, Y, Z];
          return true;
        };
        // It breaks out to the side at once. Where it slowed down in its lane, the next rider of the row went through it.
        const out = h.turned < VEERS ? Math.min(TURNS, VEERS - h.turned) : 0;
        if (go(h.yaw + h.side * out)) h.turned += out;
        else if (!go(h.yaw)) { h.speed = 0; continue; }
        h.speed = Math.max(0, h.speed - (h.turned < VEERS ? 0 : 0.13));
      }
    }
  }
}
