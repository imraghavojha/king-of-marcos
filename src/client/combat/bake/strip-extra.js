import { HEALTH } from '../../vehicles/handling.ts';
import { Debris as CityDebris } from '../../world/buildings/debris.ts';
import { layerOf, hex } from '../../world/buildings/mesh.ts';
import { createMaterials } from '../../world/buildings/material.ts';
import { markStatic,render } from '../../render/api.ts';
import {parkingTick} from '../../../sim/parked-combat.ts';
import {WEAPON_STATS as specs} from '../../../shared/weapons.ts';

export async function extra(tag,lab) {
  const {ctx,combat,draw,start,reset,command,stamp,canvas,image,lens,note,r,guns,dt,cam,ChaseCamera,T}=lab;
  if(tag==='extra'||tag==='throws') {
    for(const weapon of ['grenade','dynamite','firework','propane']){
      const {g,snap}=start(weapon,null,0);
      reset(g,snap);
      const c=canvas(2560,180),raw=canvas(3200,540);
      const pick=[0,3,6,9,12,16,20,24];
      for(let f=0;f<=24;f++){
        const events=f%2===0?command(g,.02,f===0?3:2):[];
        const p=weapon==='propane'?snap.tanks[0]?.position:g.s.missiles[0]?.position;
        const flight=combat.flights.slots.find(q=>q.age>=0);
        const [x,y,z]=flight?flight.pos.clone().addScaledVector(flight.vel,dt).toArray():p??[0,1.5,0];
        const reach=weapon==='propane'?1.42:weapon==='firework'?1.56:.77;
        lens(x+reach,y+.11,z+.1,x,y,z,32);
        draw(events,false);
        const actual=combat.flights.slots.find(q=>q.age>=0);
        if(actual)lens(actual.pos.x+reach,actual.pos.y+.11,actual.pos.z+.1,actual.pos.x,actual.pos.y,actual.pos.z,32);
        r.updateFrame(dt);ctx.draw();
        stamp(raw,f);
        if(pick.includes(f)) stamp(c,pick.indexOf(f));
        if(f%14===0)await r.backend.device.queue.onSubmittedWorkDone();
      }
      image('flight-'+weapon,c);image('raw-flight-'+weapon,raw);
    }
  }
  if(tag==='extra'||tag==='recoil')for(const weapon of guns) {
    const {g,snap,s}=start(weapon,null,0),p=s.players[0];
    snap.players=[p];reset(g,snap);
    const view=new ChaseCamera(),c=canvas(2560,180),raw=canvas(3200,1080);
    p.aiming=true;
    ctx.local={state:p,position:p.position,yaw:0,pitch:0,zoom:1,shoulder:1,aim:[0,1.45,-15],shake:()=>{}};
    const timings=[-1,0,2,5,10,16,26,47];
    let ejected=-1,peak=0,residual=0;
    for(let f=-28;f<54;f++) {
      const events=f%2===0?command(g,0,f===0?3:f===14&&['revolver','doubleBarrel','grenadeLauncher'].includes(weapon)?34:2):[];
      for(const e of events)if(e.type==='shot')view.shot(weapon,true);
      if(f===6)view.turn(.031,-.025);
      view.update(dt,p,p.position,null,cam);
      ctx.local.yaw=view.yaw;ctx.local.pitch=view.pitch;
      if(f>=6 && (Math.abs(view.pitch+.025)>1e-6 || Math.abs(view.yaw-.031)>1e-6)) throw Error('Aim correction lost');
      draw(events);
      if(f===-27)await new Promise(resolve=>setTimeout(resolve,20));
      if(f>=0) {
        peak=Math.max(peak,Math.abs(cam.rotation.x-view.pitch));
        if(f===53)residual=Math.abs(cam.rotation.x-view.pitch);
        if(ejected<0&&combat.fx.debris.pool.some(p=>p.kind===2&&p.life>0))ejected=f;
      }
      if(f>=-6)stamp(raw,f+6);
      if(timings.includes(f))stamp(c,timings.indexOf(f));
      if(f%16===0)await r.backend.device.queue.onSubmittedWorkDone();
    }
    image('kick-'+weapon,c);image('raw-kick-'+weapon,raw);note({weapon,ejected,peak,residual,correction:[view.yaw,view.pitch]});
  }
  if(!tag.startsWith('break')&&tag!=='extra'&&tag!=='car')return;
  const material=await createMaterials(ctx.assets,ctx.tier,r);
  const group=new T.Group();ctx.scene.add(group);
  const city=new CityDebris(group,material.loose,ctx.tier,()=>ctx.world,()=>true);
  const cube=new T.BoxGeometry();
  for(const [id,build,surface,hp,color,layer] of [
    ['brick','brick','brick',250,'#a05e48','brickRed'],['stud','drywall','drywall',105,'#c5c2ac','drywall'],
    ['glass','glass','glass',27,'#75a3b5','steel'],['palisade','woodPost','wood',138,'#91613b','lumber'],
    ['car','metalDoor','metal',100,'#585452','steel']
  ])for(const weapon of ['grenade','carbine']) {
    const car=id==='car',wood=id==='palisade',glass=id==='glass',rifle=weapon==='carbine';
    if(tag==='car'&&!car)continue;
    const n=wood?13:3;
    const panels=Array.from({length:n},(_,i)=>({
      center:[(i-(n-1)/2)*4.5/n,1.3,-8],half:[2.25/n,1.3,glass?.018:.094],
      surface,kind:glass?'window':id==='stud'?'partition':'wall',build,health:hp,
      yaw:0,pitch:0,mass:glass?14:wood?26:145,storey:0,supports:[],need:0,opening:null,outline:null
    }));
    const opts=car?{parked:{models:['midsize00'],cars:[[0,0,-8,Math.PI/2,501,0]]}}:
      {buildings:[{id:0,enterable:false,hero:false,name:null,min:[-2.25,0,-8.2],max:[2.25,2.6,-7.8],panels}]};
    const {g,s,snap}=start(weapon,null,0,opts);
    const body={id:1,kind:'sedan',position:[0,0,-8],rotation:[0,Math.SQRT1_2,0,Math.SQRT1_2],velocity:[0,0,0],wheelSpin:0,steer:0,health:HEALTH.sedan,occupants:[]};
    if(car)snap.vehicles=[body];
    reset(g,snap);city.clear();city.puffs.count=0;
    // A drivable car must not use its own parked collision roof as the road.
    if(car)ctx.world.groundHeight=(x,z)=>g.world.groundHeight(x,z,.7,true);
    combat.panel=(_,i)=>panels[i];
    const wall=new T.Group();
    const shape=(x,y,z,w,h,d,tint,alpha=1)=>{
      const part=new T.Mesh(cube,new T.MeshStandardNodeMaterial({color:tint,transparent:alpha<1,opacity:alpha,roughness:alpha<1?.09:.88}));
      part.scale.set(w,h,d);part.position.set(x,y,z);part.castShadow=part.receiveShadow=true;
      return part;
    };
    const faces=panels.map(panel=>{
      const o=new T.Group();o.position.fromArray(panel.center);wall.add(o);
      const w=panel.half[0]*2;
      if(id==='brick') {
        o.add(shape(0,0,0,w,2.6,.148,0xbaa993));
        for(let j=0;j<20;j++)for(let k=0;k<6;k++) {
          const left=Math.max(-w/2,-w/2+(k-(j%2)*.5)*w/5);
          const right=Math.min(w/2,-w/2+(k+1-(j%2)*.5)*w/5);
          if(right-left>.01)o.add(shape((left+right)*.5,j*.13-1.235,.074,right-left-.009,.121,.036,new T.Color(color).multiplyScalar(.81+.18*Math.sin(17*j+k))));
        }
      } else {
        o.add(shape(0,0,0,w-.006,2.6,panel.half[2]*2,color,glass?.48:1));
        if(wood)for(const y of [-.73,.73])o.add(shape(0,y,.115,w,.14,.073,0x573e29));
        if(glass)for(const x of [-w/2,w/2])o.add(shape(x,0,0,.035,2.6,.086,0x304043));
        if(id==='stud')for(const y of [-1.21,1.22])o.add(shape(0,y,.094,w,.15,.026,0x9b977e));
      }
      return o;
    });
    if(!car){ctx.scene.add(wall);markStatic(wall);}
    lens(2.25,1.47,-.3,0,1.08,-8,37);
    const c=canvas(2560,180),raw=canvas(3200,4320);
    const cameraRotation=cam.quaternion.clone();
    let at=-1,shots=0,breaks=0;
    const offsets=car?[-2,0,6,24,78,rifle?174:148,rifle?182:156,224]:[-2,0,2,6,14,31,62,139];
    const prior=Array.from({length:5},()=>canvas(320,180));
    for(let f=-14;f<360;f++){
      const b=rifle?shots<specs.carbine.magazine:shots===0;
      const yaw=rifle?Math.sin(shots*.75)*.189:0;
      const events=f>=0&&f%2===0?command(g,rifle?-.073:-.212,b?3:2,yaw):[];
      if(car&&f%2===0) {
        parkingTick(g);
        const state=g.world.lot.bodies.get(0).state;
        body.health=state.health*HEALTH.sedan/100;body.position=[state.x,state.y,state.z];
      }
      for(const e of events) {
        if(e.type==='shot')shots++;
        if(e.type==='panelBreak'){
          const p=panels[e.panel];faces[e.panel].visible=false;render.staticChanged();breaks++;
          const look={layer:layerOf(layer),tint:hex(color)};
          city.spawn([{...p,slabs:[],outer:look,inner:look}],e.seed,e.impulse,e.point);
        }
        if(at<0 && (e.type==='explosion'||e.type==='panelBreak'||(car&&e.type==='impact')))at=f;
      }
      city.update(dt);draw(events,false);
      cam.quaternion.copy(cameraRotation);combat.applied=0;
      r.updateFrame(dt);ctx.draw();
      if(at<0)stamp(prior[(f+20)%5],0);
      else if(f===at) {
        c.getContext('2d').drawImage(prior[(f+18)%5],0,0);
        for(let k=0;k<5;k++)raw.getContext('2d').drawImage(prior[(f+k+20)%5],k*320,0);
      }
      if(at>=0&&f-at<=234)stamp(raw,5+f-at);
      if(at>=0&&offsets.includes(f-at))stamp(c,offsets.indexOf(f-at));
      if(f%16===0)await r.backend.device.queue.onSubmittedWorkDone();
      if(at>=0&&f-at>=234&&(!rifle||shots===30))break;
    }
    if(at<0||shots!==(rifle?30:1)) throw Error('Missing material response for '+id);
    image('damage-'+id+'-'+weapon,c);image('raw-damage-'+id+'-'+weapon,raw);
    note({id,weapon,at,shots,breaks,settled:city.settledCount,carHealth:car?body.health:null});
    ctx.scene.remove(wall);render.staticChanged();
    wall.traverse(o=>o.material?.dispose());
  }
}
