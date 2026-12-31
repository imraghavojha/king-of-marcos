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

test('seated local shots start at the same eye as the host and the wheel stays quiet',()=>{
  for(const [kind,driver,height] of [['horse',3,2.2],['golfCart',3,1.35],['pickup',3,null],['pickup',1,1.59]]) {
    const {ctx,input,shots,player,fire}=fixture();
    player.stance='driving';
    player.vehicle=4;
    ctx.snapshot={vehicles:[{id:4,kind,occupants:driver===3?[3]:[1,3]}],players:[player]};
    input.yaw=Math.PI/2;
    fire();
    if(height===null) assert.equal(shots.length,0);
    else {
      assert.equal(shots.length,1,kind);
      assert.ok(Math.abs(shots[0].origin[1]-(2+height-.09))<1e-6);
      assert.equal(shots[0].direction[0],-1);
    }
  }
});
test('the first pickup in a bare campaign is slot one in prediction too',()=>{
  const {ctx,shots,player,fire}=fixture();
  ctx.level.mission={acts:[],weapons:[]};
  prediction(ctx).pickup(ctx,'carbine');
  fire();
  assert.equal(shots[0].weapon,player.weapon);
});
