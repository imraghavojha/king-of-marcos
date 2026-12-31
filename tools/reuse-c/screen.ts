import { ScreenRayIntersector } from '@pmndrs/pointer-events';
import { Mesh, PerspectiveCamera, SphereGeometry, Vector2, Vector3 } from 'three';
import { ChaseCamera } from '../../src/client/core/camera.ts';
import { whereIs } from '../../src/client/ui/prompts.ts';
import type { Thing } from '../../src/shared/types.ts';
import { hull } from '../../src/shared/vehicle.ts';
import { tick, yard } from './course.ts';

const g=yard(), p=g.s.players[0];
g.s.players[1].position=[-7,0,0];
const targets: Thing[]=[['prop',0],['pickup',0],['car',0],['prop',1]];
const camera=new PerspectiveCamera(60,16/9,0.08,100);
const picker=new ScreenRayIntersector((point,coords)=>{ coords.copy(point as Vector2); return camera; },{});
const targets3D=targets.map(([kind,id])=>{
  const mesh=new Mesh(new SphereGeometry(kind==='car'?0.45:0.25,16,12));
  mesh.name=kind+'/'+id;
  return mesh;
});
for(const shoulder of [1,-1] as const) for(const target of targets) {
  const [kind,id]=target;
  tick(g,kind==='car'?hull(g.s.vehicles[0],p.position):kind==='pickup'?g.s.pickups[id].position:g.s.props[id].position);
  const {snapshot}=g.tick(), view=new ChaseCamera();
  view.others=snapshot; view.shoulder=shoulder;
  for(let i=0;i<45;i++) {
    view.yaw=p.yaw; view.pitch=p.pitch;
    view.update(1/30,p,p.position,g.world,camera);
  }
  for(const [i,on] of targets.entries()) {
    targets3D[i].position.fromArray(whereIs(on,snapshot,null,1,p.position)!);
    targets3D[i].updateMatrixWorld();
  }
  const project=new Vector3().copy(targets3D[targets.indexOf(target)].position).project(camera);
  const pick=(point:Vector2)=>{
    picker.startIntersection(point);
    for (const mesh of targets3D) picker.executeIntersection(mesh,0);
    return picker.finalizeIntersection(camera).object.name||'-';
  };
  console.log({shoulder,target:target.join('/'),advertised:p.on?.join('/'),centre:pick(new Vector2()),
    projected:pick(new Vector2(project.x,project.y)),distancePx:Math.round(Math.hypot(project.x*640,project.y*360))});
}
g.world.rest();
