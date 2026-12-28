import * as T from 'three/webgpu';
import { Drift,wakes,currentDirection } from './current.ts';
import { api,shared } from './finish.ts';
import { head } from './head.ts';
import { tsl } from '../../render/tsl.ts';
const {attribute,cameraPosition,float,mix,positionLocal,positionWorld,texture,time,uniform,vec2,vec3,normalView,uv}=tsl;
import type { ClientContext } from '../../core/context.ts';
import { roofWash } from '../inside.ts';
import type { HeightField } from '../../../shared/height.ts';

export class Springs {
  private rain=uniform(0);
  private cold=uniform(0);
  private start=uniform(0);
  private end=uniform(0);
  private front=uniform(0);
  private draw=uniform(0);
  private crest=uniform(0);
  /** The head of a flood that the stage draws: where it is, which way it runs, and whether there is one. */
  private head=uniform(new T.Vector4());
  private led=uniform(0);
  /** A river in a cold picture: black, and no torch lights up its bed. */
  private black=uniform(0);
  /** A river that has just broken a dam is mud. */
  private silt=uniform(0);
  private h:HeightField;
  private drift:Drift;
  private wake:T.Mesh;
  private patches: {mesh:T.Mesh,range:number}[]=[];
  private lastX=Infinity;
  private lastZ=Infinity;
  constructor(ctx:ClientContext,h:HeightField,detail:T.DataTexture) {
    this.h=h;
    this.drift=new Drift(ctx.scene);
    this.wake=wakes(h,detail);ctx.scene.add(this.wake);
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
    // Metres past the front, along the way the water runs. By depth alone it would lie half a bend ahead of itself.
    const past=mix(z.sub(this.front),positionLocal.xz.sub(this.head.xy).dot(this.head.zw),this.led);
    const t=past.add(4).div(8).clamp();
    const bore=t.mul(float(1).sub(t)).mul(4).mul(this.crest);
    const shift=reach.mul(bore.sub(t.mul(this.draw)));
    // A tongue of shallow water runs out from under the roller. Use the surveyed bed at each vertex
    // so it follows the submerged grass and breaks up against the banks, instead of hovering over them.
    const highWater=ctx.level?.mission.id==='07-high-water',bedY=attribute('bed','float');
    const cross=positionLocal.xz.sub(this.head.xy).dot(vec2(this.head.w,this.head.z.negate()));
    const endOfWash=cross.mul(1.45).add(this.front.mul(.35)).sin().mul(1.25).add(8.1);
    const wash=past.smoothstep(1.4,3.6).mul(float(1).sub(past.sub(endOfWash).smoothstep(-.5,1.5)))
      .mul(float(1).sub(cross.abs().smoothstep(6.2,9.6))).mul(float(1).sub(bedY.smoothstep(-42.8,-42.25))).mul(this.led);
    const rise=bedY.add(.19).sub(positionLocal.y.add(shift)).max(0).mul(wash);
    mat.positionNode=positionLocal.add(vec3(0,highWater?shift.add(rise):shift,0));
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
    const grazing=float(1).sub(facing.smoothstep(.065,.52));
    const glint=grazing.mul(.88).add(range.smoothstep(14,52).mul(.12)).clamp();
    const depth=positionWorld.y.sub(bedY).max(0);
    const froth=flow.a.add(small.a.mul(.53)).smoothstep(1.08,1.27)
      .mul(float(1).sub(depth.smoothstep(.38,1.48))).mul(.29);
    const breakwater=float(1).sub(positionWorld.z.sub(this.front).add(1.6).sub(flow.a).abs().mul(.45).clamp())
      .mul(this.crest.clamp()).mul(flow.a.add(small.a).smoothstep(.49,1.07))
      .mul(positionWorld.x.greaterThan(270).and(positionWorld.x.lessThan(760)).select(1,0));
    // Behind the wave the river is black, with torn foam on it in streaks that thin out.
    const trail=past.div(26).add(1).clamp().mul(past.lessThan(3).select(1,0)).mul(this.led).mul(positionWorld.y.lessThan(-41).select(1,0));
    const white=flow.a.mul(.7).add(small.a.mul(.8)).add(trail.mul(.62)).smoothstep(1.17,1.5).mul(trail.smoothstep(0,.35)).mul(.62);
    const film=tsl.varying(wash),threads=tsl.varying(past).add(flow.r.mul(.73)).add(small.b.mul(.22)).mul(6.7).sin().smoothstep(.85,.99).mul(flow.a.smoothstep(.35,.71)).mul(film);
    const foamBase=attribute('falls','float').mul(flow.a.add(small.a).smoothstep(.65,1.22)).add(breakwater).add(froth).add(white);
    const foam=(highWater?foamBase.add(threads.mul(.83)):foamBase).clamp();
    const slope=ripples.add(vec2(rain.mul(.15),rain.mul(-.21)));
    const shallow=mix(vec3(.028,.18,.146),vec3(.005,.039,.042),depth.mul(.52).clamp());
    const scatter=mix(shallow,vec3(.055,.123,.132),glint.mul(.49).add(slope.x.abs()).clamp());
    const muddy=z.greaterThan(this.start).and(z.lessThan(this.end)).and(positionLocal.x.greaterThan(270)).and(positionLocal.x.lessThan(760)).select(1,0).mul(highWater?this.silt.max(this.draw.smoothstep(.02,.2).mul(.86)):this.silt).clamp();
    const waterTint=mix(mix(scatter,mix(mix(vec3(.085,.056,.031),vec3(.034,.024,.015),this.led),vec3(.013,.017,.021),this.black),muddy),mix(vec3(.69,.8,.83),vec3(.34,.265,.185),muddy),foam);
    mat.normalNode=normalView.add(tsl.cameraViewMatrix.mul(tsl.vec4(slope.x,0,slope.y,0)).xyz).normalize();
    mat.roughnessNode=float(.096).add(foam.mul(.29)).add(muddy.mul(this.led.mul(-.22).add(.24)));
    const uv0=tsl.screenUV;
    const bend=slope.mul(.044).mul(depth.mul(.7).clamp()).mul(float(1).sub(range.smoothstep(18,68)));
    const displaced=uv0.add(bend).clamp(.001,.999);
    // Clamp the lookup back to the original UV at foreground silhouettes.
    const refracted=shared
      ?api.sceneColor(mix(uv0,displaced,api.sceneDistance(displaced).sub(tsl.positionView.z.negate()).smoothstep(.03,.24))).rgb
      :tsl.viewportSharedTexture(displaced).rgb;
    const optical=depth.mul(.58).add(depth.smoothstep(1.52,2.48).mul(2.1));
    const transmittance=mix(vec3(-.61,-.235,-.28),vec3(-3.4,-4.4,-6).mul(this.black.mul(1.6).add(1)),muddy).mul(optical).exp()
      .mul(float(1).sub(glint.mul(.87))).mul(float(1).sub(foam));
    const through=highWater?transmittance.mul(float(1).sub(film.mul(.62))):transmittance;
    const tint=highWater?mix(waterTint,mix(vec3(.123,.052,.018),vec3(.62,.48,.32),foam),film):waterTint;
    mat.colorNode=tint.mul(vec3(1).sub(through)).add(rain.mul(.055));
    mat.emissiveNode=refracted.mul(through).mul(small.a.sub(.5).mul(.42).add(1));
    mat.opacityNode=depth.smoothstep(0,.15).max(.24);
    const plants=new T.MeshStandardNodeMaterial({side:T.DoubleSide,roughness:.78});
    const flex=attribute('flex','float');
    // The wave combs it flat, and nobody swims through a meadow afterwards.
    const dry=reach.mul(t).mul(this.draw.div(3)).max(this.led).clamp();
    plants.colorNode=mix(attribute('color','vec3'),vec3(.05,.036,.022).mul(attribute('color','vec3').y.mul(1.9).add(.5)),dry);
    // Mission 7 lets the river out before anybody comes down there. The weed was still up to its knees in bright green ribbons, so it is under the mud until the water is back.
    const buried=highWater?this.draw.smoothstep(.02,.1).mul(z.greaterThan(this.start.sub(1)).and(z.lessThan(this.end)).select(4,0)):tsl.float(0);
    const blade=(t:typeof clock)=>{
      const flutter=positionLocal.x.mul(2.2).add(positionLocal.z.mul(.71)).sub(t.mul(2.7));
      // Without water it lies down in the mud, combed the way the river went. `flex` is the square of how far along a blade this is.
      const lying=flex.sqrt().mul(1.72).sin().mul(.54).mul(dry);
      return positionLocal.add(vec3(flutter.sin().mul(.13),flutter.cos().mul(.064),flutter.mul(.72).sin().mul(.074)).mul(flex).mul(float(1).sub(dry))).sub(vec3(0,lying.add(buried),0));
    };
    plants.positionNode=shared?api.moving(blade(clock),blade(api.environment.timePrevious)):blade(clock);
    plants.normalNode=tsl.cameraViewMatrix.mul(tsl.vec4(0,1,0,0)).xyz.normalize();
    if(shared && ctx.level?.mission.id==='05-still-water'){
      // The lake bed is several metres below the roof. At the moving edge
      // use the actual distance to the first solid surface instead. This
      // keeps a shoe under a thin layer of water visible through the wash.
      const {over,rim}=roofWash();
      const path=api.sceneDistance().add(tsl.positionView.z).max(0);
      const thin=over.mul(float(1).sub(path.smoothstep(.03,1.4))).mul(float(1).sub(glint.mul(.82))).mul(.74);
      const lace=rim.mul(flow.a.add(small.a.mul(.65)).smoothstep(.8,1.35)).mul(.62);
      mat.colorNode=mix(float(1).sub(thin).mul(mat.colorNode),vec3(.38,.49,.46),lace);
      mat.emissiveNode=mix(mat.emissiveNode,refracted.mul(vec3(.79,.93,.9)),thin).mul(float(1).sub(lace));
    }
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
      const mist:number[]=[],tex:number[]=[],flexes:number[]=[],ribbons:number[]=[];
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
          const count=reach?(ctx.tier==='low'?4:9):(ctx.tier==='low'?1:3);
          const [dx,dz]=currentDirection(z);
          for(let i=0;i<count;i++){
            const phase=seed*.01+i*2.39996;
            const a=x+Math.cos(phase)*.89,b=z+Math.sin(phase)*.89;
            const k=h.terrainHeight(a,b)-.025;
            const length=(reach?1.85:.8)+.65*Math.cos(phase*1.9);
            if(k>y-.27)continue;
            const steps=reach?4:2;
            for(let j=0;j<=steps;j++){
              const t=j/steps,ix=weed.length/3;
              const across=.21*Math.sin(phase+t*3.3)*t;
              const u=a+dx*t*length+dz*across,v=b+dz*t*length-dx*across;
              const ry=Math.min(y-.105,k+Math.sin(t*1.72)*(.56+.23*Math.cos(phase)));
              const width=(.058+.026*Math.sin(phase))*(1-.91*t);
              weed.push(u-dz*width,ry,v+dx*width,u+dz*width,ry+.013,v-dx*width);
              const green=(.13+.27*t)*(.87+.13*Math.sin(phase));
              tint.push(.23*green,green,.046,.38*green,green*1.2,.065);
              flexes.push(t*t,t*t);
              if(j)ribbons.push(ix-2,ix,ix-1,ix-1,ix,ix+1);
            }
          }
        }
        if(seed%(ctx.tier==='low'?61:27)===0 && y>bed[n]+.14){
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
        g.setAttribute('flex',new T.Float32BufferAttribute(flexes,1));g.setIndex(ribbons);
        g.computeVertexNormals();
        const leaves=new T.Mesh(g,plants);add(leaves,ctx.tier==='low'?42:65);
      }
      if(mist.length){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(mist,3));
        g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
        const plume=new T.Mesh(g,steam);plume.renderOrder=20;add(plume,160);
      }
    }
  }
  update(ctx:ClientContext,dt:number){
    this.drift.update(dt,ctx.camera.position,this.h);
    this.wake.visible=!this.h.flood.drawdown||this.h.flood.frontZ>95;
    const {x,z}=ctx.camera.position;
    const mist=Math.max(0,1-Math.abs(7-ctx.environment.hour)*.24);
    if(Math.hypot(x-this.lastX,z-this.lastZ)>18||Boolean(this.cold.value)!==Boolean(mist)){
      this.lastX=x;this.lastZ=z;
      for(const {mesh,range} of this.patches){
        const b=mesh.geometry.boundingSphere!;
        mesh.visible=(mesh.renderOrder!==20||mist>0)&&Math.hypot(b.center.x-x,b.center.z-z)<range+b.radius;
      }
    }
    const f=this.h.flood;
    this.start.value=f.startZ;this.end.value=f.endZ;this.front.value=f.frontZ;
    this.draw.value=f.drawdown;
    // The stage draws a crest above two metres, as one body. The river stays whole beneath it.
    this.led.value=head.on?1:0;this.black.value=head.cold;this.head.value.set(head.x,head.z,head.dx,head.dz);this.crest.value=head.on?0:f.crest;this.silt.value=f.frontZ>f.startZ?1:0;
    this.rain.value=['rain','storm'].includes(ctx.environment.weather)?1:0;
    this.cold.value=mist;
  }
}
