import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prediction,predictLocalShot,filterLocalEchoes} from '../prediction.ts';
const fixture=()=>{
  const player={id:3,position:[1,2,3],weapon:'carbine',ammo:6,vehicle:null,stance:'stand'};
  const ctx={transport:{playerId:3,latencyMs:165,self:{ackSeq:0}},local:{state:player},level:{mission:{weapons:['carbine','pistol']}}};
  const input={seq:1,weaponSlot:0,buttons:1,pitch:0,yaw:0};
  const shots=[],fire=()=>predictLocalShot(ctx,input,shot=>shots.push(structuredClone(shot)));
  return {ctx,input,shots,fire,player};
};
test('instant fire once per sequence, preserve remote shots and authoritative damage',()=>{
  const {ctx,input,shots,fire}=fixture();
  fire();fire();
  assert.equal(shots.length,1);
  const echo={...shots[0],seed:123},other={...echo,shooter:2},hit={type:'soldierHit',soldier:5};
  assert.deepEqual(filterLocalEchoes(ctx,[other,echo,hit]),[other,hit]);
  assert.deepEqual(filterLocalEchoes(ctx,[echo]),[echo]);
  input.seq++;fire();assert.equal(shots.length,1);
});
test('30 Hz cadence, clip accounting and checkpoint retry',()=>{
  const {ctx,input,shots,fire}=fixture();
  for(input.seq=1;input.seq<=30;input.seq++)fire();
  assert.equal(shots.length,6);
  prediction(ctx).reset();input.seq=1;fire();
  assert.equal(shots.length,7);
  assert.equal(filterLocalEchoes(ctx,[shots[6]]).length,0);
});
test('reload and dry fire are silent, an unpredicted weapon still passes through',()=>{
  const {ctx,input,player,shots,fire}=fixture();
  player.ammo=0;fire();
  input.seq++;player.ammo=6;player.reloading=true;fire();
  assert.equal(shots.length,0);
  input.seq++;player.reloading=false;fire();
  const other={...shots[0],weapon:'pistol'};
  assert.deepEqual(filterLocalEchoes(ctx,[other]),[other]);
});
