import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Shown } from '../players/animator.ts';
import { Water } from './water.ts';

for (const rate of [15,30,60]) test(`one ripple on entry and exit, a step before swimming at ${rate} fps`, () => {
  const w = new Water(), s = {state:{velocity:[0,0,-2]},position:[0,0,0]} as Shown;
  const splashes:number[] = [];
  for(let i=0;i<rate*4;i++) {
    const t = i/rate;
    s.position[1] = 0.1 - Math.min(1.34,t,4-t);
    w.splash = 0;
    w.step(1/rate,s,0,s.position[1] < -1.05 ? 'swim' : 'ground');
    if(w.splash) splashes.push(w.at);
    if(t>0.89 && t<1) assert.ok(w.drag>0.7);
    if(t>1.16 && t<1.23) assert.ok(w.swim<0.4);
    if(t>1.75 && t<2.25) assert.equal(w.swim,1);
  }
  assert.deepEqual(splashes,[0,0]);
  w.forget(); s.position[1] = -1.24; w.step(1/rate,s,0,'swim');
  assert.equal(w.splash,0);
});
