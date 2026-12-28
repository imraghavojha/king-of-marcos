import test from 'node:test';
import assert from 'node:assert/strict';
import { spot } from '../../content/missions/09-top-down/places.ts';
import { clearLanding } from '../../src/client/world/buildings/kellam.ts';

test('only the decorative lift fronts across the ninth-floor route are removed', () => {
  for (const packed of [false, true]) {
    const origin = packed ? [128, 0, 0] : [141.855, -33.96, 59.71];
    const stride = packed ? 10 : 3;
    const data = packed ? new Int16Array(stride * 5) : new Float32Array(stride * 5);
    const points = [[-4.67,-1.13,0], [-3.06,-1.13,0], [-3.06,-1.13,2.56], [-4.92,-1.71,0], [-3.06,-1.13,-0.24]];
    points.forEach(([x,z,h], i) => spot(9,x,z,h).forEach((v,k) => {
      const q = v - origin[k];
      data[i*stride + k] = packed ? Math.round(q * 128) : q;
    }));
    const idx = new Uint32Array([0,1,2,0,1,2,0,1,3,0,1,4]);
    clearLanding(data,idx,3,9,1298);
    assert.deepEqual([...idx], [0,1,2,0,1,2,0,1,3,0,1,4]);
    clearLanding(data,idx,3,9,1299);
    assert.deepEqual([...idx], [0,1,2,0,0,0,0,1,3,0,1,4]);
  }
});
