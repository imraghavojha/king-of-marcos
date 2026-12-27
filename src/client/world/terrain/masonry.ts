import * as T from 'three/webgpu';
import { tsl } from '../../render/tsl.ts';
import { outside } from '../inside.ts';
import { api,shared,scan,finish,asClass,type Scans } from './finish.ts';

// Vertical cast faces carry timber grain across adjacent spans. Road lines,
// structural steel and painted furniture preserve their own base pigments.
export function masonry(set:Scans){
  const {positionWorld,normalWorld,normalView,cameraViewMatrix,attribute,texture,mix,float,vec2,vec3,vec4,cameraPosition}=tsl;
  const mat=new T.MeshStandardNodeMaterial({side:T.DoubleSide});
  const tint=attribute('tint','vec3'),kind=attribute('finish','float');
  const p=positionWorld;
  const vertical=float(1).sub(normalWorld.y.abs().smoothstep(.26,.71));
  const along=mix(p.x,p.z,normalWorld.x.abs().greaterThan(.707).select(1,0));
  const coord=mix(p.xz,vec2(along,p.y),vertical);
  const concrete=asClass(kind,1), asphalt=asClass(kind,2),enamel=asClass(kind,3);
  const panel=concrete.mul(vertical),backfill=asClass(kind,6);
  const layer=mix(float(6),float(10),panel.round()).sub(asphalt).mul(backfill.oneMinus());
  const f=scan(set,coord.mul(.5),layer);
  const cloud=texture(set.macro,coord.mul(.126));
  const grain=texture(set.macro,coord.mul(vec2(.37,.021)));
  const dist=p.sub(cameraPosition).length();
  const near=float(1).sub(dist.smoothstep(14,36));
  const repeat=coord.div(vec2(1.22,.612)).fract().sub(.5).abs();
  const seam=repeat.x.max(repeat.y).add(cloud.b.sub(.5).mul(.008)).smoothstep(.487,.499);
  const hole=float(1).sub(repeat.sub(vec2(.28,.24)).mul(vec2(1.22,.612)).length().smoothstep(.012,.021));
  const streak=grain.a.smoothstep(.61,.81).mul(repeat.x.smoothstep(.38,.5)).mul(.3);
  const tie=seam.mul(.31).add(hole.mul(.73)).mul(near).add(streak).mul(panel);
  const ends=attribute('joint','vec2');
  const tooled=ends.x.min(ends.y).add(cloud.b.sub(.5).mul(.011));
  const line=float(1).sub(tooled.smoothstep(.002,.013)).mul(concrete).mul(float(1).sub(vertical)).mul(near);
  const shoulder=float(1).sub(tooled.sub(.022).abs().smoothstep(.003,.013)).mul(concrete).mul(.094);
  const rainline=float(1).sub(p.y.add(42.29).add(grain.a.sub(.5).mul(.22)).smoothstep(.08,.42))
    .mul(concrete).mul(p.x.greaterThan(300).and(p.x.lessThan(610)).select(1,0));
  const shade=float(1).sub(tie).sub(line.mul(.64)).add(shoulder).sub(rainline.mul(.47)).clamp(.18,1.1);
  const cast=f.c.rgb.mul(tint.div(vec3(.43,.402,.365)).clamp(.58,1.16));
  const stone=mix(cast,f.c.rgb,asphalt).mul(cloud.a.sub(.5).mul(.49).add(1));
  const paint=mix(tint,f.c.rgb,f.c.a.smoothstep(.59,.86).mul(enamel));
  const turf=f.c.rgb.mul(cloud.a.mul(.92).add(.41)).mul(vec3(.81,.89,.74));
  mat.colorNode=mix(mix(paint,stone,concrete.add(asphalt)),turf,backfill).mul(shade).clamp(.02,.85);
  mat.roughnessNode=mix(float(.61),f.n.b,concrete.add(asphalt).add(backfill)).sub(rainline.mul(.31)).clamp(.16,.99);
  mat.metalnessNode=asClass(kind,4);
  mat.aoNode=mix(float(1),f.n.a,concrete.add(asphalt));
  const axis=mix(vec3(1,0,0),vec3(0,0,1),normalWorld.x.abs().greaterThan(.707).select(1,0));
  const bitangent=mix(vec3(0,0,-1),vec3(0,1,0),vertical);
  const xy=f.n.rg.sub(.5).mul(2).mul(concrete.add(asphalt).add(backfill)).mul(.88);
  const bump=axis.mul(xy.x).add(bitangent.mul(xy.y));
  mat.normalNode=normalView.add(cameraViewMatrix.mul(vec4(bump,0)).xyz).normalize();
  if(shared){
    // Glass keeps the place of its lamp where stone keeps its joints.
    const dusk=float(1).sub(api.environment.solarDirection.y.smoothstep(-.04,.035));
    mat.emissiveNode=api.nits(0xffdbab,asClass(kind,5).mul(dusk).mul(api.poweredNode(ends)).mul(7600));
  }
  // A railing or a path that a travelling room passes over is not in that room.
  const free=outside();if(free)mat.maskNode=free;
  return finish(mat,f.c.a.sub(line.mul(.26)),.75,.8,asphalt.mul(.55));
}
