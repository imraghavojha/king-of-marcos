// Deterministic presentation lab. Called from shot.mjs inside its muted, queued browser.
// Real playerTick, collision and damage. Stationary targets, no AI, HUD or audio.
import {Game} from '../../../sim/index.ts';
import {playerTick} from '../../../sim/players.ts';
import {hazards} from '../../../sim/combat.ts';
import {worldQuery} from '../../core/level.ts';
import {lookOf} from '../../../shared/look.ts';
import {WEAPON_STATS as specs} from '../../../shared/weapons.ts';
import {markStatic} from '../../render/api.ts';
import {ChaseCamera} from '../../core/camera.ts';

const guns=['pistol','revolver','pumpShotgun','doubleBarrel','autoShotgun','huntingRifle','leverAction','carbine','battleRifle','fiftyCal','beltFed','grenadeLauncher','crossbow'];
const units=['levy','manAtArms','knight'];
const dt=1/60;
const names=['levy','mail','knight'];
function image(name,canvas){console.log('PLAY image '+name+' '+canvas.toDataURL('image/jpeg',.93).split(',')[1]);}
function note(row){console.log('PLAY data '+JSON.stringify(row));}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function outfit(unit){
  for(let seed=3;seed<1024;seed++){
    const kit=lookOf(unit,seed);
    if(unit==='levy'?kit.helmet==='none'&&kit.shield==='none'&&kit.body==='tunic':unit==='manAtArms'?kit.body==='mail'&&kit.shield!=='none':kit.body==='plate'&&kit.helmet!=='none')return seed;
  }
  throw Error('No matching outfit '+unit);
}
function start(weapon,unit,range,opts={}) {
  const mission={id:'combat-study',start:[0,0,0],areas:{},weapons:[weapon],objectives:[],
    setup:unit?[{spawn:{unit,at:[0,0,-range],yaw:Math.PI,fixed:true}}]:[]};
  const g=new Game({seed:151,players:[{id:0,character:'raghav',name:''}],mission:mission.id},{capacity:4,mission,...opts});
  const s=g.s,a=s.army.view;
  if(unit){a.look[0]=outfit(unit);if(unit==='levy')a.flags[0]=0;}
  const snap={players:[],soldiers:a,tick:0,vehicles:s.vehicles,tanks:s.tanks,fires:s.fires,objective:null};
  return {g,s,a,snap};
}
function command(g,pitch,buttons=3,yaw=0){
  g.events.length=0;
  g.input(0,{seq:++g.s.time,buttons,yaw,pitch,moveX:0,moveY:0,weaponSlot:0});
  playerTick(g,0);hazards(g);
  return g.events;
}
function contact(weapon,unit,d){
  const {g,s,a,snap}=start(weapon,unit,d);
  const trace=[];
  let shots=0,kill=-1,first=-1,hit='',armor='',out=false;
  for(let t=0;t<370;t++){
    const spec=specs[weapon],launcher=weapon==='grenadeLauncher';
    const y=unit==='knight'&&shots>0 && spec.penetration<=1.25?1.605:
      unit==='manAtArms'&&shots>1?1.602:1.23;
    const pitch=launcher?.5*Math.asin(9.81*d/(41*41))-1.6/41-.24/d:Math.atan2(y-1.5,d);
    const events=command(g,pitch,kill<0&&!out && (!launcher||shots===0)?3:2);
    for(const e of events){
      if(e.type==='shot'){shots++;out=d>spec.range;}
      if(e.type==='impact'&&first<0)first=2*t;
      if(e.type==='soldierHit'){hit=e.part;armor=e.armor;if(first<0)first=2*t;}
      if(e.type==='soldierDeath'){kill=2*t;if(first<0)first=kill;}
    }
    trace.push({events:structuredClone(events),shield:a.shield[0],flags:a.flags[0],anim:a.anim[0]});
    if(kill>=0||out)break;
  }
  return {weapon,unit,d,g,snap,trace,shots,kill,first,hit,armor,out};
}
export async function run(game){
  const {ctx,modules,THREE:T}=game;
  const tag=ctx.params.get('strip'),cam=ctx.camera,r=ctx.renderer;
  game.pause(true);
  await r.setAnimationLoop(null);
  await new Promise(resolve=>setTimeout(resolve,280));
  ctx.local=null;ctx.alpha=1;
  const floor=new T.Mesh(new T.BoxGeometry(220,.2,240),new T.MeshStandardNodeMaterial({color:0x897e69,roughness:.96}));
  floor.position.set(0,-.1,-35);floor.receiveShadow=true;ctx.scene.add(floor);markStatic(floor);
  const combat=modules.find(m=>m.name==='combat');
  const reset=(g,snap)=>{
    for(const m of modules)m.reset?.({},ctx);
    ctx.world=worldQuery(g.world);ctx.snapshot=ctx.previous=snap;
    ctx.level={world:g.world,mission:g.mission};
    ctx.local=null;ctx.alpha=1;
  };
  const draw=(events=[],show=true)=>{
    for(const m of modules)m.events?.(events,ctx);
    for(const m of modules)m.update?.(dt,ctx);
    if(show){r.updateFrame(dt);ctx.draw();}
  };
  const lens=(x,y,z,tx,ty,tz,fov)=>{
    cam.position.set(x,y,z);cam.fov=fov;cam.aspect=16/9;cam.lookAt(tx,ty,tz);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  };
  const stamp=(dst,i,w=320,h=180)=>{
    const x=i*w%dst.width,y=Math.floor(i*w/dst.width)*h;
    dst.getContext('2d').drawImage(r.domElement,0,0,r.domElement.width,r.domElement.height,x,y,w,h);
  };
  const tools={cam,r,ctx,modules,T,combat,reset,draw,lens,stamp,dt,canvas,note,image,start,command,guns,ChaseCamera};
  if(tag==='car'||tag==='extra'||tag.startsWith('break')||tag==='throws'||tag==='recoil')return (await import('./strip-extra.js')).extra(tag,tools);
  const list=tag==='all'?guns:tag==='pilot'?['pistol','pumpShotgun','grenadeLauncher']:guns.slice(+tag*4,+tag*4+4);
  for(const weapon of list)for(const d of (tag==='pilot'?[5]:[5,20,60]))for(const [row,unit] of units.entries()){
    const trial=contact(weapon,unit,d);
    const {g,snap,trace,shots,kill,hit,armor,out,first}=trial;
    const a=snap.soldiers;
    reset(g,snap);
    lens(1.35,1.42,.2,0,1,-d,Math.atan(1.41/d)*360/Math.PI);
    // The diagnostic lens stays on target. Recoil is recorded separately through ChaseCamera.
    const reference=cam.quaternion.clone();
    const event=out?0:kill>=0?kill:Math.max(0,first);
    const startFrame=event-11,finish=event+48;
    const select=[startFrame,event,event+2,event+6,event+12,event+22,event+34,event+48];
    const strip=canvas(2560,180), raw=canvas(3200,1080);
    const initial=first>=0&&first<kill?canvas(2560,180):null;
    const firstFrames=[-2,0,1,2,3,5,8,10];
    let index=0;
    for(let frame=Math.min(-12,startFrame);frame<=finish;frame++){
      const tr=frame<0?null:trace[Math.min(trace.length-1,frame>>1)];
      snap.tick=Math.max(0,frame>>1);
      a.shield[0]=tr?.shield??(row===1?15:0);a.flags[0]=tr?.flags??[0,3,2][row];
      a.anim[0]=tr?.anim??0;a.phase[0]=kill>=0&&frame>=kill?Math.min(1,(frame-kill)/60):0;
      draw(frame>=0&&frame%2===0&&frame/2<trace.length?tr.events:[],false);
      cam.quaternion.copy(reference);combat.applied=0;
      if(frame>=startFrame-2 || (initial&&frame>=first-5&&frame<=first+10)){r.updateFrame(dt);ctx.draw();}
      if(initial&&firstFrames.includes(frame-first))stamp(initial,firstFrames.indexOf(frame-first));
      if(frame>=startFrame)stamp(raw,frame-startFrame);
      if(frame===select[index])stamp(strip,index++);
      if(frame%20===0)await r.backend.device.queue.onSubmittedWorkDone();
    }
    if(initial)image('first-'+weapon+'-'+d+'-'+names[row],initial);
    image(weapon+'-'+d+'-'+names[row],strip);
    image('raw-'+weapon+'-'+d+'-'+names[row],raw);
    note({weapon,unit,d,shots,kill,first,hit,armor,out,frames:select,contacts:trace.flatMap(t=>t.events.filter(e=>e.type==='impact').map(e=>e.surface))});
  }
}
