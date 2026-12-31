import type { World } from '../../../sim/world.ts';
import { ANIMS } from '../../../shared/constants.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { withinVehicle, vehicleHeight } from '../../../shared/vehicle.ts';
import type { Frame, Note } from '../score.ts';
import type { Sees } from '../arrivals.ts';

// Seated, carried and paired performances have their own supports.
// A performer on their feet or knees can stop short of another person.
const GROUNDED = new Set(['wait','walk','run','stand','hide','wave','cold','mouth','head','film','call','talk','point','beckon','cough','breathless','listen','shawl','child','bag','pace','flee','limp','urge','frozen','glance','yield','shake']);
const DEAD = ANIMS.indexOf('death');
const overlaps = (a: Vec3,b: Vec3) => Math.abs(a[1]-b[1]) < 1.55 && (a[0]-b[0])**2+(a[2]-b[2])**2 < 0.62**2;
type Mark = { x: number; z: number; at: Vec3; time: number };

// A mark belongs to the whole take. Keep it across the return to play until
// the extra is out of view. Never write a correction into a snapshot.
export class Blocking {
  private marks = new Map<string, Mark>();
  reset() { this.marks.clear(); }

  apply(f: Frame, w: World, sees: Sees, active: boolean, cut: boolean) {
    if (!active && !this.marks.size) return true;
    const me = f.s.players[0];
    if (!me || !f.eye) return true;
    const fixed = f.s.players.filter(p => p.vehicle === null).map(p => p.position);
    const army = f.s.soldiers;
    for (let i = 0; i < army.count; i++) {
      if (army.anim[i] !== DEAD && Math.abs(army.x[i] - f.eye[0]) < 34 && Math.abs(army.z[i] - f.eye[2]) < 34)
        fixed.push([army.x[i], army.y[i], army.z[i]]);
    }
    const actors: Note[] = [];
    for (const n of f.notes) {
      if (n.model !== 'actor' || n.carrier !== undefined) continue;
      if (!GROUNDED.has(n.pose ?? 'wait') || n.dismount !== undefined || n.fall || n.pitch || n.roll || n.leftHand || n.rightHand) {
        fixed.push(n.position);
        continue;
      }
      if (Math.hypot(n.position[0]-f.eye[0], n.position[2]-f.eye[2]) < 32 || this.marks.has(n.key)) actors.push(n);
    }
    if (!actors.length) { this.reset(); return true; }
    let clearShot = true;
    const next = new Map<string, Mark>(), walk = w.walk(me);
    // Until an actor has stepped away, nobody else may take the place in
    // which they were just seen. Otherwise script order favours the first
    // runner and forces a stationary neighbour off their support.
    const reserved = new Map<string, Vec3>();
    if (!cut) for (const n of actors) {
      const prior = this.marks.get(n.key);
      if (prior && sees(prior.at)) reserved.set(n.key, prior.at);
    }
    const clear = (at: Vec3) => {
      for (const other of reserved.values()) if (overlaps(other,at)) return false;
      const [x,y,z] = at;
      if (fixed.some(p => overlaps(p,at))) return false;
      if (f.s.vehicles.some(v => v.position[1] < y+1.7 && v.position[1]+vehicleHeight[v.kind] > y+0.05 && withinVehicle(v,x,z,0.31))) return false;
      return !walk.blocked?.(x,y,z,0.31,1.72);
    };
    for (const n of actors) {
      const was = this.marks.get(n.key), [x,y,z] = n.position;
      const visible = reserved.delete(n.key);
      if (!active && (!was || !visible && !sees(n.position))) continue;
      const tryAt = (dx: number,dz: number): Vec3 | undefined => {
        const floor = w.groundHeight(x+dx,z+dz,y+0.42);
        if (!Number.isFinite(floor) || Math.abs(floor-y) > (n.ground ? 2.5 : 0.6)) return;
        const at: Vec3 = [x+dx,floor,z+dz];
        return clear(at) ? at : undefined;
      };
      // A shot change can put the actor back on their original mark.
      let at = was && visible ? tryAt(was.x,was.z) : tryAt(0,0);
      let stopped = false;
      if (was && visible && at) {
        const [a,b,c] = was.at;
        const jump = Math.hypot(at[0]-a,at[1]-b,at[2]-c);
        // Clear endpoints do not imply a clear path. A delayed script can
        // put the next sample beyond a thin wall in a single picture.
        if (jump > 0.02 && (jump > Math.max(0.16, (f.t-was.time)*8) ||
            walk.reaches?.(a,b,c,...at,0.3,1.7) === false)) at = undefined;
      }
      // An actor already in view can wait for a path to clear. Do not jump
      // to a new mark when a moving car crosses the one they wanted.
      if (!at && was && visible && clear(was.at) &&
          Math.abs(w.groundHeight(was.at[0],was.at[2],was.at[1]+0.42)-was.at[1]) < 0.08) {
        at = was.at;
        if (n.pose !== 'hide') n.pose = 'wait';
        stopped = true;
      }
      if (!at && active && !visible) {
        for (let i = 1; i <= 64 && !at; i++) {
          const angle = i * 2.4, r = Math.sqrt(i) * 0.32;
          at = tryAt(Math.cos(angle)*r,Math.sin(angle)*r);
        }
      }
      if (!at) {
        if (active && sees(n.position)) clearShot = false;
        fixed.push(n.position);
        continue;
      }
      const dx = at[0]-x, dy = at[1]-y, dz = at[2]-z;
      if (active || dx || dz) next.set(n.key, {
        x: stopped && was ? was.x : dx, z: stopped && was ? was.z : dz, at, time: f.t,
      });
      if (dx || dz || Math.abs(dy)>0.001) {
        n.position = at;
        for (const o of f.notes) if (o.model !== 'actor' && o.carrier === undefined && o.key.startsWith(n.key+'/')) {
          o.position = [o.position[0]+dx,o.position[1]+dy,o.position[2]+dz];
        }
      }
      fixed.push(at);
    }
    this.marks = next;
    return clearShot;
  }
}
