// Surface contact follows the feet in the picture. The swimmer flag can arrive a whole tick earlier.
import type { Shown } from '../players/animator.ts';
import { B } from '../players/data.ts';
import { clamp, ease, qeuler, qmul, smooth } from '../players/maths.ts';
import type { Rig, Pose } from '../players/skeleton.ts';

const q = new Float32Array(4), footQ = new Float32Array(4);
export class Water {
  private initialized = false;
  private wet = false;
  private last = 0;
  private strokes = 0;
  private wade = 0;
  private cooldown = 0;
  private surface = -Infinity;
  splash = 0;
  at = 0;
  get swim() { return smooth(0.025,0.42,this.strokes); }
  get drag() { return this.wade; }
  forget() {
    this.initialized = this.wet = false;
    this.surface = -Infinity;
    this.strokes = this.wade = this.cooldown = this.splash = 0;
  }

  step(dt: number, s: Shown, surface: number, mode: string) {
    const p = s.state, y = s.position[1];
    if (s.seat || (mode !== 'air' && mode !== 'ground' && mode !== 'swim' && mode !== 'dive')) { this.forget(); return; }
    const depth = surface-y, inWater = depth > (this.wet ? 0.025 : 0.09);
    this.cooldown = Math.max(0,this.cooldown-dt);
    if (this.initialized && inWater !== this.wet && !this.cooldown && !p.under) {
      const speed = Math.max(Math.abs(y-this.last)/Math.max(dt,0.001), Math.hypot(p.velocity[0],p.velocity[2]));
      this.at = inWater ? surface : this.surface;
      if (Number.isFinite(this.at) && Math.abs(this.at-y)<1.5) this.splash = clamp(speed,2.2,12);
      this.cooldown = 0.25;
    }
    this.wet = inWater; this.initialized = true; this.last = y; this.surface = surface;
    this.wade = ease(this.wade,mode === 'ground' ? smooth(0.09,0.86,depth) : 0,10,dt);
    if (mode === 'swim') {
      // Gather the legs under the hips first. Starting underwater or already swimming needs no entry.
      if (p.under || !inWater) this.strokes = 0.5;
      else this.strokes = Math.min(0.5,this.strokes+dt);
    } else this.strokes = 0;
  }

  /** Walking speed is already reduced by movement.ts. Lift only the returning shoe through the water.
   * The one carrying him stays on its original footprint. */
  legs(rig: Rig, pose: Pose, s: Shown, down: readonly boolean[]) {
    if (this.wade < 0.01 || s.state.swimming || s.state.stance !== 'stand' || s.seat) return;
    const pace = Math.hypot(s.state.velocity[0],s.state.velocity[2]);
    const w = this.wade*smooth(0.24,1,pace);
    if (!w) return;
    for (const i of [0,1] as const) {
      if (down[i]) continue;
      const foot = i ? B.footR : B.footL, o = foot*3, p = pose.p;
      const high = smooth(0.085,0.18,p[o+1])*w;
      if (!high) continue;
      footQ.set(pose.q.subarray(foot*4,foot*4+4));
      rig.reach(pose,foot-2,foot-1,foot,'leg',i?'R':'L',p[o],p[o+1]+0.115*high,p[o+2],i?0.15:-0.15,0,-1);
      rig.place(pose,foot,footQ,0); rig.joint(pose,foot); rig.joint(pose,foot+1);
    }
  }

  /** Pull the shoulders back as support changes. */
  steady(pose: Pose, w: number) {
    if (this.wade < 0.01) return;
    qeuler(q,0,0,0.052*this.wade*w,0);
    for (const b of [B.spine1,B.spine2,B.chest]) qmul(pose.local,b*4,pose.local,b*4,q,0);
  }
}
