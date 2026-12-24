import * as T from 'three/webgpu';
import { attribute, float, mix, positionView, screenSize, screenUV, smoothstep, uniform, uv, varying, vec2, vec3 } from 'three/tsl';
import type { Vec3 } from '../../shared/types.ts';
import type { ClientContext } from '../core/context.ts';
import { lighting } from './lighting.ts';
import { TILE, type Particles } from './particles.ts';
import { worn } from './wear.ts';

/** 0 at the hip, 1 aiming. */
const aiming=uniform(0);
/**
 * Whoever plays must see what he shoots at. Between the lens and the point he aims at every cloud thins out first, and right in front of
 * the lens there is none. Far away nothing changes.
 */
export const openView=():T.Node<'float'>=>{
  const far=positionView.z.negate(),off=screenUV.sub(.5).mul(vec2(screenSize.x.div(screenSize.y),1)).length();
  const centre=mix(mix(float(.5),float(.16),aiming),float(1),smoothstep(.05,.34,off));
  return smoothstep(.9,5.5,far).mul(mix(centre,float(1),smoothstep(14,34,far)));
};

/** Share of the picture that dust may cover for longer than a moment. */
const MOST=.3;
class Wisp {
  pos=new T.Vector3(); vel=new T.Vector3(); tint=new T.Color();
  age=0; life=0; size=0; growth=0; alpha=0; drag=2; gravity=0; wind=.6; seed=0; long=1; censer=-1;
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
    this.sun=new T.InstancedBufferAttribute(new Float32Array(most*2),2).setUsage(T.DynamicDrawUsage) as T.InstancedBufferAttribute;
    geo.setAttribute('hazeForm',this.form);geo.setAttribute('hazeLook',this.look);geo.setAttribute('hazeSun',this.sun);
    const form=varying(attribute('hazeForm','vec4')),look=varying(attribute('hazeLook','vec4')),toward=varying(attribute('hazeSun','vec2'));
    const noise=api.surfaceNoise,p=uv().sub(.5).mul(2);
    // form: age 0..1, seed, how long it is drawn out, metres across.
    const coarse=form.w.mul(.055).clamp(.12,.5),drift=form.x.mul(.16);
    const density=(q:T.Node<'vec2'>)=>{
      const at=q.mul(vec2(form.z.reciprocal().mul(1.15),1)).mul(coarse).add(form.y);
      const big=noise(at.add(vec2(drift,0))).r,mid=noise(at.mul(2.9).sub(vec2(drift.mul(1.7),drift))).g,small=noise(at.mul(8.3).add(drift.mul(2.2))).b;
      return float(1).sub(q.dot(q)).mul(1.05).add(big.mul(1.25).add(mid.mul(.8)).add(small.mul(.38)).sub(1.21).mul(1.75));
    };
    const body=density(p).sub(form.x.mul(.95)).toConst(),nearSun=density(p.add(toward.mul(.2))).sub(form.x.mul(.95));
    const solid=smoothstep(0,.95,body).toConst();
    // Bright where it gets thinner towards the light, dark in the middle, and shining through at the edges.
    const lit=smoothstep(-.38,.5,body.sub(nearSun)).mul(solid.mul(.5).oneMinus()).add(solid.oneMinus().mul(.3)).clamp(.05,1);
    const mat=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false});
    mat.name='haze';mat.lights=false;
    mat.colorNode=api.smokeLight(look.xyz,lit);
    mat.opacityNode=solid.mul(smoothstep(1,.62,p.length())).mul(look.w).mul(api.softEdge(.8)).mul(openView());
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
    w.size=size;w.life=life;w.age=0;w.alpha=alpha;w.growth=growth;w.long=long;w.drag=2.4;w.gravity=0;w.wind=.6;w.censer=-1;
    w.seed=this.particles.random.next()*7;
    return w;
  }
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
        const size=(w.size+w.growth*(1-(1-t)**2))*.5,fade=worn(t)*Math.min(1,.3+w.age*14);
        // Its long side lies along the way it flies, as far as one can see that from here.
        const vx=w.vel.dot(right),vy=w.vel.dot(up),v=Math.hypot(vx,vy),s=1+(w.long-1)*Math.min(1,v/2.5+.25);
        if(v>.05)along.copy(right).multiplyScalar(vx/v).addScaledVector(up,vy/v);else along.copy(right);
        side.crossVectors(back,along);
        m.makeBasis(along,side,back);m.scale(to.set(size*s,size,1));m.setPosition(w.pos);
        this.mesh.setMatrixAt(n,m);
        this.form.setXYZW(n,t,w.seed,s,size*2);
        this.look.setXYZW(n,w.tint.r,w.tint.g,w.tint.b,w.alpha*fade);
        this.sun.setXY(n,sun.dot(along),sun.dot(side));
        n++;
        to.copy(w.pos).sub(camera.position);
        const far=-to.dot(back);
        if(far>1) { const h=2*size/(far*tall);if(Math.abs(to.dot(up))/(far*tall)<.5+h&&Math.abs(to.dot(right))/(far*tall*camera.aspect)<.5+h)cover+=Math.min(1,h*h*s*.6/camera.aspect)*w.alpha*fade; }
      }
      w.age+=dt*hurry*(1+rain*.7);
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
