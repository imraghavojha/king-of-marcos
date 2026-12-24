import * as T from 'three/webgpu';
import type { ClientContext } from '../core/context.ts';
import type { Vec3 } from '../../shared/types.ts';

class Drop {
  object:T.Object3D|null=null;
  readonly v=new T.Vector3(); readonly spin=new T.Vector3(); readonly half=new T.Vector3(); readonly to=new T.Quaternion();
  floor=0; hits=0; lying=0; asleep=true;
}
/** Empty magazines. They fall out of the gun, bounce once or twice and stay where they are for the whole fight. */
export class Drops {
  private readonly slots:Drop[];
  private readonly ctx:ClientContext;
  private cursor=0;
  private readonly box=new T.Box3();
  private readonly size=new T.Vector3();
  private readonly mid=new T.Vector3();
  private readonly q=new T.Quaternion();
  private readonly axis=new T.Vector3();
  private readonly up=new T.Vector3(0,1,0);
  /** It touches the ground: position and speed. */
  landed?:(at:Vec3,speed:number)=>void;
  constructor(ctx:ClientContext) { this.ctx=ctx;this.slots=Array.from({length:ctx.tier==='low'?6:18},()=>new Drop()); }

  /** `part` stays in the gun. A copy of it falls, which shares its mesh and its textures. */
  let(part:T.Object3D,velocity:Vec3,seed:number) {
    const d=this.slots[this.cursor];this.cursor=(this.cursor+1)%this.slots.length;
    if(d.object)this.ctx.scene.remove(d.object);
    part.updateWorldMatrix(true,true);
    // The part turns about the grip of the gun. What falls turns about its own middle.
    this.box.makeEmpty();
    let first:T.Mesh|undefined;
    part.traverse((o)=>{if(!first&&(o as T.Mesh).isMesh)first=o as T.Mesh;});
    if(!first)return;
    if(!first.geometry.boundingBox)first.geometry.computeBoundingBox();
    this.box.copy(first.geometry.boundingBox!);this.box.getCenter(this.mid);this.box.getSize(this.size);
    const mesh=new T.Mesh(first.geometry,first.material),holder=new T.Group();
    mesh.position.copy(this.mid).negate();mesh.castShadow=this.ctx.tier!=='low';mesh.receiveShadow=true;holder.add(mesh);
    holder.position.copy(this.mid).applyMatrix4(first.matrixWorld);first.getWorldQuaternion(holder.quaternion);
    d.object=holder;d.half.copy(this.size).multiplyScalar(.5);
    const r=(n:number)=>{const s=Math.sin(seed*12.9898+n*78.233)*43758.5453;return (s-Math.floor(s))*2-1;};
    d.v.set(velocity[0]+r(1)*.25,velocity[1]-.7,velocity[2]+r(2)*.25);d.spin.set(r(3)*5,r(4)*3,r(5)*5);
    d.hits=d.lying=0;d.asleep=false;
    const p=holder.position;d.floor=this.ctx.world.floorBelow?.(p.x,p.z,p.y)??this.ctx.world.groundHeight(p.x,p.z);
    this.ctx.scene.add(holder);
  }
  reset() { for(const d of this.slots){if(d.object)this.ctx.scene.remove(d.object);d.object=null;d.asleep=true;} }

  update(dt:number) {
    for(const d of this.slots) {
      if(d.asleep||!d.object)continue;
      const o=d.object,h=d.half;
      if(d.lying>0) {
        // Falls over onto its broad side.
        d.lying+=dt;o.quaternion.slerp(d.to,1-Math.exp(-dt*(6+d.lying*60)));
        o.position.x+=d.v.x*dt;o.position.z+=d.v.z*dt;d.v.multiplyScalar(Math.exp(-6*dt));
        o.position.y=d.floor+this.tall(o.quaternion,h);
        if(d.lying>.7){o.quaternion.copy(d.to);o.position.y=d.floor+Math.min(h.x,h.y,h.z);d.asleep=true;}
        continue;
      }
      d.v.y-=9.81*dt;o.position.addScaledVector(d.v,dt);
      const w=d.spin.length();if(w>.01)o.quaternion.premultiply(this.q.setFromAxisAngle(this.axis.copy(d.spin).divideScalar(w),w*dt));
      const low=o.position.y-this.tall(o.quaternion,h);
      if(low>d.floor||d.v.y>0)continue;
      const p=o.position,speed=-d.v.y;
      p.y+=d.floor-low;this.landed?.([p.x,d.floor,p.z],speed);
      if(speed>1.1&&d.hits++<2) { d.v.y=speed*.24;d.v.x*=.6;d.v.z*=.6;d.spin.multiplyScalar(-.55);d.spin.x+=1.5; }
      else {
        this.axis.set(h.x<=h.y&&h.x<=h.z?1:0,h.y<h.x&&h.y<=h.z?1:0,h.z<h.x&&h.z<h.y?1:0);
        this.axis.applyQuaternion(o.quaternion);if(this.axis.y<0)this.axis.negate();
        d.to.setFromUnitVectors(this.axis,this.up).multiply(o.quaternion);d.lying=.001;
      }
    }
  }
  /** Half its height as it is turned now. */
  private tall(q:T.Quaternion,h:T.Vector3) {
    const {x,y,z,w}=q;
    return Math.abs(2*(x*y+z*w))*h.x+Math.abs(1-2*(x*x+z*z))*h.y+Math.abs(2*(y*z-x*w))*h.z;
  }
}
