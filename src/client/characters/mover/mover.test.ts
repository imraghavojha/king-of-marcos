import { Group } from 'three/webgpu';
import { ShotQueue } from '../../combat/fire-line.ts';
import { packWish } from '../../../shared/gait.ts';
import { Stairs } from './stairs.ts';
import { Contact } from './contact.ts';
import { rotate } from '../players/maths.ts';
import { foreHand } from './arms.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { newMotion, stepMovement, strike } from '../../../shared/movement.ts';
import { Button, type SimEvent, type PlayerState } from '../../../shared/types.ts';
import { Animator, type Shown } from '../players/animator.ts';
import { grips, type Motion, type Clip } from '../players/data.ts';
import { Pose, Rig } from '../players/skeleton.ts';
import { Database } from './database.ts';
import { Inertial } from './inertial.ts';
import { Limits } from './limits.ts';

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
        // The other hand holds a long gun nearer to the grip since its butt stands before his shoulder (31 December 2026): at one place, foreHand.
        const [up,back] = hand === 'support' ? foreHand('carbine') : [0,0];
        rotate(target,0,a.mountQuaternion,0,g.p[0],g.p[1]+up,g.p[2]+back);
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

test('a fall goes the way of the push, and nothing leaps on the way down or up', { skip }, () => {
  for (const [name,x,z,ahead] of [['behind',0,-4,true],['before',0,4,false],['the left',4,-1,true],['the right',-4,1,false]] as const) {
    const { a,s } = fixture(), last = new Float32Array(6), old = new Float32Array(6);
    for (let i=0;i<30;i++) a.update(1/60,s,null,null);
    for (let i=0;i<100;i++) {
      const left = 48-(i>>1), v = Math.max(0,1-i/36);
      s.state.stance = left > 0 ? i < 2 ? 'stand' : 'dive' : 'stand';
      s.state.floored = left > 0 ? left : undefined;
      s.state.velocity = [x*v,0,z*v];
      a.update(1/60,s,null,null);
      const c = Math.cos(a.yaw), n = Math.sin(a.yaw), p = a.pose.p;
      const world = (j: number) => [c*p[j]+n*p[j+2],p[j+1],c*p[j+2]-n*p[j]], now = [...world(0),...world(15)];
      if (i > 1) for (const k of [0,3])
        assert.ok(Math.hypot(...[0,1,2].map(r=>now[k+r]-2*last[k+r]+old[k+r])) < .06, `${name}: ${k ? 'head' : 'hips'} at ${i}`);
      old.set(last); last.set(now);
      if (i === 44) {
        assert.ok(p[1] < .45, `${name}: he is down`);
        assert.ok(((now[3]-now[0])*x+(now[5]-now[2])*z)/Math.hypot(x,z) > .15, `${name}: head first the way he flies`);
        assert.equal(p[17] < p[2], ahead, `${name}: ${ahead ? 'on his hands' : 'on his back'}`);
      }
    }
    assert.ok(a.pose.p[1] > .7, `${name}: up again`);
  }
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
      s.seat = on && kind==='seat' ? { pose:'sit', drives:true, gunner:false, hands:[[-.2,1.2,-.42],[.2,1.2,-.42]],
        feet:[[-.2,.25,-.51],[.2,.25,-.51]], window:-1, recline:.12 } : null;
      const last = a.pose.root.slice(), q = a.pose.q.slice(0,4), yaw = a.yaw;
      a.update(1/30,s,null,null);
      // 'help' left this list on 31 December: he kneels down to his friend with his whole body, and the recorded stance has no part in it.
      assert.equal(a.mover!.active,!on || ['blast','reload','carry'].includes(kind));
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
  // His crown is at 1.2 m with folded knees since he no longer crouches with his face to the floor; the game lets him in nowhere under 1.29.
  const low = posed(1.2), middle = posed(1.29), open = posed(2);
  assert.ok(Math.abs(open[0]-low[0]-.15)<.01, JSON.stringify({low,middle,open}));
  assert.ok(middle[0]>low[0] && middle[0]<open[0] && middle[1]+.185<=1.29);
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
        const [up,back] = wrist===9 ? foreHand(weapon) : [0,0];
        for (let j=0;j<3;j++) v[j] = t[j]+(work ? stroke[j] : 0)+(j===1 ? up : j===2 ? back : 0);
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

test('takeoff retains the planted hip height when the displayed position leads the air tick', { skip }, () => {
  for (const dt of [1/60, 1/45, 1/30]) {
    const { a, s } = fixture();
    const world = { groundHeight: () => 0, ray: () => -1, terrainRay: () => Infinity, distance: Infinity };
    for (let i=0; i<24; ++i) a.update(dt,s,world as never,null);
    let last = a.pose.p[1];
    // At the street kerb the interpolated player starts rising two draws
    // before the stance changes. Sprint takeoff then releases the planted shoe.
    for (let i=-2; i*dt<.30; i++) {
      const t = Math.max(0,(i+1)*dt);
      s.position[1] = i < 0 ? (i === -2 ? .052 : .141) : .141 + (5.45-9*t)*t;
      if (i>=0) {
        s.state.stance = 'air';
        s.state.velocity[1] = 5.45-18*t;
      }
      a.update(dt,s,world as never,null);
      const hip = s.position[1]+a.pose.p[1];
      assert.ok(hip-last <= 5.5*dt+.005,`hip rose ${hip-last} in ${dt}s at ${i}`);
      last = hip;
    }
    assert.ok(Math.abs(a.pose.root[1])<.08,'reach the apex without a trailing pelvis');
  }
});

test('off a kerb or a stair and straight into a jump, his hips stay in the world until the leap reaches them', { skip }, () => {
  for (const dt of [1/60, 1/30]) for (const drop of [.18, .36]) for (const pace of [1.6, 3.4, 5.9]) for (const wait of [0, 1, 4]) {
    const { a, s } = fixture();
    let z = 0, y = 0, edge = -Infinity, last = 0, air = -1;
    const world = { groundHeight: (_x: number, at: number) => at < edge ? -drop : 0, ray: () => -1, terrainRay: () => Infinity, distance: Infinity };
    s.state.velocity = [0, 0, -pace];
    const run = Math.round(1/dt), tick = Math.round(1/30/dt);
    for (let i = 0; i < run+tick+wait+6; i++) {
      if (i === run) edge = z;
      z -= pace*dt;
      if (i >= run) y = -drop*Math.min(1, (i-run+1)/tick);
      if (i >= run+tick-1+wait) {
        const t = ++air*dt;
        s.state.stance = 'air'; s.state.motion!.leap = 20;
        s.state.velocity[1] = 5.45-18*t; y += (5.45-9*t)*t;
      }
      s.position = [0, y, z];
      a.update(dt, s, world as never, null);
      const hip = y+a.pose.p[1];
      if (air >= 0) assert.ok(last-hip < 1.2*dt+.005, `hips fell ${last-hip} in picture ${air} of the leap, ${pace} m/s, step ${drop}, ${wait} later`);
      last = hip;
    }
  }
});
test('a step down right after a landing is a step for his knees and not the rest of the fall', { skip }, () => {
  for (const dt of [1/60, 1/30]) for (const pace of [1.6, 3.4, 5.9]) for (const wait of [.1, .15]) {
    const { a, s } = fixture();
    const drop = .36, run = Math.round(.6/dt), tick = Math.round(1/30/dt), rest = Math.round(wait/dt);
    let z = 0, y = 0, edge = -Infinity, last = 0, down = -1;
    const world = { groundHeight: (_x: number, at: number) => at < edge ? -drop : 0, ray: () => -1, terrainRay: () => Infinity, distance: Infinity };
    s.state.velocity = [0, 0, -pace];
    for (let i = 0; i < 4*run; i++) {
      const t = (i-run)*dt;
      z -= pace*dt;
      if (t >= 0 && down < 0) {
        y = Math.max(0, (5.45-9*t)*t);
        s.state.stance = y > 0 || t < .1 ? 'air' : 'stand';
        s.state.motion!.leap = s.state.stance === 'air' ? 20 : 0;
        s.state.velocity[1] = s.state.stance === 'air' ? 5.45-18*t : 0;
        if (s.state.stance === 'stand') down = i;
      } else if (down >= 0 && i >= down+rest) {
        if (i === down+rest) edge = z;
        y = -drop*Math.min(1, (i-down-rest+1)/tick);
      }
      s.position = [0, y, z];
      a.update(dt, s, world as never, null);
      const hip = y+a.pose.p[1];
      if (down >= 0 && i >= down+rest) assert.ok(last-hip < 3.6*dt+.005, `hips fell ${last-hip} in one picture, ${pace} m/s, ${wait} s after the landing`);
      last = hip;
    }
  }
});
test('a swinging toe clears the street through a sprint stop, even without a plant flag', { skip }, () => {
  for (const hz of [30,144]) {
    const { a,s } = fixture(), world = { groundHeight:()=>0, ray:()=>-1, terrainRay:()=>Infinity, distance:Infinity };
    let tick=0, last=s.state, flight=0, worst=0, longest=0;
    const previous = new Map<number,number[]>();
    for (let i=0;i<4*hz;i++) {
      const time=30*i/hz;
      while (tick<=Math.floor(time)) {
        last=s.state;
        s.state=stepMovement(last,{seq:tick,buttons:Button.sprint,moveX:0,moveY:tick<60?1:0,yaw:0,pitch:0,weaponSlot:0},world);
        tick++;
      }
      for (let j=0;j<3;j++) s.position[j]=last.position[j]+(s.state.position[j]-last.position[j])*(time%1);
      a.update(1/hz,s,world as never,null);
      const p=a.pose.p, c=Math.cos(a.yaw), sn=Math.sin(a.yaw);
      let low=Infinity;
      for (const j of [69,81]) {
        const toe=[s.position[0]+c*p[j]+sn*p[j+2],s.position[1]+p[j+1],s.position[2]+c*p[j+2]-sn*p[j]];
        const was=previous.get(j);
        if (i>=hz && was && toe[1]<.022 && was[1]<.022) worst=Math.max(worst,Math.hypot(toe[0]-was[0],toe[2]-was[2]));
        previous.set(j,toe);
        low=Math.min(low,toe[1]-.012,s.position[1]+p[j-2]-.075);
      }
      flight=i>=hz && low>.04 ? flight+1/hz : 0;
      longest=Math.max(longest,flight);
    }
    assert.ok(worst<=.03,`${hz} Hz toe slid ${worst} m`);
    assert.ok(longest<=.10,`${hz} Hz unsupported for ${longest} s`);
  }
});

test('firing through a half turn keeps the carbine in the support hand', { skip }, () => {
  for (const hz of [30,144]) {
    const {a,s,rig}=fixture(), gun={position:new Float32Array(3),quaternion:Float32Array.of(0,0,0,1)};
    s.state.aiming=true; s.zoom=1;
    const support=rig.grips.carbine.support!.L.p, [up,back]=foreHand('carbine'), v=new Float32Array(3);
    for (let i=0;i<hz;i++) a.update(1/hz,s,null,gun);
    s.yaw=Math.PI;
    a.mover!.line.target=[0,0,1];
    for (let i=0;i/hz<.08;i++) {
      a.update(1/hz,s,null,gun);
      rotate(v,0,a.mountQuaternion,0,support[0],support[1]+up,support[2]+back);
      const p=a.pose.p, c=Math.cos(a.yaw), n=Math.sin(a.yaw);
      const gap=Math.hypot(v[0]+a.mountPosition[0]-c*p[27]-n*p[29],
        v[1]+a.mountPosition[1]-p[28],v[2]+a.mountPosition[2]-c*p[29]+n*p[27]);
      assert.ok(gap<=.03,`${hz} Hz draw ${i} gap ${gap}`);
    }
  }
});

test('turning on a stair supports each shoe on its own tread', { skip }, () => {
  const { a,s }=fixture();
  const groundHeight=(_x:number,z:number)=>z < -.09 ? .18 : 0;
  const world={groundHeight,ray:()=>-1,terrainRay:()=>Infinity,distance:Infinity};
  s.state.aiming=true;
  for (let i=0;i<100;i++) {
    if (i===60) s.yaw=Math.PI;
    a.update(1/30,s,world as never,null);
    if (i<60) continue;
    const p=a.pose.p,c=Math.cos(a.yaw),sn=Math.sin(a.yaw);
    for (const j of [69,81]) {
      const h=groundHeight(0,c*p[j+2]-sn*p[j]);
      assert.ok(p[j+1]>=h-.04,`draw ${i}, toe ${j} below by ${h-p[j+1]}`);
    }
  }
});

test('a shove during reload moves the player without spinning or repeating the hit', { skip }, () => {
  const { a,s }=fixture(), mover=a.mover!, hit=mover.hit.bind(mover);
  let blows=0;
  mover.hit=(amount,from)=>{ blows++; hit(amount,from); };
  s.state.ammo=0;
  for (let t=0;t<90;t++) {
    if (t===60) strike(s.state,0,2.4,0,10);
    s.state=stepMovement(s.state,{seq:t,moveX:0,moveY:0,buttons:0,yaw:0,pitch:0,weaponSlot:0});
    s.state.reloading=t>=55;
    s.position=[...s.state.position];
    a.update(1/30,s,null,null);
    assert.ok(Math.abs(a.yaw)<.25,`involuntary turn ${a.yaw} at ${t}`);
  }
  assert.ok(s.position[2]>.1);
  assert.equal(blows,1);
});

test('the rifle returns to the trigger hand when the ladder releases it', { skip }, () => {
  const { a,s,rig }=fixture(), p=s.state, grip=rig.grips.carbine.main.R.p;
  const gun={position:new Float32Array(3),quaternion:Float32Array.of(0,0,0,1)}, v=new Float32Array(3);
  for (let i=0;i<105;i++) {
    const climbing=i>=10 && i<45;
    p.stance=climbing?'mantle':'stand';
    p.motion!.action=climbing?'ladder':'';
    p.motion!.ticks=climbing?45-i:0;
    p.aiming=i>=45;
    if (i===20) a.hit(0,10);
    a.update(1/30,s,null,gun);
    if (i<45) continue;
    assert.ok(a.armed);
    rotate(v,0,a.mountQuaternion,0,grip[0],grip[1],grip[2]);
    const q=a.pose.p,c=Math.cos(a.yaw),n=Math.sin(a.yaw);
    const gap=Math.hypot(v[0]+a.mountPosition[0]-c*q[48]-n*q[50],v[1]+a.mountPosition[1]-q[49],v[2]+a.mountPosition[2]-c*q[50]+n*q[48]);
    assert.ok(gap<.03,`draw ${i} grip gap ${gap}`);
  }
});

test('pressing into a wall stops the launch while a glancing run can continue', { skip }, () => {
  for (const side of [0,1]) {
    const {a,s}=fixture();
    const world={groundHeight:()=>0,blocked:(_x:number,_y:number,z:number,r:number)=>z-r<-.405,
      ray:()=>-1,terrainRay:()=>Infinity,distance:Infinity};
    for (let t=0;t<55;t++) {
      s.state=stepMovement(s.state,{seq:t,moveX:t>=30?side:0,moveY:t>=30?1:0,buttons:Button.sprint,yaw:0,pitch:0,weaponSlot:0},world);
      s.position=[...s.state.position];
      a.update(1/30,s,world as never,null);
      if (t>=32 && !side) {
        assert.notEqual(db.take[Math.floor(a.mover!.frame)].name,'Launch');
        assert.ok(a.pose.p[1]>.89);
      }
    }
    if (side) assert.ok(s.position[0]>1);
  }
});

test('a lengthened stride samples the tread under the actual heel', { skip }, () => {
  const {rig}=fixture(), pose=new Pose(), foot=new Contact(true);
  const world={groundHeight:(_x:number,z:number)=>z>-.31 && z<-.22 ? .18 : 0,
    ray:()=>-1,terrainRay:()=>Infinity,distance:Infinity};
  for (let i=0;i<3;i++) {
    db.sample(0,pose,new Float32Array(3));
    pose.root[2]-=.34;
    rig.solve(pose);
    foot.update(1/60,rig,pose,[0,0,0],1,0,world as never,true,false,1.47);
    foot.solve(rig,pose);
    assert.ok(pose.p[68]<-.31 && pose.p[71]<-.31);
    assert.ok(Math.abs(pose.p[70]-.012)<.01,`toe floated at ${pose.p[70]}`);
  }
});

test('the knees take a landing from the first touch, with both shoes where they came down', { skip }, () => {
  for (const hz of [30,60,144]) {
    const { a,s } = fixture(), world = { groundHeight:()=>0, ray:()=>-1, terrainRay:()=>Infinity, distance:Infinity };
    let tick=0, last=s.state, touch=-1, was=NaN, speed=0, jolt=0, low=9, lowest=0, slid=0;
    let shoes: number[] | null = null;
    for (let i=0;i<3*hz;i++) {
      const time=30*i/hz;
      while (tick<=Math.floor(time)) {
        last=s.state;
        s.state=stepMovement(last,{seq:tick,buttons:tick===30||tick===31?Button.jump:0,moveX:0,moveY:0,yaw:0,pitch:0,weaponSlot:0},world);
        if (last.stance==='air' && s.state.stance!=='air') touch=i;
        tick++;
      }
      s.position[1]=last.position[1]+(s.state.position[1]-last.position[1])*(time%1);
      a.update(1/hz,s,world as never,null);
      const p=a.pose.p, hip=s.position[1]+p[1], v=(hip-was)*hz;
      if (touch>=0) {
        const age=(i-touch)/hz;
        // Free fall changes the speed as well. Ten times that is a knee, not a post.
        if (i>touch && age<.5) jolt=Math.max(jolt,Math.abs(v-speed)*hz);
        if (hip<low) { low=hip; lowest=age; }
        if (age>.03 && age<.15) {
          const feet=[p[69],p[71],p[81],p[83]];
          shoes??=feet;
          for (let j=0;j<4;j++) slid=Math.max(slid,Math.abs(feet[j]-shoes[j]));
        }
      }
      speed=v; was=hip;
    }
    assert.ok(touch>0,'he came down again');
    assert.ok(jolt<110,`${hz} Hz hips stopped with ${jolt} m/s2`);
    assert.ok(low>.68 && low<.86,`${hz} Hz hips went down to ${low}`);
    assert.ok(lowest>.06 && lowest<.24,`${hz} Hz deepest after ${lowest} s`);
    assert.ok(slid<.03,`${hz} Hz shoe slid ${slid} m`);
  }
});

test('at a jog, crouched and backing off with the gun up, a planted shoe carries him instead of both gliding', { skip }, () => {
  for (const [name,buttons,moveY,most] of [['jog',0,1,.09],['crouch',Button.crouch,1,.09],['back',Button.aim,-1,.09]] as const) {
    const { a,s } = fixture(), world = { groundHeight:()=>0, ray:()=>-1, terrainRay:()=>Infinity, distance:Infinity };
    let last=s.state, glide=0, far=0;
    let was: number[][] | null = null;
    for (let i=0;i<480;i++) {
      if (i%2===0) { last=s.state; s.state=stepMovement(last,{seq:i/2,buttons,moveX:0,moveY,yaw:0,pitch:0,weaponSlot:0},world); }
      const z=s.position[2];
      s.position[2]=last.position[2]+(s.state.position[2]-last.position[2])*(i%2)/2;
      a.update(1/60,s,world as never,null);
      const p=a.pose.p, c=Math.cos(a.yaw), n=Math.sin(a.yaw);
      const toes=[69,81].map(j=>[c*p[j]+n*p[j+2],p[j+1],s.position[2]+c*p[j+2]-n*p[j]]);
      if (was && i>120) {
        const slip=toes.map((t,j)=>t[1]<.05 ? Math.hypot(t[0]-was![j][0],t[2]-was![j][2]) : 9);
        const least=Math.min(...slip);
        if (least<9 && least*60>.35) glide+=least;
        far+=Math.abs(s.position[2]-z);
      }
      was=toes;
    }
    assert.ok(glide/far<most,`${name}: glides ${(100*glide/far).toFixed(1)} cm in every metre`);
  }
});

test('crouched with the gun up he steps sideways and does not float along', { skip }, () => {
  const { a,s } = fixture(), world = { groundHeight:()=>0, ray:()=>-1, terrainRay:()=>Infinity, distance:Infinity };
  let last=s.state, without=0, longest=0;
  let was: number[][] | null = null;
  for (let i=0;i<480;i++) {
    if (i%2===0) { last=s.state; s.state=stepMovement(last,{seq:i/2,buttons:Button.aim|Button.crouch,moveX:1,moveY:0,yaw:0,pitch:0,weaponSlot:0},world); }
    for (const j of [0,2]) s.position[j]=last.position[j]+(s.state.position[j]-last.position[j])*(i%2)/2;
    a.update(1/60,s,world as never,null);
    const p=a.pose.p, c=Math.cos(a.yaw), n=Math.sin(a.yaw);
    const toes=[69,81].map(j=>[s.position[0]+c*p[j]+n*p[j+2],p[j+1],s.position[2]+c*p[j+2]-n*p[j]]);
    if (was && i>120) {
      const carried=toes.some((t,j)=>t[1]<.05 && Math.hypot(t[0]-was![j][0],t[2]-was![j][2])*60<.35);
      without=carried ? 0 : without+1/60;
      longest=Math.max(longest,without);
    }
    was=toes;
  }
  assert.ok(longest<.2,`no shoe under him for ${longest.toFixed(2)} s`);
});

test('a stop and a turn round never glide, whatever moment of the stride they come in', { skip }, () => {
  const world = { groundHeight:()=>0, ray:()=>-1, terrainRay:()=>Infinity, distance:Infinity };
  for (const buttons of [Button.sprint,0]) for (const then of [-1,0]) for (let from=60;from<80;from+=2) {
    const { a,s } = fixture();
    let last = s.state, was: number[][] | null = null, glide = 0;
    for (let i=0;i<2*(from+30);i++) {
      if (i%2===0) { last=s.state; s.state=stepMovement(last,{seq:i/2,buttons,moveX:0,moveY:i/2<from ? 1 : then,yaw:0,pitch:0,weaponSlot:0},world); }
      for (const j of [0,1,2]) s.position[j]=last.position[j]+(s.state.position[j]-last.position[j])*(i%2)/2;
      a.update(1/60,s,world as never,null);
      const q=a.pose.p, c=Math.cos(a.yaw), n=Math.sin(a.yaw);
      const toes=[69,81].map(j=>[s.position[0]+c*q[j]+n*q[j+2],q[j+1],s.position[2]+c*q[j+2]-n*q[j]]);
      if (was && i>2*from+2) {
        // How far the slower of the shoes near the ground moves over it.
        const slid = Math.min(...toes.map((t,k)=>t[1]<.05 ? Math.hypot(t[0]-was![k][0],t[2]-was![k][2]) : 9));
        if (slid<9 && slid*60>.35) glide+=slid;
      }
      was=toes;
    }
    assert.ok(glide<.3,`${buttons ? 'sprint' : 'jog'}, ${then ? 'round' : 'stop'} at ${from}: glided ${(100*glide).toFixed(0)} cm`);
  }
});

test('careless hands: short pushes, stops and turns back find a shoe under him, and it stands still', { skip }, () => {
  const world = { groundHeight: () => 0, ray: () => -1, terrainRay: () => Infinity, distance: Infinity };
  let way = 0, glide = 0, longest = 0;
  for (let seed = 0; seed < 24; seed++) {
    const { a, s } = fixture();
    let R = seed*7919+17, last = s.state, was: number[][] | null = null, until = 0, moveX = 0, moveY = 0, buttons = 0, yaw = 0, turn = 0, aloft = 0;
    const rnd = () => (R = (R*48271)%2147483647)/2147483647; rnd(); rnd();
    for (let i = 0; i < 480; i++) {
      const tick = i>>1;
      if (i%2 === 0) {
        if (tick >= until) {
          until = tick+4+Math.floor(rnd()*16);
          const g = rnd()*6.283, k = rnd();
          if (k < .25) moveX = moveY = buttons = 0;
          else if (k < .55) { moveX = -moveX; moveY = -moveY; }
          else { moveX = Math.round(Math.sin(g)*1.3); moveY = Math.round(Math.cos(g)*1.3); buttons = rnd() < .4 ? Button.sprint : rnd() < .3 ? Button.aim : 0; }
          turn = rnd() < .4 ? (rnd()-.5)*.25 : 0;
        }
        yaw += turn; last = s.state;
        s.state = stepMovement(last, { seq: tick, buttons, moveX, moveY, yaw, pitch: 0, weaponSlot: 0 }, world);
      }
      for (const j of [0,1,2]) s.position[j] = last.position[j]+(s.state.position[j]-last.position[j])*(i%2)/2;
      s.yaw = s.state.yaw; s.zoom = s.state.aiming ? 1 : 0;
      a.update(1/60, s, world as never, null);
      const q = a.pose.p, c = Math.cos(a.yaw), n = Math.sin(a.yaw), pace = Math.hypot(s.state.velocity[0], s.state.velocity[2]);
      // Heel and ball of both shoes.
      const at = [66,69,78,81].map(j => [s.position[0]+c*q[j]+n*q[j+2], q[j+1], s.position[2]+c*q[j+2]-n*q[j]]);
      if (was && i > 20) {
        way += pace/60;
        const held = [0,2].filter(k => at[k][1] < .09 || at[k+1][1] < .03);
        const slid = held.length ? Math.min(...held.flatMap(k => [k,k+1].map(m => Math.hypot(at[m][0]-was![m][0], at[m][2]-was![m][2])))) : 0;
        if (slid*60 > .25) glide += slid;
        aloft = held.length || pace > 2 ? 0 : aloft+1/60; longest = Math.max(longest, aloft);
      }
      was = at;
    }
  }
  assert.ok(way > 200);
  assert.ok(glide/way < .044, `${(100*glide/way).toFixed(1)} cm of glide in every metre`);
  assert.ok(longest < .45, `no shoe on the ground for ${longest.toFixed(2)} s, at walking pace or standing`);
});

test('stepping slantwise behind the sights, or walking bent, one shoe always stands', { skip }, () => {
  const world = { groundHeight:()=>0, ray:()=>-1, terrainRay:()=>Infinity, distance:Infinity };
  for (const buttons of [Button.aim,Button.aim|Button.crouch,Button.crouch]) for (const x of [-1,1]) for (const y of [-1,1]) {
    const { a,s } = fixture();
    let last = s.state, was: number[][] | null = null, stood = 0, draws = 0, near = 9;
    for (let i=0;i<360;i++) {
      if (i%2===0) { last=s.state; s.state=stepMovement(last,{seq:i/2,buttons,moveX:x,moveY:y,yaw:0,pitch:0,weaponSlot:0},world); }
      for (const j of [0,1,2]) s.position[j]=last.position[j]+(s.state.position[j]-last.position[j])*(i%2)/2;
      s.zoom=buttons&Button.aim ? 1 : 0; a.update(1/60,s,world as never,null);
      const q=a.pose.p, c=Math.cos(a.yaw), n=Math.sin(a.yaw);
      const toes=[69,81].map(j=>[s.position[0]+c*q[j]+n*q[j+2],q[j+1],s.position[2]+c*q[j+2]-n*q[j]]);
      if (was && i>90) {
        draws++;
        if (toes.some((t,k)=>t[1]<.05 && Math.hypot(t[0]-was![k][0],t[2]-was![k][2])*60<.35)) stood++;
        near=Math.min(near,q[81]-q[69]);
      }
      was=toes;
    }
    assert.ok(stood/draws>.97,`${buttons&Button.crouch ? 'crouched' : 'upright'} ${x} ${y}: a shoe carries him in only ${(100*stood/draws).toFixed(0)} %`);
    assert.ok(near>-.02,`${buttons&Button.crouch ? 'crouched' : 'upright'} ${x} ${y}: his feet cross by ${(-100*near).toFixed(0)} cm`);
  }
});

test('on the drawn stairs of the city each shoe stands on its tread and never slides', { skip }, async () => {
  const { World } = await import('../../../sim/world.ts'), { loadCityTile } = await import('../../../shared/city-load.ts'), { tread } = await import('./treads.ts');
  const city = new URL('../../../../assets/built/city/buildings/',import.meta.url);
  const index = JSON.parse(readFileSync(new URL('index.json',city),'utf8'));
  for (const [slug,panel] of [['arba-one',1684],['alkek',403],['stadium',70]] as const) {
    const source = Object.keys(index.heroes).find(k=>index.heroes[k]===slug), id = index.buildings.findIndex((b:{source:string})=>b.source===source);
    const file = readFileSync(new URL(`tiles/${index.buildings[id].tile}.bin`,city));
    const house = loadCityTile(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength)).buildings.find(b=>b.id===id)!;
    const world = new World([house]), p = house.panels[panel], u = Math.sin(p.yaw), w = Math.cos(p.yaw), run = p.half[2]*Math.cos(p.pitch);
    for (const up of [1,-1]) for (const [buttons,y] of [[0,1],[Button.sprint,1],[Button.aim,1],[Button.aim,-1]]) {
      const way = (p.pitch>0 ? -1 : 1)*up, { a,s } = fixture(), name = `${slug} ${up>0?'up':'down'} ${buttons} ${y}`;
      const face = Math.atan2(-way*u,-way*w)+(y<0 ? Math.PI : 0), x0 = p.center[0]-way*u*(run-.5), z0 = p.center[2]-way*w*(run-.5);
      s.state.position = [x0,world.groundHeight(x0,z0,p.center[1]+9),z0]; s.position = [...s.state.position]; s.yaw = s.state.yaw = face;
      let last = s.state, draws = 0, stood = 0, deep = 0, was: number[][] | null = null;
      for (let i=0;i<420;i++) {
        if (i%2===0) { last=s.state; s.state=stepMovement(last,{seq:i/2,buttons,moveX:0,moveY:i<24?0:y,yaw:face,pitch:0,weaponSlot:0},world); }
        for (const j of [0,1,2]) s.position[j]=last.position[j]+(s.state.position[j]-last.position[j])*(i%2)/2;
        s.yaw = s.state.yaw;
        a.update(1/60,s,world,null);
        if (((s.position[0]-p.center[0])*u+(s.position[2]-p.center[2])*w)*way > run-.6) break;
        const q=a.pose.p, c=Math.cos(a.yaw), n=Math.sin(a.yaw);
        const toes=[69,81].map(j=>[s.position[0]+c*q[j]+n*q[j+2],s.position[1]+q[j+1],s.position[2]+c*q[j+2]-n*q[j]]);
        const over=toes.map(t=>t[1]-tread(world,t[0],t[2],t[1]+.4));
        // From the 44th picture on, not the 50th: since 1 January 2027 he is at full speed 0.3 s after the key, and over the flight so much sooner.
        if (was && i>44) {
          draws++; deep=Math.max(deep,...over.map(h=>.012-h));
          if (toes.some((t,k)=>over[k]<.035 && Math.hypot(t[0]-was![k][0],t[2]-was![k][2])*60<.35)) stood++;
        }
        was=toes;
      }
      assert.ok(draws>20,`${name}: ${draws} pictures on the flight`);
      assert.ok(deep<.03,`${name}: a shoe ${(100*deep).toFixed(1)} cm inside a tread`);
      assert.ok(stood/draws>.93,`${name}: a shoe carries him in only ${(100*stood/draws).toFixed(0)} %`);
    }
  }
});

test('on a flight of stairs his hips keep to the treads and no toe goes through one', { skip }, () => {
  for (const rise of [.17,-.17]) {
    const tread=(z:number)=>Math.floor(-z/.3)*rise;
    const { a,s } = fixture(), world = { ray:()=>-1, terrainRay:()=>Infinity, distance:Infinity,
      groundHeight:(_x:number,z:number,top=99)=>{ let h=tread(z); while (h>top) h-=.17; return h; } };
    let last=s.state, high=0, low=9, deep=0;
    for (let i=0;i<480;i++) {
      if (i%2===0) { last=s.state; s.state=stepMovement(last,{seq:i/2,buttons:0,moveX:0,moveY:1,yaw:0,pitch:0,weaponSlot:0},world); }
      for (const j of [0,1,2]) s.position[j]=last.position[j]+(s.state.position[j]-last.position[j])*(i%2)/2;
      a.update(1/60,s,world as never,null);
      if (i<120) continue;
      const p=a.pose.p, c=Math.cos(a.yaw), n=Math.sin(a.yaw);
      high=Math.max(high,p[1]); low=Math.min(low,p[1]);
      for (const j of [69,81]) deep=Math.max(deep,tread(s.position[2]+c*p[j+2]-n*p[j])-s.position[1]-p[j+1]);
    }
    const way=rise>0 ? 'up' : 'down';
    assert.ok(Math.abs(s.position[1])>3,`${way}: he took the stairs`);
    assert.ok(high<1.03 && low>.66,`${way}: hips between ${low.toFixed(2)} and ${high.toFixed(2)} above him`);
    assert.ok(deep<.04,`${way}: a toe ${(100*deep).toFixed(1)} cm inside a tread`);
  }
});

test('running one way and at once the other, he turns on a planted shoe and steps, he does not skate', { skip }, () => {
  for (const buttons of [0,Button.sprint]) {
    let glide=0;
    for (const from of [60,63,66,69,72,75]) {
      const { a,s } = fixture(), world = { groundHeight:()=>0, ray:()=>-1, terrainRay:()=>Infinity, distance:Infinity };
      let last=s.state;
      let was: number[][] | null = null;
      for (let i=0;i<2*(from+30);i++) {
        if (i%2===0) { last=s.state; s.state=stepMovement(last,{seq:i/2,buttons,moveX:0,moveY:i/2<from ? 1 : -1,yaw:0,pitch:0,weaponSlot:0},world); }
        for (const j of [0,2]) s.position[j]=last.position[j]+(s.state.position[j]-last.position[j])*(i%2)/2;
        a.update(1/60,s,world as never,null);
        const p=a.pose.p, c=Math.cos(a.yaw), n=Math.sin(a.yaw);
        const toes=[69,81].map(j=>[s.position[0]+c*p[j]+n*p[j+2],p[j+1],s.position[2]+c*p[j+2]-n*p[j]]);
        if (was && i>2*from+2) {
          const slip=toes.map((t,j)=>t[1]<.05 ? Math.hypot(t[0]-was![j][0],t[2]-was![j][2]) : 9);
          const least=Math.min(...slip);
          if (least<9 && least*60>.35) glide+=least;
        }
        was=toes;
      }
    }
    assert.ok(glide/6<1,`${buttons ? 'sprint' : 'jog'}: glides ${(100*glide/6).toFixed(0)} cm in a reversal`);
  }
});

test('strolling, his hips do not drop onto each step', { skip }, () => {
  const { a,s } = fixture(), world = { groundHeight:()=>0, ray:()=>-1, terrainRay:()=>Infinity, distance:Infinity };
  s.state.stroll = s.state.unarmed = s.lowered = true;
  let last=s.state, was=NaN, speed=NaN, jolt=0;
  for (let i=0;i<480;i++) {
    if (i%2===0) { last=s.state; s.state=stepMovement(last,{seq:i/2,buttons:0,moveX:0,moveY:1,yaw:0,pitch:0,weaponSlot:0},world); }
    s.position[2]=last.position[2]+(s.state.position[2]-last.position[2])*(i%2)/2;
    a.update(1/60,s,world as never,null);
    const v=(a.pose.p[1]-was)*60;
    if (i>120) jolt=Math.max(jolt,Math.abs(v-speed));
    was=a.pose.p[1]; speed=v;
  }
  assert.ok(s.position[2]<-8,'he walked');
  assert.ok(jolt<.4,`his hips change by ${jolt.toFixed(2)} m/s in one picture`);
});

test('a leap out of a run keeps the arms and the legs of the run and never hangs in one pose', { skip }, () => {
  const { a,s } = fixture(), world = { groundHeight:()=>0, ray:()=>-1, terrainRay:()=>Infinity, distance:Infinity };
  s.state.unarmed = s.lowered = true;
  let last=s.state, wide=0, legs=0, stride=0, still=0, longest=0, air=0;
  let was: number[] | null = null;
  for (let i=0;i<200;i++) {
    if (i%2===0) { last=s.state; s.state=stepMovement(last,{seq:i/2,buttons:i===120 ? Button.jump : 0,moveX:0,moveY:1,yaw:0,pitch:0,weaponSlot:0},world); }
    for (const j of [0,1,2]) s.position[j]=last.position[j]+(s.state.position[j]-last.position[j])*(i%2)/2;
    a.update(1/60,s,world as never,null);
    if (s.state.stance!=='air') { was=null; continue; }
    air++;
    const p=[...a.pose.p.subarray(0,84)];
    wide=Math.max(wide,p[48]-p[27]); legs=Math.max(legs,p[81]-p[69]); stride=Math.max(stride,Math.abs(p[83]-p[71]));
    const moved=was ? Math.max(...[27,48,69,81].map(j=>Math.hypot(p[j]-was![j],p[j+1]-was![j+1],p[j+2]-was![j+2]))) : 1;
    still=moved<.002 ? still+1/60 : 0; longest=Math.max(longest,still); was=p;
  }
  assert.ok(air>25,'he jumped');
  assert.ok(wide<.7,`hands ${wide.toFixed(2)} m apart in the air`);
  assert.ok(legs<.34,`shoes ${legs.toFixed(2)} m apart sideways, a squat and not a stride`);
  assert.ok(stride>.5,`shoes only ${stride.toFixed(2)} m apart along his way`);
  assert.ok(longest<.1,`${longest.toFixed(2)} s in one pose`);
});

test('jogging, his arms swing against his legs instead of being held before the belly', { skip }, () => {
  const { a,s } = fixture(), world = { groundHeight:()=>0, ray:()=>-1, terrainRay:()=>Infinity, distance:Infinity };
  s.state.unarmed = s.lowered = true;
  let last=s.state, together=0;
  const reach=[9,-9,9,-9];
  for (let i=0;i<300;i++) {
    if (i%2===0) { last=s.state; s.state=stepMovement(last,{seq:i/2,buttons:0,moveX:0,moveY:1,yaw:0,pitch:0,weaponSlot:0},world); }
    s.position[2]=last.position[2]+(s.state.position[2]-last.position[2])*(i%2)/2;
    a.update(1/60,s,world as never,null);
    if (i<120) continue;
    const p=a.pose.p, hands=[p[29],p[50]];
    hands.forEach((z,j)=>{ reach[2*j]=Math.min(reach[2*j],z); reach[2*j+1]=Math.max(reach[2*j+1],z); });
    together+=(p[29]-p[50])*(p[71]-p[83]);
  }
  assert.ok(reach[1]-reach[0]>.24 && reach[3]-reach[2]>.24,`hands swing ${(reach[1]-reach[0]).toFixed(2)} and ${(reach[3]-reach[2]).toFixed(2)} m`);
  assert.ok(together<0,'left hand goes with the right shoe');
});

test('running into a wall his body gives a little instead of stopping dead in one picture', { skip }, () => {
  for (const buttons of [0,Button.sprint]) {
    const { a,s } = fixture(), world = { groundHeight:()=>0, ray:()=>-1, terrainRay:()=>Infinity, distance:Infinity,
      blocked:(_x:number,_y:number,z:number,r:number)=>z-r<-6 };
    let last=s.state, was=NaN, speed=NaN, jolt=0, over=0;
    for (let i=0;i<360;i++) {
      if (i%2===0) { last=s.state; s.state=stepMovement(last,{seq:i/2,buttons,moveX:0,moveY:1,yaw:0,pitch:0,weaponSlot:0},world); }
      s.position[2]=last.position[2]+(s.state.position[2]-last.position[2])*(i%2)/2;
      a.update(1/60,s,world as never,null);
      const p=a.pose.p, z=s.position[2]+Math.cos(a.yaw)*p[2]-Math.sin(a.yaw)*p[0], v=(z-was)*60;
      if (i>60) jolt=Math.max(jolt,Math.abs(v-speed));
      over=Math.max(over,s.position[2]-z); was=z; speed=v;
    }
    assert.ok(s.position[2]<-5.4,'he reached the wall');
    assert.ok(jolt<2.2,`his hips change by ${jolt.toFixed(1)} m/s in one picture`);
    assert.ok(over<.22,`his hips go ${over.toFixed(2)} m past his feet`);
  }
});

test('crossing a tilted floor keeps the head and hips in the previous world pose', { skip }, () => {
  for (const pitch of [-.16,.16]) {
    const { a,s,rig } = fixture();
    for (let i=0;i<30;i++) a.update(1/60,s,null,null);
    const incoming = new Pose();
    incoming.copy(a.pose);
    const tilt = Float32Array.of(Math.sin(pitch/2),0,0,Math.cos(pitch/2));
    for (const on of [true,false]) {
      const before = a.pose.p.slice();
      if (on) a.crosses(Float32Array.of(-tilt[0],0,0,tilt[3]));
      else { a.laid = tilt; a.crosses(); }
      a.deck.on = on;
      a.mover!.update(1/60,s,null,null,a,()=>{
        a.pose.copy(incoming);
        rig.solve(a.pose);
      },on,false);
      for (const j of [0,5]) {
        const xyz = (p: Float32Array) => {
          const xyz = p.slice(j*3,j*3+3);
          rotate(xyz,0,tilt,0,xyz[0],xyz[1],xyz[2]);
          return xyz;
        };
        const prev = on ? before.subarray(j*3,j*3+3) : xyz(before);
        const now = on ? xyz(a.pose.p) : a.pose.p.subarray(j*3,j*3+3);
        const gap = Math.hypot(...now.map((v,i)=>v-prev[i]));
        assert.ok(gap<.04,`${on?'enter':'exit'} joint ${j} jumps ${gap}m`);
      }
      if (on) for (let i=0;i<30;i++) a.mover!.update(1/60,s,null,null,a,()=>{
        a.pose.copy(incoming);
        rig.solve(a.pose);
      },true,false);
    }
  }
});

test('sidestepping onto a descending flight brings the trailing shoe down past the lip', { skip }, () => {
  const groundHeight = (_x:number,z:number)=>Math.min(0,Math.floor(z/.3)*.17);
  const world = { groundHeight, ray:()=>-1, terrainRay:()=>Infinity, distance:Infinity };
  for (const side of [-1,1]) for (const start of [1.5,1.8,2.1]) {
    const { a,s }=fixture();
    s.state.position=[0,0,start]; s.state.stroll=true;
    let last=s.state, turn=0, high=0, wide=0, deep=0;
    for (let i=0;i<150;i++) {
      if (i%2===0) {
        last=s.state;
        if (!turn && last.position[2]<.45) turn=i;
        s.state=stepMovement(last,{seq:i/2,buttons:Button.sprint,moveX:turn ? side*(i-turn<26 ? 1 : -1) : 0,moveY:1,yaw:0,pitch:0,weaponSlot:0},world);
      }
      for (let j=0;j<3;j++) s.position[j]=last.position[j]+(s.state.position[j]-last.position[j])*(i%2)/2;
      a.update(1/60,s,world as never,null);
      if (!turn) continue;
      const p=a.pose.p;
      for (const b of [69,81]) {
        const z=s.position[2]+Math.cos(a.yaw)*p[b+2]-Math.sin(a.yaw)*p[b];
        deep=Math.max(deep,groundHeight(0,z)-s.position[1]-p[b+1]);
        high=Math.max(high,p[b+1]);
        wide=Math.max(wide,Math.abs(p[b]));
      }
      if (i-turn>=56) break;
    }
    assert.ok(turn>0 && s.position[2]<0,'reached the flight');
    assert.ok(deep<.03,`shoe ${deep} m through a tread`);
    assert.ok(high<.43 && wide<.46,`shoe ${high} m up, ${wide} m out`);
  }
});

test('braking off a kerb finishes the step even if both shoes arrived in the air', () => {
  const world = { groundHeight:(_x:number,z:number)=>z>0 ? .15 : 0 };
  const stairs = new Stairs(), at:[number,number,number]=[0,0,-.12];
  const [left,right]=stairs.shoes;
  left.at.set([-.14,.31,.24]);
  right.at.set([.14,.21,-.46]);
  stairs.begin(at,0,false,false,0,-3.9);
  let height=right.at[1];
  for(let i=0;i<7;i++) {
    const speed=3.9-.14*i;
    at[2]-=speed/60;
    stairs.step(1/60,world as never,at,new Float32Array(84),new Float32Array(3),0,0,-speed,.3,0,.16);
    assert.ok(height-right.at[1]<.08 && right.at[1]>=.011,'a smooth descent to the road');
    height=right.at[1];
  }
  assert.ok(height<.03,`support still ${height} m above the road`);
});

test('a sprint pushes off the rear toe and swings through without a second scuff', { skip }, () => {
  const world = { groundHeight:()=>0, ray:()=>-1, terrainRay:()=>Infinity, distance:Infinity };
  for (const hz of [30,60,144]) {
    const { a,s }=fixture();
    let last=s.state, tick=0, glide=0, distance=0, gap=0, longest=0, count=0;
    let was:number[][] | null=null;
    for(let i=0;i<hz*6;i++) {
      const t=30*i/hz;
      while(tick<=Math.floor(t)) {
        last=s.state;
        s.state=stepMovement(last,{seq:tick++,buttons:Button.sprint,moveX:0,moveY:1,yaw:0,pitch:0,weaponSlot:0},world);
      }
      for(let j=0;j<3;j++) s.position[j]=last.position[j]+(s.state.position[j]-last.position[j])*(t%1);
      a.update(1/hz,s,world as never,null);
      if(i<2*hz)continue;
      const p=a.pose.p;
      const toes=[69,81].map(j=>[p[j],p[j+1],s.position[2]+p[j+2]]);
      if(was) {
        const slip=toes.map((v,k)=>v[1]<.05 ? Math.hypot(v[0]-was![k][0],v[2]-was![k][2]) : Infinity);
        const least=Math.min(...slip);
        if (Number.isFinite(least) && least*hz>.35) glide+=least;
        if (least*hz<.35) {gap=0;count++;} else longest=Math.max(longest,++gap/hz);
        distance+=-s.state.velocity[2]/hz;
      }
      was=toes;
    }
    assert.ok(distance>19 && glide/distance<.05,`${hz} Hz near-ground travel ${glide} m in ${distance} m`);
    assert.ok(count>hz*2 && longest<=.2,`${hz} Hz support in ${count} frames, longest gap ${longest} s`);
  }
});

// Blind players: "one knee raised when he stops on a stair". Both shoes had stayed on the tread they came to, one up and one down, or both a tread above him, and he squatted there.
test('whoever stops on a stair stands on one tread with both shoes and straight knees, up and down', { skip }, () => {
  const rise=.17, tread=.29, steps=12;
  for (const way of [1,-1]) for (let k=0;k<12;k++) {
    // Twelve places to let go of the key, over one tread and a half.
    const stop=1.2+k*.036, high=(z:number) => { const i=Math.max(0,Math.min(steps,Math.floor((-z-.4)/tread)+1)); return rise*(way>0 ? i : steps-i); };
    const world={ groundHeight:(_x:number,z:number,max=Infinity)=>Math.min(high(z),max), ray:()=>-1, terrainRay:()=>Infinity, distance:Infinity };
    const { a,s }=fixture();
    s.state.position=[0,high(0),0]; s.position=[0,high(0),0];
    let last=s.state;
    for (let i=0;i<360;i++) {
      if (i%2===0) { last=s.state; s.state=stepMovement(last,{seq:i/2,buttons:0,moveX:0,moveY:-last.position[2]<stop ? 1 : 0,yaw:0,pitch:0,weaponSlot:0},world); }
      for (let j=0;j<3;j++) s.position[j]=last.position[j]+(s.state.position[j]-last.position[j])*(i%2)/2;
      a.update(1/60,s,world as never,null);
    }
    const p=a.pose.p, name=`${way>0 ? 'up' : 'down'}, ${(-s.position[2]).toFixed(2)} m`;
    assert.ok(-s.position[2]>1.1,`${name}: he is on the flight`);
    assert.ok(Math.abs(p[67]-p[79])<.05,`${name}: one ankle is ${(100*Math.abs(p[67]-p[79])).toFixed(0)} cm above the other`);
    assert.ok(p[67]<.14 && p[79]<.14,`${name}: ankles ${(100*p[67]).toFixed(0)} and ${(100*p[79]).toFixed(0)} cm over his place`);
  }
});

// The chosen steps that start him kept his legs for the whole sprint: short, stiff steps with the shoes under and behind the hips, never the recorded stride.
test('a sprint is a sprint: within a second the shoe lands before the hips, and the heel folds up behind', { skip }, () => {
  const world = { groundHeight:()=>0, ray:()=>-1, terrainRay:()=>Infinity, distance:Infinity };
  for (const hz of [30,60,144]) {
    const { a,s }=fixture();
    let last=s.state, tick=0;
    const was=[1,1], heel=[0,0], lands:number[][]=[[],[]];
    for (let i=0;i<hz*4;i++) {
      const t=30*i/hz;
      while (tick<=Math.floor(t)) {
        last=s.state;
        s.state=stepMovement(last,{seq:tick++,buttons:Button.sprint,moveX:0,moveY:1,yaw:0,pitch:0,weaponSlot:0},world);
      }
      for (let j=0;j<3;j++) s.position[j]=last.position[j]+(s.state.position[j]-last.position[j])*(t%1);
      a.update(1/hz,s,world as never,null);
      const p=a.pose.p;
      for (const [k,foot] of [66,78].entries()) {
        const toe=p[foot+4], down=toe<.05 ? 1 : 0;
        if (i>=hz) {
          heel[k]=Math.max(heel[k],p[foot+1]);
          if (down && !was[k]) lands[k].push(p[2]-p[foot+2]);
        }
        was[k]=down;
      }
    }
    for (const k of [0,1]) {
      const name=`${hz} Hz, ${k ? 'right' : 'left'}`;
      assert.ok(lands[k].length>=4,`${name}: ${lands[k].length} steps in three seconds`);
      assert.ok(Math.min(...lands[k])>.15,`${name}: ankle ahead of the hips at the landing: ${lands[k].map(v=>(100*v).toFixed(0))} cm`);
      assert.ok(heel[k]>.66,`${name}: heel only ${(100*heel[k]).toFixed(0)} cm up`);
    }
  }
});

test('crouching against a low edge keeps the hip below it until the knees extend', { skip }, () => {
  const { a,s }=fixture();
  const world = {
    distance: 0, groundHeight:()=>0, terrainRay:()=>Infinity,
    ray(_x:number,y:number,_z:number,_u:number,v:number,_w:number,max:number) {
      this.distance = v>.9 ? .9-y : .04;
      return this.distance < max ? 0 : -1;
    }
  };
  let before=0, peak=0, jerk=0;
  for (let i=0;i<170;i++) {
    s.state.stance=i<115?'crouch':'stand';
    a.update(1/60,s,i<115 ? world as never : null,null);
    const hip=a.pose.p[1];
    if (i>35 && i<115) peak=Math.max(peak,hip);
    if (i>35) jerk=Math.max(jerk,Math.abs(hip-before));
    before=hip;
  }
  assert.ok(peak<.57 && jerk<.07,`crouched pelvis up to ${peak} m, jumped ${jerk} m`);
});

test('a blast that downs him goes straight from the kneeling fall to the crawl', { skip }, () => {
  for (const hz of [20, 30, 60]) {
    const { a, s } = fixture();
    const dt = 1/hz;
    for (let i = 0; i < hz; i++) a.update(dt, s, null, null);
    s.state.stance = 'downed';
    s.state.health = 0;
    for (let i = 0; i < 2*hz; i++) {
      const t = i*dt;
      s.state.floored = Math.max(0, 46-Math.floor(t*30));
      a.update(dt, s, null, null);
      if (t < 1.12) continue;
      const p = a.pose.p;
      assert.ok(p[1] < .28 && p[16] < .55, `${hz}Hz ${t}s second fall from ${p[1]}m, head ${p[16]}m`);
      assert.ok(Math.min(p[67],p[70],p[79],p[82]) > -.04, `${hz}Hz ${t}s through the floor`);
    }
  }
});

test('starting across his feet or back towards a friend takes a step without dragging the other shoe', { skip }, () => {
  const world = { groundHeight:()=>0, ray:()=>-1, terrainRay:()=>Infinity, distance:Infinity };
  for (const angle of [-2.3,-1.5,1.5,2.3,Math.PI]) for (const buttons of [0,Button.sprint]) {
    const { a,s } = fixture();
    let last=s.state, was: number[][] | null = null, glide=0, longest=0;
    for (let i=0; i<102; i++) {
      if (i%2 === 0) {
        last = s.state;
        s.state = stepMovement(last,{seq:i/2,buttons,moveX:i<60 ? 0 : -Math.sin(angle),moveY:i<60 ? 0 : Math.cos(angle),yaw:0,pitch:0,weaponSlot:0},world);
      }
      for (const j of [0,1,2]) s.position[j] = last.position[j]+(s.state.position[j]-last.position[j])*(i%2)/2;
      a.update(1/60,s,world as never,null);
      const q=a.pose.p, c=Math.cos(a.yaw), n=Math.sin(a.yaw);
      const toes=[69,81].map(j=>[s.position[0]+c*q[j]+n*q[j+2],q[j+1],s.position[2]+c*q[j+2]-n*q[j]]);
      if (was && i>=60) {
        const slip = Math.min(...toes.map((t,k)=>t[1]<.05 ? Math.hypot(t[0]-was![k][0],t[2]-was![k][2]) : 9));
        if (slip<9 && slip*60>.35) glide+=slip;
        longest = slip===9 ? longest+1 : 0;
        assert.ok(longest<6, `${angle}: unsupported for ${longest} frames`);
      }
      was=toes;
    }
    assert.ok(glide<.2, `${angle}, ${buttons}: glided ${glide} m setting off`);
  }
});

test('from a standstill he loads the supporting foot before the first stride and steps off it', { skip }, () => {
  const world = { groundHeight:()=>0, ray:()=>-1, terrainRay:()=>Infinity, distance:Infinity };
  for (const hz of [30,60,144]) for (const buttons of [0,Button.sprint]) {
    const { a,s }=fixture();
    let tick=0, last=s.state, glide=0, shift=0, feet:number[][] | undefined;
    for (let i=0;i<hz*1.7;i++) {
      const t=30*i/hz;
      while (tick<=Math.floor(t)) {
        last=s.state;
        s.state=stepMovement(last,{seq:tick++,buttons,moveX:0,moveY:i<hz ? 0 : 1,yaw:0,pitch:0,weaponSlot:0},world);
      }
      if(i===hz) assert.ok(s.state.velocity[2]<0,'respond on the first input');
      s.position[2]=last.position[2]+(s.state.position[2]-last.position[2])*(t%1);
      a.update(1/hz,s,world as never,null);
      const p=a.pose.p, c=Math.cos(a.yaw), n=Math.sin(a.yaw);
      const toes=[69,81].map(j=>[c*p[j]+n*p[j+2],p[j+1],s.position[2]+c*p[j+2]-n*p[j]]);
      if (feet && i>=hz) {
        const slip=Math.min(...toes.map((v,k)=>v[1]<.05 ? Math.hypot(v[0]-feet![k][0],v[2]-feet![k][2]) : Infinity));
        if (Number.isFinite(slip) && slip*hz>.35) glide+=slip;
        if (i<hz*1.17 && Math.abs(p[70]-p[82])>.02) shift=Math.max(shift,p[0]*Math.sign(p[70]-p[82]));
      }
      feet=toes;
    }
    assert.ok(shift>.022,`${hz} Hz: only ${shift} m towards the planted shoe`);
    assert.ok(glide<.12,`${hz} Hz: dragged ${glide} m in the opening steps`);
  }
});

test('after a charge the supporting hand comes off the floor smoothly as he takes his weapon again', { skip }, () => {
  for (const vz of [-3,3]) {
    const { a,s }=fixture();
    for(let i=0;i<30;i++) a.update(1/60,s,null,null);
    let last:number[] | null=null, peak=0;
    for(let i=0;i<100;i++) {
      const left=Math.min(24,46-Math.floor(i/2));
      s.state.floored=left>0 ? left : undefined;
      s.state.stance=left>0 && i>1 ? 'dive' : 'stand';
      s.state.velocity=[0,0,i<42 ? vz : 0];
      a.update(1/60,s,null,null);
      const hand=Array.from(a.pose.p.subarray(27,30));
      if (last && left<=12 && left>=6) peak=Math.max(peak,Math.hypot(...hand.map((x,k)=>x-last![k])));
      last=hand;
    }
    assert.ok(peak<.13,`wrist travelled ${peak} m in one frame`);
    assert.ok(a.pose.p[1]>.7,'up again');
  }
});

test('a shoe handed over in the middle of a step comes down instead of standing in the air', { skip }, () => {
  const { a,s }=fixture(), world = { groundHeight: () => 0, ray: () => -1, terrainRay: () => Infinity, distance: Infinity };
  for(let i=0;i<60;i++) a.update(1/60,s,world as never,null);
  const p=a.pose.p, c=Math.cos(a.yaw), n=Math.sin(a.yaw);
  (a.mover as any).left.take(c*p[69]+n*p[71],.064,c*p[71]-n*p[69],s.position,true);
  for(let i=0;i<12;i++) a.update(1/60,s,world as never,null);
  assert.ok(p[70]<.02,`his toe stands ${p[70]} m above the floor`);
});

test('he looks round quickly while he shuffles: his shoes step, they do not skate', { skip }, () => {
  const world = { groundHeight: () => 0, ray: () => -1, terrainRay: () => Infinity, distance: Infinity };
  for (const [amp,f,hold,buttons] of [[1.2,.1,5,Button.sprint],[2.6,.22,8,Button.sprint],[2.6,.1,8,0]]) {
   let slid=0, way=0;
   for (let round=0;round<3;round++) {
    const { a,s }=fixture();
    let tick=0, last=s.state, feet:number[][] | undefined;
    for (let i=0;i<60*4;i++) {
      const t=i/2;
      while (tick<=Math.floor(t)) {
        last=s.state;
        const push=Math.floor((tick+round*3)/hold);
        s.state=stepMovement(last,{seq:tick++,buttons,moveX:[1,0,-1,0][push%4],moveY:[0,1,0,-1][push%4],yaw:amp*Math.sin(tick*f+round),pitch:0,weaponSlot:0},world as never);
      }
      for (const k of [0,2]) s.position[k]=last.position[k]+(s.state.position[k]-last.position[k])*(t%1);
      s.yaw=s.state.yaw;
      a.update(1/60,s,world as never,null);
      const p=a.pose.p, c=Math.cos(a.yaw), n=Math.sin(a.yaw);
      const now=[66,69,78,81].map(j=>[s.position[0]+c*p[j]+n*p[j+2],p[j+1]-(j===66||j===78 ? .075 : .012),s.position[2]+c*p[j+2]-n*p[j]]);
      if (feet && i>30) {
        const slip=Math.min(...now.map((v,k)=>v[1]<.015 ? Math.hypot(v[0]-feet![k][0],v[2]-feet![k][2]) : Infinity));
        if (Number.isFinite(slip) && slip*60>.35) slid+=slip;
        way+=Math.hypot(s.state.velocity[0],s.state.velocity[2])/60;
      }
      feet=now;
    }
   }
   assert.ok(slid/way<.05,`shoes slid ${(slid*100).toFixed(0)} cm over ${way.toFixed(1)} m`);
  }
});

test('at a calm walk too his hips carry their weight round a turn and his shoes step', { skip }, () => {
  const world = { groundHeight: () => 0, ray: () => -1, terrainRay: () => Infinity, distance: Infinity };
  for (const [amp,f,hold,buttons] of [[1.2,.1,8,0],[2.6,.1,12,0],[2,.15,12,0]]) {
   let slid=0, way=0, jolt=0;
   for (let round=0;round<3;round++) {
    const { a,s }=fixture(); s.state.stroll=true;
    let tick=0, last=s.state, feet:number[][] | undefined, hips:number[] | undefined, rate:number[] | undefined;
    for (let i=0;i<60*4;i++) {
      const t=i/2;
      while (tick<=Math.floor(t)) {
        last=s.state;
        const push=Math.floor((tick+round*3)/hold);
        s.state=stepMovement(last,{seq:tick++,buttons,moveX:[1,0,-1,0][push%4],moveY:[0,1,0,-1][push%4],yaw:amp*Math.sin(tick*f+round),pitch:0,weaponSlot:0},world as never);
      }
      for (const k of [0,2]) s.position[k]=last.position[k]+(s.state.position[k]-last.position[k])*(t%1);
      s.yaw=s.state.yaw;
      a.update(1/60,s,world as never,null);
      const p=a.pose.p, c=Math.cos(a.yaw), n=Math.sin(a.yaw);
      const now=[66,69,78,81].map(j=>[s.position[0]+c*p[j]+n*p[j+2],p[j+1]-(j===66||j===78 ? .075 : .012),s.position[2]+c*p[j+2]-n*p[j]]);
      if (feet && i>30) {
        const slip=Math.min(...now.map((v,k)=>v[1]<.015 ? Math.hypot(v[0]-feet![k][0],v[2]-feet![k][2]) : Infinity));
        if (Number.isFinite(slip) && slip*60>.35) slid+=slip;
        way+=Math.hypot(s.state.velocity[0],s.state.velocity[2])/60;
      }
      const hip=[s.position[0]+c*p[0]+n*p[2],s.position[2]+c*p[2]-n*p[0]], went=hips && hip.map((v,k)=>v-hips![k]);
      if (went && rate && i>30) jolt=Math.max(jolt,Math.hypot(went[0]-rate[0],went[1]-rate[1]));
      hips=hip; rate=went;
      feet=now;
    }
   }
   assert.ok(jolt<.015,`his hips change their pace by ${jolt} m in a frame`);
   assert.ok(slid/way<.05,`shoes slid ${(slid*100).toFixed(0)} cm over ${way.toFixed(1)} m`);
  }
});

// Friends run shoulder to shoulder in every mission. The bodies hold each other back, but the speed each of them reports stays that
// of his keys: 3 m/s said, 2.3 made. The jog was played for the 3, and mission 12 counted 59 dragged shoes in half a minute.
test('held back by a friend at his shoulder, his legs run the way he really makes', { skip }, () => {
  const world = { groundHeight: () => 0, ray: () => -1, terrainRay: () => Infinity, distance: Infinity };
  for (const part of [1,.76,.6]) {
    const { a,s }=fixture(); let tick=0, last=s.state, feet:number[][] | undefined, slid=0, way=0; const down:number[][]=[[],[]], stood=[false,false];
    for (let i=0;i<60*6;i++) {
      const t=i/2;
      while (tick<=Math.floor(t)) {
        last=s.state;
        s.state=stepMovement(last,{seq:tick++,buttons:0,moveX:0,moveY:.95,yaw:0,pitch:0,weaponSlot:0},world as never);
        if (tick>30) for (const k of [0,2]) s.state.position[k]=last.position[k]+(s.state.position[k]-last.position[k])*part;
      }
      for (const k of [0,2]) s.position[k]=last.position[k]+(s.state.position[k]-last.position[k])*(t%1);
      s.yaw=s.state.yaw; const at=[...s.position];
      a.update(1/60,s,world as never,null);
      const p=a.pose.p, c=Math.cos(a.yaw), n=Math.sin(a.yaw);
      const now=[69,81].map(j=>[at[0]+c*p[j]+n*p[j+2],p[j+1]-.012,at[2]+c*p[j+2]-n*p[j]]);
      // Watched from the first picture: a shoe that already stood when the counting began was taken for one that had just come down.
      if (feet) now.forEach((v,k)=>{
        const slip=Math.hypot(v[0]-feet![k][0],v[2]-feet![k][2]), stands=v[1]<.03 && slip*60<.5;
        if (i>100) { if (v[1]<.015) slid+=slip; if (stands && !stood[k]) down[k].push(i/60); }
        stood[k]=stands;
      });
      if (i>100) way+=Math.hypot(s.state.velocity[0],s.state.velocity[2])*part/60;
      feet=now;
    }
    const least=Math.min(...down.flatMap(l=>l.slice(1).map((t,i)=>t-l[i])));
    assert.ok(slid/way<.02,`with ${part} of his speed his shoes slid ${(slid*100).toFixed(0)} cm over ${way.toFixed(1)} m`);
    assert.ok(least>.45,`with ${part} of his speed the same shoe came down again after ${least.toFixed(2)} s`);
  }
});

test('out of a run into an aimed walk one shoe carries him all the way down', { skip }, () => {
  const world = { groundHeight: () => 0, ray: () => -1, terrainRay: () => Infinity, distance: Infinity };
  let slid=0;
  for (let round=0;round<12;round++) {
    const { a,s }=fixture(), slows=36+round;
    let tick=0, last=s.state, feet:number[][] | undefined, low=0;
    for (let i=0;i<60*2.6;i++) {
      const t=i/2;
      while (tick<=Math.floor(t)) {
        last=s.state;
        const runs=tick<slows;
        s.state=stepMovement(last,{seq:tick++,buttons:runs ? Button.sprint : Button.aim,moveX:runs ? .5 : 0,moveY:1,yaw:runs ? 0 : .4,pitch:0,weaponSlot:0},world as never);
      }
      for (const k of [0,2]) s.position[k]=last.position[k]+(s.state.position[k]-last.position[k])*(t%1);
      s.yaw=s.state.yaw; s.zoom=s.state.aiming ? 1 : 0;
      a.update(1/60,s,world as never,null);
      const p=a.pose.p, c=Math.cos(a.yaw), n=Math.sin(a.yaw);
      const now=[66,69,78,81].map(j=>[s.position[0]+c*p[j]+n*p[j+2],p[j+1]-(j===66||j===78 ? .075 : .012),s.position[2]+c*p[j+2]-n*p[j]]);
      if (feet && t>slows) {
        const slip=Math.min(...now.map((v,k)=>v[1]<.015 ? Math.hypot(v[0]-feet![k][0],v[2]-feet![k][2]) : Infinity));
        // A shoe that comes down skims the ground for a frame. More than that is dragged.
        low=Number.isFinite(slip) && slip*60>.35 ? low+1 : 0;
        if (low>1) slid+=slip;
      }
      feet=now;
    }
  }
  assert.ok(slid/12<.005,`shoes dragged ${(slid*100/12).toFixed(1)} cm each time`);
});

test('out of a narrow gap he steps back to his place, he is not put there', { skip }, () => {
  for (const hz of [30,60]) {
    const { a,s,rig }=fixture(), world = { groundHeight: () => 0, ray: () => -1, terrainRay: () => Infinity, distance: Infinity };
    s.state.stunt={ kind:'squeeze',on:0,u:.5,t:0,n:0,face:0 } as never;
    for (let i=0;i<hz;i++) a.update(1/hz,s,world as never,null);
    // The gap draws him beside his place, as in the booths of the diner.
    a.pose.root[0]=.3; a.pose.root[2]=-.28; rig.solve(a.pose,0,28);
    delete s.state.stunt;
    let last:number[] | undefined, most=0;
    const at=()=>{ const p=a.pose.p, c=Math.cos(a.yaw), n=Math.sin(a.yaw); return [c*p[0]+n*p[2],c*p[2]-n*p[0]]; };
    last=at(); const from=Math.hypot(...last);
    for (let i=0;i<hz;i++) { a.update(1/hz,s,world as never,null); const now=at(); most=Math.max(most,Math.hypot(now[0]-last[0],now[1]-last[1])); last=now; }
    assert.ok(from>.35 && most<.055 && Math.hypot(...last)<.05,`${hz} Hz: ${most} m in one picture, from ${from} to ${Math.hypot(...last)}`);
  }
});

// Mission 5 at the jetty: the gun had been tipped straight up before a beam, and his left arm stayed up behind his shoulder for four seconds after it came down.
test('an arm that was behind the shoulder comes back past its rest, not through the angles it may not take', { skip }, () => {
  const { rig } = fixture(), pose = new Pose(), arm = 7*4, half = Math.PI/360;
  const at = (degrees: number) => { for (let j = 0; j < 28; j++) for (let k = 0; k < 4; k++) pose.local[j*4+k] = +(k === 3); pose.local[arm] = Math.sin(degrees*half); pose.local[arm+3] = Math.cos(degrees*half); rig.solve(pose); };
  const limits = new Limits(), angle = () => 2*Math.atan2(pose.local[arm],pose.local[arm+3])/Math.PI*180;
  at(-150); limits.solve(rig,pose,0,1/60,false); assert.ok(Math.abs(angle()+150) < 1);
  let last = -150; for (let i = 0; i < 60; i++) { at(50); limits.solve(rig,pose,0,1/60,false); const now = angle(); assert.ok(now >= last-.1, `picture ${i}: he goes on, from ${last.toFixed(0)} to ${now.toFixed(0)} degrees`); assert.ok(now-last < 23); last = now; }
  assert.ok(Math.abs(last-50) < 1, `after a second his arm is at ${last.toFixed(0)} degrees and shall be at 50`);
  // A gun held just beside the edge does not send him round and round.
  at(150); limits.reset(); limits.solve(rig,pose,0,1/60,false); for (let i = 0; i < 40; i++) { at(i % 8 < 4 ? 150 : -150); limits.solve(rig,pose,0,1/60,false); assert.ok(Math.abs(angle()) > 125, `picture ${i}: ${angle().toFixed(0)} degrees`); }
});

// The host decides a blow in the tick of the key. Until 31 December his hand went back first and was there after 0.27 s, a thrown bottle flew 0.35 s before the hand,
// and of a kick no foot moved at all: the gaits own the legs. A blind player could not tell what had happened.
for (const [act, weapon, joint, ahead, high] of [['shove', 'pistol', 16, .4, 1.15], ['kick', 'carbine', 0, .7, .65], ['slash', 'knife', 16, .4, 1.1], ['throw', 'pistol', 9, .4, 1.2]] as const) for (const goes of [0, 1])
test(`${act} ${goes ? 'on the way' : 'standing'}: it is there 0.13 s after the key, and the foot that carries him stays`, { skip }, () => {
  // On the way: from every part of the stride.
  for (const from of goes ? [40, 44, 48, 52, 56, 60] : [40]) {
  const { a, s } = fixture(), p = a.pose.p; s.state.weapon = weapon;
  const step = (i: number) => { if (goes) { s.state = stepMovement(s.state, { seq: i, buttons: 0, moveX: 0, moveY: 1, yaw: 0, pitch: 0, weaponSlot: 0 }); s.position = [...s.state.position]; } a.update(1/30, s, null, null); };
  for (let i = 0; i < from; i++) step(i);
  a.play(act); const before = [23, 27].map((j) => [p[j*3], p[j*3+1], p[j*3+2]]); let best = 0, up = 0, slid = 0;
  for (let i = 0; i < 40; i++) {
    step(from + i);
    if (i < 4) for (const j of joint ? [joint] : [22, 26]) { const z = p[2] - p[j*3+2]; if (z > best) { best = z; up = p[j*3+1]; } }
    if (!goes) slid = Math.max(slid, Math.min(...before.map((b, n) => Math.hypot(p[(23 + 4*n)*3] - b[0], p[(23 + 4*n)*3+1] - b[1], p[(23 + 4*n)*3+2] - b[2]))));
  }
  assert.ok(best > ahead && up > high, `${(best*100).toFixed(0)} cm before his hips, ${(up*100).toFixed(0)} cm high`);
  assert.ok(slid < .01, `the foot under him goes ${(slid*100).toFixed(1)} cm`);
  if (!goes) for (const [n, b] of before.entries()) assert.ok(Math.hypot(p[(23 + 4*n)*3] - b[0], p[(23 + 4*n)*3+2] - b[2]) < .02, 'and the other one is back where it was');
  }
});

test('a kick at a wall stops at it: no shoe in the bricks', { skip }, () => {
  for (const wall of [.45, .7]) {
    const { a, s } = fixture(), p = a.pose.p; let far = 0;
    const world = { distance: 9, terrainRay: () => Infinity, boxes: [], around: () => [], groundHeight: () => 0, blocked: () => false, ray(_x: number, _y: number, z: number, dx: number, _dy: number, dz: number, most: number) { if (dz > -.5 || Math.abs(dx) > .5) { this.distance = most; return -1; } this.distance = Math.min(most, (z + wall) / -dz); return this.distance < most ? 0 : -1; } };
    for (let i = 0; i < 40; i++) a.update(1/30, s, world as never, null);
    a.play('kick'); let high = 0;
    for (let i = 0; i < 20; i++) { a.update(1/30, s, world as never, null); for (const j of [22, 26]) { far = Math.max(far, -p[j*3+2]); high = Math.max(high, p[j*3+1]); } }
    assert.ok(high > .5, `the foot comes up ${(high*100).toFixed(0)} cm`); assert.ok(far < wall - .08, `the ankle ${(far*100).toFixed(0)} cm before him, the wall ${wall*100}`);
  }
});

test('he takes the gun up and lets go of it with arms that travel: no wrist jumps to the grip or away from it', { skip }, () => {
  const said: string[] = [], jumps: string[] = [];
  for (const weapon of ['carbine','pumpShotgun','pistol','leverAction'] as const) for (const hz of [30,60]) for (const [kind,speed] of [['lowered',0],['unarmed',0],['lowered',1.6],['lowered',5.8]] as const) {
    const { a,s } = fixture(), p = s.state; p.weapon = weapon; p.velocity = [0,0,-speed]; p.motion!.wish = packWish(0,speed ? -1 : 0);
    let worst = 0, when = '', was: number[] | null = null, swing = 0;
    for (let i = 0; i < 7*hz; i++) {
      const off = i < 1.5*hz || i >= 3*hz; if (kind === 'lowered') s.lowered = off; else p.unarmed = off;
      s.position[2] = p.position[2] = -speed*i/hz;
      a.update(1/hz,s,null,null);
      // Against his shoulders: what his walk does with them is none of the hand's.
      const q = a.pose.p, now = [9,16].flatMap((w) => [0,1,2].map((k) => q[w*3+k]-(q[21+k]+q[42+k])/2));
      if (was && i > hz) for (const h of [0,3]) { const by = Math.hypot(now[h]-was[h],now[h+1]-was[h+1],now[h+2]-was[h+2])*hz; if (i < 1.5*hz || i > 4*hz) /* his free arms in the same stride */ swing = Math.max(swing,by); else if (by > worst) { worst = by; when = `${h ? 'right' : 'left'} at ${(i/hz).toFixed(2)} s`; } }
      was = now;
    }
    const line = `${weapon} ${hz} Hz ${kind} at ${speed} m/s: ${(worst*100/30).toFixed(1)} cm in a thirtieth (free arms ${(swing*100/30).toFixed(1)}), ${when}`; said.push(line); if (worst > Math.max(swing*1.1,3.6+(speed < 3 ? swing : 0))) jumps.push(line); // metres a second: 12 cm a picture on a slow machine, and the swing of his walk
  }
  if (process.env.SAY) console.log(said.join('\n'));
  assert.equal(jumps.length,0,jumps.join('\n'));
});
