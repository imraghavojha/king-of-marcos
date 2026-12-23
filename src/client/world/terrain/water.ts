import * as T from 'three/webgpu';
import { api,shared,fixed } from './finish.ts';
import { tsl } from '../../render/tsl.ts';
const {attribute,cameraPosition,float,mix,positionLocal,positionWorld,texture,time,uniform,vec2,vec3,normalView,uv}=tsl;
import type { ClientContext } from '../../core/context.ts';
import type { HeightField } from '../../../shared/height.ts';

export class Springs {
  private rain=uniform(0);
  private cold=uniform(0);
  private start=uniform(0);
  private end=uniform(0);
  private front=uniform(0);
  private draw=uniform(0);
  private crest=uniform(0);
  private h:HeightField;
  private patches: {mesh:T.Mesh,range:number}[]=[];
  private lastX=Infinity;
  private lastZ=Infinity;
  constructor(ctx:ClientContext,h:HeightField,detail:T.DataTexture) {
    this.h=h;
    const add=(mesh:T.Mesh,range:number)=>{
      mesh.geometry.computeBoundingSphere();
      this.patches.push({mesh,range});
      ctx.scene.add(mesh);
    };
    const mat=new T.MeshStandardNodeMaterial({transparent:true,depthWrite:false,side:T.DoubleSide});
    mat.forceSinglePass=true;
    const z=positionLocal.z;
    // Match floodOffset in shared/height.ts. Positions are not camera relative.
    const reach=z.sub(this.start).div(8).min(this.end.sub(z).div(8)).clamp()
      .mul(positionLocal.x.greaterThan(270).and(positionLocal.x.lessThan(760)).select(1,0));
    const t=z.sub(this.front).add(4).div(8).clamp();
    const bore=t.mul(float(1).sub(t)).mul(4).mul(this.crest);
    const shift=reach.mul(bore.sub(t.mul(this.draw)));
    mat.positionNode=positionLocal.add(vec3(0,shift,0));
    const p=positionWorld.xz;
    const clock=shared?api.environment.time:time;
    const flow=texture(detail,p.mul(.163).sub(vec2(clock.mul(.021),clock.mul(.097))));
    const small=texture(detail,p.yx.mul(.573).sub(vec2(clock.mul(.17),clock.mul(-.064))));
    const view=cameraPosition.sub(positionWorld).normalize();
    const range=cameraPosition.sub(positionWorld).length();
    const cell=vec2(p.x.add(p.y.mul(.39)),p.y.sub(p.x.mul(.39))).mul(4.7);
    const seeds=texture(detail,cell.floor().mul(.047)).level(0);
    const phase=seeds.b.mul(13).add(clock.mul(seeds.a.mul(.97).add(1.2))).fract();
    const ring=cell.fract().sub(.5).add(seeds.rg.sub(.5).mul(.49)).length().sub(phase.mul(.28));
    const rain=float(1).sub(ring.abs().smoothstep(.006,.039)).mul(shared?api.environment.rain:this.rain)
      .mul(float(1).sub(phase)).mul(seeds.g.smoothstep(.31,.59)).mul(float(1).sub(range.smoothstep(4,13)));
    const ripples=flow.rg.sub(.5).mul(.36).add(small.gr.sub(.5).mul(.195));
    const facing=view.y.abs().add(ripples.x).clamp();
    const glint=float(1).sub(facing).pow(4);
    const depth=positionWorld.y.sub(attribute('bed','float')).max(0);
    const breakwater=float(1).sub(positionWorld.z.sub(this.front).add(1.6).sub(flow.a).abs().mul(.45).clamp())
      .mul(this.crest.clamp()).mul(flow.a.add(small.a).smoothstep(.49,1.07))
      .mul(positionWorld.x.greaterThan(270).and(positionWorld.x.lessThan(760)).select(1,0));
    const foam=attribute('falls','float').mul(flow.a.add(small.a).smoothstep(.65,1.22)).add(breakwater).clamp();
    const slope=ripples.add(vec2(rain.mul(.15),rain.mul(-.21)));
    const shallow=mix(vec3(.018,.224,.152),vec3(.009,.067,.072),depth.mul(.53).clamp());
    const scatter=mix(shallow,vec3(.18,.425,.52),glint.mul(.37).add(slope.x.abs()).clamp());
    const waterTint=mix(scatter,vec3(.69,.8,.83),foam);
    mat.normalNode=normalView.add(tsl.cameraViewMatrix.mul(tsl.vec4(slope.x,0,slope.y,0)).xyz).normalize();
    mat.roughnessNode=float(.096).add(foam.mul(.29));
    const uv0=tsl.screenUV;
    const bend=slope.mul(.089).mul(depth.mul(.7).clamp()).mul(float(1).sub(range.smoothstep(18,68)));
    const displaced=uv0.add(bend).clamp(.001,.999);
    // Clamp the lookup back to the original UV at foreground silhouettes.
    const refracted=shared
      ?api.sceneColor(mix(uv0,displaced,api.sceneDistance(displaced).sub(tsl.positionView.z.negate()).smoothstep(.03,.24))).rgb
      :tsl.viewportSharedTexture(displaced).rgb;
    const transmittance=vec3(-.97,-.34,-.42).mul(depth.mul(.91).add(.22)).exp()
      .mul(float(1).sub(glint.mul(.94))).mul(float(1).sub(foam));
    mat.colorNode=waterTint.mul(vec3(1).sub(transmittance)).add(rain.mul(.055));
    mat.emissiveNode=refracted.mul(transmittance).mul(small.a.sub(.5).mul(.42).add(1));
    mat.opacityNode=depth.smoothstep(0,.15).max(.24);
    const plants=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.9});
    const steam=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:T.DoubleSide});
    steam.forceSinglePass=true;
    steam.colorNode=vec3(.77,.83,.84);
    const haze=texture(detail,positionWorld.xz.mul(.083).add(vec2(time.mul(.026),0)));
    steam.positionNode=positionLocal.add(vec3(time.mul(.4).add(positionLocal.x).sin().mul(.56),0,0));
    steam.opacityNode=float(1).sub(uv().sub(.5).length().mul(2)).clamp().pow(2)
      .mul(haze.a).mul(this.cold).mul(.26);
    const g=h.fine, w=g.width;
    // Continuous, indexed water patches. Add one bank vertex outside the
    // channel so the opaque bed trims the shoreline at the actual waterline.
    for(let row=0;row<g.height-1;row+=96)for(let col=0;col<w-1;col+=96){
      const positions:number[]=[],indices:number[]=[],bed:number[]=[],foam:number[]=[],weed:number[]=[],tint:number[]=[];
      const mist:number[]=[],tex:number[]=[];
      const ids=new Map<number,number>();
      const vertex=(id:number,water:number)=>{
        const found=ids.get(id);
        if(found!==undefined)return found;
        const x=g.x+id%w*g.step,z=g.z+Math.floor(id/w)*g.step;
        const y=(h.water[id]===-32768?water:h.water[id])*.01;
        const n=bed.length;
        positions.push(x,y,z);
        bed.push(g.values[id]*.01);
        foam.push((x>412&&x<530&&Math.abs(z+100)<8 || x>591&&x<650&&Math.abs(z-1164-(x-590)*.46)<5)?1:0);
        ids.set(id,n);
        const code=Math.imul(id^(id>>>13),16777619);
        const seed=(code^(code>>>17))>>>0;
        const reach=x>360&&x<510&&z>20&&z<195;
        if(y-bed[n]>.38 && (reach?seed%4!==0:seed%11===0)){
          const count=reach?(ctx.tier==='low'?6:14):(ctx.tier==='low'?3:7);
          for(let i=0;i<count;i++){
            const a=x+.9*Math.cos(i*14+seed),b=z+.82*Math.sin(i*8+seed);
            const k=h.terrainHeight(a,b)-.04;
            const tipY=k+Math.min(.66+.32*Math.cos(i*.7),y-k-.14), mid=(tipY+k)/2;
            const stream=reach?.82+.47*Math.sin(a+z*.27):.28;
            const q=a+.145*Math.sin(seed+i), r=b+stream*.37;
            weed.push(a-.049,k,b,a+.043,k,b+.047,q+.04,mid,r+.105,
              a-.049,k,b,q+.04,mid,r+.105,q-.04,mid,r+.08,
              q-.04,mid,r+.08,q+.04,mid,r+.105,q+.16,tipY,b+stream);
            tint.push(.012,.053,.013,.019,.069,.016,.078,.19,.028,
              .012,.053,.013,.078,.19,.028,.061,.164,.026,
              .061,.164,.026,.078,.19,.028,.167,.326,.042);
          }
        }
        if(seed%27===0 && y>bed[n]+.14){
          for(const [u,v] of [[0,0],[0,1],[1,1],[1,1],[1,0],[0,0]]){
            mist.push(x+(u-.5)*9,y+2.4*v-.36,z+3.3*(u-.5));tex.push(u,v);
          }
        }
        return n;
      };
      for(let j=row;j<Math.min(row+96,g.height-1);j++)for(let i=col;i<Math.min(col+96,w-1);i++){
        const k=j*w+i;
        const level=Math.max(h.water[k],h.water[k+1],h.water[k+w],h.water[k+w+1]);
        if(level===-32768)continue;
        const a=vertex(k,level),b=vertex(k+1,level),c=vertex(k+w,level),d=vertex(k+w+1,level);
        indices.push(a,c,b,b,c,d);
      }
      if(indices.length===0)continue;
      const geom=new T.BufferGeometry();
      geom.setIndex(indices);
      geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      geom.setAttribute('bed',new T.Float32BufferAttribute(bed,1));
      geom.setAttribute('falls',new T.Float32BufferAttribute(foam,1));
      geom.computeVertexNormals();
      const surface=new T.Mesh(geom,mat);
      surface.receiveShadow=true;surface.name='Springs';
      add(surface,ctx.tier==='low'?650:1800);
      if(weed.length){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(weed,3));
        g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
        g.computeVertexNormals();
        const leaves=new T.Mesh(g,plants);fixed(leaves);add(leaves,85);
      }
      if(mist.length){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(mist,3));
        g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
        const plume=new T.Mesh(g,steam);plume.renderOrder=20;add(plume,160);
      }
    }
  }
  update(ctx:ClientContext){
    const {x,z}=ctx.camera.position;
    if(Math.hypot(x-this.lastX,z-this.lastZ)>18){
      this.lastX=x;this.lastZ=z;
      for(const {mesh,range} of this.patches){
        const b=mesh.geometry.boundingSphere!;
        mesh.visible=Math.hypot(b.center.x-x,b.center.z-z)<range+b.radius;
      }
    }
    const f=this.h.flood;
    this.start.value=f.startZ;this.end.value=f.endZ;this.front.value=f.frontZ;
    this.draw.value=f.drawdown;this.crest.value=f.crest;
    this.rain.value=['rain','storm'].includes(ctx.environment.weather)?1:0;
    this.cold.value=Math.max(0,1-Math.abs(7-ctx.environment.hour)*.24);
  }
}
