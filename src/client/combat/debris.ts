import * as T from 'three/webgpu';
import type { ClientContext } from '../core/context.ts';
import type { SurfaceId, Vec3, WeaponId } from '../../shared/types.ts';
import { SIGNATURES } from './signatures.ts';
import { Random } from './particles.ts';
import { shape } from '../world/buildings/pieces.ts';

export const TINT: Record<SurfaceId, number> = {
  asphalt:0x685f55, concrete:0xb3a692, limestone:0xd9c9aa, brick:0xad6243, stucco:0xcab696,
  drywall:0xebe0c8, wood:0xbd844d, metal:0x706c64, glass:0xacf0fc, plate:0x72797e, mail:0x676a69,
  flesh:0x85090a, cloth:0x907552, grass:0x7f8440, dirt:0x826044, mud:0x593a26, water:0xb9e2ee,
  snow:0xe7efff, tile:0xd5c4b4, carpet:0x928574, foliage:0x668039,
};

export function restitution(surface: SurfaceId) {
  switch (surface) {
    case 'water': case 'mud': case 'snow': return 0;
    case 'carpet': case 'grass': case 'dirt': case 'foliage': return .1;
    case 'wood': return .33;
    case 'metal': case 'plate': return .59;
    default: return .44;
  }
}

/** Which of the groups below each material breaks into. */
const LUMP=[0],STONE=[1,5,0,1],BRICK=[1,5],WOOD=[4,6,4],SHEET=[7],BOARD=[8,8,0],GLASS=[3];

class Piece {
  pos = new T.Vector3();
  vel = new T.Vector3();
  size = new T.Vector3();
  rotation = new T.Euler();
  spin = new T.Vector3();
  tint = new T.Color();
  life = 0;
  floor = -Infinity;
  sample=0;
  surface: SurfaceId = 'concrete';
  kind = 0;
  asleep = false;
  /** Set on a case until it first touches the ground. */
  weapon: WeaponId | null = null;
}

const down: Vec3 = [0,-1,0];

export class Debris {
  private readonly pool: Piece[];
  private readonly groups: T.InstancedMesh[];
  private readonly dummy = new T.Object3D();
  private readonly origin: Vec3 = [0,0,0];
  private readonly random = new Random();
  private cursor = 0;
  /** A case touches the ground for the first time. */
  landed?: (at: Vec3, speed: number, weapon: WeaponId) => void;
  private cold = true;
  constructor(privateContext: ClientContext) {
    this.ctx = privateContext;
    const max = privateContext.tier === 'low' ? 96 : privateContext.tier === 'high' ? 320 : 180;
    this.pool = Array.from({length:max},()=>new Piece());
    const matte = new T.MeshStandardMaterial({roughness:.84,flatShading:true,vertexColors:true});
    const shard=new T.CylinderGeometry(.084,.48,1,5).rotateX(Math.PI/2);
    const vertices=shard.attributes.position;
    for (let i=0;i<vertices.count;i++) {
      const x=vertices.getX(i),z=vertices.getZ(i);
      vertices.setX(i,x+.13*z);
      vertices.setZ(i,z+Math.sin(x*12)*.136);
    }
    shard.computeVertexNormals();
    // The same broken shapes as the rubble of houses, dark where they broke.
    const torn=(g:T.BufferGeometry)=>{
      const own=g.attributes.own,n=g.attributes.position.count,color=new Float32Array(n*3).fill(1);
      if(own)for(let i=0;i<n;i++)color.fill(1-.55*own.getW(i),i*3,i*3+3);
      g.setAttribute('color',new T.BufferAttribute(color,3));
      return g;
    };
    // Those are thin along z. Here a piece lies down by its y.
    const flat=(name:Parameters<typeof shape>[0],variant:number)=>shape(name,variant).rotateX(Math.PI/2);
    this.groups = [
      new T.InstancedMesh(torn(shape('crumb')),matte,max),
      new T.InstancedMesh(torn(flat('rough',1)),matte,max),
      new T.InstancedMesh(new T.CylinderGeometry(.48,.5,1,9),new T.MeshStandardMaterial({metalness:.6,roughness:.3}),max),
      new T.InstancedMesh(new T.TetrahedronGeometry(.65),new T.MeshStandardMaterial({roughness:.08,metalness:.3,transparent:true,opacity:.68}),max),
      new T.InstancedMesh(torn(shard),matte,max),
      new T.InstancedMesh(torn(flat('rough',2)),matte,max),
      new T.InstancedMesh(torn(flat('board',2)),matte,max),
      new T.InstancedMesh(torn(flat('block',1)),matte,max),
      new T.InstancedMesh(torn(flat('flake',1)),matte,max),
    ];
    for (const mesh of this.groups) {
      mesh.frustumCulled=false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.setColorAt(0,this.pool[0].tint);
      mesh.count=0;
      privateContext.scene.add(mesh);
    }
  }
  private readonly ctx: ClientContext;

  private take(pos: Vec3, kind: number, tint: number, life: number) {
    let candidate=this.cursor;
    for(let i=0;i<this.pool.length;i++){
      const j=(this.cursor+i)%this.pool.length,slot=this.pool[j];
      if(slot.life<=0){candidate=j;break;}
      if(slot.asleep || (!this.pool[candidate].asleep && slot.life<this.pool[candidate].life))candidate=j;
    }
    const p=this.pool[candidate];
    this.cursor=(candidate+1)%this.pool.length;
    const r=this.random;
    p.kind=kind;
    p.pos.fromArray(pos);
    p.tint.setHex(tint).multiplyScalar(.8+.35*r.next());
    p.rotation.set(r.next()*6,r.next()*6,r.next()*6);
    p.spin.set(r.signed()*15,r.signed()*15,r.signed()*15);
    p.asleep=false;p.weapon=null;
    p.floor=-Infinity;p.sample=0;
    p.life=life;
    return p;
  }

  private ground(p: Piece) {
    const o=this.origin;
    o[0]=p.pos.x;o[1]=p.pos.y+.065;o[2]=p.pos.z;
    let hit=this.ctx.world.raycast(o,down,32);
    // Newly broken faces and thin vertical studs aren't horizontal supports.
    if(hit && hit.normal[1]<.35)hit=null;
    p.floor=hit?.point[1]??(this.ctx.world.floorBelow?.(o[0],o[2],o[1])??(this.ctx.level?-Infinity:0));
    p.sample=p.kind===2?.044:.21;
    p.surface=hit?.surface ?? 'concrete';
  }

  casing(pos: Vec3, right: T.Vector3, seed: number, weapon: WeaponId, ahead?: T.Vector3) {
    this.random.seed=seed;
    const spec=SIGNATURES[weapon];
    if (!spec.hull) return;
    const p=this.take(pos,2,spec.hull,9);
    p.vel.copy(right).multiplyScalar(spec.throwSpeed*(.84+this.random.next()*.35));
    p.vel.y+=weapon==='leverAction'?3.45:spec.eject<0?.33:1.29+this.random.next();
    if (weapon==='leverAction') { p.vel.x*=.18; p.vel.z*=.18; }
    // As large as in life. Small ones go up a little so that they cross the picture; a rifle's, thrown as high, would stand against the sky.
    p.size.set(spec.diameter,spec.length,spec.diameter);
    p.vel.y+=spec.length>.04?.2:.8;
    // Forward as much as sideways: the lens is at the shooter's right shoulder and must not be hit by them.
    if (ahead) p.vel.multiplyScalar(.62).addScaledVector(ahead,1.5+this.random.next()*.8).setY(p.vel.y/.62);
    p.weapon=weapon;
    // End over end, four to six times a second. Any slower, a rifle's case hung in the air like a wooden peg.
    p.spin.x=(p.spin.x<0?-1:1)*(25+this.random.next()*13);
    this.ground(p);
    if (weapon==='beltFed') {
      const link=this.take(pos,1,0x373b3f,6);
      link.vel.copy(right).multiplyScalar(-1.6);
      link.size.set(.022,.008,.014);
      link.floor=p.floor; link.surface=p.surface;link.sample=.12;
    }
  }

  /** Cosmetic impulse, metres per second. Large chunks can use the optional Rapier prop pool. */
  burst(pos: Vec3, impulse: Vec3, surface: SurfaceId, seed: number, count=12, size=.15) {
    const r=this.random;
    r.seed=seed;
    const wood=surface==='wood', glass=surface==='glass', box=wood || surface==='brick' || surface==='tile';
    const sheet=surface==='metal' || surface==='plate', board=surface==='drywall' || surface==='stucco', stone=surface==='concrete' || surface==='limestone';
    const kinds=wood?WOOD:glass?GLASS:sheet?SHEET:board?BOARD:box?BRICK:stone?STONE:LUMP;
    count=Math.min(count,this.pool.length);
    let floor=-Infinity,material:SurfaceId=surface;
    for (let i=0;i<count;i++) {
      const p=this.take(pos,kinds[i%kinds.length],TINT[surface],size>.1?60:4);
      // Many small ones, a few large.
      const s=(wood?.19+r.next()**3*1.04:box||stone?.24+r.next()**2*1.2:.36+r.next())*size;
      p.size.set(wood?.105*s:s,glass?.045*s:wood?.063*s:s*.61,wood?s*1.84:s*.83);
      // From a flat scale to a lump. All alike they looked like dice.
      if((box&&!wood)||stone){p.size.set(s*(.8+r.next()*.9),s*(.12+r.next()*.32),s*(.45+r.next()*.6));p.tint.multiplyScalar(.6+r.next()*.36);}
      else if(sheet)p.size.set(s*(.3+r.next()*.6),s*.07,s*(.6+r.next()*.9));
      else if(board)p.size.set(s*(.6+r.next()*.8),Math.min(.014,s*.12),s*(.5+r.next()*.7));
      const speed=1.6+Math.min(4,size*10);
      p.vel.set(impulse[0]+r.signed()*speed,impulse[1]+r.next()*speed,impulse[2]+r.signed()*speed);
      if (i===0) {this.ground(p);floor=p.floor;material=p.surface;}
      else {p.floor=floor;p.surface=material;p.sample=.09+r.next()*.27;}
    }
  }

  reset() {
    this.cursor=0;
    for(const p of this.pool)p.life=0;
    for(const group of this.groups){group.count=0;group.visible=false;}
  }

  update(dt: number) {
    let queries=this.ctx.tier==='low'?9:18;
    const d=this.dummy,eye=this.ctx.camera?.position;
    for (const group of this.groups) group.count=0;
    for (let i=0;i<this.pool.length;i++) {
      const p=this.pool[i];
      if (p.life<=0) continue;
      p.life-=dt;
      if(p.asleep && (p.sample-=dt)<=0 && queries>0){
        this.ground(p);queries--;
        p.sample=.48+i%8*.06;
        if(p.pos.y-p.floor>Math.max(.075,p.size.y*.62))p.asleep=false;
      }
      if (!p.asleep) {
        p.sample-=dt;
        if(queries>0 && p.sample<=0 && (p.kind===2 || p.vel.y<0 && p.pos.y-p.floor<1.2)) {
          this.ground(p);queries--;
        }
        p.vel.y-=9.81*dt;
        p.pos.addScaledVector(p.vel,dt);
        p.rotation.x+=p.spin.x*dt;
        p.rotation.y+=p.spin.y*dt;
        p.rotation.z+=p.spin.z*dt;
        const y=p.floor+(p.kind===2?p.size.x:p.size.y)*.5;
        if (p.pos.y<=y && p.vel.y<0) {
          p.pos.y=y;
          if(p.weapon) {this.landed?.(p.pos.toArray(this.origin),-p.vel.y,p.weapon);p.weapon=null;}
          p.vel.y*=-restitution(p.surface);
          const friction=p.kind===2?.79:.59;
          p.vel.x*=friction;p.vel.z*=friction;
          p.sample=0;
          p.spin.multiplyScalar(.57);
          if (p.vel.y<.49 && (p.kind!==2 || p.vel.x*p.vel.x+p.vel.z*p.vel.z<.27)) {
            p.asleep=true;
            p.rotation.x=p.kind===2?Math.PI/2:0;
            p.rotation.z=0;
            if (p.surface==='water') p.life=0;
          }
        }
      }
      const mesh=this.groups[p.kind];
      d.position.copy(p.pos);
      d.rotation.copy(p.rotation);
      d.scale.copy(p.size).multiplyScalar(Math.min(1,p.life*3));
      // A lump as large as a fist that comes at the lens would cover the picture. It is gone before that.
      if(eye&&!p.asleep&&Math.max(p.size.x,p.size.y,p.size.z)>.08)d.scale.multiplyScalar(T.MathUtils.smoothstep(eye.distanceTo(p.pos),.9,1.5));
      d.updateMatrix();
      mesh.setMatrixAt(mesh.count,d.matrix);
      mesh.setColorAt(mesh.count++,p.tint);
    }
    for (const group of this.groups) {
      // Let the title's first frame prepare the opaque and glass variants.
      group.visible=this.cold||group.count>0;
      if (group.count) group.instanceMatrix.needsUpdate=group.instanceColor!.needsUpdate=true;
    }
    this.cold=false;
  }
}
