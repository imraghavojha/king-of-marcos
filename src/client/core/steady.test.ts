import test from 'node:test';
import assert from 'node:assert/strict';
import type { Vec3 } from '../../shared/types.ts';
import { Steady } from './steady.ts';

const open = () => true;
const foot: Vec3 = [0,0,0];
const angle = (v: number) => Math.atan2(Math.sin(v),Math.cos(v));
const body = { hips:[0,0.3,0] as Vec3,head:[0,0.45,0.6] as Vec3,falls:true };

test('fall and rise keep the standing height, pull back, and return over at least 0.8 s', () => {
  for (const hz of [15,30,60,120]) {
    const lens = new Steady(), start: Vec3 = [0,1.65,3.2];
    lens.frame(1/hz,foot,null,false,start,0,-0.12,0,0,open,true,false);
    lens.remember(start);
    let last = [0,-0.12], far = 0;
    for (let i=0;i<hz*3;i++) {
      const falling = i<hz*2;
      const eye: Vec3 = falling ? [0,i<hz ? 0.3 : 4,2] : [...start];
      const view = lens.frame(1/hz,foot,falling ? body : null,falling,eye,0,falling ? -1.1 : -0.12,0,0,open,false,false);
      lens.remember(eye);
      assert.ok(Math.hypot(angle(view[0]-last[0]),view[1]-last[1])*hz <= Math.PI/2+1e-6);
      if (falling) {
        assert.ok(view[1] >= -25*Math.PI/180-1e-6);
        assert.ok(Math.abs(eye[1]-start[1])<0.6);
        far = Math.max(far,eye[2]-start[2]);
      } else if ((i+1)/hz<2.8) assert.ok(eye[2]>start[2]);
      last = view;
    }
    assert.ok(far>0.5 && far<1);
  }
});

test('look input passes through at once while automatic correction has a single budget across both axes', () => {
  const lens = new Steady(), start: Vec3 = [0,1.6,3];
  lens.frame(1/60,foot,null,false,start,3.1,0,0,0,open,true,false);
  lens.remember(start);
  const [yaw,pitch] = lens.frame(1/60,foot,null,false,start,-1.8,1,0.3,0.09,open,false,false);
  assert.ok(Math.hypot(angle(yaw-3.4),pitch-0.09)<=Math.PI/120+1e-6);
});

test('a forecast obstruction starts a sideways move before the fall, without raising the eye', () => {
  const lens = new Steady(), start: Vec3 = [0,1.7,3];
  lens.frame(1/60,foot,null,false,start,0,-0.1,0,0,open,true,false); lens.remember(start);
  const clear = (_:Vec3,p:Vec3) => p[0] > 0.9 || p[2] < 3.15;
  for(let i=0;i<90;i++) {
    const eye: Vec3 = [0,0.35,3.4];
    lens.frame(1/60,foot,body,i>=20,eye,0,-1,0,0,clear,false,i<20); lens.remember(eye);
    assert.ok(clear(foot,eye)); assert.equal(eye[1],1.7);
    if(i>35) assert.ok(eye[0]>0.9);
  }
});

test('a throw off the walk leaves the wide view and follows the player down to the landing', () => {
  const lens = new Steady(), start: Vec3 = [0,4.7,7.4];
  lens.frame(1/60,[0,3,0],null,false,start,0,-0.12,0,0,open,true,false);
  lens.remember(start);
  for (let i=1;i<=75;i++) {
    const t = Math.min(1,i/48), feet: Vec3 = [4*t,3-3*t*t,0];
    const eye: Vec3 = [0,4.7,7.4];
    const [,pitch] = lens.frame(1/60,feet,body,true,eye,0,-0.7,0,0,open,false,false);
    lens.remember(eye);
    if (i>=48) {
      const d = Math.hypot(eye[0]-feet[0],eye[2]-feet[2]);
      assert.ok(d > 3 && d < 4.8, `landing distance ${d}`);
      assert.ok(eye[1]-feet[1] < 2.2, 'still at the height of the walk');
      assert.ok(pitch >= -25*Math.PI/180 - 1e-6);
    }
  }
});

test('the catch keeps the raised hand, the helper and the knee in frame through the lift', () => {
  const lip: Vec3 = [-314.5,-5.42,42.6], lens = new Steady(), first: Vec3 = [-318,-5,44];
  lens.frame(1/60,[-314.84,-7.42,42.6],null,false,first,-1.22,-0.1,0,0,open,true,false);
  lens.remember(first);
  for (let i=1;i<=120;i++) {
    const lift = Math.max(0,(i-72)/48);
    const feet: Vec3 = [-314.84+0.82*lift,-7.42+2*lift,42.6];
    const eye: Vec3 = [-319,feet[1]+1.6,42.6];
    const [yaw,pitch] = lens.frame(1/60,feet,null,false,eye,-1.57,0,0,0,open,false,false,{lip,normal:-Math.PI/2});
    lens.remember(eye);
    if (i<18) continue;
    for (const target of [lip,[-314.1,-4.42,42.6],[feet[0],feet[1]+0.4,feet[2]]]) {
      const x=target[0]-eye[0], y=target[1]-eye[1], z=target[2]-eye[2];
      const along=-x*Math.sin(yaw)-z*Math.cos(yaw), depth=along*Math.cos(pitch)+y*Math.sin(pitch);
      assert.ok(Math.abs(y*Math.cos(pitch)-along*Math.sin(pitch))<depth*0.53, `vertical at ${i}`);
      assert.ok(Math.abs(x*Math.cos(yaw)-z*Math.sin(yaw))<depth*0.9, `horizontal at ${i}`);
    }
    assert.ok(Math.abs(eye[2]-lip[2])>1, 'the helper is behind the player');
  }
});

test('when a plank crosses the old sightline, move in front of it and around it at the original height', () => {
  for (const hz of [30, 60, 120]) {
    const lens = new Steady(), start: Vec3 = [0, 1.65, 3.45];
    lens.frame(1/hz, foot, null, false, start, 0, -0.12, 0, 0, open, true, false);
    lens.remember(start);
    // Plank at z = 3. The normal shoulder view jumps up over it.
    const clear = (_: Vec3, p: Vec3) => p[2] < 3 || Math.abs(p[0]*3/p[2]) > 0.75 || p[1] > 2.6;
    let eye: Vec3 = [...start];
    for (let i=0; i<hz; i++) {
      const was = eye;
      eye = [0, 3.4, 3.45];
      const [,pitch] = lens.frame(1/hz, foot, body, true, eye, 0, -1, 0, 0, clear, false, false);
      assert.ok(clear(foot,eye));
      if (i) assert.ok(Math.hypot(eye[0]-was[0],eye[2]-was[2])*hz <= 6.01, 'jump while passing the plank');
      assert.ok(Math.abs(eye[1]-1.65) < 0.01, 'went up over the plank');
      assert.ok(pitch >= -25*Math.PI/180-1e-6);
      lens.remember(eye);
    }
    assert.ok(Math.abs(eye[0]) > 0.9 && eye[2] > 3, 'never cleared the side');
  }
});

test('crush in a stairwell keeps a low shoulder when every long sightline closes', () => {
  for (const hz of [30,60,120]) {
    const lens = new Steady(), start: Vec3 = [0,1.65,3];
    lens.frame(1/hz,foot,null,false,start,0,-0.1,0,0,open,true,false);
    lens.remember(start);
    const clear = (_:Vec3,p:Vec3) => Math.hypot(p[0],p[2]) < 1.12 || p[1] > 3;
    for (let i=0;i<hz;i++) {
      const eye: Vec3 = [0,4,2];
      const [,pitch] = lens.frame(1/hz,foot,body,true,eye,0,-1.1,0,-0.04,clear,false,false);
      assert.ok(clear(foot,eye) && eye[2] > 0.5);
      assert.ok(eye[1] >= start[1]-0.6 && eye[1] <= start[1]);
      assert.ok(pitch >= -25*Math.PI/180-1e-6);
      lens.remember(eye);
    }
  }
});

test('the catch travels for 0.4 seconds and keeps its side when looking back towards the deck', () => {
  for (const hz of [30,60,120]) {
    const grip = {lip: [0,2,0] as Vec3, normal:0};
    const start: Vec3 = [3,1.7,4], initial = Math.hypot(3,4);
    const lens = new Steady();
    lens.frame(1/hz,foot,null,false,start,0.6,-0.1,0,0,open,true,false);
    lens.remember(start);
    for (let i = 1; i<=2*hz; i++) {
      const eye: Vec3 = [0,1,0.5], turn = i>hz ? -2/hz : 0;
      const [yaw] = lens.frame(1/hz,foot,null,false,eye,0,0,turn,0,open,false,false,grip);
      if (i > hz) assert.ok(Math.abs(angle(yaw-Math.atan2(eye[0],eye[2]-0.2))) < 0.05,
        'the orbit stopped at the wall but the view kept turning');
      const radius = Math.hypot(eye[0],eye[2]);
      if (i===hz/5) assert.ok(Math.abs(radius-(initial+2.94)/2)<0.01);
      if (i>=0.4*hz) assert.ok(radius>=2.5 && radius<=3);
      assert.ok(eye[0] > 0.6 && eye[2] > 0, 'crossed his body or went behind the wall');
      lens.remember(eye);
    }
  }
});
