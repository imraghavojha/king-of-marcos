import * as T from 'three/webgpu';
import { attribute, float, mix, positionView, screenSize, screenUV, smoothstep, uniform, uv, varying, vec2, vec3 } from 'three/tsl';
import type { Vec3 } from '../../shared/types.ts';
import type { ClientContext } from '../core/context.ts';
import { lighting } from './lighting.ts';
import { TILE, type Particles } from './particles.ts';
import { settling, worn } from './wear.ts';

/** 0 at the hip, 1 aiming. */
const aiming=uniform(0);
/**
 * Whoever plays must see what he shoots at. Between the lens and the point he aims at every cloud thins out first, and right in front of
 * the lens there is none. Far away nothing changes.
 */
export const openView=():T.Node<'float'>=>{
  const far=positionView.z.negate(),off=screenUV.sub(.5).mul(vec2(screenSize.x.div(screenSize.y),1)).length();
  const centre=mix(mix(float(.5),float(.16),aiming),float(1),smoothstep(.05,.34,off));
  return smoothstep(.9,5.5,far).mul(mix(centre,float(1),smoothstep(7,17,far)));
};

/** Share of the picture that dust may cover for longer than a moment. */
const MOST=.3;
class Wisp {
  pos=new T.Vector3(); vel=new T.Vector3(); tint=new T.Color();
  age=0; life=0; size=0; growth=0; alpha=0; drag=2; gravity=0; wind=.6; seed=0; long=1; censer=-1;
  /** It belongs to a fallen house: it hangs, and only wears off where the player stands. */
  stays=false;
}

/** Dust and thin smoke of a fight: torn, drawn out along the way it flies, light through its thin parts, gone in a second or two. */
export class Haze {
  private readonly slots:Wisp[];
  private readonly mesh:T.InstancedMesh|null=null;
  private readonly form!:T.InstancedBufferAttribute;
  private readonly look!:T.InstancedBufferAttribute;
  private readonly sun!:T.InstancedBufferAttribute;
  private readonly m=new T.Matrix4();
  private readonly right=new T.Vector3();
  private readonly up=new T.Vector3();
  private readonly back=new T.Vector3();
  private readonly along=new T.Vector3();
  private readonly side=new T.Vector3();
  private readonly to=new T.Vector3();
  private cursor=0;
  private full=0;
  private readonly ctx:ClientContext;
  private readonly particles:Particles;
  /** Share of the picture under dust in the last frame, each cloud weighed by how dense it still is. */
  cover=0;
  constructor(ctx:ClientContext,particles:Particles) {
    this.ctx=ctx;this.particles=particles;
    const api=lighting(ctx), most=ctx.tier==='low'?0:ctx.tier==='high'?260:150;
    this.slots=Array.from({length:most},()=>new Wisp());
    // The simple renderer of the weak machines has no such shader. There the torn sprites do it.
    if(!most||!api)return;
    const geo=new T.PlaneGeometry(2,2);
    this.form=new T.InstancedBufferAttribute(new Float32Array(most*4),4).setUsage(T.DynamicDrawUsage) as T.InstancedBufferAttribute;
    this.look=new T.InstancedBufferAttribute(new Float32Array(most*4),4).setUsage(T.DynamicDrawUsage) as T.InstancedBufferAttribute;
    this.sun=new T.InstancedBufferAttribute(new Float32Array(most*3),3).setUsage(T.DynamicDrawUsage) as T.InstancedBufferAttribute;
    geo.setAttribute('hazeForm',this.form);geo.setAttribute('hazeLook',this.look);geo.setAttribute('hazeSun',this.sun);
    const form=varying(attribute('hazeForm','vec4')),look=varying(attribute('hazeLook','vec4')),sunward=varying(attribute('hazeSun','vec3')),toward=sunward.xy;
    const noise=api.surfaceNoise,p=uv().sub(.5).mul(2);
    // form: age 0..1, seed, how long it is drawn out, metres across.
    const coarse=form.w.mul(.055).clamp(.12,.5),drift=form.x.mul(.16);
    const density=(q:T.Node<'vec2'>)=>{
      const at=q.mul(vec2(form.z.reciprocal().mul(1.15),1)).mul(coarse).add(form.y);
      const big=noise(at.add(vec2(drift,0))).r,mid=noise(at.mul(2.9).sub(vec2(drift.mul(1.7),drift))).g,small=noise(at.mul(8.3).add(drift.mul(2.2))).b;
      // The dust of a house is one body: fewer and softer holes, so that it hides what is still falling behind it.
      const torn=big.mul(1.25).add(mid.mul(mix(float(.8),float(.5),sunward.z))).add(small.mul(mix(float(.38),float(.2),sunward.z))).sub(mix(float(1.21),float(.72),sunward.z));
      return float(1).sub(q.dot(q)).mul(1.05).add(torn.mul(1.75));
    };
    const body=density(p).sub(form.x.mul(.95)).toConst(),nearSun=density(p.add(toward.mul(.2))).sub(form.x.mul(.95));
    const solid=smoothstep(0,.95,body).toConst();
    // Bright where it gets thinner towards the light, dark in the middle, and shining through at the edges.
    const thin=smoothstep(-.38,.5,body.sub(nearSun)).mul(solid.mul(.5).oneMinus()).add(solid.oneMinus().mul(.3)).clamp(.05,1);
    // In a cloud as wide as a street the light goes round many times. Its dark sides are never black.
    const lit=mix(thin,thin.mul(.5).add(.4),sunward.z);
    const mat=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false});
    mat.name='haze';mat.lights=false;
    mat.colorNode=api.smokeLight(look.xyz,lit);
    mat.opacityNode=solid.mul(smoothstep(1,.62,p.length())).mul(look.w).mul(api.softEdge(.8)).mul(mix(openView(),smoothstep(.6,4.6,positionView.z.negate()),sunward.z));
    this.mesh=new T.InstancedMesh(geo,mat,most);
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.mesh.frustumCulled=this.mesh.visible=false;
    this.mesh.renderOrder=20;this.mesh.name='haze';
    ctx.scene.add(this.mesh);
  }

  /** `long`: how far it is drawn out along the way it flies. Everything else can be set on what comes back. */
  puff(pos:Vec3|T.Vector3,vel:Vec3,size:number,life:number,tint:number,alpha:number,growth=1,long=1.6) {
    if(!this.mesh) {
      const at:Vec3=pos instanceof T.Vector3?[pos.x,pos.y,pos.z]:pos,p=this.particles.emit(TILE.smoke,at,tint,size,life*.9,alpha*.7);
      p.vel.fromArray(vel);p.growth=growth;p.drag=2.2;p.wind=.6;
      return p;
    }
    const w=this.slots[this.cursor];this.cursor=(this.cursor+1)%this.slots.length;
    if(pos instanceof T.Vector3)w.pos.copy(pos);else w.pos.fromArray(pos);
    w.vel.fromArray(vel);w.tint.setHex(tint);
    w.size=size;w.life=life;w.age=0;w.alpha=alpha;w.growth=growth;w.long=long;w.drag=2.4;w.gravity=0;w.wind=.6;w.censer=-1;w.stays=false;
    w.seed=this.particles.random.next()*7;
    return w;
  }
  /**
   * A house has come down. A front of dust rolls out over the ground on every side, as far as the next wall, and then hangs between the
   * houses for eight to ten seconds with the light standing in it. `reach`: half the width of what fell.
   */
  collapse(at:Vec3,reach:number,tint:number,pale:number) {
    const now=performance.now();
    if(now-this.fell<900&&this.at.distanceTo(this.to.fromArray(at))<16)return;
    this.fell=now;this.at.fromArray(at);
    const r=this.particles.random,few=this.mesh?1:.5,world=this.ctx.world,rain=this.ctx.environment.weather==='rain'||this.ctx.environment.weather==='storm'?.3:1;
    // First the front, then what fills the street behind it: without the second a ring runs away and leaves clear air in the middle.
    const front=Math.round(16*few),body=Math.round(20*few);
    for(let i=0;i<front+body;i++) {
      const first=i<front,a=first?(i+r.next()*.8)*6.283/front:i*2.4+r.next()*.5,dx=Math.cos(a),dz=Math.sin(a),drag=first?.62:.5,edge=reach*(first?.5:.25+r.next()*.4);
      // Looked for at the height of a van's roof: walls stop it, parked cars do not.
      const free=Math.min(19,(world.raycast([at[0]+dx*edge,at[1]+2.4,at[2]+dz*edge],[dx,0,dz],20)?.distance??20)+edge),share=first?1:Math.sqrt((i-front+.5)/body)*.8,out=Math.max(1.5,free-2)*drag*share;
      const w=this.puff([at[0]+dx*edge,at[1]+.9+r.next()*(first?.9:1.6),at[2]+dz*edge],[dx*out,.12+r.next()*.2,dz*out],first?3.4+r.next():3.8+r.next()*1.4,12+r.next()*2.5,i%3?pale:tint,(first?.62+r.next()*.14:.5+r.next()*.14)*rain,first?5.5+r.next()*2.5:4.5+r.next()*2.5,1.4);
      w.drag=drag;w.wind=.25;w.age=-r.next()*(first?.12:.5);if(w instanceof Wisp)w.stays=true;
    }
    for(let i=0,n=Math.round(8*few);i<n;i++) {
      const a=r.next()*6.283,out=reach*(.3+r.next()*1.1);
      const w=this.puff([at[0]+Math.cos(a)*out,at[1]+2+r.next()*5,at[2]+Math.sin(a)*out],[Math.cos(a)*1.4,.5+r.next()*.4,Math.sin(a)*1.4],5.5+r.next()*2,12+r.next()*2.5,i%2?pale:tint,(.5+r.next()*.12)*rain,6+r.next()*2.5,1.25);
      w.drag=.45;w.wind=.5;w.age=-.2-r.next()*.5;if(w instanceof Wisp)w.stays=true;
    }
  }
  private fell=-1e9;
  private readonly at=new T.Vector3();
  disperse(id:number) { for(const w of this.slots)if(w.censer===id)w.age=Math.max(w.age,w.life-.25); }
  reset() { this.cursor=this.full=this.cover=0;for(const w of this.slots)w.age=w.life=0;if(this.mesh){this.mesh.count=0;this.mesh.visible=false;} }

  update(dt:number) {
    const {camera,environment,local,scene}=this.ctx;void scene;
    aiming.value=local?.zoom??0;
    if(!this.mesh)return;
    const api=lighting(this.ctx)!,sun=api.environment.sunDirection.value as T.Vector3,rain=Number(api.environment.rain.value);
    const {right,up,back,along,side,to,m}=this;
    right.set(1,0,0).applyQuaternion(camera.quaternion);up.set(0,1,0).applyQuaternion(camera.quaternion);back.crossVectors(right,up);
    // More dust than a fight can bear wears off faster, the more there is.
    this.full=this.cover>MOST?this.full+dt:Math.max(0,this.full-dt*2);
    const hurry=1+(this.full>.5?Math.min(5,(this.cover/MOST-.8)*3):0);
    const tall=2*Math.tan(camera.fov*Math.PI/360);
    let n=0,cover=0;
    for(const w of this.slots) {
      if(w.age>=w.life)continue;
      const t=w.age/w.life;
      if(w.age>=0) {
        const size=(w.size+w.growth*(1-(1-t)**2))*.5,fade=w.stays?settling(t):worn(t)*Math.min(1,.3+w.age*14);
        // Its long side lies along the way it flies, as far as one can see that from here.
        const vx=w.vel.dot(right),vy=w.vel.dot(up),v=Math.hypot(vx,vy),s=1+(w.long-1)*Math.min(1,v/2.5+.25);
        if(v>.05)along.copy(right).multiplyScalar(vx/v).addScaledVector(up,vy/v);else along.copy(right);
        side.crossVectors(back,along);
        m.makeBasis(along,side,back);m.scale(to.set(size*s,size,1));m.setPosition(w.pos);
        this.mesh.setMatrixAt(n,m);
        // What hangs between houses opens slowly. Its share of holes grows with its age, so it is told a smaller one.
        this.form.setXYZW(n,w.stays?.1+t*.34:t,w.seed,s,size*2);
        this.look.setXYZW(n,w.tint.r,w.tint.g,w.tint.b,w.alpha*fade);
        this.sun.setXYZ(n,sun.dot(along),sun.dot(side),w.stays?1:0);
        n++;
        to.copy(w.pos).sub(camera.position);
        const far=-to.dot(back);
        if(far>1) { const h=2*size/(far*tall);if(Math.abs(to.dot(up))/(far*tall)<.5+h&&Math.abs(to.dot(right))/(far*tall*camera.aspect)<.5+h)if(!w.stays)cover+=Math.min(1,h*h*s*.6/camera.aspect)*w.alpha*fade; }
      }
      // Round the player it thins first, and from there outwards.
      if(w.stays)w.age+=dt*(1+rain*1.5+.9*Math.max(0,1-Math.max(0,w.pos.distanceTo(camera.position)-w.size)/14)*Math.min(1,Math.max(0,w.age-2.5)));
      else w.age+=dt*hurry*(1+rain*.7);
      w.pos.addScaledVector(w.vel,dt);
      w.pos.x+=environment.wind[0]*dt*w.wind;w.pos.z+=environment.wind[2]*dt*w.wind;
      w.vel.multiplyScalar(1/(1+dt*w.drag));
      // Rain beats it down.
      w.vel.y-=(w.gravity+rain*1.8)*dt;
    }
    this.cover=cover;
    this.mesh.count=n;this.mesh.visible=n>0;
    if(n)this.form.needsUpdate=this.look.needsUpdate=this.sun.needsUpdate=this.mesh.instanceMatrix.needsUpdate=true;
  }
}
