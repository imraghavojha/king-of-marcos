import { Group } from 'three/webgpu';
import { ShotQueue } from '../../combat/fire-line.ts';
import { packWish } from '../../../shared/gait.ts';
import { Contact } from './contact.ts';
import { rotate } from '../players/maths.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { newMotion, stepMovement } from '../../../shared/movement.ts';
import { Button, type SimEvent, type PlayerState } from '../../../shared/types.ts';
import { Animator, type Shown } from '../players/animator.ts';
import { grips, type Motion, type Clip } from '../players/data.ts';
import { Pose, Rig } from '../players/skeleton.ts';
import { Database } from './database.ts';
import { Inertial } from './inertial.ts';

const file = readFileSync(new URL('./poses.bin', import.meta.url));
const db = new Database(file.buffer.slice(file.byteOffset, file.byteOffset+file.byteLength));
const root = 'assets/built/characters/players/';
const skip = !existsSync(root+'motion.json');

function fixture() {
  const m = JSON.parse(readFileSync(root+'motion.json','utf8'));
  const bin = readFileSync(root+'motion.bin');
  const motion: Motion = {
    parent: m.parents, rest: Float32Array.from(m.rest.flat()), tips: m.tips,
    frames: new Int16Array(bin.buffer, bin.byteOffset, bin.length/2), clean: db,
    clips: Object.fromEntries(m.clips.map((c: Clip) => [c.name, c])),
  };
  const rig = new Rig(motion, grips(JSON.parse(readFileSync(root+'grips.json','utf8'))));
  const state = { id: 0, position: [0,0,0], velocity: [0,0,0], yaw: 0, pitch: 0, health: 100, stance: 'stand',
    vehicle: null, aiming: false, weapon: 'carbine', ammo: 30, reserve: 20, motion: newMotion() } as PlayerState;
  const s: Shown = { state, position: [0,0,0], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false,
    lowered: false, safe: false, cold: false, friend: null, watched: false };
  return { rig, a: new Animator(rig), s };
}

test('all packed poses and their last fractional samples stay finite', () => {
  const p = new Pose(), v = new Float32Array(3);
  for (let i = 0; i < db.take.length; i++) {
    const contacts = db.sample(i+.9,p,v);
    assert.ok(contacts >= 0 && contacts <= 3);
    assert.ok(p.local.every(Number.isFinite) && p.root.every(Number.isFinite) && v.every(Number.isFinite));
  }
});

test('inertial decay of a fixed offset is independent of frame subdivision', () => {
  function after(n: number) {
    const p = new Pose(), spring = new Inertial();
    p.root[0] = .12;
    spring.apply(p,1/60,false);
    for (let i=0; i<n; i++) {
      p.root[0] = 0;
      spring.apply(p,.1/n,i===0);
    }
    return p.root[0];
  }
  assert.ok(Math.abs(after(2)-after(6)) < 1e-6);
});

test('four cadences, same 30 Hz simulation, bounded visual root and finite bones', { skip }, () => {
  let reference: PlayerState | undefined;
  for (const dt of [[1/60],[1/30],[1/20],[.034,.08,.017,.043]]) {
    const { a,s } = fixture();
    let tick = 0, t = 0, draw = 0;
    while (tick < 360) {
      const h = dt[draw++ % dt.length]; t += h;
      while (tick < Math.min(360, t*30)) {
        const buttons = tick < 115 ? Button.sprint : tick < 185 ? Button.aim : tick < 205 ? Button.crouch :
          tick === 234 ? Button.jump : 0;
        s.state = stepMovement(s.state, { seq: tick, buttons, moveX: tick > 100 && tick < 220 ? 1 : 0,
          moveY: tick < 260 ? tick % 64 < 50 ? 1 : -1 : 0, yaw: tick > 80 ? Math.sin(tick*.13)*2.6 : 0,
          pitch: 0, weaponSlot: 0 });
        tick++;
      }
      const before = structuredClone(s.state);
      s.position = [...s.state.position]; s.yaw = s.state.yaw;
      a.update(h,s,null,null);
      assert.deepEqual(s.state,before);
      assert.deepEqual(s.position,before.position);
      assert.ok(a.pose.p.every(Number.isFinite) && a.pose.q.every(Number.isFinite));
      if (a.mover!.active) assert.ok(Math.hypot(a.pose.root[0], a.pose.root[2]) <= .15001);
    }
    if (reference) assert.deepEqual(s.state,reference);
    reference = s.state;
  }
});

test('motion on sloped ground, stairs, at a wall and after a hit on both tiers', { skip }, () => {
  for (const simple of [true,false]) for (const fps of [60,30,20,0]) {
    const { a, s } = fixture();
    s.simple = simple;
    const world = {
      groundHeight(_x: number, z: number) {
        const d = Math.max(0,-z);
        return d < 3 ? d*.2 : .6 + .15*Math.floor(Math.min(3,d-3)/.3);
      },
      blocked(_x: number, _y: number, z: number, radius: number) { return z-radius < -8; },
    };
    let t = 0, tick = 0, n = 0, hit = false;
    while (t < 5) {
      const h = fps ? 1/fps : [.023,.017,.065,.036][n++%4]; t += h;
      while (tick < t*30) {
        s.state = stepMovement(s.state, { seq: tick++, moveX: 0, moveY: 1, yaw: 0,
          pitch: 0, buttons: t > 3 ? Button.aim : 0, weaponSlot: 0 },world);
      }
      if (t > 3.5 && !hit) { a.hit(0,10); hit = true; }
      s.position = [...s.state.position];
      a.update(h,s,world as never,null);
      assert.ok(a.pose.p.every(Number.isFinite));
      assert.ok(a.mover!.active);
      if (t > 3.55 && t < 3.72) assert.equal(db.take[Math.floor(a.mover!.frame)].name,'Hit_Chest');
    }
    assert.ok(s.position[2] > -8 && s.position[2] < -7);
    assert.ok(s.position[1] > 2);
  }
});

test('a scene has sole control until the mover returns', { skip }, () => {
  const { a, s } = fixture();
  a.update(.016,s,null,null);
  assert.ok(a.mover!.active);
  a.scripted = true;
  a.update(.016,s,null,null);
  assert.equal(a.mover!.active,false);
  a.scripted = false;
  for (let i=0; i<15; i++) a.update(1/60,s,null,null);
  assert.ok(a.mover!.active && a.pose.p.every(Number.isFinite));
});

test('both wrists follow the gun as the view pitches past the elbow pole', { skip }, () => {
  const { rig,s,a } = fixture();
  const target = new Float32Array(3);
  for (const shoulder of [-1,1] as const) {
    a.reset(); s.shoulder = shoulder; s.state.aiming = true;
    for (let i=0;i<120;i++) {
      s.pitch = Math.sin(i*.055);
      a.update(1/60,s,null,null);
      for (const side of ['L','R'] as const) {
        const hand = (side==='L' ? -1 : 1) === shoulder ? 'main' : 'support';
        const g = rig.grips.carbine[hand]![side];
        rotate(target,0,a.mountQuaternion,0,g.p[0],g.p[1],g.p[2]);
        const j = side === 'L' ? 27 : 48;
        assert.ok(Math.hypot(...target.map((v,k)=>v+a.mountPosition[k]-a.pose.p[j+k])) < .02);
      }
    }
  }
});

test('ordinary knockdown and recovery use consecutive recorded actions', { skip }, () => {
  const { a,s } = fixture();
  a.update(1/60,s,null,null);
  const names = new Set<string>();
  for (let i = 0; i < 45; i++) {
    s.state.stance = i === 0 ? 'stand' : 'dive';
    s.state.floored = 45-i;
    a.update(1/30,s,null,null);
    assert.ok(a.mover!.active, 'recorded recovery lost the impact tick');
    names.add(db.take[Math.floor(a.mover!.frame)].name);
    assert.ok(a.pose.p.every(Number.isFinite));
  }
  assert.deepEqual([...names],['Death01','LayToIdle']);
  assert.ok(a.pose.p[1] > .7);
});

test('recorded launch, full sprint, braking steps and reversal', { skip }, () => {
  const { a, s } = fixture();
  const clips = new Set<string>();
  let stride = 0, last = 0;
  for(let i=0; i<250; i++) {
    const moveY = i < 90 ? 1 : i < 130 ? 0 : i < 200 ? 1 : -1;
    s.state = stepMovement(s.state, { seq:i, buttons:Button.sprint, moveX:0, moveY, yaw:0, pitch:0, weaponSlot:0 });
    s.position = [...s.state.position];
    a.update(1/30,s,null,null);
    const f = a.mover!.frame, name = db.take[Math.floor(f)].name;
    clips.add(name);
    if (i >= 50 && i < 90) {
      assert.equal(name,'Sprint_Loop');
      if (last && last > f) stride++;
      last = f;
    }
  }
  for (const key of ['Launch','Brake','Pivot','Sprint_Loop']) assert.ok(clips.has(key),key);
  assert.ok(stride >= 2 && stride < 4);
});

test('ceiling flex cannot accumulate while crouched underneath a stair', { skip }, () => {
  const { a,s } = fixture();
  const ceiling = {
    distance: 0,
    ray(_x: number,y: number,_z: number,_u: number,v: number,_w: number,max: number) {
      this.distance = v > .9 ? .72-y : max;
      return this.distance < max ? 0 : -1;
    },
    terrainRay: () => 100, groundHeight: () => 0,
  };
  s.state.stance = 'crouch';
  s.state.unarmed = true;
  for (let i=0;i<180;i++) {
    a.update(1/60,s,ceiling as never,null);
    assert.ok(a.pose.p[1] > .32);
    assert.ok(Math.min(a.pose.p[70],a.pose.p[82]) > -.025);
  }
});

test('a foot landing beside a partition is anchored on this side and stays put', { skip }, () => {
  const { rig } = fixture(), pose = new Pose(), foot = new Contact(true);
  const wall = {
    distance: 0,
    groundHeight: () => 0, terrainRay: () => 100,
    ray(_x: number,_y: number,_z: number,_u: number,_v: number,w: number,max: number) {
      this.distance = w < 0 ? Math.min(max,-.31/w) : max;
      return this.distance < max ? 0 : -1;
    },
  };
  let planted = 0;
  for (let i=0; i<8; i++) {
    db.sample(0,pose,new Float32Array(3));
    pose.root[2] -= .34;
    rig.solve(pose);
    foot.update(1/60,rig,pose,[0,0,0],1,0,wall as never,true);
    foot.solve(rig,pose);
    assert.ok(foot.locked);
    assert.ok(pose.p[71] > -.31);
    if (i) assert.ok(Math.abs(pose.p[71]-planted)<.003);
    planted = pose.p[71];
  }
});

test('quiet walking covers ground with steps, not a doubled shuffle', {skip}, () => {
  const { a, s } = fixture();
  s.state.stroll = true;
  const strikes: number[] = [];
  let last = 0;
  for (let i=0; i<240; i++) {
    s.state = stepMovement(s.state, { seq:i, buttons:0, moveX:0, moveY:1, yaw:0, pitch:0, weaponSlot:0 });
    s.position = [...s.state.position];
    a.update(1/30,s,null,null);
    const ahead = a.pose.p[68]-a.pose.p[80];
    if (i >= 30 && last < 0 && ahead >= 0) strikes.push(i);
    last = ahead;
  }
  const cadence = 60*(strikes.length-1)/(strikes.at(-1)!-strikes[0]);
  assert.ok(cadence >= 1.65 && cadence < 2.25, String(cadence));
});

test('the heel lifts off the rear foot without pulling a planted toe along', {skip}, () => {
  for (const cadence of [[1/60],[1/30],[1/20],[.012,.018,.036,.016,.021]]) {
    const { a,s } = fixture();
    s.state.stroll = s.state.unarmed = true;
    s.state.velocity[2] = -1.6;
    s.state.motion!.wish = packWish(0,-1.6);
    const planted = [false,false], x = [0,0], z = [0,0];
    let t = 0, worst = 0, contacts = 0;
    for (let i = 0; t < 12; i++) {
      const dt = cadence[i%cadence.length]; t += dt;
      s.position[2] -= 1.6*dt;
      a.update(dt,s,null,null);
      const c = Math.cos(a.yaw), n = Math.sin(a.yaw), p = a.pose.p;
      for (let j=0;j<2;j++) {
        const k = j ? 81 : 69, X = c*p[k]+n*p[k+2], Z = s.position[2]+c*p[k+2]-n*p[k];
        if (planted[j] && a.going.down[j] && t>.75) {
          worst = Math.max(worst, Math.hypot(x[j]-X,z[j]-Z));
          contacts++;
        } else { x[j] = X; z[j] = Z; }
        planted[j] = a.going.down[j];
      }
    }
    assert.ok(contacts > 150);
    assert.ok(worst < .03, String(worst));
  }
});

test('crouched uphill toe sees the ramp above a quarter-metre probe', { skip }, () => {
  const { a,s } = fixture();
  s.state.stance = 'crouch'; s.state.unarmed = true;
  const hill = { groundHeight(_x: number,z: number,top: number) {
    const y = -.50*z;
    return y <= top ? y : -3;
  }};
  let lowest = Infinity;
  for (let f=0; f<60; f++) {
    a.update(1/60,s,hill as never,null);
    const p = a.pose.p;
    if (f>15) lowest = Math.min(lowest,p[70]+.5*p[71]);
  }
  assert.ok(lowest >= -.035,String(lowest));
});

test('a downed player falls to the knees and rises from prone without a hip jump', { skip }, () => {
  for (const hz of [20,30,60]) for (const duration of [.38,2]) {
    const { a,s } = fixture();
    const dt = 1/hz;
    for(let i=0;i<hz;i++) a.update(dt,s,null,null);
    let lowest = 2, floor = 2;
    for(let i=0;i<Math.ceil(hz*(duration+2));i++) {
      s.state.stance = i*dt < duration ? 'downed' : 'stand';
      const last = a.pose.root.slice(), q = a.pose.q.slice(0,4);
      a.update(dt,s,null,null);
      const cm = 100*Math.hypot(...last.map((v,k)=>v-a.pose.root[k]));
      const angle = 360/Math.PI*Math.acos(Math.min(1,Math.abs(q.reduce((d,v,k)=>d+v*a.pose.q[k],0))));
      assert.ok(cm<=5 && angle<=15, `${hz}Hz ${duration}s frame ${i}: ${cm}cm ${angle}deg`);
      lowest = Math.min(lowest,a.pose.p[1]);
      floor = Math.min(floor,a.pose.p[67],a.pose.p[70],a.pose.p[79],a.pose.p[82]);
    }
    assert.ok(floor>=-.04,`${hz}Hz ${duration}s shoe at ${floor}`);
    if(duration>1)assert.ok(lowest<.2);
    assert.ok(a.mover!.active && a.pose.p[1]>.85);
  }
});

test('30 Hz handoffs preserve the drawn pelvis across both sides of the gate', { skip }, () => {
  for (const kind of ['vault','climb','ladder','carry','reload','help','hang','blast','seat'] as const) {
    const { a,s } = fixture(), p = s.state;
    s.lowered = true;
    for(let i=0;i<120;i++) {
      const on = i>=25 && i<85;
      const climbing = on && (kind==='climb' || kind==='vault' || kind==='ladder');
      p.stance = climbing ? 'mantle' : on && kind==='blast' ? 'dive' : 'stand';
      p.motion!.action = climbing ? kind : '';
      p.motion!.ticks = climbing ? 85-i : 0;
      p.carrying = on && kind==='carry' ? 'bag' : undefined;
      s.helping = on && kind==='help';
      p.reloading = on && kind==='reload';
      p.floored = on && kind==='blast' ? 85-i : 0;
      p.stunt = on && kind==='hang' ? { kind:'hang', t:i-25, n:0, on:0, u:0, face:0 } : undefined;
      s.seat = on && kind==='seat' ? { pose:'sit', drives:true, hands:[[-.2,1.2,-.42],[.2,1.2,-.42]],
        feet:[[-.2,.25,-.51],[.2,.25,-.51]], window:-1, recline:.12 } : null;
      const last = a.pose.root.slice(), q = a.pose.q.slice(0,4), yaw = a.yaw;
      a.update(1/30,s,null,null);
      assert.equal(a.mover!.active,!on || ['blast','reload','carry','help'].includes(kind));
      if (i<25) continue;
      const turn = yaw-a.yaw, c = Math.cos(turn), t = Math.sin(turn), [x,y,z] = last;
      const [u,v,w] = a.pose.root, cm = 100*Math.hypot(c*x+t*z-u,y-v,c*z-t*x-w);
      const r = a.pose.q, dot = q.reduce((d,h,k)=>d+h*r[k],0);
      const twist = q[2]*r[0]+q[3]*r[1]-q[0]*r[2]-q[1]*r[3];
      const angle = 360/Math.PI*Math.acos(Math.min(1,Math.abs(Math.cos(turn/2)*dot+Math.sin(turn/2)*twist)));
      assert.ok(cm<=5 && angle<=15,`${kind} at ${i}: ${cm}cm ${angle}deg`);
    }
  }
});

test('crouch extends the knees only into available headroom and leaves the soles planted', { skip }, () => {
  function posed(roof: number) {
    const { a,s } = fixture();
    const world = {
      distance: 0,
      ray(_x:number,y:number,_z:number,_u:number,v:number,_w:number,max:number) {
        this.distance = v > .9 ? roof-y : Infinity;
        return this.distance < max ? 0 : -1;
      },
      terrainRay: () => 100, groundHeight: () => 0,
    };
    s.state.stance = 'crouch'; s.state.unarmed = true;
    for(let i=0;i<100;i++) a.update(1/30,s,world as never,null);
    const p = a.pose.p;
    assert.ok(Math.min(p[70],p[82])<.035 && Math.min(p[70],p[82])>-.015);
    return [p[1],p[16]];
  }
  const low = posed(1), middle = posed(1.14), open = posed(2);
  assert.ok(Math.abs(open[0]-low[0]-.15)<.01, JSON.stringify({low,middle,open}));
  assert.ok(middle[0]>low[0] && middle[0]<open[0] && middle[1]+.185<=1.14);
});

test('a clear foot probe can report infinity without displacing a shoe', { skip }, () => {
  const { a,s } = fixture();
  const open = { groundHeight:()=>0, terrainRay:()=>Infinity, distance:Infinity, ray:()=>-1 };
  for(let i=0;i<90;i++) {
    s.state = stepMovement(s.state,{ seq:i, buttons:Button.sprint, moveX:0, moveY:1, yaw:0, pitch:0, weaponSlot:0 });
    s.position = [...s.state.position];
    a.update(1/30,s,open as never,null);
    assert.ok(a.pose.p.every(Number.isFinite));
    assert.ok(Number.isFinite(a.floor));
  }
});

test('the trigger wrist carries the mount through a throw, a fall, an interrupted rise and a slide', { skip }, () => {
  for (const shoulder of [-1,1] as const) for (const weapon of ['pistol','carbine'] as const) {
    const { a,s,rig } = fixture();
    s.state.weapon = weapon; s.shoulder = shoulder;
    const side = shoulder === -1 ? 'L' : 'R', at = side === 'L' ? 27 : 48;
    const grip = rig.grips[weapon].main[side].p, v = new Float32Array(3);
    const motion = { position:Float32Array.of(.012,0,.018),quaternion:Float32Array.of(Math.sin(.12),0,0,Math.cos(.12)) };
    for(let i=0;i<220;i++) {
      s.state.stance = i>=40 && i<111 ? 'downed' : i>=116 && i<128 ? 'air' : i>=165 && i<182 ? 'slide' : 'stand';
      s.state.health = s.state.stance==='downed' ? 0 : 100;
      s.position = s.state.position = [2700+i*.055, -27, -580+i*.02];
      s.yaw = s.state.yaw = Math.sin(i*.043)*2;
      if(i===9)a.play('throw');
      if(i===14)a.hit(1.4,34);
      a.update(1/30,s,null,motion);
      rotate(v,0,motion.quaternion,0,grip[0],grip[1],grip[2]);
      rotate(v,0,a.mountQuaternion,0,v[0]+motion.position[0],v[1]+motion.position[1],v[2]+motion.position[2]);
      const p=a.pose.p,c=Math.cos(a.yaw),n=Math.sin(a.yaw);
      const error=Math.hypot(
        v[0]+a.mountPosition[0]-s.position[0]-c*p[at]-n*p[at+2],
        v[1]+a.mountPosition[1]-s.position[1]-p[at+1],
        v[2]+a.mountPosition[2]-s.position[2]-c*p[at+2]+n*p[at]);
      assert.ok(error<.002,`${weapon} ${side} ${s.state.stance} ${i} grip error ${error}`);
    }
  }
});

test('a snapshot arriving between pose steps still seats the recoiling gun in the drawn wrist', { skip }, () => {
  for (const weapon of ['pistol', 'carbine'] as const) {
    const { a,s,rig } = fixture();
    s.state.weapon = weapon;
    s.shoulder = 1;
    s.position = s.state.position = [2700,-27,-580];
    const motion = { position:new Float32Array(3), quaternion:Float32Array.of(0,0,0,1) };
    for(let i=0;i<30;i++) a.update(1/30,s,null,motion);
    const before = a.pose.p.slice();
    motion.position[2] = .038;
    a.update(0,s,null,motion);
    assert.deepEqual(a.pose.p,before);
    assert.equal(a.socket.weapon,weapon);
    const grip = rig.grips[weapon].main.R.p, v = new Float32Array(3);
    rotate(v,0,a.mountQuaternion,0,grip[0],grip[1],grip[2]+motion.position[2]);
    assert.ok(Math.hypot(...v.map((x,k)=>x+a.mountPosition[k]-a.socket.wrist[k])) < .002);
  }
});

test('the head stays with the sight when a recorded strafe looks over its shoulder', { skip }, () => {
  for (const shoulder of [-1,1] as const) for (const weapon of ['pistol','carbine'] as const) {
    const { a,s } = fixture();
    s.state.weapon = weapon; s.shoulder = shoulder; s.state.aiming = true;
    const head = new Float32Array(3), sight = new Float32Array(3);
    let worst = 0;
    for (let i=0;i<240;i++) {
      const phase = Math.floor(i/30)%4;
      const vx = phase===0 ? 1.5 : phase===2 ? -1.5 : 0, vz = phase===1 ? -1.5 : phase===3 ? 1.5 : 0;
      s.state.velocity = [vx,0,vz];
      s.position = s.state.position = [s.position[0]+vx/30,0,s.position[2]+vz/30];
      a.update(1/30,s,null,null);
      if (i<15) continue;
      rotate(head,0,a.pose.q,20,0,0,-1);
      rotate(sight,0,a.mountQuaternion,0,0,0,-1);
      const by = a.yaw+Math.atan2(-head[0],-head[2])-Math.atan2(-sight[0],-sight[2]);
      worst = Math.max(worst,Math.abs(Math.atan2(Math.sin(by),Math.cos(by)))*180/Math.PI);
    }
    assert.ok(worst < 15,`${weapon} shoulder ${shoulder} head off sights by ${worst} degrees`);
  }
});

test('returning from a scene at a step edge settles without accumulating the reach of the feet', { skip }, () => {
  const { a,s } = fixture();
  s.state.stroll = true;
  s.state.unarmed = s.lowered = true;
  s.position = s.state.position = [3538,-31.86,-275];
  const world = { groundHeight: () => s.position[1]-.16 };
  a.scripted = true;
  for(let i=0;i<60;i++) a.update(1/60,s,null,null);
  a.pose.root[1] = -.21;
  a.scripted = false;
  for(let i=0;i<240;i++) {
    a.update([.018,.022,.020,.021][i%4],s,world as never,null);
    assert.ok(a.pose.p[1]>.59,`frame ${i} hip ${a.pose.p[1]}`);
    if(i>40) assert.ok(!a.mover!.transferring,`still blending on frame ${i}`);
  }
});

test('an interrupted handover cannot feed the solved hip height back into the next step', { skip }, () => {
  for (const offset of [-1.8, -.5, -.2, .2, .5]) {
    for (const times of [[16], [33], [100], [0,16], [16,0,33,100,0,16]]) {
      const { a, s } = fixture();
      const mover = a.mover! as unknown as { handoff: number; counts: { rootRecoveries: number } };
      const start = mover.counts.rootRecoveries;
      s.position[1] = s.state.position[1] = -31.86;
      a.update(.016, s, null, null);
      a.pose.root[1] = offset;
      mover.handoff = .2;
      const label = String(offset) + ' m, ' + times.join('/') + ' ms';
      let time = 0;
      for (let n = 0; time < 2; n++) {
        const dt = times[n % times.length] / 1000, before = a.pose.root[1];
        time += dt;
        a.update(dt, s, null, null);
        const y = a.pose.root[1];
        if (!dt) assert.equal(y, before, label);
        assert.ok(Number.isFinite(y), label);
        if (time >= .4) assert.ok(Math.abs(y) < .35, label + ' offset ' + y);
      }
      assert.ok(mover.counts.rootRecoveries - start <= 1, label);
    }
  }
});

test('an unpaired rescue gets to one knee before the hands let go', { skip }, () => {
  for (const steps of [[1/30],[.016,.05,.023,.044,.007,.060]]) {
    const { a,s } = fixture();
    const p = s.state;
    s.lowered = true;
    p.holding = 'brick';
    const world = { groundHeight: () => 0 };
    for (let i=0;i<90;i++) {
      const t = i-20;
      p.stunt = t>=0 && t<40 ? { kind:'grip', on:0, u:.55, t, n:0, face:0 } : undefined;
      p.stance = t===40 ? 'crouch' : 'stand';
      a.update(steps[i%steps.length],s,world as never,null);
      a.update(0,s,world as never,null);
      if (t<39) continue;
      assert.ok(Math.hypot(...a.pose.root)<.35,`tick ${t} offset ${a.pose.root}`);
      const low = Math.min(a.pose.p[70],a.pose.p[82]);
      assert.ok(low>-.03 && low<.11,`tick ${t} toe ${low}`);
    }
  }
});

test('standing up keeps the crouch clearance until the legs have extended', { skip }, () => {
  for(const dt of [1/60,1/30]) {
    const { a,s } = fixture();
    s.state.stroll = true;
    s.state.unarmed = s.lowered = true;
    const world = { groundHeight:()=>0, ray:()=>-1, terrainRay:()=>-1, distance:100 };
    for(let i=0;i<5;i++) {
      s.state.stance = 'crouch';
      for(let k=0;k<Math.round(.25/dt);k++) a.update(dt,s,world as never,null);
      let previous = a.pose.p[1];
      s.state.stance = 'stand';
      for(let k=0;k<Math.round(.2/dt);k++) {
        a.update(dt,s,world as never,null);
        const y = a.pose.p[1];
        assert.ok(y>=previous-.02,`${dt} release ${i} frame ${k}: ${previous} to ${y}`);
        assert.ok(Math.hypot(...a.pose.root)<.35,`standing offset ${a.pose.root}`);
        a.update(0,s,world as never,null);
        assert.equal(a.pose.p[1],y);
        previous = y;
      }
    }
  }
});

test('a masked handoff measures leg speed from the last drawn pose even on a paused frame', { skip }, () => {
  const { a,s,rig } = fixture();
  const mover = a.mover!;
  s.state.holding = 'brick';
  s.state.stance = 'crouch';
  s.state.stunt = { kind:'grip', on:0, u:.55, t:0, n:0, face:0 };
  for(let t=0;t<40;t++) {
    s.state.stunt.t = t;
    a.update(1/30,s,null,null);
  }
  const before = a.pose.p.slice();
  s.state.stunt = undefined;
  // The upper-body provider also writes its source legs. Only its arms
  // should be visible, even on the first picture of the new stance.
  mover.update(0,s,null,null,a,()=>{
    rig.sample(a.pose,rig.motion.clips.deathKnees,.84,1,0);
    rig.solve(a.pose);
  },false,true);
  for(const j of [23,27]) {
    const gap = Math.hypot(...a.pose.p.slice(j*3,j*3+3).map((v,k)=>v-before[j*3+k]));
    assert.ok(gap<.02,`toe ${j} moved ${gap} m on the paused handoff`);
  }
});

test('a blend onto a moving deck respects the local floor under both boots', { skip }, () => {
  const { a,s,rig } = fixture();
  for(let i=0;i<30;i++) a.update(1/30,s,null,null);
  const incoming = new Pose();
  incoming.copy(a.pose);
  incoming.root[1] -= .17;
  a.deck.on = true;
  for(let i=0;i<5;i++) {
    a.mover!.update(1/30,s,null,null,a,()=>{
      a.pose.copy(incoming);
      rig.solve(a.pose);
    },true,false);
    const p = a.pose.p;
    const sole = Math.min(p[67]-.072,p[70]-.012,p[79]-.072,p[82]-.012);
    assert.ok(sole>-.01 && sole<.08,`frame ${i} deck clearance ${sole}`);
  }
});

test('a turn with busy hands starts from the feet that were drawn', { skip }, () => {
  const { a,s,rig } = fixture();
  for(let i=0;i<40;i++) a.update(1/30,s,null,null);
  const feet = a.pose.p.slice(), previous = a.yaw;
  s.yaw = Math.PI;
  s.state.holding = 'brick';
  a.mover!.update(1/60,s,null,null,a,()=>{
    rig.sample(a.pose,rig.motion.clips.deathKnees,.84,1,0);
    rig.solve(a.pose);
  },false,true);
  const c=Math.cos(a.yaw-previous),n=Math.sin(a.yaw-previous);
  for(const i of [69,81]) {
    const p=a.pose.p;
    const move=Math.hypot(c*p[i]+n*p[i+2]-feet[i],c*p[i+2]-n*p[i]-feet[i+2]);
    assert.ok(move<.06,`toe ${i/3} moved ${move} before stepping`);
  }
});

test('a sliding fore-end moves the support wrist and a moving bolt leaves the stock in it', { skip }, () => {
  for (const weapon of ['pumpShotgun','huntingRifle','leverAction','fiftyCal'] as const) {
    const { a,s,rig } = fixture();
    s.state.weapon = weapon;
    const held = rig.grips[weapon], pump = weapon === 'pumpShotgun';
    const stroke: [number,number,number] = [0,0,0];
    const motion = { stroke, position: new Float32Array(3), quaternion: Float32Array.of(0,0,0,1) };
    const v = new Float32Array(3);
    for (let i=-30;i<=48;i++) {
      if (i===0) a.shot(.05);
      const k = Math.sin(Math.PI*Math.min(1,Math.max(0,(i-6)/36)));
      // Supply the rig's moving contact directly, independent of the animator's timer.
      stroke[0] = pump || weapon==='leverAction' ? 0 : .05*k;
      stroke[1] = pump ? 0 : weapon==='leverAction' ? -.15*k : .08*k;
      stroke[2] = (pump ? .089 : weapon==='leverAction' ? -.12 : -.04)*k;
      a.update(1/60,s,null,motion);
      for (const wrist of [9,16]) {
        const t = wrist===9 ? held.support!.L.p : held.main.R.p;
        const work = (wrist===9) === pump;
        for (let j=0;j<3;j++) v[j] = t[j]+(work ? stroke[j] : 0);
        rotate(v,0,a.mountQuaternion,0,v[0],v[1],v[2]);
        const b = wrist*3, p = a.pose.p, c = Math.cos(a.yaw), n = Math.sin(a.yaw);
        const error = Math.hypot(
          v[0]+a.mountPosition[0]-c*p[b]-n*p[b+2],
          v[1]+a.mountPosition[1]-p[b+1],
          v[2]+a.mountPosition[2]-c*p[b+2]+n*p[b]);
        assert.ok(error<=.03,`${weapon} frame ${i} wrist ${wrist} missed by ${error}`);
      }
    }
  }
});

test('a hip shot waits for the shoulder, then stays ready for the next shot', { skip }, () => {
  for (const fps of [20,60,120]) for (const weapon of ['pumpShotgun','carbine','pistol','beltFed'] as const) {
    const {a,s} = fixture(), dt = 1/fps;
    s.state.weapon = weapon;
    const mount = new Group(), line = a.mover!.line, queue = new ShotQueue();
    mount.name = 'weaponMount:3';
    mount.userData.line = line;
    const gun = { position:new Float32Array(3), quaternion:Float32Array.of(0,0,0,1) };
    const step = (h: number) => a.update(h,s,null,gun);
    for (let i=0;i<fps;i++) step(dt);
    const shot: SimEvent = {type:'shot', shooter:3, weapon, direction:[0,0,-1], origin:[0,1,0], seed:7};
    const hit: SimEvent = {type:'playerHurt', player:0, from:[0,0,0], amount:10};
    assert.deepEqual(queue.collect([shot,hit],mount),[hit]);
    step(0);
    assert.equal(queue.release(0)?.length,0);
    let elapsed = 0;
    while (elapsed<.08) {
      step(dt);
      elapsed+=dt;
      if (queue.release(dt)?.length) break;
    }
    assert.ok(elapsed<=.08 && line.matches([0,0,-1]),`${weapon} at ${fps} Hz after ${elapsed}`);
    a.shot(.03);
    for (let i=0;i<fps*2;i++) {
      step(dt);
      assert.ok(line.direction[1]>=-Math.sin(Math.PI/18));
    }
    assert.deepEqual(queue.collect([shot],mount),[]);
    step(0);
    assert.deepEqual(queue.release(0),[shot]);
    for (let i=0;i<fps;i++) {
      step(dt);
      assert.ok(line.direction[1]>=-Math.sin(Math.PI/9));
    }
    for (let i=0;i<fps;i++) step(dt);
    assert.ok(line.direction[1]<-Math.sin(Math.PI/9));
    queue.collect([shot],mount);
    queue.reset();
    assert.equal(line.target,null);
    assert.equal(queue.release(1),undefined);
  }
});

test('a threat keeps the muzzle high and a hit buys three seconds after it leaves', {skip}, () => {
  const {a,s} = fixture(), line=a.mover!.line;
  const gun = { position:new Float32Array(3), quaternion:Float32Array.of(0,0,0,1) };
  const draw = () => {
    a.update(1/60,s,null,gun);
    return -Math.asin(line.direction[1])*180/Math.PI;
  };
  for (let i=0;i<60;i++) draw();
  assert.ok(draw()>20);
  line.near = true;
  for (let i=0;i<5;i++) draw();
  for (let i=0;i<175;i++) assert.ok(draw()<=20);
  a.hit(0,10);
  line.near = false;
  for (let i=0;i<180;i++) assert.ok(draw()<=20);
  for (let i=0;i<40;i++) draw();
  assert.ok(draw()>20);
});
