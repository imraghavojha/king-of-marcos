import { waitForGrip } from '../../src/shared/belay.ts';
import { drawnStation } from '../../src/client/characters/players/belay.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Quaternion, Vector3 } from 'three/webgpu';
import { ready } from '../../tools/characters/physical/course.ts';
import { clipsHere } from '../../src/client/characters/motion/bench/today.ts';
import { Animator,            } from '../../src/client/characters/players/animator.ts';
import { B } from '../../src/client/characters/players/data.ts';
import { belayMarker, waitingAtBelay, catchSeam, descend, droppedHand, holdAt, seam, RELEASE } from '../../src/shared/belay.ts';
import { newMotion } from '../../src/shared/movement.ts';
import { Course } from '../../src/shared/course.ts';
import { Button,                  } from '../../src/shared/types.ts';
import { fireCourse, at, FIVE, SEVEN } from '../../content/missions/12-quiet-floor/well.ts';


import {readFileSync} from 'node:fs';
const {rig}=await ready('assets/built/characters/players')
const course=new Course(fireCourse), line=course.line(0), spec=course.def.lines[0].belay
course.state.shut=[]
for (const file of process.argv.slice(2)) for (const states of JSON.parse(readFileSync(file,'utf8'))) {
 if(!states.length){console.log("miss",file);continue}
 const p=states[0]
  const a = new Animator(rig), s        = { state: p, position: [...p.position], yaw: p.yaw, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false };
  const world = { course, waterHeight: () => -1e9, groundHeight: () => FIVE, floorBelow: () => FIVE, raycast: () => null, blocked: () => false };
  const up = new Vector3(0, 1, 0);
  let palm = Infinity, knee = Infinity, released = Infinity, touch = Infinity;
  let last                        , worst = 0, turn = 0, count = 0, maxStep = 0;

  const end=states.findIndex((p,i)=>i>25&&p.stunt?.kind!=='belay')
  const side=Math.sign(states[25].stunt.n)
  let lifted=0,initial=0
  for(let tick=1;tick<Math.min(end+4,states.length);tick++){
    const old=states[tick-1].position,p=states[tick]
    s.state=p; s.yaw=p.yaw; s.pitch=p.pitch
    maxStep = Math.max(maxStep, Math.hypot(...p.position.map((v,k) => v - old[k])));
    for (const alpha of [0.5, 1]) {
      for (let k = 0; k < 3; k++) s.position[k] = old[k] + alpha * (p.position[k] - old[k]);
      a.update(1 / 60, s, world         , null);

      const high = s.position[1] + a.pose.p[1]
      if (tick===25 && alpha===1) initial=high
      if (tick>25 && tick<=35) lifted=Math.max(lifted,high-initial)
      const root = new Quaternion().setFromAxisAngle(up, a.yaw);
      const hip = root.clone().multiply(new Quaternion().fromArray(a.pose.q)).normalize();
      const angle = last ? last.angleTo(hip) * 180 / Math.PI : 0;
      if (process.env.TRACE && angle > 14) console.log('turn', side, tick, alpha, angle);
      turn = Math.max(turn, angle);
      last = hip;
      const st = p.stunt;
      // The world-space pelvis must drop with the boots. A low seat that
      // straightens in mid-air can lift the body even as the root falls.
      if (st && Math.abs(st.n) === RELEASE && released === Infinity) released = s.position[1] + a.pose.p[1];
      if (st && Math.abs(st.n) > RELEASE) {
        if (touch === Infinity && alpha === 1) touch = s.position[1] + a.pose.p[1];
        const S = side === 1 ? 'L' : 'R', joint = B[`hand${S}`];
        const contact = new Vector3().fromArray(rig.grip[S]).applyQuaternion(new Quaternion().fromArray(a.pose.q, joint * 4));
        palm = Math.min(palm, contact.y + a.pose.p[joint * 3 + 1]);
        knee = Math.min(knee, a.pose.p[1]);
      }
      if (!st || Math.abs(st.n) >= RELEASE) continue;
      const u = drawnStation(course, st, p.position, s.position);
      for (const S of ['L','R']         ) {
        const near = (S === 'L') === (side === 1);
        if (st.t < (near ? 11 : 16) || !near && droppedHand(u, spec.taut) > 0) continue;
        const joint = B[`hand${S}`];
        const grip = new Vector3().fromArray(rig.grip[S]).applyQuaternion(new Quaternion().fromArray(a.pose.q, joint * 4))
          .add(new Vector3().fromArray(a.pose.p, joint * 3)).applyQuaternion(root).add(new Vector3().fromArray(s.position));
        const target = seam(line, holdAt(u, near ? 1 : -1), side * spec.half, spec.lift);
        const gap = grip.distanceTo(new Vector3(...target));
        if (process.env.TRACE && gap > 0.005) console.log('gap', side, tick, alpha, S, gap.toFixed(4));
        worst = Math.max(worst, gap);
        count++;
      }
    }
  }

  console.log('proof',file.split('/').at(-1),p.id,side,states[25].tick,states[end]?.tick,count,...[turn,worst*1000,maxStep,released-touch,palm,knee,lifted].map(x=>x.toFixed(4)))
  if(count<300||turn>15||worst>.005||maxStep>.35||released-touch<.12)process.exitCode=1
}
