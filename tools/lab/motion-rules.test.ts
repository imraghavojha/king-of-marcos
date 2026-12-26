import assert from 'node:assert/strict';
import test from 'node:test';
import './gait.ts';
import { stepMovement } from '../../src/shared/movement.ts';
import { Button } from '../../src/shared/types.ts';
import { Walker } from '../characters/locomotion/course.ts';
import { Trace, type Fault, type Sample } from './motion-rules.ts';

const sample = (tick: number, add: Partial<Sample> = {}): Sample => ({
  tick,act:'test',step:'step',key:'p0',who:'friend A',at:[0,0,0],yaw:0,pose:'stand',by:'test',
  lying:false,upright:true,wet:false,hand:false,seat:false,gap:0,hit:false,push:false,native:true,script:false,...add
});
for (const name of ['run','jump','kerb','swim','fall from car']) test(name, () => {
  const swim = name==='swim', fall = name==='fall from car';
  const world = {groundHeight: (_x: number, z: number) => swim ? -4 : name==='kerb' && z < -2 ? 0.16 : 0,
    waterHeight: () => swim ? 0 : -Infinity};
  let p = new Walker([0,swim?-1.24:fall?1.8:0,0]).seen.state;
  const trace = new Trace(), faults: string[]=[];
  let top = -Infinity;
  for (let tick=0;tick<90;tick++) {
    if (tick) p = stepMovement(p, {seq:tick,moveX:0,moveY:1,yaw:0,pitch:0,buttons:name==='jump'&&tick===20?Button.jump:0,weaponSlot:0},world);
    const at = p.position, gap = at[1]-world.groundHeight(at[0],at[2]);
    trace.read(sample(tick,{ at, gap, pose:p.stance, seat:fall&&tick===0, wet:!!p.swimming, upright:p.stance==='stand',
      lying:p.stance==='dive' && p.motion?.action!=='roll' }), (s,f)=>faults.push(f+' at '+s.tick));
    top=Math.max(top,at[1]);
  }
  assert.ok(p.position[2]<-1);
  if(swim) assert.ok(p.swimming);
  if(fall) assert.equal(p.position[1],0);
  if(name==='jump') assert.ok(top>0.4);
  if(name==='kerb') assert.ok(Math.abs(top-0.16)<0.001);
  assert.deepEqual(faults,[]);
});
test('the thresholds apply to a run, not a single step',()=>{
  const trace=new Trace(), found=new Set<Fault>();
  for(let t=0;t<14;t++) {
    trace.read(sample(t,{at:[0,t/30,0],gap:1,lying:true,upright:false,script:true}),(_s,f)=>found.add(f));
    assert.equal(found.has('tow'),t>=13);
    assert.equal(found.has('float'),t>=6);
    assert.equal(found.has('lift'),t>0);
  }
});
test('an unchanged body must stay in view for the whole response window',()=>{
  for (const turns of [true,false]) {
    const trace=new Trace(), start=sample(0), found=new Set<Fault>();
    trace.blows.push({s:start,force:0.3,what:'test'});
    for(let t=0;t<=12;t++) {
      trace.read(sample(t,{yaw:turns&&t>7?0.5:0}),(_s,f)=>found.add(f));
      assert.equal(found.has('statue'),!turns&&t===12);
    }
  }
});
