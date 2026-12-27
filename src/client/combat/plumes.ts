import * as T from 'three/webgpu';
import { attribute, color, float, mix, positionView, positionWorld, smoothstep, texture, uniform, uv, vec2 } from 'three/tsl';
import type { Vec3 } from '../../shared/types.ts';
import type { ClientContext } from '../core/context.ts';
import { clear } from './clear.ts';
import { lighting } from './lighting.ts';
import { loadSheet } from './particles.ts';
import densityUrl from './plume.png';
import flowUrl from './motion.png';

class Lobe {
  pos=new T.Vector3();
  censer=-1; rise=0; age=0; life=0; size=0; heat=0; wind=0; start=0; flip=1; /** 1 hides what is behind it, less lets a fight be seen through it. */ body=1;
  tint=new T.Color();
}

/** The bake stores opposing incident-light transmittance, temperature and opacity.
 * Motion stores the density-weighted projected flow in voxels per substep. */
export class Plumes {
  private readonly slots:Lobe[];
  private readonly mesh:T.InstancedMesh;
  private readonly frame:T.InstancedBufferAttribute;
  private readonly tint:T.InstancedBufferAttribute;
  private readonly transform=new T.Object3D();
  private readonly right=new T.Vector3();
  private readonly sun=new T.Vector3();
  private readonly side=uniform(.5);
  private readonly level=uniform(1);
  private readonly ctx:ClientContext;
  private readonly api;
  readonly ready:Promise<unknown>;
  private cursor=0;
  private light?:T.DirectionalLight;
  constructor(ctx:ClientContext) {
    this.ctx=ctx;
    const api=this.api=lighting(ctx);
    const capacity=ctx.tier==='low'?36:84;
    this.slots=Array.from({length:capacity},()=>new Lobe());
    const geo=new T.PlaneGeometry();
    this.frame=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4);
    this.tint=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3);
    geo.setAttribute('phaseHeatFadeFlip',this.frame);
    geo.setAttribute('sootColor',this.tint);
    const mat=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false});
    mat.name="plumes"; mat.lights=false; mat.userData.inDust=true;
    const sheets=[loadSheet(ctx,densityUrl),loadSheet(ctx,flowUrl)], [{map:smoke},{map:flow}]=sheets;
    mat.userData.lean={kind:"plume",map:smoke};
    this.ready=Promise.all(sheets.map(s=>s.ready));
    const state=attribute('phaseHeatFadeFlip','vec4');
    const frame=state.x.floor(), blend=state.x.fract();
    const st=vec2(uv().x.sub(.5).mul(state.w).add(.5),uv().y);
    const tile=(f:T.Node<'float'>)=>vec2(f.mod(8),float(5).sub(f.div(8).floor()));
    const a=tile(frame), b=tile(frame.add(1));
    const sheet=vec2(8,6);
    const displacement=texture(flow,st.add(a).div(sheet)).ra.sub(.5).mul(16/96);
    const prev=texture(smoke,st.sub(displacement.mul(blend)).clamp(.008,.992).add(a).div(sheet));
    const next=texture(smoke,st.add(displacement.mul(blend.oneMinus())).clamp(.008,.992).add(b).div(sheet));
    const gas=mix(prev,next,blend);
    const transmittance=mix(gas.r,gas.g,this.side.mul(state.w).add(.5));
    const tint=attribute('sootColor','vec3');
    // Lit on the side toward the sun, dark in the core. The bake is soft, so its middle tones are pulled apart.
    const toSun=smoothstep(.06,.8,transmittance);
    const ash=api?api.smokeLight(tint,toSun):tint.mul(this.level).mul(transmittance.mul(1.24).add(.18));
    const ember=gas.b.mul(state.y.max(0));
    // A column over a fire stands in the flames: its foot glows until it has climbed out of their light. A negative heat says how much.
    const foot=uv().y.oneMinus().clamp().pow(2.2).mul(gas.a).mul(state.y.negate().max(0));
    mat.colorNode=ash.add(color(0xff9a35).mul(ember.pow(1.65).mul(2.4))).add(color(0xff9438).mul(foot.mul(.6)));
    // Thin parts go first as it fades, and a cloud around the camera never becomes a wall.
    const worn=smoothstep(state.z.oneMinus().mul(.62),state.z.oneMinus().mul(.62).add(.38),gas.a).mul(gas.a).mul(state.z.mul(1.6).min(1));
    const lens=smoothstep(1,8,positionView.z.negate());
    mat.opacityNode=worn.mul(lens).mul(clear(positionWorld)).mul(state.y.lessThan(0).select(smoothstep(.03,.34,uv().y),1)).mul(api?api.softEdge(.48):float(1));
    this.mesh=new T.InstancedMesh(geo,mat,capacity);
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.mesh.frustumCulled=this.mesh.visible=false;
    // Behind the explosion it comes from.
    this.mesh.renderOrder=17;
    ctx.scene.add(this.mesh);
  }
  spawn(pos:Vec3,size:number,life:number,tint:number,heat:number,seed:number,wind=.36,start=0) {
    const p=this.slots[this.cursor];
    this.cursor=(this.cursor+1)%this.slots.length;
    p.censer=-1;p.rise=0;p.body=1;p.age=0;p.life=life;p.size=size;p.heat=heat;p.wind=wind;p.start=start;
    p.tint.setHex(tint);p.pos.fromArray(pos);p.flip=seed&1?1:-1;
    return p;
  }
  disperse(id:number){
    for(const p of this.slots) if(p.censer===id && p.life>p.age) {
      p.age=Math.max(p.age,p.life-.23);
      p.wind=.22;
    }
  }
  reset(){
    this.cursor=this.mesh.count=0;this.mesh.visible=false;
    for(const p of this.slots)p.age=p.life=0;
  }
  update(dt:number) {
    const {camera,environment,scene}=this.ctx;
    if (!this.api && !this.light) this.light=scene.getObjectByProperty('isDirectionalLight',true) as T.DirectionalLight|undefined;
    if (this.api) this.sun.copy(this.api.environment.sunDirection.value);
    else if (this.light) this.sun.subVectors(this.light.position,this.light.target.position).normalize();
    this.right.set(1,0,0).applyQuaternion(camera.quaternion);
    this.side.value=this.right.dot(this.sun)*.5;
    this.level.value=Math.min(1.2,.055+(this.light?.intensity??1)*.33);
    const obj=this.transform;
    this.mesh.count=0;
    for(const p of this.slots) {
      if(p.life<=p.age) continue;
      // Still to come.
      if(p.age<0) {p.age+=dt;continue;}
      const t=p.age/p.life, i=this.mesh.count++;
      // Rapid pressure expansion gives way to a slower rising plume.
      const phase=p.start+(46.99-p.start)*Math.pow(t,.68);
      const size=p.size*(.86+(p.rise?1.13:.28)*t);
      obj.quaternion.copy(camera.quaternion);
      obj.position.copy(p.pos);
      const drift=p.wind*p.age*(p.rise?.48+.52*t:t);
      obj.position.y+=p.rise?p.size*.31+p.rise*(1-Math.exp(-.055*p.age))/.055:size*(.41+.21*t*t);
      obj.position.x+=environment.wind[0]*drift;
      obj.position.z+=environment.wind[2]*drift;
      obj.scale.set(size,size,1);
      obj.updateMatrix();
      this.mesh.setMatrixAt(i,obj.matrix);
      // Whoever stands in it sees through it: a cloud thins out before its middle reaches the camera. Several on top of each other would be plain black.
      const near=(obj.position.distanceTo(camera.position)/(size*.5)-.4)/.75,open=near>=1?1:near<=0?0:near*near*(3-2*near);
      this.frame.setXYZW(i,phase,p.rise?Math.min(-.001,-1.1*Math.exp(-p.age/1.1)):p.heat,(p.rise?Math.min(1,(1-t)*3.7,.15+p.age*1.4)*p.body:Math.min(1,1.25*(1-t)))*open,p.flip);
      // Dust loses its colour as it thins out.
      const grey=(p.tint.r*.21+p.tint.g*.72+p.tint.b*.07),pale=p.rise?0:.25+.5*t;
      this.tint.setXYZ(i,p.tint.r+(grey-p.tint.r)*pale,p.tint.g+(grey-p.tint.g)*pale,p.tint.b+(grey-p.tint.b)*pale);
      p.age+=dt;
    }
    this.mesh.visible=this.mesh.count>0;
    if (this.mesh.visible) this.frame.needsUpdate=this.tint.needsUpdate=this.mesh.instanceMatrix.needsUpdate=true;
  }
}
