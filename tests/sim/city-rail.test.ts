import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HeightField } from '../../src/shared/height.ts';
import { newMotion, stepMovement } from '../../src/shared/movement.ts';
import { Button as B, type PlayerState } from '../../src/shared/types.ts';
import { World } from '../../src/sim/world.ts';

function bridge(kind: number, drop: number, edge = -.65, width = .08) {
  const near = -.54, far = near-width;
  const ground = Object.assign(Object.create(HeightField.prototype) as HeightField, {
    solids: Float32Array.of(-6,.8,near, 6,.8,near, 6,.8,far, -6,.8,far, .82,kind,9,0),
    nearby: () => [0],
    waterLevel: () => -Infinity, materialAt: () => 0, flood: { crest: 0 },
    terrainHeight: (_x: number,z: number) => z < edge ? -drop : 0,
  });
  return new World([],ground);
}

function cross(world: World, speed: number, forward: number) {
  let p = { id: 0, position: [0,0,0], velocity: [0,0,-speed], yaw: 0, pitch: 0, stance: 'stand', health: 100,
    weapon: 'rifle', motion: newMotion(), hands: {}, aiming: false, vehicle: null, ackSeq: 0 } as unknown as PlayerState;
  const rows: PlayerState[] = [];
  for (let t=0;t<45;t++) {
    p = stepMovement(p,{ seq:t, moveX:0, moveY:forward, yaw:0, pitch:0, weaponSlot:0, buttons:(t===0 ? B.jump : 0) | (speed ? B.sprint : 0) },world);
    rows.push(p);
  }
  return rows;
}

test('city rails carry a vault without becoming a walking surface', () => {
  for (const kind of [4,6,8]) for (const width of [.08,.44]) for (const speed of [0,5]) {
    const w = bridge(kind,0,-.65,width);
    assert.equal(w.groundHeight(0,-.58,2),0);
    assert.equal(w.blocked(0,0,-.58,.36,1.75),true);
    const frames = cross(w,speed,speed ? 1 : 0);
    assert.equal(frames[0].motion?.action,'vault');
    for (const p of frames) assert.ok(!w.blocked(...p.position,.36,1.75));
    const last = frames.at(-1)!;
    assert.ok(last.position[2]<-.54-width && last.position[1]===0 && last.stance==='stand');
  }
});

test('a bridge drop consumes the jump before a normal leap could clear the rail', () => {
  for (const edge of [-.65,-1.6]) for (const speed of [0,5]) {
    const frames = cross(bridge(4,8,edge),speed,1);
    for (const p of frames) assert.ok(p.position[2]>-.54 && p.position[1]===0 && p.stance==='stand',JSON.stringify([speed,edge,p.position,p.stance]));
  }
});
