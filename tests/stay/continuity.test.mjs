import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Continuity } from '../../tools/stay/continuity.mjs';

for(const type of ['man','person','horse','car','dead']) {
  test(type + ' remains on return, or the finder records the first unobstructed look at the empty place', () => {
    const c = new Continuity(), b={key:'b',type,who:'subject',at:[0,0,-5]};
    const see=(tick,inFrame,present=true)=>c.sample(tick,'run',[0,0,0],new Map(present?[['b',b]]:[]),()=>inFrame);
    see(3,true); see(6,false); see(15,true);
    assert.equal(c.returns[type],1);
    see(18,false,false); see(21,false,false);
    assert.equal(c.faults.length,0);
    see(24,true,false); see(27,true,false);
    assert.deepEqual(c.faults.map(f=>[f.kind,f.lost,f.tick,f.last]),[['absent on return',18,24,15]]);
    see(30,true); see(33,true,false);
    assert.deepEqual(c.faults.map(f=>f.kind),['absent on return','appears','vanishes']);
    c.reset(); see(36,true);
    assert.equal(c.faults.length,3);
  });
}
test('a death is the same identity, and turning away does not remove the body',()=>{
  const c=new Continuity(), key='s91';
  for(const [tick,type] of [[3,'man'],[6,'dead'],[9,'dead'],[18,'dead']])
    c.sample(tick,'fight',[0,0,0],new Map([[key,{key,type,at:[0,0,-4]}]]),()=>tick!==9);
  assert.deepEqual(c.faults,[]);
  assert.equal(c.returns.dead,1);
});
test('the captain dismounts and comes back without making a horse, and an actual jump is still caught',()=>{
  const c=new Continuity();
  const horse=(key,x)=>[key,{key,type:'horse',at:[x,0,-5]}];
  function step(t, ...bodies) {
    const now=new Map(bodies);
    c.mount(now,'h77','v16');
    c.sample(t,'duel',[0,0,0],now,()=>true);
  }
  step(3,horse('h77',1));
  step(6,horse('v16',1.2));
  step(9,horse('h77',1.1));
  assert.equal(c.faults.length,0);
  assert.equal(c.transfers.length,2);
  step(12,horse('v16',3));
  assert.equal(c.faults[0].kind,'jump at handoff');
  step(15,horse('h77',3),horse('v16',4));
  assert.equal(c.faults[1].kind,'appears');
  assert.equal(c.faults[1].key,'v16');
});
test('one view catches a leap out of sight while the other sees a normal return',()=>{
  const views=[new Continuity(),new Continuity()];
  for(const [tick,x] of [[3,0],[6,1],[9,12],[12,13],[15,14]]) {
    const man={key:'s2',type:'man',at:[x,0,-5]};
    views[0].sample(tick,'breach',[0,0,0],new Map([[man.key,man]]),b=>b.at[0]<2);
    views[1].sample(tick,'breach',[0,0,0],new Map([[man.key,man]]),()=>tick===3||tick===15);
  }
  assert.deepEqual(views[0].faults.map(f=>[f.kind,f.tick,f.from,f.moved]),[['jump',9,[1,0,-5],11]]);
  assert.deepEqual(views[1].faults,[]);
  assert.equal(views[1].returns.man,1);
});
