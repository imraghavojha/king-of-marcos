import * as T from 'three';
import CameraControls from 'camera-controls';
import { playerController } from 'three-player-controller';
import { acceleratedRaycast, MeshBVH } from 'three-mesh-bvh';
import { SHIN } from '../../src/physics/space.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import { outline } from '../../src/shared/vehicle.ts';
import { eyeHeight } from '../../src/shared/movement.ts';
import type { PlayerState, Vec3 } from '../../src/shared/types.ts';
import type { World } from '../../src/sim/world.ts';
import type { ChaseCamera } from '../../src/client/core/camera.ts';
import { direction, solidRay } from '../../src/client/core/aim.ts';

// Headless Node has no element. The disconnected controls still allocate an unused layout rect.
if (typeof DOMRect === "undefined") Object.assign(globalThis, { DOMRect: class { x=0; y=0; width=0; height=0; } });
CameraControls.install({ THREE: T });
const geometry = new T.BoxGeometry(), mat = new T.MeshBasicMaterial({ side: T.DoubleSide });
geometry.boundsTree = new MeshBVH(geometry);
const dead = ANIMS.indexOf('death');

// Reuse one unit BVH. Transform only local panels returned by the game's spatial index.
class LocalMeshes {
  pool: T.Mesh[] = [];
  list: T.Mesh[] = [];
  offset = new T.Vector3();
  box(at: Vec3, yaw: number, pitch: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    if (Math.min(w,h,d) <= 0) return;
    const obj = this.pool[this.list.length] ??= new T.Mesh(geometry, mat);
    obj.raycast = acceleratedRaycast;
    obj.rotation.set(pitch,yaw,0,'YXZ');
    obj.scale.set(w,h,d);
    obj.position.fromArray(at).add(this.offset.set(x,y,z).applyQuaternion(obj.quaternion));
    obj.updateMatrixWorld();
    this.list.push(obj);
  }
  fill(world: World, from: Vec3, r: number, view: ChaseCamera, p: PlayerState) {
    this.list.length = 0;
    const [x,y,z] = from;
    // Movement-only fixtures expose a procedural ray instead of a panel index.
    if (!world.around) {
      const proxy = this.pool[0] ??= new T.Mesh(geometry, mat);
      proxy.raycast = (caster, hits) => {
        const { origin, direction } = caster.ray;
        world.ray(...origin.toArray(), ...direction.toArray(), caster.far);
        if (world.distance < caster.far) hits.push({ distance:world.distance, point:caster.ray.at(world.distance,new T.Vector3()), object:proxy });
      };
      this.list.push(proxy);
      return;
    }
    for (const i of world.around(x,z,r)) {
      const { panel: b } = world.boxes[i];
      if (!world.active(i)) continue;
      const [w,h,d] = b.half, a = b.center;
      if (Math.abs(a[1]-y) > r+h+d || (a[0]-x)**2 + (a[2]-z)**2 > (w+d+h+r)**2) continue;
      if (!b.opening) this.box(a,b.yaw,b.pitch,0,0,0,2*w,2*h,2*d);
      else {
        const [l,bot,right,top] = b.opening;
        this.box(a,b.yaw,b.pitch,(l-w)/2,0,0,l+w,2*h,2*d);
        this.box(a,b.yaw,b.pitch,(right+w)/2,0,0,w-right,2*h,2*d);
        this.box(a,b.yaw,b.pitch,(right+l)/2,(top+h)/2,0,right-l,h-top,2*d);
        this.box(a,b.yaw,b.pitch,(right+l)/2,(bot-h)/2,0,right-l,bot+h,2*d);
      }
    }
    for (const v of view.others?.vehicles ?? []) {
      if (v.id === p.vehicle || Math.hypot(v.position[0]-x,v.position[2]-z) > r+7) continue;
      const b = outline[v.kind];
      this.box(v.position,2*Math.atan2(v.rotation[1],v.rotation[3]),0,0,(b.top+b.low)/2,(b.back-b.front)/2,2*b.wide,b.top-b.low,b.front+b.back);
    }
    const army = view.army;
    if (army) for (let i=0; i<army.count; i++) {
      if (army.anim[i] === dead || army.engine?.[i] || (army.x[i]-x)**2+(army.z[i]-z)**2 > (r+0.35)**2) continue;
      this.box([army.x[i],army.y[i],army.z[i]],army.yaw[i],0,0,0.92,0,0.48,1.84,0.42);
    }
  }
}

class Probe {
  lens = new T.PerspectiveCamera(60,16/9,0.08,200);
  meshes = new LocalMeshes();
  controls = new CameraControls(this.lens);
  controller = new playerController();
  pivot = new T.Vector3();
  last = Infinity;
  constructor() {
    this.controller.camera = this.lens;
    this.controller.getColliderMeshes = () => this.meshes.list;
    this.controller.cam.epsilon = 0.15;
    this.controller.cam.collisionLerp = 1;
    this.controls.colliderMeshes = this.meshes.list;
  }
}
const probes = new WeakMap<ChaseCamera,Probe>();
export function alternative(mode: string, view: ChaseCamera, dt: number, world: World, p: PlayerState, from: Vec3, eye: Vec3,
  yaw: number, pitch: number, fov: number, aspect: number, cut: boolean) {
  let q = probes.get(view);
  if (!q) probes.set(view, q = new Probe());
  const a = q.pivot.fromArray(from), b = q.lens.position.fromArray(eye);
  const len = b.distanceTo(a);
  if (len < 0.15) return len;
  const u = b.clone().sub(a).normalize();
  let safe = len;
  if (mode === 'arm' || mode === 'phantom') {
    // SpringArm3D custom shape option. Same Rapier cylinder and safe-fraction search as protect().
    const r = Math.min(0.2,Math.max(0.1,0.08*Math.tan(fov*Math.PI/360)*Math.hypot(aspect,1)+0.025));
    const reach = world.walk?.(p).reaches;
    const clear = (t: number) => !reach || reach(a.x,a.y-SHIN-r,a.z,a.x+t*u.x,a.y-SHIN-r+t*u.y,a.z+t*u.z,r,SHIN+2*r);
    if (!clear(len)) {
      let lo = 0, hi = len;
      for (let i=0;i<8;i++) { const t = (lo+hi)/2; if (clear(t)) lo=t; else hi=t; }
      safe = mode === 'arm' ? lo : hi;
    }
  } else {
    q.meshes.fill(world,from,len+1,view,p);
    if (mode === 'controls' || mode === 'hybrid') {
      q.lens.fov = fov; q.lens.aspect = aspect;
      q.controls.camera = q.lens; // refresh all four near corners after zoom/FOV changes
      void q.controls.setLookAt(...eye,...from,false);
      q.controls.update(dt);
      safe = q.lens.position.distanceTo(a);
      if (safe < len-1e-5) safe -= 0.08;
    } else if (mode === 'player') {
      q.controller.cam.updateWithRaycast(a,len,0.12);
      safe = q.lens.position.distanceTo(a);
    }
  }
  if (mode === 'hybrid') return Math.max(0.12, safe);
  // Hard inward stop, damp extension only. Preserve heading and the existing sight calculation.
  const limit = Math.max(0.12,Math.min(len,safe,cut ? Infinity : q.last+dt*(p.vehicle === null ? 1.8 : 11)));
  q.last = limit < len-0.005 ? limit : Infinity;
  a.addScaledVector(u,limit).toArray(eye);
  return limit*Math.max(0.1,-u.dot(new T.Vector3(...direction(yaw,pitch))));
}

export function record(Camera: typeof ChaseCamera, mode: string) {
  const original = Camera.prototype.update;
  const scope = globalThis as typeof globalThis & { __clock?: {real: () => number}; __reuseLens?: unknown };
  const clock = scope.__clock?.real ?? performance.now.bind(performance);
  Camera.prototype.update = function(...args) {
    const [,p,shown,w,lens,,again] = args, start = clock();
    original.apply(this,args);
    const cost = clock()-start;
    if (again || !w || !scope.__clock) return;
    const origin = lens.position, eye = origin.toArray(), v = new T.Vector3();
    let blocked = 0;
    for (let i=0;i<50;i++) {
      v.set((i%10+0.5)/5-1,(Math.floor(i/10)+0.5)/2.5-1,0.5).unproject(lens).sub(origin).normalize();
      if (solidRay(w,eye,v.toArray(),1,true) < 1) blocked++;
    }
    const centre = v.fromArray(shown); centre.y += eyeHeight(p)-0.09;
    const depth = -centre.clone().applyMatrix4(lens.matrixWorldInverse).z;
    const size = 1/(Math.max(0.1,depth)*Math.tan(lens.fov*Math.PI/360));
    const delta = centre.sub(origin), distance = delta.length();
    const hidden = solidRay(w,eye,delta.normalize().toArray(),distance,true) < distance-0.05;
    const forward = lens.getWorldDirection(v).toArray();
    const target = origin.clone().addScaledVector(v, solidRay(w,eye,forward,100)).toArray();
    scope.__reuseLens = { mode, cost, eye, blocked, hidden, size, zoom:this.zoom, forward, target, aim:p.aiming, shoulder:this.shoulder };
  };
}
