// Out of a roll, on the keys of the reviewer who refused it: in the kitchen of 3 his right shoe slid 32 cm as he came up, in the street of 1 it was 67 cm walking on.
// The roll was drawn to its last picture and the steps began behind it. Now he is up at 0.46 s and his shoes are led from where they are.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { play, slides } from '../../tools/characters/keys.ts';

const street = { mission: '01-quiet-hours', at: [3586.3, -32.44, -357.9] as [number, number, number], yaw: 3.14 }, kitchen = { mission: '03-dine-in', act: 'kitchen', at: [2661.6, -32.29, -324.1] as [number, number, number], yaw: 3.14 };
for (const [what, place, keys] of [['in the street walking on', street, 'wait 0.3; w+shift 0.9; w+x 0.2; w 2'], ['in the street to a stand', street, 'wait 0.3; w+x 0.2; wait 1.8'], ['in the kitchen of 3', kitchen, 'wait 0.3; w+x 0.2; w 1.2; wait 0.4']] as const)
  test(`out of a roll ${what} no shoe slides`, async () => {
    const rows = await play({ ...place, keys }), roll = rows.find((r) => r.action === 'roll' || r.stance === 'dive'); assert.ok(roll, 'he rolls');
    // What lies on the ground while he goes over is his back and not a shoe: from his getting up on.
    const bad = slides(rows).filter((s) => s.from > roll.t + 0.4);
    assert.deepEqual(bad.map((s) => `${s.shoe} ${s.from.toFixed(2)}-${s.to.toFixed(2)} s ${(s.metres * 100).toFixed(1)} cm`), []);
  });
