import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, Vector3 } from 'three/webgpu';
import { seatGrip } from './grip.ts';

test('changing recoil and load tilt after posing the wrist keeps the socket seated', () => {
  const group = new Group(), root = new Group(), mount = new Group(), delta = new Vector3();
  group.add(root);
  const grip = [0,-.06,.09], wrist = [2701,-25,-570];
  mount.userData.socket = { weapon:'pistol',grip,wrist };
  for (let i=0;i<35;i++) {
    wrist[0] += .03;
    group.rotation.y = 1.2 + i*.1;
    root.rotation.set(.23*Math.sin(i*.6),.15,.1);
    root.position.set(.012,.015,.04*Math.sin(i*.7));
    seatGrip(mount,'pistol',group,root,delta);
    const actual = root.localToWorld(new Vector3().fromArray(grip));
    assert.ok(actual.distanceTo(new Vector3().fromArray(wrist))<.001);
    assert.ok(mount.position.equals(group.position));
  }
  group.position.set(3,4,5);
  seatGrip(mount,'carbine',group,root,delta);
  assert.deepEqual(group.position.toArray(),[3,4,5]);
});
