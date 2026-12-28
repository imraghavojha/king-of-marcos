import { uploadLive } from './upload.ts';
import * as T from 'three/webgpu';
import { attribute, float, materialColor, mix, smoothstep, texture, output, vec4, vec3, screenUV, sin, time, uv, viewportSharedTexture, vec2, positionWorld, positionView } from 'three/tsl';
import type { ClientContext } from '../core/context.ts';
import type { Vec3, Hit } from '../../shared/types.ts';
import { clear } from './clear.ts';
import { lighting } from './lighting.ts';
import type { DecalOptions } from '../render/api.ts';
import { dull, openView } from './haze.ts';
import { greyer } from './pall.ts';
import atlasUrl from './fx.png';

/** Tiles of fx.png, 8 x 8. bake/atlas.py draws them and lists what is where. */
export const TILE = { flame:4, glow:8, streak:9, ripple:10, wave:11, blood:12, scorch:13, hole:14, clod:15,
  star:16, tongue:24, jet:28, smoke:32, spray:40, drops:44, thread:46, burst:48, ring:49, skirt:50, splinter:52, glint:54, flake:55, lump:56, grains:60 } as const;
/** Bent air. Not in the sheet: it redraws what is behind it. */
export const HEAT = -1;
const isSmoke = (tile: number) => tile >= TILE.smoke && tile < TILE.spray;

/** Loads a sheet and hands it to the GPU, so that nothing is decoded or uploaded at the first shot. */
export function loadSheet(ctx: ClientContext, url: string): { map: T.Texture; ready: Promise<void> } {
  let done!: () => void, failed!: (error: unknown) => void;
  const ready = new Promise<void>((resolve, reject) => { done = resolve; failed = reject; });
  const map = new T.TextureLoader().load(url, (loaded) => { ctx.renderer.initTexture(loaded); done(); }, undefined, failed);
  return { map, ready };
}

export class Random {
  seed = 1;
  next() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  signed() { return this.next() * 2 - 1; }
}

class Batch {
  readonly mesh: T.Mesh;
  readonly positions: T.BufferAttribute;
  readonly colors: T.BufferAttribute;
  readonly uvs: T.BufferAttribute;
  readonly bare: T.BufferAttribute;
  cursor = 0;
  constructor(scene: T.Scene, capacity: number, material: T.Material, order: number) {
    const geo = new T.BufferGeometry();
    this.positions = new T.BufferAttribute(new Float32Array(capacity*12), 3);
    this.colors = new T.BufferAttribute(new Float32Array(capacity*16), 4);
    this.uvs = new T.BufferAttribute(new Float32Array(capacity*8), 2);
    geo.setAttribute('position', this.positions);
    geo.setAttribute('color', this.colors);
    geo.setAttribute('uv', this.uvs);
    this.bare = new T.BufferAttribute(new Uint8Array(capacity*16), 4, true);
    geo.setAttribute('bare', this.bare);
    const indices = new Uint16Array(capacity*6);
    for (let i = 0; i < capacity; i++) {
      const j = i*4;
      indices.set([j,j+1,j+2,j,j+2,j+3],i*6);
    }
    geo.setIndex(new T.BufferAttribute(indices,1));
    this.mesh = new T.Mesh(geo,material);
    this.mesh.frustumCulled = this.mesh.visible = false;
    this.mesh.renderOrder = order;
    scene.add(this.mesh);
  }

  quad(tile: number, x: number, y: number, z: number, u: T.Vector3, v: T.Vector3, color: T.Color, power: number, alpha: number, taper=1, bare=false) {
    const i = this.cursor++ * 4;
    this.positions.setXYZ(i,x-taper*u.x-v.x,y-taper*u.y-v.y,z-taper*u.z-v.z);
    this.positions.setXYZ(i+1,x+taper*u.x-v.x,y+taper*u.y-v.y,z+taper*u.z-v.z);
    this.positions.setXYZ(i+2,x+u.x+v.x,y+u.y+v.y,z+u.z+v.z);
    this.positions.setXYZ(i+3,x-u.x+v.x,y-u.y+v.y,z-u.z+v.z);
    const s=(tile%8)*.125+.001, t=.876-(tile>>3)*.125;
    this.uvs.setXY(i,s,t);
    this.uvs.setXY(i+1,s+.123,t);
    this.uvs.setXY(i+2,s+.123,t+.123);
    this.uvs.setXY(i+3,s,t+.123);
    for (let j = i; j < i+4; j++) { this.colors.setXYZW(j,color.r*power,color.g*power,color.b*power,alpha); this.bare.array[j*4]=bare?255:0; }
  }

  flush() {
    this.mesh.visible = this.cursor > 0;
    if (this.cursor) {
      this.mesh.geometry.setDrawRange(0,this.cursor*6);
      const vertices = this.cursor * 4;
      uploadLive(this.positions, vertices);
      uploadLive(this.colors, vertices);
      uploadLive(this.uvs, vertices);
      uploadLive(this.bare, vertices);
    }
    this.cursor = 0;
  }
}

class Puff {
  age = 0; life = 0; tile = 0; size = 0; growth = 0; opacity = 0; spin = 0; angle = 0;
  wind = 0; gravity = 0; drag = 0; stretch = 0; glow = 0; flat = false;
  /** A flash larger than a man. */
  wide = false;
  censer=-1;
  /** Metres it is drawn nearer to the camera than it is, so that a body does not hide what comes out of it. */
  nearer=0;
  /** Smoke so thin that it hides nothing: it does not give way to the eye. At the muzzle nothing would be left of it. */
  bare=false;
  /** Height it skips off, for sparks. */
  floor=-Infinity;
  /** Metres it reaches from `pos` along `along`, with the bottom of the tile at `pos`. 0 faces the camera. */
  long=0;
  along=new T.Vector3();
  anchored=false;
  source=new T.Vector3();
  pos = new T.Vector3();
  vel = new T.Vector3();
  color = new T.Color();
}

export class Particles {
  private readonly pool: Puff[];
  private readonly api;
  private readonly decal:DecalOptions={kind:'bullet',position:[0,0,0],normal:[0,1,0],size:1,seed:0,amount:1};
  private next = 0;
  private readonly smoke: Batch;
  private readonly hot: Batch;
  private readonly heat: Batch | null;
  private readonly glare: Batch;
  private readonly right = new T.Vector3();
  private readonly up = new T.Vector3();
  private readonly u = new T.Vector3();
  private readonly v = new T.Vector3();
  readonly random = new Random();
  readonly atlas: T.Texture;
  readonly ready: Promise<void>;

  constructor(ctx: ClientContext) {
    const n = ctx.tier === 'low' ? 720 : ctx.tier === 'medium' ? 1260 : 2100;
    const sheet = loadSheet(ctx, atlasUrl);
    this.atlas = sheet.map; this.ready = sheet.ready;
    this.pool = Array.from({length:n},()=>new Puff());
    const options = { map:this.atlas, vertexColors:true, transparent:true, depthWrite:false };
    const api=this.api=lighting(ctx);
    const smoke=new T.MeshBasicNodeMaterial(options);
    // MeshBasicNodeMaterial defaults to lights=true. The scene pass would apply
    // exposure a second time to particleLight and to display-referred sparks.
    smoke.name="particles"; smoke.lights=false;
    // It tears open as it thins, thin parts first. Fading evenly is what makes smoke look like a disc.
    const gone=attribute<'vec4'>('color','vec4').a.oneMinus().mul(.42);
    const torn=smoothstep(gone,gone.add(.55),texture(this.atlas).a);
    // The smoke at a muzzle is two fingers wide. Drawn out that far, the torn edge of a cloud is a rag: it has a soft one of its own.
    const bare=attribute<'vec4'>('bare','vec4').x,cell=uv().mul(8).fract().sub(.5).mul(2),round=cell.dot(cell).oneMinus().max(0);
    const shape=mix(torn,round.mul(round).mul(texture(this.atlas).a.mul(.6).add(.4)),bare);
    // Blood, chips and leaves come out of the same sheet. Only smoke gives way to the eye.
    const cloud=smoothstep(.5,.502,uv().y).oneMinus().mul(smoothstep(.375,.377,uv().y));
    if(api)smoke.colorNode=materialColor.mul(vec4(greyer(api.particleLight(vec3(1),{thickness:.61}),cloud.mul(dull).mul(.85)),1));
    smoke.opacityNode=api?api.softEdge(.37).mul(shape).mul(mix(float(1),openView().mul(clear(positionWorld)),cloud.mul(bare.oneMinus()))):shape;
    this.smoke = new Batch(ctx.scene,n,smoke,20);
    const covers=!!api&&ctx.tier!=='low';
    const hot=new T.MeshBasicNodeMaterial({...options,...covers?{premultipliedAlpha:true}:{blending:T.AdditiveBlending},fog:false});
    hot.name="hot particles"; hot.lights=false;
    // The upper edge of the flame tiles holds loose scraps. Blown up to the size of a car they are squares in the air.
    const flames=smoothstep(.499,.5,uv().x).mul(smoothstep(.75,.749,uv().x)).mul(smoothstep(.874,.875,uv().y)),scraps=smoothstep(.965,.918,uv().y);
    if(api)hot.opacityNode=api.softEdge(.095).mul(mix(float(1),scraps,flames));
    // Light alone is glass: before a bright field one sees the field through the flame. So a flame also hides what is behind it, and a spark does not.
    if(covers)hot.outputNode=vec4(output.rgb,output.a.mul(flames).mul(.85));
    if(api) {
      // Flames are many sprites on top of one another. Beside the lens their sum is one yellow blob, so there all of them are dark in the same places:
      // the folds stand in the air, not on the sprite, and climb with the fire.
      const p=positionWorld,close=smoothstep(7,3,positionView.z.negate()).mul(flames).toConst(),up=p.y.sub(time.mul(1.7));
      const curl=api.surfaceNoise(vec2(p.x.add(p.z.mul(.7)),up.mul(.55)).mul(.42)).toConst(),fold=smoothstep(.4,.6,curl.g.mul(.5).add(api.surfaceNoise(vec2(p.x.sub(p.z.mul(.7)).add(curl.r.mul(.5)),up.mul(.6)).mul(1.15)).g.mul(.5))).toConst();
      hot.colorNode=materialColor.mul(vec4(mix(vec3(1),mix(vec3(.3,.09,.02),vec3(.85,.62,.42),fold),close),1));
    }
    this.hot=new Batch(ctx.scene,n,hot,30);
    // A flash metres wide would end in a line where it meets the road. This one gives way to whatever is close behind it.
    // Its light is worked out, not read: the sheet has 256 steps, and eight metres wide in front of a night sky one counted them as rings, with a rim where the tile ends.
    const glare=new T.MeshBasicNodeMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false});
    glare.name="glare"; glare.lights=false; glare.userData.lean={kind:'spark',map:this.atlas}; // the simple renderer still reads the sheet
    const out=cell.dot(cell).toConst(),ends=out.oneMinus().max(0).toConst(),falls=out.sqrt().mul(-5.5).exp().mul(ends).mul(ends).mul(ends);
    glare.opacityNode=api?api.softEdge(6).pow(.7).mul(falls):falls;
    this.glare=new Batch(ctx.scene,24,glare,31);
    this.heat = null;
    if (ctx.tier === 'high') {
      const mat = new T.MeshBasicNodeMaterial({transparent:true, depthWrite:false, vertexColors:true});
      mat.name="bent air";
      mat.lights=false;
      const wobble = sin(uv().y.mul(49).add(time.mul(28))).mul(.0015);
      const st=screenUV.add(vec2(wobble,0));
      mat.colorNode = api ? api.nits(api.sceneColor(st),1) : viewportSharedTexture(st).rgb;
      mat.opacityNode = uv().sub(.5).length().mul(-2).add(1).clamp().mul(.55);
      // It shows only what is solid behind it, so it has to come before every kind of smoke.
      this.heat = new Batch(ctx.scene,16,mat,16);
    }
  }

  emit(tile: number, pos: Vec3, color: number, size: number, life: number, alpha=1, glow=0, delay=0) {
    const p = this.pool[this.next];
    this.next = (this.next+1) % this.pool.length;
    p.pos.fromArray(pos);
    p.vel.setScalar(0);
    // The first four tiles were round clouds. Whoever still asks for one gets torn smoke.
    if (tile>=0 && tile<4) tile=TILE.smoke+(this.random.next()*8|0);
    p.tile=tile;
    p.color.setHex(color);
    p.size=size;
    p.age=-delay;
    p.life=life;
    p.opacity=alpha;
    p.glow=glow;
    p.growth=p.gravity=p.drag=p.stretch=p.long=p.nearer=0;
    p.wind=isSmoke(tile) ? .68 : 0;
    p.spin=isSmoke(tile) ? this.random.signed()*.37 : 0;
    p.angle=tile===4 || tile===5 ? this.random.signed()*.24 : this.random.next()*6.283;
    p.flat=p.anchored=p.wide=p.bare=false;p.censer=-1;p.floor=-Infinity;
    return p;
  }

  mark(pos:Vec3,normal:Vec3,tile:number,_tint:number,radius:number,alpha=.9,hit?:Hit|null) {
    if(!this.api)return;
    const d=this.decal;
    d.kind=tile===12?'blood':tile===13?'scorch':tile===15?'mud':'bullet';
    d.position=pos;d.normal=normal;d.size=radius*2;d.seed=this.random.seed;d.amount=alpha;
    d.owner=hit && hit.building>=0 ? hit.building*65536+hit.panel : undefined;
    this.api.render.decals.add(d);
  }

  disperse(id:number) {
    for(const p of this.pool)if(p.censer===id && p.life>p.age)p.age=Math.max(p.age,p.life-.25);
  }

  reset() {
    this.next=0;
    for(const p of this.pool)p.life=p.age=0;
    this.smoke.flush();this.hot.flush();this.glare.flush();this.heat?.flush();
  }

  update(dt: number, ctx: ClientContext) {
    const {camera,environment:env} = ctx;
    const right=this.right.set(1,0,0).applyQuaternion(camera.quaternion);
    const up=this.up.set(0,1,0).applyQuaternion(camera.quaternion);
    const daylight = this.api ? 1 : Math.max(.075,Math.sin((env.hour-6)*Math.PI/12))*(1-env.wetness*.32);
    const u=this.u, v=this.v;
    for (let i=0; i<this.pool.length; i++) {
      const p=this.pool[i];
      if (p.age>=p.life) continue;
      const age=p.age;
      p.age+=dt;
      if (age<0) continue;
      const t=age/p.life;
      let rad=(p.size+p.growth*t)*.5;
      // A spark that flies past the lens is a thin line, not a glowing disc as large as a head.
      const spark=p.glow&&p.tile===TILE.streak?p.pos.distanceTo(camera.position):0;
      if(spark)rad=Math.min(rad,spark*.004);
      const drag=1/(1+dt*p.drag);
      const {pos,vel}=p;
      let x=pos.x,y=pos.y,z=pos.z;
      if(p.long) {
        v.copy(p.along).multiplyScalar(p.long*.5);
        x+=v.x;y+=v.y;z+=v.z;
        u.subVectors(pos,camera.position).cross(v).normalize().multiplyScalar(rad);
      } else if(p.anchored) {
        v.subVectors(pos,p.source);
        x-=v.x*.39;y-=v.y*.39;z-=v.z*.39;
        v.multiplyScalar(.66);
        u.subVectors(pos,camera.position).cross(v).normalize().multiplyScalar(rad);
      } else if (p.flat) {
        u.set(rad,0,0);
        v.set(0,0,-rad);
      } else if (p.stretch) {
        v.copy(vel).multiplyScalar(p.stretch*.5);
        if(spark)v.clampLength(0,spark*.07);
        u.subVectors(pos,camera.position).cross(v).normalize().multiplyScalar(rad);
      } else {
        const c=Math.cos(p.angle)*rad,s=Math.sin(p.angle)*rad;
        u.copy(right).multiplyScalar(c).addScaledVector(up,s);
        v.copy(up).multiplyScalar(c).addScaledVector(right,-s);
      }
      if (p.nearer) {
        const dx=camera.position.x-x,dy=camera.position.y-y,dz=camera.position.z-z,k=Math.min(.3,p.nearer/Math.max(.1,Math.hypot(dx,dy,dz)));
        x+=dx*k;y+=dy*k;z+=dz*k;
      }
      // Burning gas is a different shape in every picture.
      if (age>0&&p.tile>=TILE.star&&p.tile<TILE.tongue) { p.tile=TILE.star+(p.tile-TILE.star+3)%8; p.angle+=1.3; }
      if (p.tile===HEAT) {
        if (this.heat && this.heat.cursor<16) {
          const b=this.heat;
          b.quad(0,pos.x,pos.y,pos.z,u,v,p.color,1,1-t);
          const j=(b.cursor-1)*4;
          b.uvs.setXY(j,0,0).setXY(j+1,1,0).setXY(j+2,1,1).setXY(j+3,0,1);
        }
      } else {
        const batch=p.wide&&this.glare.cursor<24 ? this.glare : p.glow ? this.hot : this.smoke;
        const soft=isSmoke(p.tile);
        const fade = soft ? Math.min(1,(1-t)*2.1) : 1-t*t;
        // Keep windblown particles from turning the shoulder camera into a full-screen wash.
        const near=soft&&!p.glow?Math.min(1,pos.distanceToSquared(camera.position)/(1.5+rad*rad*1.6)):1;
        const cooling=p.glow && soft ? 1-t*.91 : near;
        // Sparks leave white and cool to orange.
        const heat=p.glow && p.tile===TILE.streak ? p.glow*Math.max(.12,1-t*1.5) : p.glow;
        batch.quad(p.tile,x,y,z,u,v,p.color,heat || daylight,p.opacity*fade*(p.bare?1:cooling),p.anchored?.1:1,p.bare);
      }
      pos.addScaledVector(vel,dt);
      pos.x+=env.wind[0]*dt*p.wind;
      pos.z+=env.wind[2]*dt*p.wind;
      vel.multiplyScalar(drag);
      vel.y-=p.gravity*dt;
      if(pos.y<p.floor&&vel.y<0){pos.y=p.floor;vel.y*=-.45;vel.x*=.7;vel.z*=.7;}
      p.angle+=p.spin*dt;
    }
    this.smoke.flush();
    this.hot.flush();
    this.glare.flush();
    this.heat?.flush();
  }
}
