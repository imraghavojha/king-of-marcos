import * as T from 'three/webgpu';
import { Drift,wakes,currentDirection } from './current.ts';
import { api,shared } from './finish.ts';
import { tsl,type Node } from '../../render/tsl.ts';
import { pixelNoise } from '../../render/gpu.ts';
import { skyMirror } from '../../render/sky.ts';
import { frame } from '../../render/uniforms.ts';
const {Break,Fn,If,Loop,attribute,cameraPosition,float,mix,positionLocal,positionWorld,texture,time,uniform,reflect,vec2,vec3,vec4,normalView,uv}=tsl;
import type { ClientContext } from '../../core/context.ts';
import { PLAIN } from '../../render/quality.ts';
import { roomWater } from '../../render/room-water.ts';
import { aboveWater } from '../../render/under.ts';
import { inRooms,Ripples,roomNodes,roomsOf,stirred } from '../../render/waters.ts';
import type { HeightField } from '../../../shared/height.ts';

/** What the lake mirrors apart from the sky, less the sky that it hides. */
const shore=(slope:Node,tilt:Node,muddy:Node,steps:number):Node=>Fn(()=>{
  const p=positionWorld.toConst(),view=p.sub(cameraPosition).normalize().toConst(),n=vec3(slope.x.mul(.28),1,slope.y.mul(.28)).normalize().toConst();
  // How much it mirrors has to be what the light of the surface reckons with, wave by wave. Otherwise more sky is taken away than there was, and the water gets black holes.
  const full=vec3(tilt.x,1,tilt.y).normalize().toConst();
  const back=reflect(view,n).toConst(),way=vec3(back.x,back.y.max(.012),back.z).normalize().toConst(),share=view.dot(full).negate().clamp(0,1).oneMinus().pow(5).mul(.96).add(.04).mul(muddy.mul(-.6).add(1)).toConst();
  const sum=vec3(0).toVar();
  If(share.greaterThan(.05).and(cameraPosition.y.greaterThan(p.y)),()=>{
    const project=(q:Node):Node=>{const c=frame.viewProjection.mul(vec4(q,1)).toConst();return vec3(c.xy.div(c.w.max(1e-3)).mul(vec2(.5,-.5)).add(.5),c.w);};
    // Short steps near the surface and long ones far away, 1 to about 240 m.
    const noise=pixelNoise().toConst(),a=float(.2).toVar(),b=float(0).toVar(),grow=240**(1/steps);
    Loop(steps,({i}:Node)=>{
      const s=float(grow).pow(float(i).add(noise)).toConst(),q=project(p.add(way.mul(s))).toConst();
      If(q.z.lessThan(.05).or(q.x.min(q.y).lessThan(.003)).or(q.x.max(q.y).greaterThan(.997)),()=>{Break();});
      const past=q.z.sub(api.sceneDistance(q.xy.mul(frame.scale))).toConst();
      If(past.greaterThan(.02).and(past.lessThan(s.sub(a).mul(1.4).add(1))),()=>{b.assign(s);Break();});
      a.assign(s);
    });
    If(b.greaterThan(0),()=>{
      for(let k=0;k<4;k++){const m=a.add(b).mul(.5).toConst(),q=project(p.add(way.mul(m))).toConst(),over=q.z.greaterThan(api.sceneDistance(q.xy.mul(frame.scale))).toConst();a.assign(over.select(a,m));b.assign(over.select(m,b));}
      const q=project(p.add(way.mul(b))).toConst(),edge=q.xy.sub(.5).abs().toConst(),keep=edge.x.max(edge.y).smoothstep(.42,.495).oneMinus();
      sum.assign(api.sceneColor(q.xy.mul(frame.scale)).sub(skyMirror(reflect(view,full).mul(vec3(1,0,1)).add(vec3(0,reflect(view,full).y.max(.012),0)).normalize(),float(.096)).mul(.85)).mul(share).mul(keep));
    });
  });
  return sum;
})();

export class Springs {
  private rain=uniform(0);
  private cold=uniform(0);
  private start=uniform(0);
  private end=uniform(0);
  private front=uniform(0);
  private draw=uniform(0);
  private crest=uniform(0);
  /** A river that has just broken a dam is mud. */
  private silt=uniform(0);
  private h:HeightField;
  private drift:Drift;
  private wake:T.Mesh;
  private patches: {mesh:T.Mesh,range:number}[]=[];
  private rings:Ripples|null=null;
  private lastX=Infinity;
  private lastZ=Infinity;
  constructor(ctx:ClientContext,h:HeightField,detail:T.DataTexture) {
    this.h=h;
    this.drift=new Drift(ctx.scene);
    // `?plain=rooms` shows how it was without all this, to compare and to measure.
    const rooms=PLAIN.has('rooms')?[]:roomsOf(ctx.level?.mission.id),dens=rooms.map(roomNodes);
    if(shared&&ctx.tier!=='low'&&!PLAIN.has('rooms')){
      const rings=this.rings=new Ripples(rooms);
      api.render.addPass({name:'Rings',stage:'beforeOpaque',render:({renderer,camera,dt})=>rings.draw(renderer,camera.position,dt)});
    }
    if(shared&&rooms.length){const m=roomWater(ctx,rooms);ctx.scene.add(m);api.render.prepare(m);}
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
    // A lake between trees on a morning with fog is nearly smooth. A river is not.
    const calm=dens.length?.42:1,ripples=flow.rg.sub(.5).mul(.36*calm).add(small.gr.sub(.5).mul(.195*calm));
    const facing=view.y.abs().add(ripples.x).clamp();
    const grazing=float(1).sub(facing.smoothstep(.065,.52));
    const glint=grazing.mul(.88).add(range.smoothstep(14,52).mul(.12)).clamp();
    const depth=positionWorld.y.sub(attribute('bed','float')).max(0);
    const froth=flow.a.add(small.a.mul(.53)).smoothstep(1.08,1.27)
      .mul(float(1).sub(depth.smoothstep(.38,1.48))).mul(.29);
    const breakwater=float(1).sub(positionWorld.z.sub(this.front).add(1.6).sub(flow.a).abs().mul(.45).clamp())
      .mul(this.crest.clamp()).mul(flow.a.add(small.a).smoothstep(.49,1.07))
      .mul(positionWorld.x.greaterThan(270).and(positionWorld.x.lessThan(760)).select(1,0));
    const foam=attribute('falls','float').mul(flow.a.add(small.a).smoothstep(.65,1.22)).add(breakwater).add(froth).clamp();
    const slope=ripples.add(vec2(rain.mul(.15),rain.mul(-.21))).add(this.rings?stirred(p).yz:vec2(0));
    const shallow=mix(vec3(.028,.18,.146),vec3(.005,.039,.042),depth.mul(.52).clamp());
    const scatter=mix(shallow,vec3(.055,.123,.132),glint.mul(.49).add(slope.x.abs()).clamp());
    const muddy=z.greaterThan(this.start).and(z.lessThan(this.end)).and(positionLocal.x.greaterThan(270)).and(positionLocal.x.lessThan(760)).select(1,0).mul(this.silt).clamp();
    const waterTint=mix(mix(scatter,vec3(.085,.056,.031),muddy),mix(vec3(.69,.8,.83),vec3(.34,.265,.185),muddy),foam);
    mat.normalNode=normalView.add(tsl.cameraViewMatrix.mul(tsl.vec4(slope.x,0,slope.y,0)).xyz).normalize();
    mat.roughnessNode=float(.096).add(foam.mul(.29)).add(muddy.mul(.24));
    const uv0=tsl.screenUV;
    const bend=slope.mul(.044).mul(depth.mul(.7).clamp()).mul(float(1).sub(range.smoothstep(18,68)));
    const displaced=uv0.add(bend).clamp(.001,.999);
    // Clamp the lookup back to the original UV at foreground silhouettes.
    const refracted=shared
      ?api.sceneColor(mix(uv0,displaced,api.sceneDistance(displaced).sub(tsl.positionView.z.negate()).smoothstep(.03,.24))).rgb
      :tsl.viewportSharedTexture(displaced).rgb;
    const optical=depth.mul(.58).add(depth.smoothstep(1.52,2.48).mul(2.1));
    const transmittance=mix(vec3(-.61,-.235,-.28),vec3(-3.4,-4.4,-6),muddy).mul(optical).exp()
      .mul(float(1).sub(glint.mul(.87))).mul(float(1).sub(foam));
    mat.colorNode=waterTint.mul(vec3(1).sub(transmittance)).add(rain.mul(.055));
    const lit=refracted.mul(transmittance).mul(small.a.sub(.5).mul(.42).add(1));
    // The light of a surface mirrors nothing but sky. What stands on the far bank, hulls and people are found in the picture, and take the sky's place.
    mat.emissiveNode=shared&&ctx.tier!=='low'&&!PLAIN.has('rooms')?lit.add(shore(slope.mul(float(1).div(range.mul(.045).add(1))),slope,muddy,ctx.tier==='high'?12:7).mul(foam.oneMinus())):lit;
    // A crest above two metres is drawn by the stage, as one body. Here the surface leaves room for it.
    const parted=this.crest.greaterThan(2).and(z.lessThan(190)).and(z.greaterThan(this.front.sub(5))).and(z.lessThan(this.front.add(7))).and(muddy.greaterThan(.5));
    mat.opacityNode=tsl.select(parted,0,depth.smoothstep(0,.15).max(.24)).mul(dens.length?float(1).sub(inRooms(dens,p)):1);
    const plants=new T.MeshStandardNodeMaterial({side:T.DoubleSide,roughness:.78});
    const flex=attribute('flex','float');
    const dry=reach.mul(t).mul(this.draw.div(3)).clamp();
    plants.colorNode=mix(attribute('color','vec3'),vec3(.05,.036,.022).mul(attribute('color','vec3').y.mul(1.9).add(.5)),dry.max(muddy.mul(.8)));
    const blade=(t:typeof clock)=>{
      const flutter=positionLocal.x.mul(2.2).add(positionLocal.z.mul(.71)).sub(t.mul(2.7));
      // Without water it lies down in the mud, combed the way the river went. `flex` is the square of how far along a blade this is.
      const lying=flex.sqrt().mul(1.72).sin().mul(.54).mul(dry);
      return positionLocal.add(vec3(flutter.sin().mul(.13),flutter.cos().mul(.064),flutter.mul(.72).sin().mul(.074)).mul(flex).mul(float(1).sub(dry))).sub(vec3(0,lying,0));
    };
    plants.positionNode=shared?api.moving(blade(clock),blade(api.environment.timePrevious)):blade(clock);
    plants.normalNode=tsl.cameraViewMatrix.mul(tsl.vec4(0,1,0,0)).xyz.normalize();
    const steam=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:T.DoubleSide});
    steam.forceSinglePass=true;
    steam.colorNode=vec3(.77,.83,.84);
    const haze=texture(detail,positionWorld.xz.mul(.083).add(vec2(time.mul(.026),0)));
    steam.positionNode=positionLocal.add(vec3(time.mul(.4).add(positionLocal.x).sin().mul(.56),0,0));
    steam.opacityNode=float(1).sub(uv().sub(.5).length().mul(2)).clamp().pow(2)
      .mul(haze.a).mul(this.cold).mul(.26).mul(shared?aboveWater():1).mul(dens.length?float(1).sub(inRooms(dens,positionWorld.xz)):1);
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
          const count=reach?(ctx.tier==='low'?4:9):(ctx.tier==='low'?2:7);
          const [dx,dz]=reach?currentDirection(z):[.62,-.38];
          // A room and what stands around it bring their own plants.
          if(!rooms.some((r)=>Math.hypot(x-r.x,z-r.z)<11))for(let i=0;i<count;i++){
            const phase=seed*.01+i*2.39996;
            const spread=reach?.89:.34*Math.sqrt((i+.5)/count);
            const a=x+Math.cos(phase)*spread,b=z+Math.sin(phase)*spread;
            const k=h.terrainHeight(a,b)-.025;
            const length=reach?1.85+.65*Math.cos(phase*1.9):.22+.16*Math.cos(phase*1.9);
            if(k>y-.27)continue;
            // In a river it lies along the current. In the lake it stands, and only leans.
            const rise=reach?.56+.23*Math.cos(phase):Math.min(.55+.5*((seed>>>7)%100)/100+.35*Math.cos(phase*2.3),(y-k)*.86);
            const steps=reach?4:5,twist=phase*1.3;
            for(let j=0;j<=steps;j++){
              const t=j/steps,ix=weed.length/3;
              const across=.21*Math.sin(phase+t*3.3)*t*(reach?1:.5);
              const run=reach?t:t*t;
              const u=a+dx*run*length+dz*across,v=b+dz*run*length-dx*across;
              const ry=Math.min(y-.105,k+Math.sin(t*(reach?1.72:1.45))*rise);
              const width=reach?(.058+.026*Math.sin(phase))*(1-.91*t):(.013+.007*Math.sin(phase))*(t<.7?1:Math.sqrt((1-t)/.3))+.0006;
              const wx=reach?dz:Math.sin(twist+t*.8),wz=reach?-dx:Math.cos(twist+t*.8);
              weed.push(u-wx*width,ry,v-wz*width,u+wx*width,ry+(reach?.013:0),v+wz*width);
              const green=reach?(.13+.27*t)*(.87+.13*Math.sin(phase)):(.045+.13*t)*(.85+.25*Math.sin(phase*3.1));
              const old=reach?.23:.42+.5*Math.max(0,Math.sin(phase*5.3));
              tint.push(old*green,green,.046,(old+.15)*green,green*1.2,.05);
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
    this.rings?.watch(ctx.snapshot,ctx.camera.position,ctx.local?.position??null,ctx.local?.state.id??-1,(x,z)=>ctx.level?.world.waterHeight(x,z)??-1e4,api.environment.time.value as number,dt,this.rings.drips(ctx.camera.position,api.environment.time.value as number,dt));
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
    this.draw.value=f.drawdown;this.crest.value=f.crest;this.silt.value=f.frontZ>f.startZ?1:0;
    this.rain.value=['rain','storm'].includes(ctx.environment.weather)?1:0;
    this.cold.value=mist;
  }
}
