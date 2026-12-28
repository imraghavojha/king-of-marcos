import type { Vec3 } from '../../../shared/types.ts';
import type { World } from '../../../sim/world.ts';
import type { Shown } from '../players/animator.ts';
import { wallAt } from '../players/clear.ts';
import { B } from '../players/data.ts';
import { clamp, ease, qblend, qaxis, qmul, rotate } from '../players/maths.ts';
import type { Pose, Rig } from '../players/skeleton.ts';

const origin: Vec3 = [0,0,0], direction: Vec3 = [0,0,0], normal: Vec3 = [0,0,0];
const previous = new Float32Array(8), q = new Float32Array(4), pole = new Float32Array(3);

/** Metres over his crown in which something hangs low. */
const NEAR = .3;

// A contact constraint on the photographed pose. Reserve space for the
// shoulder and elbow first. No world-space hand anchor or body takeover.
export class Clearance {
  private fold = [0,0];
  private ceiling = 0;
  /** 0 to 1: how far he bows under what hangs low over him or over his next step, before his head is at it. */
  private bow = 0;
  private was: Vec3 | null = null;
  lift = 0;
  private x = 0;
  private z = 0;

  step(dt: number, rig: Rig, pose: Pose, s: Shown, world: World | null, c: number, sn: number) {
    const previousLift = this.lift;
    this.lift = 0;
    if (!world?.ray) return;
    const [x,y,z] = s.position, { p, root, local } = pose;
    rig.solve(pose,0,17);
    function clearance(i: number, extra: number) {
      const u = p[i], w = p[i+2], length = Math.hypot(u,w);
      if (length < .025) return 0;
      origin[0] = x; origin[1] = y + Math.max(.22,p[i+1]); origin[2] = z;
      direction[0] = (c*u+sn*w)/length;
      direction[2] = (c*w-sn*u)/length;
      const cap = length + extra;
      return Math.max(0,cap-wallAt(world, s.cars, origin, direction, cap, normal));
    }
    // Under a stair, a shoulder can meet the underside first. Give both
    // knees the same amount of flex before the shoe targets are solved.
    // Leave the shoes at the recorded height as the knees extend.
    // Only stand as high as the lowest of the crown and shoulder probes.
    // The stance bit changes before the recorded knees finish extending.
    // Retain only the lift already earned and recheck headroom as it fades.
    const room = s.state.stance === 'crouch' ? .15 : s.state.stance === 'stand' ? previousLift : 0;
    if (room > 0 && !s.state.floored) {
      let lift = clamp((-root[1]-.15)*.55,0,room);
      for (const i of [15,21,42]) {
        const reach = p[i+1]+(i===15 ? .19 : .1)-.45;
        if (world.ray(x+c*p[i]+sn*p[i+2],y+.45,z+c*p[i+2]-sn*p[i],0,1,0,reach+lift) >= 0)
          lift = Math.min(lift,Math.max(0,world.distance-reach));
      }
      root[1] += lift;
      this.lift = lift;
      rig.solve(pose,0,17);
    }
    // Nobody walks with a straight back under the slope of a stair, though he would just fit: he bows before his crown is at it.
    let low = 0;
    const gx = this.was ? x-this.was[0] : 0, gz = this.was ? z-this.was[2] : 0, gone = Math.hypot(gx,gz), ahead = gone > .004 && gone < .4 ? .6/gone : 0;
    this.was = [x,y,z];
    if (s.state.stance === 'stand' && !s.state.floored) for (const k of ahead ? [0,.5,1] : [0]) {
      const reach = 1.74+NEAR-1.2;
      if (world.ray(x+gx*ahead*k, y+1.2, z+gz*ahead*k, 0,1,0,reach) >= 0) low = Math.max(low,clamp((reach-world.distance)/(NEAR*.7)));
    }
    this.bow = ease(this.bow,low*(1-.6*s.zoom),low>this.bow ? 9 : 5,dt);
    if (this.bow > .002) {
      qaxis(q,0, 1,0,0, -.17*this.bow);
      for (const b of [B.spine1,B.spine2,B.chest]) qmul(local,b*4,q,0,local,b*4);
      // His eyes stay on the way.
      qaxis(q,0, 1,0,0, .3*this.bow);
      qmul(local,B.neck*4,q,0,local,B.neck*4);
      root[1] -= Math.min(.07*this.bow,Math.max(0,root[1]+.19));
      rig.solve(pose,0,17);
    }
    let drop = 0;
    if (s.state.stance === 'stand' && root[1] > -.16) for (const i of [15,21,42]) {
      const reach = p[i+1] + (i===15 ? .18 : .085) - .55;
      if (reach <= 0) continue;
      const hit = world.ray(x+c*p[i]+sn*p[i+2], y+.55, z+c*p[i+2]-sn*p[i], 0,1,0,reach);
      if (hit >= 0) drop = Math.max(drop,reach-world.distance);
    }
    this.ceiling = ease(this.ceiling, Math.min(.19,drop), drop>0 ? 35 : 12,dt);
    root[1] -= Math.min(this.ceiling, Math.max(0,root[1]+.19));
    const head = clearance(15,.135);
    this.x = ease(this.x, head > 0 ? -head*(c*direction[0]-sn*direction[2]) : 0, head > 0 ? 40 : 12, dt);
    this.z = ease(this.z, head > 0 ? -head*(sn*direction[0]+c*direction[2]) : 0, head > 0 ? 40 : 12, dt);
    root[0] += this.x; root[2] += this.z;
    // The root recovery radius includes the crouch. Keep the head below
    // the ceiling and spend only the remaining reach on leaning away.
    // Leave 1 mm inside the half-metre limit for rounding.
    const roomXZ = s.state.stance === 'crouch' ? Math.sqrt(Math.max(0,.499**2-root[1]**2)) : .15;
    const bound = Math.max(1,Math.hypot(root[0],root[2])/Math.min(.15,Math.max(.001,roomXZ)));
    root[0] /= bound; root[2] /= bound;
    if (!s.state.unarmed && !s.lowered) return;
    for (let j=0; j<2; j++) {
      const arm = j ? 14 : 7, side = j ? 1 : -1, i = arm*3, k = arm*4;
      const pressure = clamp(Math.max(clearance(i,.21),clearance(i+3,.185),clearance(i+6,.145))/.15);
      const fold = this.fold[j] = ease(this.fold[j],pressure,pressure>this.fold[j] ? 32 : 10,dt);
      if (fold < .002) continue;
      // Shoulder rounds forward. The elbow stays beside the ribs while
      // the forearm folds across the chest rather than reaching out.
      qaxis(q, 0, 0,1,0, side*.48*fold);
      qmul(local,k-4,q,0,local,k-4);
      rig.joint(pose,arm-1); rig.joint(pose,arm);
      for (let n=0; n<8; n++) previous[n] = local[k+n];
      rotate(pole,0,pose.q,12,side*.18,-1,.5);
      rig.reach(pose,arm,arm+1,arm+2,'arm',j?'R':'L',
        root[0]+side*.13,p[i+1]-.16,root[2]-.21,
        pole[0],pole[1],pole[2]);
      qblend(local,k,previous,0,local,k,fold);
      qblend(local,k+4,previous,4,local,k+4,fold);
    }
  }
}
