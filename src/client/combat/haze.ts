import * as T from 'three/webgpu';
import { attribute, cameraPosition, float, mix, positionView, positionWorld, screenSize, screenUV, smoothstep, uniform, uv, varying, vec2, vec3 } from 'three/tsl';
import type { Vec3 } from '../../shared/types.ts';
import type { ClientContext } from '../core/context.ts';
import { clear, clearing } from './clear.ts';
import { lighting } from './lighting.ts';
import { EARTH, Pall, greyer, type Roll } from './pall.ts';
import { arrives, reached } from '../../shared/gust.ts';
import { TILE, type Particles } from './particles.ts';
import { Veil } from './veil.ts';
import { settling, worn } from './wear.ts';
import { frame } from '../render/uniforms.ts';

/** 0 at the hip, 1 aiming. */
const aiming=uniform(0);
/** Metres before the lens up to where dust is thinner: 5.5, and more while something large comes down behind it. */
const opens=uniform(5.5);
/** 1 while the dust of a house stands. Its light is grey, and a small cloud in the last sun glowed orange through it. */
export const dull=uniform(0);
/**
 * Whoever plays must see what he shoots at. Between the lens and the point he aims at every cloud thins out first, and right in front of
 * the lens there is none. Far away nothing changes.
 */
export const openView=():T.Node<'float'>=>{
  const far=positionView.z.negate(),off=/* At a lowered resolution the picture fills only a part of its target. */screenUV.div(frame.scale).sub(.5).mul(vec2(screenSize.x.div(screenSize.y),1)).length();
  const centre=mix(mix(float(.5),float(.16),aiming),float(1),smoothstep(.05,.34,off));
  return smoothstep(.9,opens,far).mul(mix(centre,float(1),smoothstep(7,17,far)));
};

/** The front of a fallen house whose half is so wide. The simulation knows the same one (HOUSE in sim/gust.ts). */
const HOUSE=(wide:number):Roll&{speed:number}=>({far:22,speed:12,high:12,wide});
/** Share of the picture that dust may cover for longer than a moment. */
const MOST=.3;
class Wisp {
  pos=new T.Vector3(); vel=new T.Vector3(); tint=new T.Color();
  age=0; life=0; size=0; growth=0; alpha=0; drag=2; gravity=0; wind=.6; seed=0; long=1; censer=-1;
  /** It belongs to a fallen house: it hangs, and only wears off where the player stands. */
  stays=false;
  /** Smoke out of a pot: torn and in uneven pieces. With `stays` it hangs as well, without it is what a petrol fire leaves in the air. */
  pot=false;
  /** Like `stays`, but brown: dust that runs along the ground or is pressed out between two floors. */
  earth=false;
}

/** Share of a cloud the dome lets through below which it is not drawn. Up to twice as much it comes in softly, so none pops up. */
const FAINT=.025,smoothly=(x:number)=>{const k=Math.min(1,Math.max(0,x));return k*k*(3-2*k);};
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
  /** The air of a fallen house. Two, because mission 1 has two falls and the first is still in the air. None on Low. */
  private readonly palls:Pall[]=[];
  /** Share of the picture under dust in the last frame, each cloud weighed by how dense it still is. */
  cover=0;
  constructor(ctx:ClientContext,particles:Particles) {
    this.ctx=ctx;this.particles=particles;
    const api=lighting(ctx), most=ctx.tier==='low'?0:ctx.tier==='high'?260:150;
    this.slots=Array.from({length:most},()=>new Wisp());
    if(!most)this.veil=new Veil(ctx);
    // The simple renderer of the weak machines has no such shader. There the torn sprites and a veil do it.
    if(!most||!api)return;
    if(api.render.shapes)this.palls.push(new Pall(ctx),new Pall(ctx));
    const geo=new T.PlaneGeometry(2,2);
    this.form=new T.InstancedBufferAttribute(new Float32Array(most*4),4).setUsage(T.DynamicDrawUsage) as T.InstancedBufferAttribute;
    this.look=new T.InstancedBufferAttribute(new Float32Array(most*4),4).setUsage(T.DynamicDrawUsage) as T.InstancedBufferAttribute;
    this.sun=new T.InstancedBufferAttribute(new Float32Array(most*4),4).setUsage(T.DynamicDrawUsage) as T.InstancedBufferAttribute;
    geo.setAttribute('hazeForm',this.form);geo.setAttribute('hazeLook',this.look);geo.setAttribute('hazeSun',this.sun);
    const form=varying(attribute('hazeForm','vec4')),look=varying(attribute('hazeLook','vec4')),sunward=varying(attribute('hazeSun','vec4')),toward=sunward.xy;
    // The smoke of a pot: torn like loose dust, and yet it hides like the dust of a house. Its outline is bent by a slow noise, or one could count the balls.
    // -1: the same smoke, driven off at once instead of hanging, so it opens before the eye like loose dust.
    const stays=sunward.z.clamp().toConst(),earth=sunward.z.sub(2).clamp().toConst(),pot=sunward.z.sub(1).clamp().sub(earth).add(sunward.z.negate().clamp()).toConst(),whole=stays.mul(pot.mul(.55).oneMinus()).toConst();
    const noise=api.surfaceNoise,square=uv().sub(.5).mul(2).toConst();
    // form: age 0..1, seed, how long it is drawn out, metres across.
    // A pot's billows are one to three metres wide.
    const coarse=mix(form.w.mul(.055).clamp(.12,.5),form.w.mul(.03).clamp(.05,.16),pot).toConst(),drift=form.x.mul(.16);
    const bent=noise(square.mul(.13).add(form.y.mul(1.7)).add(vec2(drift,0))).rg.sub(vec2(.47,.5)).mul(1.7).mul(pot).toConst(),p=square.mul(pot.mul(.3).add(1)).toConst();
    // Both kinds read the same three pictures. `soft` is a pot's smoke without what frays its edge: that is what the light sees, or it looked like combed wool.
    const density=(q:T.Node<'vec2'>)=>{
      const at=q.mul(vec2(form.z.reciprocal().mul(1.15),1)).mul(coarse).add(form.y).add(bent.mul(.05)).toConst(),out=q.add(bent).toConst(),core=float(1).sub(out.dot(out)).toConst();
      const big=noise(at.add(vec2(drift,0))).toConst(),mid=noise(at.mul(mix(float(2.9),float(3.7),pot)).sub(vec2(drift.mul(1.7),drift))).g.toConst(),small=noise(at.mul(mix(float(8.3),float(11),pot)).add(drift.mul(2.2))).b.toConst();
      // The dust of a house is one body: fewer and softer holes, so that it hides what is still falling behind it.
      const torn=big.r.mul(1.25).add(mid.mul(mix(float(.8),float(.5),whole))).add(small.mul(mix(float(.38),float(.2),whole))).sub(mix(float(1.21),float(.72),whole)),loose=core.mul(1.05).add(torn.mul(1.75));
      const billows=core.mul(1.15).add(big.a.sub(.48).mul(1.5)).add(big.r.sub(.47).mul(2.2)).add(.12).toConst(),edge=smoothstep(.17,.97,billows).oneMinus().mul(.88).add(.12);
      return {soft:mix(loose,billows,pot),all:mix(loose,billows.add(mid.sub(.5).mul(2.8).add(small.sub(.5).mul(.8)).mul(edge)),pot)};
    };
    const here=density(p),body=here.all.sub(form.x.mul(.95)).toConst(),nearSun=density(p.add(toward.mul(mix(float(.2),float(.35),pot)))).soft;
    const solid=smoothstep(0,mix(float(.95),float(1.15),pot),body).toConst(),towards=here.soft.sub(nearSun).toConst();
    // Bright where it gets thinner towards the light, dark in the middle, and shining through at the edges.
    const thin=smoothstep(-.38,.5,towards).mul(solid.mul(.5).oneMinus()).add(solid.oneMinus().mul(.3)).clamp(.05,1);
    const above=square.x.mul(sunward.w.sin()).add(square.y.mul(sunward.w.cos()));
    // A pot's smoke: billow against billow with little between them, dark below, where less of the sky gets in.
    const smoky=smoothstep(-.75,.75,towards).mul(.5).add(solid.oneMinus().mul(.2)).add(.2).mul(smoothstep(-1,.9,above).mul(.75).add(.42));
    // In a cloud as wide as a street the light goes round many times. Its dark sides are never black.
    const lit=mix(mix(thin,thin.mul(.5).add(.4),stays),smoky,pot);
    const mat=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false});
    mat.name='haze';mat.lights=false;
    mat.colorNode=greyer(api.smokeLight(look.xyz,lit),mix(float(.4),float(.85),whole.max(dull))).mul(mix(vec3(1),vec3(...EARTH),earth));
    const hides=solid.mul(smoothstep(1,.62,square.length())).mul(look.w).mul(clear(positionWorld)).mul(mix(openView(),smoothstep(.6,4.6,positionView.z.negate()),stays));
    mat.opacityNode=hides.mul(api.softEdge(.8));
    this.mesh=new T.InstancedMesh(geo,mat,most);
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.mesh.frustumCulled=this.mesh.visible=false;
    this.mesh.renderOrder=20;this.mesh.name='haze';
    ctx.scene.add(this.mesh);
    // Once more without colour, for the fire that stands in it (render/dust.ts).
    this.twin=new T.InstancedMesh(geo,api.dustMaterial((metres:T.Node)=>api.coverAt(metres,positionWorld.sub(cameraPosition).length(),hides),'haze, light left'),most);
    this.twin.instanceMatrix=this.mesh.instanceMatrix;this.twin.count=0;
    api.render.dust.add(this.twin,()=>this.mesh!.count&&this.ends>0?[this.begins,this.ends]:null);
  }
  private readonly twin:T.InstancedMesh|null=null;
  /** Metres from the lens to the nearest and the farthest cloud one sees. */
  private begins=0;
  private ends=0;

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
    w.size=size;w.life=life;w.age=0;w.alpha=alpha;w.growth=growth;w.long=long;w.drag=2.4;w.gravity=0;w.wind=.6;w.censer=-1;w.stays=w.pot=w.earth=false;
    w.seed=this.particles.random.next()*7;
    return w;
  }
  /** A wall of dust runs out along the ground and hangs (pall.ts). `age`: seconds it is already on its way. False if this tier has none. */
  roll(from:Vec3,roll:Roll,age=0) {
    if(!this.palls.length)return false;
    // A piece that breaks and sends out a front is one fall, not two.
    if(this.palls.some(p=>p.same(from)))return true;
    // One on top of another blinds: while the first still hangs there, the next is half as thick.
    const thick=(roll.thick??1)*(this.palls.some(p=>p.left>2.5)?.5:1);
    this.palls.reduce((a,b)=>a.left<=b.left?a:b).begin(from,{...roll,thick},age);
    return true;
  }
  /**
   * A house has come down. Its dust rolls out over the ground on every side, over the rubble and whoever stands there, as far as the next
   * wall, and hides everything for not quite two seconds. Then it tears open: the broken edge comes out first, the heap last. `reach`: half the
   * width of what fell. The clouds here are only the torn edge of it. Where the volume does not exist they have to do it alone.
   */
  collapse(at:Vec3,reach:number,tint:number,pale:number) {
    const now=performance.now();
    if(now-this.fell<900&&this.at.distanceTo(this.to.fromArray(at))<16)return;
    this.fell=now;this.at.fromArray(at);
    const alone=!this.roll(at,HOUSE(reach));
    // Without the volume a veil hides everything while the front passes over the lens.
    if(alone) { const eye=this.ctx.camera.position,d=Math.hypot(eye.x-at[0],eye.z-at[2]),far=d-reach;
      if(far<HOUSE(reach).far&&eye.y<at[1]+9&&eye.y>at[1]-2&&!((this.ctx.world.raycast([eye.x,at[1]+2.4,eye.z],[(at[0]-eye.x)/d,0,(at[2]-eye.z)/d],Math.max(0,far-1))?.building??-1)>=0))this.due=arrives({...HOUSE(reach),t:0,at:[0,0,0]},Math.max(0,far)); }
    const r=this.particles.random,few=this.mesh?1:.5,world=this.ctx.world,rain=this.ctx.environment.weather==='rain'||this.ctx.environment.weather==='storm'?.3:1;
    const front=Math.round(16*few),body=Math.round((alone?20:6)*few);
    for(let i=0;i<front+body;i++) {
      const first=i<front,a=first?(i+r.next()*.8)*6.283/front:i*2.4+r.next()*.5,dx=Math.cos(a),dz=Math.sin(a),drag=first?.62:.5,edge=reach*(first?.5:.25+r.next()*.4);
      // Looked for at the height of a van's roof: walls stop it, parked cars do not.
      const free=Math.min(19,(world.raycast([at[0]+dx*edge,at[1]+2.4,at[2]+dz*edge],[dx,0,dz],20)?.distance??20)+edge),share=first?1:Math.sqrt((i-front+.5)/body)*.8,out=Math.max(1.5,free-2)*drag*share;
      const w=this.puff([at[0]+dx*edge,at[1]+.9+r.next()*(first?.9:1.6),at[2]+dz*edge],[dx*out,.12+r.next()*.2,dz*out],first?3.4+r.next():3.8+r.next()*1.4,alone?5.5+r.next()*1.5:3.4+r.next()*1.2,i%3?pale:tint,(first?.62+r.next()*.14:.5+r.next()*.14)*rain*(alone?1:.8),first?5.5+r.next()*2.5:4.5+r.next()*2.5,1.4);
      w.drag=drag;w.wind=.25;w.age=-r.next()*(first?.12:.5);if(w instanceof Wisp)w.stays=true;
    }
    for(let i=0,n=Math.round(8*few);i<n;i++) {
      const a=r.next()*6.283,out=reach*(.3+r.next()*1.1);
      const w=this.puff([at[0]+Math.cos(a)*out,at[1]+2+r.next()*5,at[2]+Math.sin(a)*out],[Math.cos(a)*1.4,.5+r.next()*.4,Math.sin(a)*1.4],5.5+r.next()*2,alone?4+r.next()*1.5:3.8+r.next()*1.2,i%2?pale:tint,(.5+r.next()*.12)*rain,6+r.next()*2.5,1.25);
      w.drag=.45;w.wind=.5;w.age=-.2-r.next()*.5;if(w instanceof Wisp)w.stays=true;
    }
  }
  /** Seconds until the front reaches the lens on Low, less than nothing if none is on its way. */
  private due=-1;
  private readonly veil:Veil|null=null;
  /** Whether somebody there stands in the dust of a house. On Low, without the volume, only for one that has just come down. */
  chokes(x:number,y:number,z:number) {
    if(this.palls.length)return this.palls.some(p=>p.chokes(x,y,z));
    const s=(performance.now()-this.fell)/1000;
    return s>.3&&s<5&&Math.abs(y-this.at.y)<9&&Math.hypot(x-this.at.x,z-this.at.z)<4+reached({...HOUSE(4),t:0,at:[0,0,0]},s)*.9;
  }
  private first=60;
  private fell=-1e9;
  private readonly at=new T.Vector3();
  disperse(id:number) { for(const w of this.slots)if(w.censer===id)w.age=Math.max(w.age,w.life-.25); }
  reset() { this.due=-1;this.veil?.end();for(const p of this.palls)p.end();this.cursor=this.full=this.cover=0;for(const w of this.slots)w.age=w.life=0;if(this.mesh){this.mesh.count=0;this.mesh.visible=false;} }

  update(dt:number) {
    const {camera,environment,local,scene}=this.ctx;void scene;
    aiming.value=local?.zoom??0;opens.value+=(Math.max(5.5,Math.min(14,(local?.blowFar??0)*.75))-opens.value)*(1-Math.exp(-4*dt));clearing(this.ctx);
    if(this.due>=0&&(this.due-=dt)<0)this.veil?.begin();
    this.veil?.update(dt);
    if(!this.mesh)return;
    const api=lighting(this.ctx)!;let seen=false;
    for(const p of this.palls)if(p.update(dt))seen=true;
    // In the first pictures, behind the title, so that its step is there when it is needed.
    api.render.sharp=seen||this.first>0;this.first--;dull.value=seen?1:Math.max(0,dull.value-dt);
    const sun=api.environment.sunDirection.value as T.Vector3,rain=Number(api.environment.rain.value);
    const {right,up,back,along,side,to,m}=this;
    right.set(1,0,0).applyQuaternion(camera.quaternion);up.set(0,1,0).applyQuaternion(camera.quaternion);back.crossVectors(right,up);
    // More dust than a fight can bear wears off faster, the more there is.
    this.full=this.cover>MOST?this.full+dt:Math.max(0,this.full-dt*2);
    const hurry=1+(this.full>.5?Math.min(5,(this.cover/MOST-.8)*3):0);
    const tall=2*Math.tan(camera.fov*Math.PI/360);
    let n=0,cover=0,begins=Infinity,ends=0;
    for(const w of this.slots) {
      if(w.age>=w.life)continue;
      const t=w.age/w.life;
      if(w.age>=0) {
        const size=(w.size+w.growth*(1-(1-t)**2))*.5,fade=w.stays?settling(t):worn(t)*Math.min(1,.3+w.age*14);
        // Its long side lies along the way it flies, as far as one can see that from here.
        const vx=w.vel.dot(right),vy=w.vel.dot(up),v=Math.hypot(vx,vy),s=w.pot?w.long:1+(w.long-1)*Math.min(1,v/2.5+.25);
        // Behind the dome it is hidden by it. Drawn over it, dark clouds stood behind pale rubble like a cut-out.
        let clear=1;if(seen){to.copy(camera.position).sub(w.pos).setLength(size*.5).add(w.pos);for(const p of this.palls)clear*=p.through(to);}
        // What the dome hides altogether is not drawn: 24 of the 30 clouds of a house in its thickest second, each as wide as the picture, 1 ms.
        const show=smoothly((clear-FAINT)/FAINT);
        if(show>0) {
          // Laid along the wind, all of a pot's smoke had one grain. Each piece lies as it likes, and turns over slowly.
          if(w.pot){const a=w.seed*2.1+w.age*(w.seed>3.5?.16:-.16);along.copy(right).multiplyScalar(Math.cos(a)).addScaledVector(up,Math.sin(a));}
          else if(v>.05)along.copy(right).multiplyScalar(vx/v).addScaledVector(up,vy/v);else along.copy(right);
          side.crossVectors(back,along);
          m.makeBasis(along,side,back);m.scale(to.set(size*s,size,1));m.setPosition(w.pos);
          this.mesh.setMatrixAt(n,m);
          // What hangs between houses opens slowly. Its share of holes grows with its age, so it is told a smaller one.
          this.form.setXYZW(n,w.stays?.1+t*.34:t,w.seed,s,size*2);
          this.look.setXYZW(n,w.tint.r,w.tint.g,w.tint.b,w.alpha*fade*clear*show);
          this.sun.setXYZW(n,sun.dot(along),sun.dot(side),w.stays?w.earth?3:w.pot?2:1:w.pot?-1:0,Math.atan2(along.y,side.y));
          n++;
          const d=to.copy(w.pos).sub(camera.position).length();if(to.dot(back)<size&&w.alpha*fade*clear>.06){begins=Math.min(begins,d-1);ends=Math.max(ends,d+1);}
        }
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
    this.mesh.count=n;this.mesh.visible=n>0;this.twin!.count=Math.max(1,n);this.begins=Math.max(.6,begins);this.ends=ends;
    if(n)this.form.needsUpdate=this.look.needsUpdate=this.sun.needsUpdate=this.mesh.instanceMatrix.needsUpdate=true;
  }
}
