import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three/webgpu';
import {Flights} from '../projectiles.ts';

function fixture() {
  const models={};
  for(const id of ['grenade','firework','dynamite','propane']){
    const root=models[id]=new T.Group();
    const mesh=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());
    mesh.name='body';
    root.add(mesh);
  }
  const ctx={tier:'low',scene:new T.Scene(),camera:new T.PerspectiveCamera(),world:{raycast:()=>null}};
  const flights=new Flights(ctx,models);
  const fx={random:{signed:()=>0},emit:()=>({vel:new T.Vector3()})};
  return {models,flights,fx,ctx};
}

test('an arriving LOD replaces the borrowed flight mesh without respawning',()=>{
  const {models,flights,fx}=fixture();
  flights.launch({id:7,kind:'grenade',origin:[0,.6,0],velocity:[0,2,-3]});
  flights.update(1/60,fx);
  const part=new T.Group(),lod=new T.LOD(),body=new T.Mesh(new T.SphereGeometry(),new T.MeshStandardMaterial());
  part.name='body';
  lod.addLevel(body,0);part.add(lod);models.grenade.clear().add(part);
  flights.update(1/60,fx);
  assert.equal(flights.meshes.grenade.geometry,body.geometry);
  assert.equal(flights.meshes.grenade.material,body.material);
  assert.equal(flights.meshes.grenade.count,1);
});

test('different spin and contact loss, then the authoritative blast terminates just its own throw',()=>{
  const {flights,fx}=fixture();
  for (const [i,kind] of ['grenade','dynamite','propane'].entries()) {
    flights.launch({id:i,kind:'grenade',origin:[0,.03,0],velocity:[1,-4,0]},kind);
  }
  flights.update(1/60,fx);
  const [light,bundle,heavy]=flights.slots;
  assert.ok(light.vel.y>bundle.vel.y && bundle.vel.y>heavy.vel.y && heavy.vel.y>0);
  assert.ok(Math.abs(light.spin)>Math.abs(bundle.spin) && Math.abs(bundle.spin)>Math.abs(heavy.spin));
  flights.land([0,0,0],true,'dynamite');
  assert.ok(bundle.age<0 && light.age>0 && heavy.age>0);
  flights.reset();
  for(const m of Object.values(flights.meshes))assert.equal(m.count,0);
});

test('rocket is nose-first along local -Z and ignores end-over-end tumble',()=>{
  const {flights,fx,models}=fixture();
  flights.launch({id:2,kind:'rocket',origin:[0,1,0],velocity:[0,12,-18]});
  flights.update(1/60,fx);
  const m=new T.Matrix4();flights.meshes.rocket.getMatrixAt(0,m);
  assert.equal(flights.meshes.rocket.geometry,models.firework.children[0].geometry);
  assert.ok(new T.Vector3(0,0,-1).transformDirection(m).dot(flights.slots[0].vel.normalize())>.9999);
});
