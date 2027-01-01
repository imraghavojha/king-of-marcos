import assert from 'node:assert/strict';
import test from 'node:test';
import { newMotion } from '../../../shared/movement.ts';
import type { Shown } from '../players/animator.ts';
import { B } from '../players/data.ts';
import { animator, clipsHere } from './bench/today.ts';
import { Drop, landing } from './drop.ts';

function shown(): Shown {
  return { state: { id: 0, motion: newMotion(), stance: 'stand', position: [0, 4, 0], velocity: [0,0,0],
    health: 100, weapon: 'carbine', vehicle: null, unarmed: true }, position: [0,4,0], yaw: 0, pitch: -0.3,
    zoom: 0, shoulder: 1, seat: null, lowered: true, safe: true } as Shown;
}

test('the height and forward speed decide how much of a catch is needed', () => {
  assert.equal(landing(1,2),'step');
  assert.equal(landing(2.2,1),'brace');
  assert.equal(landing(2.2,5),'stumble');
  assert.equal(landing(5,0),'stumble');
});

test('a dive, a fall from a blow and the last tick of that fall keep their own clips', () => {
  const d = new Drop(), s = shown(), p = s.state;
  const step = () => d.step(1/60,s,null,0,true);
  step(); p.stance = 'dive'; p.motion!.action = 'roll'; assert.equal(step(),false);
  p.stance = 'air'; p.velocity[1] = -12; step();
  p.floored = 2; step(); delete p.floored;
  p.stance = 'dive'; p.position[1] = s.position[1] = 0;
  assert.equal(step(),false); assert.equal(d.catching,false);
});

for (const rate of [15,30,60]) test(`feet first at ${rate} pictures per second with the eight ticks of automatic roll`,
  { skip: !clipsHere() }, async () => {
    const a = (await animator()).make(), s = shown(), p = s.state;
    const world = { groundHeight: () => 0 } as never;
    let contacts = 0, low = 9, hand = 9, steady = 0, wide = 0;
    for (let i = -rate; i < rate * 1.6; i++) {
      const t = i/rate, y = Math.max(0, 4-9*Math.max(0,t)**2), fall = t > 0 && y > 0;
      p.velocity[1] = fall ? -18*t : 0; s.position[1] = p.position[1] = y;
      p.stance = fall ? 'air' : t > 0 && t < 2/3 + 8/30 ? 'dive' : 'stand';
      p.motion!.action = p.stance === 'dive' ? 'roll' : '';
      const state = structuredClone(p);
      a.update(1/rate, s, world, null);
      assert.deepEqual(p,state);
      const P = a.pose.p, height = (b:number) => P[3*b+1];
      assert.ok(P.every(Number.isFinite));
      if (a.drop.impact) contacts++;
      if (fall) wide = Math.max(wide,P[B.handR*3]-P[B.handL*3]);
      if (y === 0) {
        assert.ok(height(B.head) > Math.max(height(B.footL),height(B.footR)), `inverted at ${t}`);
        low = Math.min(low,height(B.pelvis)); hand = Math.min(hand,height(B.handL)); steady = height(B.pelvis);
        // Until 1 January 2027 this asked for a flat shoe in the very picture he touched the ground, and nothing of it after 0.85 s. Whoever drops four metres comes
        // down on the balls of his feet and his heels follow: the ball is on the floor at once, and a sixth of a second later the whole sole is and stays.
        if (t < 0.96) assert.ok(height(B.toeR) < 0.03, `ball at ${height(B.toeR)} on ${t}`);
        if (t > 0.835 && t < 0.96) assert.ok(Math.abs(height(B.footR)-0.0723) < 0.035, `ankle at ${height(B.footR)} on ${t}`);
      }
    }
    assert.equal(contacts,1);
    assert.ok(wide > 1, `wrists ${wide} m apart`);
    assert.ok(low < 0.53 && steady > 0.79, `hips ${low}, then ${steady}`);
    assert.ok(hand < 0.13 && hand > 0.015, `palm at ${hand}`);
  });

// On the lowest picture level he did not, until 1 January 2027: the test was green and in the game's picture there was no hand.
for (const simple of [false, true]) test(`the left wrist approaches a real rail above a drop and releases when the rail is removed${simple ? ', on the lowest picture level too' : ''}`,
  {skip: !clipsHere()}, async () => {
    const a = (await animator()).make(), s = shown(); s.simple = simple;
    let present = true;
    const world = {
      groundHeight: (_x:number,z:number) => z < -0.57 ? 0 : 4,
      boxes: [{ c:1,s:0,maxY:5.1,panel:{kind:'rail',center:[0,4.55,-0.36],half:[1,0.55,0.025]} }],
      around: () => [0], active: () => present,
    } as never;
    const wrist = () => {
      for(let i=0;i<36;i++) a.update(1/60,s,world,null);
      const at = B.handL*3, p = a.pose.p;
      return Math.hypot(p[at]+0.24,p[at+1]-1.14,p[at+2]+0.36);
    };
    assert.ok(wrist()<0.055);
    present = false;
    assert.ok(wrist()>0.1);
  });
