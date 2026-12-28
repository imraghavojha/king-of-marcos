import assert from 'node:assert/strict';
import test from 'node:test';
import type { PlayerState } from '../../shared/types.ts';
import { Loader } from './handling.ts';

test('two animation samples in one draw deliver each reload event once', () => {
  function events(samples: number) {
    const gun = { weapon:'carbine', ammo:0, reserve:20, reloading:false } as PlayerState;
    const load = new Loader();
    const out: string[] = [];
    for (let i=-30;i<150;i++) {
      gun.reloading = i>=0;
      for (let j=0;j<samples;j++) {
        load.step(gun,1/(30*samples));
        load.moved=true;
      }
      for (const key of ['began','dropped','fed','closing','shut'] as const)
        if (load[key]) out.push(`${i} ${key} ${load[key]}`);
      load.moved=false;
    }
    return out;
  }
  const single=events(1);
  assert.equal(single.length,5);
  assert.deepEqual(events(2),single);
});
