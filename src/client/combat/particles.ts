import * as T from 'three/webgpu';
import { materialColor, vec4, vec3, screenUV, sin, time, uv, viewportSharedTexture, vec2 } from 'three/tsl';
import type { ClientContext } from '../core/context.ts';
import type { Vec3 } from '../../shared/types.ts';
import { lighting } from './lighting.ts';
import atlasUrl from './fx.png';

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
  cursor = 0;
  constructor(scene: T.Scene, capacity: number, material: T.Material, order: number) {
    const geo = new T.BufferGeometry();
    this.positions = new T.BufferAttribute(new Float32Array(capacity*12), 3).setUsage(T.DynamicDrawUsage);
    this.colors = new T.BufferAttribute(new Float32Array(capacity*16), 4).setUsage(T.DynamicDrawUsage);
    this.uvs = new T.BufferAttribute(new Float32Array(capacity*8), 2).setUsage(T.DynamicDrawUsage);
    geo.setAttribute('position', this.positions);
    geo.setAttribute('color', this.colors);
    geo.setAttribute('uv', this.uvs);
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

  quad(tile: number, x: number, y: number, z: number, u: T.Vector3, v: T.Vector3, color: T.Color, power: number, alpha: number, taper=1) {
    const i = this.cursor++ * 4;
    this.positions.setXYZ(i,x-taper*u.x-v.x,y-taper*u.y-v.y,z-taper*u.z-v.z);
    this.positions.setXYZ(i+1,x+taper*u.x-v.x,y+taper*u.y-v.y,z+taper*u.z-v.z);
    this.positions.setXYZ(i+2,x+u.x+v.x,y+u.y+v.y,z+u.z+v.z);
    this.positions.setXYZ(i+3,x-u.x+v.x,y-u.y+v.y,z-u.z+v.z);
    const s=(tile%4)*.25+.002, t=.752-(tile>>2)*.25;
    this.uvs.setXY(i,s,t);
    this.uvs.setXY(i+1,s+.246,t);
    this.uvs.setXY(i+2,s+.246,t+.246);
    this.uvs.setXY(i+3,s,t+.246);
    for (let j = i; j < i+4; j++) this.colors.setXYZW(j,color.r*power,color.g*power,color.b*power,alpha);
  }

  flush() {
    this.mesh.visible = this.cursor > 0;
    if (this.cursor) {
      this.mesh.geometry.setDrawRange(0,this.cursor*6);
      this.positions.needsUpdate = this.colors.needsUpdate = this.uvs.needsUpdate = true;
    }
    this.cursor = 0;
  }
}

class Puff {
  age = 0; life = 0; tile = 0; size = 0; growth = 0; opacity = 0; spin = 0; angle = 0;
  wind = 0; gravity = 0; drag = 0; stretch = 0; glow = 0; flat = false;
  anchored=false;
  source=new T.Vector3();
  pos = new T.Vector3();
  vel = new T.Vector3();
  color = new T.Color();
}

export class Particles {
  private readonly pool: Puff[];
  private readonly api;
  private readonly decal:{kind:'bullet'|'blood'|'scorch';position:Vec3;normal:Vec3;size:number;seed:number;amount:number}={
    kind:'bullet',position:[0,0,0],normal:[0,1,0],size:1,seed:0,amount:1,
  };
  private next = 0;
  private readonly smoke: Batch;
  private readonly hot: Batch;
  private readonly heat: Batch | null;
  private readonly marks: Batch;
  private readonly right = new T.Vector3();
  private readonly up = new T.Vector3();
  private readonly u = new T.Vector3();
  private readonly v = new T.Vector3();
  private readonly axis = new T.Vector3();
  private readonly tint = new T.Color();
  private markCount = 0;
  private markIndex = 0;
  private readonly maxMarks: number;
  readonly random = new Random();
  readonly atlas = new T.TextureLoader().load(atlasUrl);

  constructor(ctx: ClientContext) {
    const n = ctx.tier === 'low' ? 720 : ctx.tier === 'medium' ? 1260 : 2100;
    this.pool = Array.from({length:n},()=>new Puff());
    const options = { map:this.atlas, vertexColors:true, transparent:true, depthWrite:false };
    const api=this.api=lighting(ctx);
    const smoke=new T.MeshBasicNodeMaterial(options);
    if (api) {
      smoke.colorNode=materialColor.mul(vec4(api.particleLight(vec3(1),{thickness:.61}),1));
      smoke.opacityNode=api.softEdge(.37);
    }
    this.smoke = new Batch(ctx.scene,n,smoke,20);
    this.hot = new Batch(ctx.scene,n,new T.MeshBasicMaterial({...options, blending:T.AdditiveBlending, fog:false}),30);
    this.maxMarks = n;
    this.marks = new Batch(ctx.scene,n,new T.MeshBasicMaterial({...options, polygonOffset:true,polygonOffsetFactor:-2}),19);
    this.heat = null;
    if (ctx.tier === 'high') {
      const mat = new T.MeshBasicNodeMaterial({transparent:true, depthWrite:false, vertexColors:true});
      const wobble = sin(uv().y.mul(49).add(time.mul(28))).mul(.0015);
      const st=screenUV.add(vec2(wobble,0));
      mat.colorNode = api ? api.nits(api.sceneColor(st),1) : viewportSharedTexture(st).rgb;
      mat.opacityNode = uv().sub(.5).length().mul(-2).add(1).clamp().mul(.55);
      this.heat = new Batch(ctx.scene,16,mat,20);
    }
  }

  emit(tile: number, pos: Vec3, color: number, size: number, life: number, alpha=1, glow=0, delay=0) {
    const p = this.pool[this.next];
    this.next = (this.next+1) % this.pool.length;
    p.pos.fromArray(pos);
    p.vel.setScalar(0);
    p.tile=tile;
    p.color.setHex(color);
    p.size=size;
    p.age=-delay;
    p.life=life;
    p.opacity=alpha;
    p.glow=glow;
    p.growth=p.gravity=p.drag=p.stretch=0;
    p.wind=tile<4 ? .68 : 0;
    p.spin=tile<4 ? this.random.signed()*.37 : 0;
    p.angle=tile===4 || tile===5 ? this.random.signed()*.24 : this.random.next()*6.283;
    p.flat=p.anchored=false;
    return p;
  }

  mark(pos: Vec3, normal: Vec3, tile: number, color: number, radius: number, alpha=.9) {
    if (this.api) {
      const d=this.decal;
      d.kind=tile===12?'blood':tile===13?'scorch':'bullet';
      d.position=pos;d.normal=normal;d.size=radius*2;d.seed=this.random.seed;d.amount=alpha;
      this.api.render.decals.add(d);
      return;
    }
    const n = this.axis.fromArray(normal).normalize();
    const u = this.u.set(0,Math.abs(n.y)<.95?1:0,Math.abs(n.y)<.95?0:1).cross(n).normalize()
      .applyAxisAngle(n,this.random.next()*6.283).multiplyScalar(radius);
    const v = this.v.crossVectors(n,u);
    this.marks.cursor=this.markIndex;
    this.marks.quad(tile,pos[0]+n.x*.006,pos[1]+n.y*.006,pos[2]+n.z*.006,u,v,this.tint.setHex(color),1,alpha);
    this.markIndex=(this.markIndex+1)%this.maxMarks;
    this.marks.cursor=this.markCount=Math.min(this.markCount+1,this.maxMarks);
    this.marks.flush();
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
      const rad=(p.size+p.growth*t)*.5;
      const drag=1/(1+dt*p.drag);
      const {pos,vel}=p;
      let x=pos.x,y=pos.y,z=pos.z;
      if(p.anchored) {
        v.subVectors(pos,p.source);
        x-=v.x*.39;y-=v.y*.39;z-=v.z*.39;
        v.multiplyScalar(.66);
        u.subVectors(pos,camera.position).cross(v).normalize().multiplyScalar(rad);
      } else if (p.flat) {
        u.set(rad,0,0);
        v.set(0,0,-rad);
      } else if (p.stretch) {
        v.copy(vel).multiplyScalar(p.stretch*.5);
        u.subVectors(pos,camera.position).cross(v).normalize().multiplyScalar(rad);
      } else {
        const c=Math.cos(p.angle)*rad,s=Math.sin(p.angle)*rad;
        u.copy(right).multiplyScalar(c).addScaledVector(up,s);
        v.copy(up).multiplyScalar(c).addScaledVector(right,-s);
      }
      if (p.tile===16) {
        if (this.heat && this.heat.cursor<16) {
          const b=this.heat;
          b.quad(0,pos.x,pos.y,pos.z,u,v,p.color,1,1-t);
          const j=(b.cursor-1)*4;
          b.uvs.setXY(j,0,0).setXY(j+1,1,0).setXY(j+2,1,1).setXY(j+3,0,1);
        }
      } else {
        const batch=p.glow ? this.hot : this.smoke;
        const fade = p.tile<4 ? Math.min(1,(1-t)*2.1) : 1-t*t;
        const cooling=p.glow && p.tile<4 ? 1-t*.91 : 1;
        batch.quad(p.tile,x,y,z,u,v,p.color,p.glow || daylight,p.opacity*fade*cooling,p.anchored?.1:1);
      }
      pos.addScaledVector(vel,dt);
      pos.x+=env.wind[0]*dt*p.wind;
      pos.z+=env.wind[2]*dt*p.wind;
      vel.multiplyScalar(drag);
      vel.y-=p.gravity*dt;
      p.angle+=p.spin*dt;
    }
    this.smoke.flush();
    this.hot.flush();
    this.heat?.flush();
  }
}
