import * as T from 'three/webgpu';
import type { ClientContext } from '../core/context.ts';
import type { SurfaceId, Vec3, WeaponId } from '../../shared/types.ts';
import { SIGNATURES } from './signatures.ts';
import { Random } from './particles.ts';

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

class Piece {
  pos = new T.Vector3();
  vel = new T.Vector3();
  size = new T.Vector3();
  rotation = new T.Euler();
  spin = new T.Vector3();
  tint = new T.Color();
  life = 0;
  floor = 0;
  surface: SurfaceId = 'concrete';
  kind = 0;
  asleep = false;
}

const down: Vec3 = [0,-1,0];

export class Debris {
  private readonly pool: Piece[];
  private readonly groups: T.InstancedMesh[];
  private readonly dummy = new T.Object3D();
  private readonly origin: Vec3 = [0,0,0];
  private readonly random = new Random();
  private cursor = 0;
  constructor(privateContext: ClientContext) {
    this.ctx = privateContext;
    const max = privateContext.tier === 'low' ? 96 : privateContext.tier === 'high' ? 320 : 180;
    this.pool = Array.from({length:max},()=>new Piece());
    const matte = new T.MeshStandardMaterial({roughness:.84,flatShading:true});
    const shard=new T.CylinderGeometry(.084,.48,1,5).rotateX(Math.PI/2);
    const vertices=shard.attributes.position;
    for (let i=0;i<vertices.count;i++) {
      const x=vertices.getX(i),z=vertices.getZ(i);
      vertices.setX(i,x+.13*z);
      vertices.setZ(i,z+Math.sin(x*12)*.136);
    }
    shard.computeVertexNormals();
    this.groups = [
      new T.InstancedMesh(new T.DodecahedronGeometry(.54),matte,max),
      new T.InstancedMesh(new T.BoxGeometry(),matte,max),
      new T.InstancedMesh(new T.CylinderGeometry(.48,.5,1,9),new T.MeshStandardMaterial({metalness:.6,roughness:.3}),max),
      new T.InstancedMesh(new T.TetrahedronGeometry(.65),new T.MeshStandardMaterial({roughness:.08,metalness:.3,transparent:true,opacity:.68}),max),
      new T.InstancedMesh(shard,matte,max),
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
    const p=this.pool[this.cursor];
    this.cursor=(this.cursor+1)%this.pool.length;
    const r=this.random;
    p.kind=kind;
    p.pos.fromArray(pos);
    p.tint.setHex(tint).multiplyScalar(.8+.35*r.next());
    p.rotation.set(r.next()*6,r.next()*6,r.next()*6);
    p.spin.set(r.signed()*15,r.signed()*15,r.signed()*15);
    p.asleep=false;
    p.life=life;
    return p;
  }

  private ground(p: Piece) {
    const o=this.origin;
    o[0]=p.pos.x+p.vel.x*.38; o[1]=p.pos.y+.03; o[2]=p.pos.z+p.vel.z*.38;
    const hit=this.ctx.world.raycast(o,down,8);
    p.floor=hit?.point[1] ?? this.ctx.world.groundHeight(o[0],o[2]);
    p.surface=hit?.surface ?? 'concrete';
  }

  casing(pos: Vec3, right: T.Vector3, seed: number, weapon: WeaponId) {
    this.random.seed=seed;
    const spec=SIGNATURES[weapon];
    if (!spec.hull) return;
    const p=this.take(pos,2,spec.hull,9);
    p.vel.copy(right).multiplyScalar(spec.throwSpeed*(.84+this.random.next()*.35));
    p.vel.y+=weapon==='leverAction'?3.45:spec.eject<0?.33:1.29+this.random.next();
    if (weapon==='leverAction') { p.vel.x*=.18; p.vel.z*=.18; }
    p.size.set(spec.diameter,spec.length,spec.diameter);
    this.ground(p);
    if (weapon==='beltFed') {
      const link=this.take(pos,1,0x373b3f,6);
      link.vel.copy(right).multiplyScalar(-1.6);
      link.size.set(.022,.008,.014);
      link.floor=p.floor; link.surface=p.surface;
    }
  }

  /** Cosmetic impulse, metres per second. Large chunks can use the optional Rapier prop pool. */
  burst(pos: Vec3, impulse: Vec3, surface: SurfaceId, seed: number, count=12, size=.15) {
    const r=this.random;
    r.seed=seed;
    const wood=surface==='wood', glass=surface==='glass', box=wood || surface==='brick' || surface==='tile';
    const kind=wood?4:glass?3:box?1:0;
    count=Math.min(count,this.pool.length);
    for (let i=0;i<count;i++) {
      const p=this.take(pos,kind,TINT[surface],size>.1?60:4);
      const s=(wood?.19+r.next()**3*1.04:.36+r.next())*size;
      p.size.set(wood?.105*s:s,glass?.045*s:wood?.063*s:s*.61,wood?s*1.84:s*.83);
      const speed=1.6+Math.min(4,size*10);
      p.vel.set(impulse[0]+r.signed()*speed,impulse[1]+r.next()*speed,impulse[2]+r.signed()*speed);
      if (i===0) this.ground(p);
      else {
        p.floor=this.ctx.world.groundHeight(pos[0]+p.vel.x*.35,pos[2]+p.vel.z*.35);
        p.surface='concrete';
      }
    }
  }

  update(dt: number) {
    const d=this.dummy;
    for (const group of this.groups) group.count=0;
    for (let i=0;i<this.pool.length;i++) {
      const p=this.pool[i];
      if (p.life<=0) continue;
      p.life-=dt;
      if (!p.asleep) {
        p.vel.y-=9.81*dt;
        p.pos.addScaledVector(p.vel,dt);
        p.rotation.x+=p.spin.x*dt;
        p.rotation.y+=p.spin.y*dt;
        p.rotation.z+=p.spin.z*dt;
        const y=p.floor+(p.kind===2?p.size.x:p.size.y)*.5;
        if (p.pos.y<=y && p.vel.y<0) {
          p.pos.y=y;
          p.vel.y*=-restitution(p.surface);
          p.vel.x*=.65; p.vel.z*=.65;
          p.spin.multiplyScalar(.57);
          if (p.vel.y<.49) {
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
      d.updateMatrix();
      mesh.setMatrixAt(mesh.count,d.matrix);
      mesh.setColorAt(mesh.count++,p.tint);
    }
    for (const group of this.groups) {
      group.visible=group.count>0;
      if (group.visible) group.instanceMatrix.needsUpdate=group.instanceColor!.needsUpdate=true;
    }
  }
}
