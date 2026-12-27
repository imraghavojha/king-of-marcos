/** Run with node tools/characters/players/doors.ts on the built game. No renderer.
 * Draw the real skinned clothing, pack, face and hands against both faces of the
 * moving door. A grid cell encloses the trim, metal, glass and frame at that y,z. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { MeshoptDecoder } from 'meshoptimizer';
import { Group, Matrix4, Object3D, Vector3 } from 'three/webgpu';
import type { ClientContext } from '../../../src/client/core/context.ts';
import { Animator, SEATED, type Shown } from '../../../src/client/characters/players/animator.ts';
import { Boarding } from '../../../src/client/characters/players/boarding.ts';
import { BONES, grips } from '../../../src/client/characters/players/data.ts';
import { Body } from '../../../src/client/characters/players/index.ts';
import { Rig } from '../../../src/client/characters/players/skeleton.ts';
import { vehicles } from '../../../src/client/vehicles/api.ts';
import { Car } from '../../../src/client/vehicles/car.ts';
import type { Model, Part } from '../../../src/client/vehicles/library.ts';
import type { Pool } from '../../../src/client/vehicles/pool.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import { SLIDES } from '../../../src/shared/seats.ts';
import type { PlayerState, VehicleState } from '../../../src/shared/types.ts';

const folder = 'assets/built/characters/players/';
const json = (name: string) => JSON.parse(readFileSync(name+'.json','utf8'));
const ints = (name: string) => {
  const b = readFileSync(folder+name+'.bin');
  return new Int16Array(b.buffer,b.byteOffset,b.length/2);
};
const info = json(folder+'motion');
const rig = new Rig({ moves: { info: json(folder+'moves'), bin: ints('moves') }, frames: ints('motion'),
  clips: Object.fromEntries(info.clips.map((c: {name:string}) => [c.name,c])), parent: info.parents,
  rest: Float32Array.from(info.rest.flat()), tips: info.tips },grips(json(folder+'grips')));
const library = json('assets/built/vehicles/models');
const names:string[] = info.names;
const skin = new Float32Array(BONES*16), frame = new Matrix4(), bone = new Matrix4();
const actor = process.argv.includes('--aadin') ? 'aadin' : 'raghav';
const person = json(folder+actor), raw = gunzipSync(readFileSync(folder+actor+'.bin.gz'));
// Skin only indexed, visible vertices. Count the pack even in missions
// whose wardrobe would leave it off.
const mesh: {p:Float32Array;joints:Uint8Array;weights:Uint8Array;indices:Uint32Array;name:string}[] = [];
for (const k of person.kinds) {
  const p = new Float32Array(raw.buffer,raw.byteOffset+k.position,k.vertices*3);
  const joints = new Uint8Array(raw.buffer,raw.byteOffset+k.skinIndex,k.vertices*4);
  const weights = new Uint8Array(raw.buffer,raw.byteOffset+k.skinWeight,k.vertices*4);
  for (const name of ['body','shoes','pack','holster','hat','face','hair']) {
    const [start,count] = k.levels[person.groups.indexOf(name)][0];
    if (!count) continue;
    const indices = Uint32Array.from(new Set(new Uint32Array(raw.buffer,raw.byteOffset+start,count)));
    mesh.push({p,joints,weights,indices,name});
  }
}
assert.ok(mesh.some(m=>m.name==='pack'));
await MeshoptDecoder.ready;
const N = 256;
type Block = {vertices:number;indices:number;split:number};
function panel(kind: string, model: Model, door: string) {
  const lo = new Float32Array(N*N).fill(Infinity), hi = new Float32Array(N*N).fill(-Infinity);
  const id = model.part.get(door)!;
  const entry = library.models[kind];
  const v = new Int16Array((entry.vertices+entry.fine.vertices)*10);
  function add(path: string, block: Block) {
    const file = readFileSync('assets/built/vehicles/'+path+kind+'.bin');
    const faces = new Uint32Array(block.indices);
    MeshoptDecoder.decodeVertexBuffer(new Uint8Array(v.buffer,path ? entry.vertices*20 : 0,block.vertices*20),block.vertices,20,file.subarray(0,block.split));
    MeshoptDecoder.decodeIndexBuffer(new Uint8Array(faces.buffer),block.indices,4,file.subarray(block.split));
    if (!path) return; // The near LOD indexes the combined vertex buffer.
    const a = new Vector3(), b = new Vector3(), c = new Vector3(), pt = new Vector3();
    for (let i=0;i<faces.length;i+=3) {
      const part = v[faces[i]*10+3];
      if (part!==id && model.parent[part]!==id) continue;
      a.fromArray(v,faces[i]*10).multiplyScalar(library.scale/32767);
      b.fromArray(v,faces[i+1]*10).multiplyScalar(library.scale/32767).sub(a);
      c.fromArray(v,faces[i+2]*10).multiplyScalar(library.scale/32767).sub(a);
      const n = Math.max(1,Math.ceil(Math.max(b.length(),c.length())*180));
      for (let j=0;j<=n;j++) for (let k=0;k<=n-j;k++) {
        pt.copy(a).addScaledVector(b,j/n).addScaledVector(c,k/n);
        const cell = Math.floor(pt.y*100)*N+Math.floor((pt.z+1.1)*100);
        lo[cell] = Math.min(lo[cell],pt.x); hi[cell] = Math.max(hi[cell],pt.x);
      }
    }
  }
  add('',entry); add('high/',entry.fine);
  const extents=[...lo].filter(Number.isFinite), outer=[...hi].filter(Number.isFinite);

  assert.ok(Math.max(...outer)-Math.min(...extents)<0.7,'unexpected door width');
  assert.ok(lo.filter(Number.isFinite).length>3000,door);
  return {id,lo,hi};
}
type Panel = ReturnType<typeof panel>;
function measure({lo,hi,id}:Panel,car:Car,group:Group) {
  frame.copy(car.partMatrix(id)).invert().multiply(group.matrix);
  const m = new Float32Array(BONES*16);
  for(let i=0;i<BONES;i++) bone.fromArray(skin,i*16).premultiply(frame).toArray(m,i*16);
  let deep = 0, gap = Infinity, what = '';
  for (const {p,joints,weights,indices,name} of mesh) for(let n=0;n<indices.length;n++) {
    const i = indices[n];
    const x = p[i*3], y = p[i*3+1], z = p[i*3+2];
    let X=0,Y=0,Z=0;
    for(let j=i*4;j<i*4+4;j++) {
      const w=weights[j]/255,o=joints[j]*16;
      if (!w) continue;
      X+=w*(m[o]*x+m[o+4]*y+m[o+8]*z+m[o+12]);
      Y+=w*(m[o+1]*x+m[o+5]*y+m[o+9]*z+m[o+13]);
      Z+=w*(m[o+2]*x+m[o+6]*y+m[o+10]*z+m[o+14]);
    }
    const col=Math.floor((Z+1.1)*100);
    if(col<0 || col>=N) continue;
    const cell=Math.floor(Y*100)*N+col;
    const depth=Math.min(X-lo[cell],hi[cell]-X);
    if (name==='body' || name==='face') {
      const j=joints[i*4];
      if (j>=9&&j<=12 || j>=16&&j<=19 || j>=40&&j<=45 || j>=52&&j<=62 || j>=64&&j<=74) {
        gap=Math.min(gap,Math.abs(depth));
        if (depth<-0.01 && col>7 && col<N-8) for(let d=-7;d<=7;d++) {
          const dx=Math.max(0,lo[cell+d]-X,X-hi[cell+d]);
          if(dx<gap) gap=Math.min(gap,Math.sqrt(dx*dx+0.0001*d*d));
        }
      }
    }
    if(depth>deep) {deep=depth;what=name+'-'+(names[joints[i*4]]??joints[i*4]);}
  }
  return {deep,what,gap};
}

const dt=1/60, around={night:0,rain:0,time:0,cold:false,height:()=>0};
let failures=0, ticks=0;
for (const kind of ['pickup','sedan','suburban'] as const) {
  const parts:Part[]=library.models[kind].parts, part=new Map(parts.map((p,i)=>[p.name,i]));
  const model={name:kind,parts,part,parent:Int8Array.from(parts,p=>p.parent?part.get(p.parent)!:-1),panes:new Map(),radius:3} as Model;
  const pool={take:()=>0,width:4096,data:new Float32Array(16384),spheres:new Float32Array(4)} as unknown as Pool;
  const panels=parts.filter(p=>p.name.startsWith('door')).map(p=>panel(kind,model,p.name));
  for(const [index,seat] of new Car(pool,model,kind,0,0).spec.seats.entries()) {
    if (!seat.door) continue;
    for(const mode of (index===0 ? ['in','out','swap','slide'] : ['in','out'])) {
      const car=new Car(pool,model,kind,0,0), board=new Boarding(), group=new Group(), mount=new Object3D(), a=new Animator(rig);
      vehicles.cars.set(0,car);
      const slide=mode==='slide', enter=mode==='in', id=slide?1:0, side=Math.sign(seat.hip[0]);
      const v={id:0,kind,position:[0,0,0],rotation:[0,0,0,1],velocity:[0,0,0],occupants:[],steer:0,wheelSpin:0,health:100} as unknown as VehicleState;
      const p:PlayerState={id,character:actor,position:[0,0,0],velocity:[0,0,0],yaw:0,pitch:0,stance:'stand',health:100,weapon:'carbine',ammo:30,reserve:90,reloading:false,aiming:false,vehicle:null,ackSeq:0,motion:newMotion(),clock:0};
      const s:Shown={state:p,position:p.position,yaw:0,pitch:0,zoom:0,shoulder:1,seat:null,helping:false,lowered:false,safe:true,cold:false,friend:null,watched:false};
      // Only the seat transform is needed here. The renderer allocates no GPU resources.
      const body:Body=Object.assign(Object.create(Body.prototype),{id,shown:s,aboard:null,crossing:-1,seat:new Matrix4(),offset:new Matrix4(),frame:new Matrix4()});
      let peak=0, count=0, last=0, peakAt='', visible=0;
      const touches:number[]=[];
      const hits=new Map<string,number[]>();
      for(let f=-36;f<=120;f++) {
        const seated=slide || (enter ? f>=0 : f<0), tick=Math.floor(f/2);
        const both=slide||mode==='swap';
        const others = Array.from({length:index},(_,i)=>i+1);
        v.occupants=both ? f<0?[0,1]:tick<SLIDES?[-1,1]:[1] : seated ? [...others,0]:others;
        p.vehicle=seated?0:null;
        s.position=p.position=seated?[0,0,0]:[side*(enter?2:kind==='suburban'?1.64:kind==='sedan'?1.48:1.58),0,enter?seat.hip[2]:index<2?0:0.8];
        s.yaw=p.yaw=seated?0:side*Math.PI/2;
        const ctx={snapshot:{tick,vehicles:[v]},alpha:f/2-tick} as unknown as ClientContext;
        board.before(ctx,s,group,a.pose);
        body['ride'](ctx);
        a.update(dt,s,null,null);
        if(seated) body['seat'].clone().multiply(new Matrix4().makeTranslation(-SEATED[0],-SEATED[1],-SEATED[2])).decompose(group.position,group.quaternion,group.scale);
        else {group.position.fromArray(s.position);group.rotation.set(0,a.yaw,0);}
        const draw=board.show(dt,s,rig,a.pose,group,mount);
        car.update(dt,v,v,1,around);
        if(f<0) continue;
        if(draw!==a.pose) {visible++;last=f;}
        group.updateMatrix();rig.write(draw,skin);ticks++;
        let bad=false;
        for(const panel of panels) {
          if(Math.sign(parts[panel.id].pivot[0])!==side && !slide) continue;
          const {deep,what,gap}=measure(panel,car,group);
          if (panel.id===car.part(seat.door) && car.swing[panel.id]>0.01) {
            if (gap<0.025) touches.push(f);
          }
          if(!deep) continue;
          bad=true;
          const key=parts[panel.id].name+'-'+what;
          const frames=hits.get(key)??[];frames.push(f);hits.set(key,frames);
          if(deep>peak){peak=deep;peakAt=key+'@'+f;}
        }
        if(bad) count++;
      }
      vehicles.cars.delete(0);
      const summary=[...hits].map(([k,v])=>k+' '+v[0]+'-'+v.at(-1)).join(', ');
      console.log(kind,seat.name,mode,count,'bad frames, mm',Math.round(peak*1000),peakAt,'last',last,summary);
      console.log('within 25 mm of moving trim',touches.join(',') || 'none');
      failures+=count;
      if(!slide) assert.ok(visible>0,'missing transition');
      if(!slide && !enter) assert.ok(last*dt<=0.72,'exit exceeds even the shortest previous exit plus 0.3 s');
    }
  }
}
console.log({ticks,failures});
assert.equal(failures,0);
