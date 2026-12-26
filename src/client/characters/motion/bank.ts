// Follow sustained grade, not a single kerb or the twitch of one foot over a stair.
import { B } from '../players/data.ts';
import { clamp, ease, qeuler, qmul, smooth } from '../players/maths.ts';
import type { Pose } from '../players/skeleton.ts';

const q = new Float32Array(4);
export class Bank {
  private grade = 0;
  tip = 0;
  sink = 0;
  reset() { this.grade = this.tip = this.sink = 0; }
  step(dt: number, slope: number, forward: number, turn: number, free: number) {
    this.grade = ease(this.grade,clamp(slope,-0.8,0.8),8,dt);
    const runs = smooth(0.8,2.7,forward)*free;
    const down = smooth(-0.21,-0.57,this.grade)*runs, up = smooth(0.26,0.66,this.grade)*runs;
    const plant = smooth(0.16,0.28,Math.abs(turn))*smooth(3.1,5,forward)*free;
    this.tip = ease(this.tip,0.24*down - 0.12*up,9,dt);
    this.sink = ease(this.sink,Math.max(0.085*down,0.055*up,0.058*plant),13,dt);
  }

  /** Before leg IK. Leave every footprint where the planner put it. */
  lean(pose: Pose) {
    if (Math.abs(this.tip)<0.001) return;
    qeuler(q,0,0,this.tip*0.42,0); qmul(pose.local,0,q,0,pose.local,0);
    qeuler(q,0,0,this.tip*0.58/3,0);
    for (const b of [B.spine1,B.spine2,B.chest]) qmul(pose.local,b*4,q,0,pose.local,b*4);
  }
}
