import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { type PlayerState, Button } from '../../src/shared/types.ts';
import { newMotion } from '../../src/shared/movement.ts';
import { freshPack } from '../../src/shared/pockets.ts';
import { B, grips, type Motion, type Clip } from '../../src/client/characters/players/data.ts';
import { Animator, type Shown } from '../../src/client/characters/players/animator.ts';
import { Rig } from '../../src/client/characters/players/skeleton.ts';
import { Hang } from '../../src/client/characters/players/hang.ts';
import { Unpack } from '../../src/client/characters/players/unpack.ts';
import { Database } from '../../src/client/characters/mover/database.ts';
import { limbs } from '../../src/client/lab/anatomy.ts';

const root = 'assets/built/characters/players/';
test('open and put away while retaining the length of every limb, sleeve and finger', {skip:!existsSync(root+'motion.json')}, () => {
  const packed = readFileSync('src/client/characters/mover/poses.bin');
  const m = JSON.parse(readFileSync(root+'motion.json','utf8')), bin = readFileSync(root+'motion.bin');
  const motion: Motion = {
    parent:m.parents,rest:Float32Array.from(m.rest.flat()),tips:m.tips,
    frames:new Int16Array(bin.buffer,bin.byteOffset,bin.length/2),
    clean:new Database(packed.buffer.slice(packed.byteOffset,packed.byteOffset+packed.byteLength)),
    clips:Object.fromEntries(m.clips.map((c:Clip)=>[c.name,c])),
  };
  const rig = new Rig(motion, grips(JSON.parse(readFileSync(root+'grips.json','utf8'))));
  const state = { id:0, position:[0,0,0], velocity:[0,0,0], yaw:0, pitch:-.25, health:100, stance:'stand',
    vehicle:null, aiming:false, weapon:'pistol', ammo:15, reserve:15, motion:newMotion() } as PlayerState;
  const s:Shown = { state, position:[0,0,0], yaw:0, pitch:-.25, zoom:0, shoulder:1, seat:null, helping:false,
    lowered:false, safe:false, cold:false, friend:null, watched:false };
  const a = new Animator(rig), hang = new Hang(), pack = new Unpack();
  const body = rig.parent.map((_,i) => i);
  const bones = { parents: rig.parent, rest: rig.rest };
  const p = a.pose.p;
  const between = (u:number,v:number) => Math.hypot(p[u*3]-p[v*3],p[u*3+1]-p[v*3+1],p[u*3+2]-p[v*3+2]);
  let most=0, held=0;
  for(let i=0;i<300;i++){
    const open=i>=60 && i<210;
    if(i===60) state.pack={...freshPack(),opened:30};
    if(i===210) delete state.pack;
    state.stance = open?'crouch':'stand';
    state.motion!.buttons = open?Button.crouch:0;
    s.lowered=open;
    a.update(1/60,s,null,null);
    hang.update(1/60,a.carried,rig,a.pose,0);
    pack.step(1/60,state,rig,a.pose);
    const issues=limbs(pack.out ? {...bones, carried: {prop:B.pack,hand:B.handR}} : bones,p,body,1.15);
    assert.deepEqual(issues,[], 'frame '+i+' '+issues.join(', '));
    if (i===150) {
      const away = p.slice();
      away[B.pack*3] += .65;
      assert.ok(limbs({...bones, carried:{prop:B.pack,hand:B.handR}},away,body,1.15).some(x=>x.includes('48')));
      assert.ok(limbs(bones,p,body,1.15).some(x=>x.includes('48')));
    }
    const back=between(B.chest,B.pack), hand=Math.min(between(B.handR,B.pack),between(B.handL,B.pack));
    if (back > .22) most=Math.max(most,hand);
    if (i>=120 && i<210) held=Math.max(held,hand);
    if(i%8===0 && process.env.CHECK_PACK) console.log(i,back.toFixed(2),hand.toFixed(2));
  }
  assert.ok(most<.32,'furthest from either wrist '+most);
  assert.ok(held<.26,'out of reach '+held);
  assert.ok(between(B.chest,B.pack)<.22);
});
