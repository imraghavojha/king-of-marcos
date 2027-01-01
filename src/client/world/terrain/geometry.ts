import * as T from 'three/webgpu';
import type { LocalLight } from '../../render/api.ts';
import { api, shared, changed, fixed, type Scans } from './finish.ts';
import { Batch,head } from './batch.ts';
import { masonry } from './masonry.ts';
import { trim,gutter } from './trim.ts';
import { cables } from './wires.ts';
import { Fallen } from './fallen.ts';
import type { ClientContext } from '../../core/context.ts';
import { STRIDE, type HeightField } from '../../../shared/height.ts';
import type { Vec3 } from '../../../shared/types.ts';

interface Chunk {solids:number[]; props:number[]; mesh?:T.Mesh; touched:number; span?:boolean}
const size=96;
const key=(i:number,j:number)=>i+j*65536;
/** Blocks within n of the middle one, nearest first. */
const around=(n:number):[number,number][]=>{const l:[number,number][]=[];for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++)if(i*i+j*j<=(n+.5)**2)l.push([i,j]);return l.sort((a,b)=>a[0]**2+a[1]**2-b[0]**2-b[1]**2);};
export class Streets {
  private chunks=new Map<number,Chunk>();
  private active=new Set<Chunk>();
  private h:HeightField;
  private props:Float32Array;
  private mat:T.MeshStandardNodeMaterial;
  private wires:ReturnType<typeof cables>;
  private lamps=new Map<number,LocalLight>();
  private night=false;
  private mains=0;
  private epoch=0;
  private lastX=Infinity;
  private lastZ=Infinity;
  /** Blocks in reach that have not been built yet. */
  private waiting=false;
  /** Posts that cars have knocked over, by their place in the list. */
  private down:Fallen;
  constructor(ctx:ClientContext,h:HeightField,props:Float32Array,scans:Scans){
    this.h=h;this.props=props;
    // What the last level switched off stays there.
    api.render.mains(true);
    const add=(data:Float32Array,p:number,kind:'props'|'solids')=>{
      const id=key(Math.floor(data[p]/size),Math.floor(data[p+2]/size));
      let c=this.chunks.get(id);
      if(!c)this.chunks.set(id,c={solids:[],props:[],touched:0});
      c[kind].push(p);
      if(kind==='solids'&&data[p+13]===0)c.span=true;
    };
    for(let p=0;p<h.solids.length;p+=STRIDE)add(h.solids,p,'solids');
    for(let p=0;p<props.length;p+=8)add(props,p,'props');
    this.mat=masonry(scans);this.down=new Fallen(props,this.mat);
    this.wires=cables(props,h);ctx.scene.add(this.wires.mesh);
  }
  /** Shows what the rules have laid down, and puts it up again when a checkpoint does. */
  private lay(ctx:ClientContext,dt:number){
    const dirty=new Set<Chunk>(),{props}=this;
    for(const p of this.down.update(ctx,dt)){
      const c=this.chunks.get(key(Math.floor(props[p]/size),Math.floor(props[p+2]/size)));if(c?.mesh)dirty.add(c);
      if(this.down.has(p)){this.lamps.get(p)?.remove();this.lamps.delete(p);}
    }
    for(const c of dirty){const old=c.mesh!;this.build(ctx,c);changed(old);old.removeFromParent();old.geometry.dispose();}
  }
  private build(ctx:ClientContext,c:Chunk){
    const a=this.h.solids,batch=new Batch();
    for(const p of c.solids){
      const pt=(k:number):Vec3=>[a[p+k],a[p+k+1],a[p+k+2]];
      batch.kind=a[p+13];
      const v0=pt(0),v1=pt(3),v2=pt(6),v3=pt(9);
      if(trim(batch,this.h,p,v0,v1,v2,v3))continue;
      batch.prism(v0,v1,v2,v3,a[p+12],a[p+15]);
      if(batch.kind===2)gutter(batch,this.h,p,v0,v1,v3);
    }
    batch.kind=-1;
    for(const p of c.props)batch.props(this.props,p,this.down.has(p)?'rest':undefined);
    c.mesh=batch.mesh(this.mat);
    fixed(c.mesh); changed(c.mesh);ctx.scene.add(c.mesh);this.active.add(c);
  }
  update(ctx:ClientContext,dt=0){
    this.lay(ctx,dt);
    const {x,z}=ctx.camera.position;
    const night=shared&&(ctx.environment.hour<7.35||ctx.environment.hour>17.85);
    const {mainsVersion}=api.render;
    const moved=Math.hypot(x-this.lastX,z-this.lastZ),same=night===this.night&&mainsVersion===this.mains&&moved<9;
    if(same&&!this.waiting)return;
    // The first time everything is built, behind the title card. Later one block a picture, nearest first, so that nobody waits for a whole town.
    const first=!Number.isFinite(moved);let left=first?Infinity:1;this.waiting=false;
    this.night=night;this.mains=mainsVersion;
    const props=this.props;
    for(const [p,light] of this.lamps){
      if(!night||Math.hypot(props[p]-x,props[p+2]-z)>122||!api.render.powered(...head(props,p))){light.remove();this.lamps.delete(p);}
    }
    if(!same){this.wires.update(x,z);this.lastX=x;this.lastZ=z;}
    this.epoch++;
    const n=ctx.tier==='low'?3:ctx.tier==='medium'?4:5;
    for(const [i,j] of around(n)){
      const c=this.chunks.get(key(Math.floor(x/size)+i,Math.floor(z/size)+j));
      // Preserve the third ring of tall structures. At this range the
      // ground atlas already carries the kerb and pavement silhouette.
      if(!c||ctx.tier==='low'&&!c.span&&i*i+j*j>6)continue;
      c.touched=this.epoch;
      if(night)for(const p of c.props){
        const type=props[p+5];
        if((type!==2&&type!==5)||this.lamps.has(p)||this.down.has(p)||Math.hypot(props[p]-x,props[p+2]-z)>112)continue;
        const road=type===2,[hx,hz]=head(props,p);
        if(!api.render.powered(hx,hz))continue;
        this.lamps.set(p,api.render.lights.add({
          position:[hx,props[p+1]+(road?7.75:4.25),hz],
          direction:[0,-1,0],angle:road?1.04:1.39,softness:.58,radius:road?21:12,
          color:road?0xffd499:0xffb975,candela:road?2500:530
        }));
      }
      if(c.mesh){c.mesh.visible=true;continue;}
      if(left<=0){this.waiting=true;continue;}left--;
      this.build(ctx,c);
    }
    for(const c of this.active){
      if(c.touched===this.epoch)continue;
      c.mesh!.visible=false;
      if(c.touched+2<this.epoch){
        changed(c.mesh!);c.mesh!.removeFromParent();c.mesh!.geometry.dispose();c.mesh=undefined;this.active.delete(c);
      }
    }
  }
}
