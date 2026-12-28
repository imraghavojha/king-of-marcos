import * as T from 'three/webgpu';
import { tsl, type Node } from '../../render/tsl.ts';

const {Fn,If,uniform,float,vec2,vec3,mix}=tsl;

/** Concrete that is driven on: darker, browner, every cast panel its own tone. With drains, water stands only where it would run. */
interface Lot {
  /** x and z of two corners. */
  box:[number,number,number,number];
  /** Each drain, and the higher place its trail of water comes from. */
  drains?:{at:[number,number];from:[number,number]}[];
  /** Kept free of water: x, z, radius. */
  dry?:[number,number,number];
  /** People walk here and nobody drives: no rubber, no oil, no kerb. */
  walk?:true;
}
export const lots:Lot[]=[
  // Arba, between buildings 1 and 2. The trails follow the survey: the ground rises that way.
  {box:[3463,-347,3532,-283],drains:[{at:[3508,-326],from:[3514.6,-332.6]},{at:[3489.5,-309.5],from:[3490.2,-300]}],dry:[3502,-317,5]},
  // Arba, the east car park with the pickup, up to the fronts of the houses.
  {box:[3568,-412,3664,-252]},
  // Toll Road forecourt. Water runs from the restaurant apron towards the two low edges by the cars.
  {box:[2352,-402,2424,-332],drains:[{at:[2414,-375],from:[2402,-372]},{at:[2402,-393],from:[2393,-387]}],dry:[2398,-374,3]},
  // Paths and the bus loop, mission 13.
  {box:[-690,-120,-440,130],walk:true},
];

// Only the car park next to the camera is in the shader. They lie further apart than one can tell their tones.
const box=uniform(new T.Vector4(1,1,0,0)),drains=[0,1].map(()=>uniform(new T.Vector4())),dry=uniform(new T.Vector4()),led=uniform(0);
/** 1 where cars drive, 0 where people walk. */
export const wheels=uniform(1);
export function nearestLot(x:number,z:number){
  let best:Lot|undefined,least=160;
  for(const lot of lots){
    const [a,b,c,d]=lot.box,far=Math.hypot(Math.max(a-x,0,x-c),Math.max(b-z,0,z-d));
    if(far<least){least=far;best=lot;}
  }
  if(!best){box.value.set(1,1,0,0);led.value=0;return;}
  box.value.set(...best.box);wheels.value=best.walk?0:1;led.value=best.drains?1:0;
  best.drains?.forEach((d,i)=>drains[i].value.set(...d.at,...d.from));
  const [x0,z0,r]=best.dry??[0,0,0];dry.value.set(x0,z0,r,0);
}

/** 1 inside the car park next to the camera, softly 0 outside. */
export const inLot=(p:Node):Node=>{
  const edge=p.sub(box.xy).min(box.zw.sub(p)).toConst();
  return edge.x.min(edge.y).smoothstep(0,3);
};
/** Tint of a cast panel. `at` counts panels. */
export const slabTone=(at:Node):Node=>{
  const cell=at.floor().toConst(),h=vec2(cell.dot(vec2(127.1,311.7)),cell.dot(vec2(269.5,183.3))).sin().mul(43758.5453).fract().toConst();
  return vec3(.27,.252,.23).mul(h.x.mul(.18).add(.91)).mul(mix(vec3(1),vec3(1.02,1,.97),h.y));
};
/** x: how far the drains decide where water stands. y: how low the place is, 0 dry to 1 deep. */
export const drained=Fn(([p,inside]:Node[])=>{
  const out=vec2(0).toVar();
  If(inside.mul(led).greaterThan(.001),()=>{
    const low=float(.45).toVar();
    for(const d of drains){
      const way=d.zw.sub(d.xy).toConst(),off=p.sub(d.xy).toConst(),t=off.dot(way).div(way.dot(way).max(.01)).clamp().toConst();
      // The trail wanders a little and gets thinner uphill.
      const side=vec2(way.y.negate(),way.x).normalize().mul(t.mul(9).sin().mul(.3).mul(t));
      low.assign(low.max(off.length().mul(-.1).add(.99)).max(off.sub(way.mul(t)).sub(side).length().mul(-.34).add(.84).sub(t.mul(.12))));
    }
    low.assign(mix(low,.2,p.sub(dry.xy).length().smoothstep(dry.z.add(.8),dry.z)));
    out.assign(vec2(inside,low));
  });
  return out;
},{p:'vec2',inside:'float',return:'vec2'});
