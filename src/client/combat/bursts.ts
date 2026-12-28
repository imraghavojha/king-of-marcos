import * as T from 'three/webgpu';
import { attribute, float, mix, positionView, positionWorld, smoothstep, texture, uniform, uv, vec2, vec3 } from 'three/tsl';
import type { Vec3 } from '../../shared/types.ts';
import type { ClientContext } from '../core/context.ts';
import { clear } from './clear.ts';
import { lighting } from './lighting.ts';
import { loadSheet } from './particles.ts';
import { behind } from './pall.ts';
import { openView } from './haze.ts';
import { night } from './shade.ts';
import earthUrl from './earth.png';
import fireUrl from './fire.png';

/** Pictures of one variant, and the seconds they cover. Must match bake/burst.py. */
const FRAMES=32, SECONDS={earth:2.6,fire:2.4}, POWER=1.75;
export type BurstKind=keyof typeof SECONDS;

// The fine material suspended in the air reflects more light than the wet clods still on the ground.
const fines=new T.Color(0xb6a58f);

class Burst {
  pos=new T.Vector3(); tint=new T.Color();
  age=0; life=0; size=0; rate=1; variant=0; flip=1; heat=0; body=1;
}

/** Which picture belongs to a moment. Most of them lie in the first half second. */
export function pictureAt(kind:BurstKind,seconds:number) {
  return Math.min(FRAMES-1.001,(FRAMES-1)*Math.max(0,Math.min(1,(seconds-.02)/SECONDS[kind]))**(1/POWER));
}

/** How far it has got at a moment, in halves of the picture. Follows the speeds in bake/burst.py. */
const reach=(kind:BurstKind,t:number)=>kind==='earth'?.05+1.15*(1-Math.exp(-4.1*t)):.12+.36*(1-Math.exp(-7.5*t))+.22*t+.34*(1-Math.exp(-.9*t));
const secondsAt=(kind:BurstKind,picture:number)=>.02+SECONDS[kind]*(picture/(FRAMES-1))**POWER;

class Sheet {
  readonly slots:Burst[];
  readonly mesh:T.InstancedMesh;
  readonly ready:Promise<void>;
  private readonly state:T.InstancedBufferAttribute;
  private readonly tint:T.InstancedBufferAttribute;
  private readonly morph:T.InstancedBufferAttribute;
  private readonly origin?:T.InstancedBufferAttribute;
  private cursor=0;
  readonly kind:BurstKind;
  constructor(ctx:ClientContext,kind:BurstKind,url:string,side:T.UniformNode<'float',number>,dark:T.UniformNode<'float',number>) {
    this.kind=kind;
    const api=lighting(ctx), most=ctx.tier==='low'?6:20;
    this.slots=Array.from({length:most},()=>new Burst());
    // The foot of the picture is the ground.
    const geo=new T.PlaneGeometry(2,2).translate(0,1,0);
    this.state=new T.InstancedBufferAttribute(new Float32Array(most*4),4).setUsage(T.DynamicDrawUsage) as T.InstancedBufferAttribute;
    this.tint=new T.InstancedBufferAttribute(new Float32Array(most*3),3).setUsage(T.DynamicDrawUsage) as T.InstancedBufferAttribute;
    this.morph=new T.InstancedBufferAttribute(new Float32Array(most*4),4).setUsage(T.DynamicDrawUsage) as T.InstancedBufferAttribute;
    if(kind==='earth'&&api) {
      this.origin=new T.InstancedBufferAttribute(new Float32Array(most*3),3).setUsage(T.DynamicDrawUsage) as T.InstancedBufferAttribute;
      geo.setAttribute('burstOrigin',this.origin);
    }
    geo.setAttribute('burstMorph',this.morph);
    geo.setAttribute('burstState',this.state);
    geo.setAttribute('burstTint',this.tint);
    const sheet=loadSheet(ctx,url);
    this.ready=sheet.ready;
    const state=attribute('burstState','vec4');
    // state: picture, heat, how much of it is left, which way round (the sign) and how far it has got.
    const frame=state.x.floor(), morph=attribute('burstMorph','vec4'), flip=state.w.sign(), wide=state.w.abs();
    // Two pictures only blend if both are brought to the same size first. Otherwise the later one shows as a ghost around the earlier.
    // The edge of petrol smoke is three to seven picture elements wide, a cut-out before a lit wall. The glow ends between pictures 8 and 16; from there on the smaller and softer versions of the sheet take over.
    const soft=(t:T.TextureNode)=>kind==='fire'?t.bias(smoothstep(8,16,state.x.mod(FRAMES)).mul(2.8).add(state.z.oneMinus().mul(1.2))):t;
    const at=(f:T.Node<'float'>,grown:T.Node<'float'>)=>soft(texture(sheet.map,vec2(uv().x.sub(.5).mul(flip).mul(grown).add(.5),uv().y.mul(grown)).clamp(.006,.994).add(vec2(f.mod(8),float(7).sub(f.div(8).floor()))).div(8)));
    const gas=mix(at(frame,morph.x),at(frame.add(1),morph.y),state.x.fract());
    // The sheet has a picture element every five to eight centimetres. Closer than that, noise that rides outwards with the dust.
    const ride=vec2(uv().x.sub(.5).mul(flip),uv().y).mul(morph.x).add(state.x.mul(.013)).add(flip.mul(.37)).toConst();
    const fine=api?api.surfaceNoise(ride.mul(kind==='fire'?2.1:2.9)).r.mul(.6).add(api.surfaceNoise(ride.mul(8.3)).g.mul(.4)).toConst():float(.5);
    const through=mix(gas.r,gas.g,side.mul(flip).add(.5)).add(fine.sub(.5).mul(.34));
    const tint=attribute('burstTint','vec3');
    // The core of the bake is close to nothing. Real dust passes light on inside, so it never is.
    const toSun=smoothstep(-.05,.62,through).mul(.86).add(.14);
    const lit=api?api.smokeLight(tint,toSun,this.origin?attribute('burstOrigin','vec3'):undefined):tint.mul(through.mul(1.2).add(.15));
    const mat=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false});
    mat.name=`burst ${kind}`; mat.lights=false; mat.userData.lean={kind:kind==='fire'?'fireball':'burst',map:sheet.map};
    if(kind==='fire') {
      // White, yellow, orange, a dull red in the folds. Display values, so a fire is as hot at noon as at night.
      const h=gas.b.mul(state.y).toConst();
      mat.colorNode=lit.add(vec3(h.pow(1.5).mul(5.2),h.pow(2.5).mul(3.3),h.pow(4.6).mul(2.4)));
    } else {
      // By night no sky fills the folds: they are nearly black, and only thin dust passes light on. For half a second the charge itself burns inside, low down
      // and in the thick of it, and shows through in pieces. By day none of that is seen.
      const core=uv().sub(vec2(.5,.12)).mul(vec2(3.4,2.9)).length().oneMinus().max(0).toConst(),glow=core.mul(core).mul(state.y).mul(gas.a).mul(smoothstep(.42,.72,fine.add(through.mul(.12)))).toConst();
      mat.colorNode=lit.mul(mix(float(1),smoothstep(-.1,.8,through).mul(.5).add(.2),dark)).add(vec3(glow.mul(2.1),glow.pow(1.25).mul(.92),glow.pow(2).mul(.2)).mul(dark));
    }
    // As it thins, the thin parts go first.
    const gone=state.z.oneMinus();
    const thick=gas.a.sub(fine.oneMinus().mul(gas.a.oneMinus()).mul(1.1)).clamp().toConst();
    let worn:T.Node<'float'>=smoothstep(gone.mul(.7),gone.mul(.7).add(.3),thick).mul(thick);
    if(kind==='fire'&&api) {
      // The smoke of petrol is thick to its very rim. Thinned evenly it stood in the sky like dark glass: if a sixth of a bright sky comes through black
      // smoke, it is blue. So it has a depth. It is eaten away from the rim inwards, in pieces as large as its billows, and what is left hides what is behind it.
      const holes=api.surfaceNoise(ride.mul(.8).add(vec2(gone.mul(.05),gone.mul(-.08)))).toConst();
      const off=vec2(uv().x.sub(.5).mul(2),uv().y.mul(2).sub(wide.mul(.95))).length().div(wide);
      const holds=holes.r.sub(.47).mul(3).add(holes.a.sub(.48).mul(1.1)).add(holes.g.sub(.5).mul(1.5)).add(fine.sub(.49)).add(1.2).sub(off.mul(1.05)).sub(gas.a.oneMinus().mul(gone.add(1.1)));
      const deep=holds.sub(gone.mul(2.9).sub(.95)).clamp(0,2).mul(gas.a);
      worn=deep.mul(gone.mul(2.4).sub(4.6)).exp().oneMinus().mul(smoothstep(0,.12,gas.a));
    }
    // It rises out of the ground instead of standing on a line.
    mat.opacityNode=worn.mul(clear(positionWorld)).mul(morph.z).mul(mix(openView(),smoothstep(.6,3,positionView.z.negate()),morph.w)).mul(smoothstep(0,.05,uv().y)).mul(api?api.softEdge(.6):float(1));
    this.mesh=new T.InstancedMesh(geo,mat,most);
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.mesh.frustumCulled=this.mesh.visible=false;
    // Before the loose particles, so that clods and dust stand out against it.
    this.mesh.renderOrder=kind==='fire'?19:18;
    this.mesh.name=mat.name;
    ctx.scene.add(this.mesh);
  }
  spawn(pos:Vec3,size:number,tint:number,seed:number,heat:number,body:number,delay:number) {
    const b=this.slots[this.cursor];
    this.cursor=(this.cursor+1)%this.slots.length;
    b.pos.fromArray(pos); b.tint.setHex(tint);
    if(this.kind==='earth')b.tint.lerp(fines,.74);
    b.size=size; b.age=-delay; b.heat=heat; b.body=body;
    b.variant=seed>>>1&1; b.flip=seed&1?1:-1;
    // What is larger takes longer, as the square root of its size.
    b.rate=Math.max(.66,Math.min(1.35,Math.sqrt(7/size)));
    b.life=SECONDS[this.kind]*1.12/b.rate;
  }
  reset() { this.cursor=0; for(const b of this.slots)b.life=b.age=0; this.mesh.count=0; this.mesh.visible=false; }
  update(dt:number,ctx:ClientContext,m:T.Matrix4) {
    const eye=ctx.camera.position,[wx,,wz]=ctx.environment.wind;
    let n=0;
    for(const b of this.slots) {
      if(b.age>=b.life)continue;
      if(b.age<0) {b.age+=dt;continue;}
      const t=b.age*b.rate, s=b.size;
      const dx=eye.x-b.pos.x,dz=eye.z-b.pos.z,l=Math.hypot(dx,dz)||1,nx=dx/l,nz=dz/l;
      // Upright and turned to the lens. The wind takes the top first.
      const lean=Math.min(.55,b.age*b.age*.035);
      const near=Math.min(s*.22,l*.3);
      // On a slope the foot goes down to the lowest ground under it, so that no daylight shows below.
      const cx=b.pos.x+nx*near,cz=b.pos.z+nz*near;
      let foot=b.pos.y;
      for(const side of [-.38,0,.38])foot=Math.min(foot,Math.max(b.pos.y-s*.3,ctx.world.groundHeight(cx+nz*s*side,cz-nx*s*side)));
      m.set(nz*s,wx*lean*.5,nx*s,b.pos.x+nx*near, 0,s,0,foot-s*.05, -nx*s,wz*lean*.5,nz*s,b.pos.z+nz*near, 0,0,0,1);
      this.mesh.setMatrixAt(n,m);
      // It stands for half a second. Then holes open, and after a second and a half one sees through what is left.
      const from=this.kind==='fire'?1.05:.5,open=Math.min(1,Math.max(0,(b.age-from)/(this.kind==='fire'?1.1:.95))),left=1-b.age/b.life;
      const picture=pictureAt(this.kind,t+.02),whole=Math.floor(picture),part=picture-whole;
      const grows=reach(this.kind,secondsAt(this.kind,whole+1))/reach(this.kind,secondsAt(this.kind,whole));
      // While it goes up it is what one looks at. Only what is left of it gives way to the eye.
      const fire=this.kind==='fire',gone=Math.min(1,Math.max(0,(t-.9)/1.74));
      this.morph.setXYZW(n,grows**-part,grows**(1-part),b.body*(fire?1-.5*T.MathUtils.smoothstep(gone,.55,1):1-.5*open)*behind(b.pos),1-open);
      this.state.setXYZW(n,b.variant*FRAMES+picture,fire?b.heat:b.heat*Math.max(0,1-b.age/.5)**2,fire?1-gone:Math.min(1,left*2.6)*(1-.72*open),fire?b.flip*Math.max(.25,reach(this.kind,t)):b.flip);
      this.tint.setXYZ(n,b.tint.r,b.tint.g,b.tint.b);
      // The two sheets turn with the lens. Both take light at chest height over the same patch of ground.
      this.origin?.setXYZ(n,b.pos.x,b.pos.y+1.45,b.pos.z);
      n++;
      b.age+=dt;
    }
    this.mesh.count=n; this.mesh.visible=n>0;
    if(n&&this.origin)this.origin.needsUpdate=true;
    if(n)this.state.needsUpdate=this.morph.needsUpdate=this.tint.needsUpdate=this.mesh.instanceMatrix.needsUpdate=true;
  }
}

/** The first two seconds of an explosion: earth thrown up, or petrol burning off. What stays in the air afterwards belongs to `Plumes`. */
export class Bursts {
  private readonly earth:Sheet;
  private readonly fire:Sheet;
  private readonly side=uniform(.5);
  /** 1 at night, 0 by day. */
  private readonly dark=uniform(0);
  private readonly right=new T.Vector3();
  private readonly m=new T.Matrix4();
  private readonly ctx:ClientContext;
  readonly ready:Promise<unknown>;
  constructor(ctx:ClientContext) {
    this.ctx=ctx;
    this.earth=new Sheet(ctx,'earth',earthUrl,this.side,this.dark);
    this.fire=new Sheet(ctx,'fire',fireUrl,this.side,this.dark);
    this.ready=Promise.all([this.earth.ready,this.fire.ready]);
  }
  /** `size` is half the width and height of the picture in metres. Earth climbs to about 1.7 of it. */
  spawn(kind:BurstKind,ground:Vec3,size:number,tint:number,seed:number,heat=1,body=1,delay=0) { this[kind].spawn(ground,size,tint,seed,heat,body,delay); }
  reset() { this.earth.reset(); this.fire.reset(); }
  update(dt:number) {
    const api=lighting(this.ctx);
    if(api)this.side.value=this.right.set(1,0,0).applyQuaternion(this.ctx.camera.quaternion).dot(api.environment.sunDirection.value)*.5;
    if(this.earth.mesh.visible||this.earth.slots.some(b=>b.age<b.life))this.dark.value=night(this.ctx);
    this.earth.update(dt,this.ctx,this.m);
    this.fire.update(dt,this.ctx,this.m);
  }
}
