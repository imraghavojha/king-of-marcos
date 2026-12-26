/**
 * The dust of a fallen house without a graphics chip: the real Haze class, and how much of the view it blocks second by second.
 * node --experimental-strip-types src/client/combat/bake/dust.ts [metres from the middle, 14] [obstacle at so many metres]
 * An estimate: round clouds, the dome of pall.ts with its lumps on average. A film shows holes and thick places.
 */
import { registerHooks } from 'node:module';
registerHooks({ load(u,c,n){ return /\.(png|jpg|glb|bin)(\?.*)?$/.test(u) ? {format:'module',shortCircuit:true,source:'export default ""'} : n(u,c); } });
const T=await import('three/webgpu');
const {BILLOW,mean,pall}=await import('../wear.ts'),{reached}=await import('../../../shared/gust.ts');
const {Haze}=await import('../haze.ts'),{Random}=await import('../particles.ts');
const cam=new T.PerspectiveCamera(55,16/9,.1,400), eye=+(process.argv[2]??14);
const random=new Random();random.seed=7;

const {initLighting,lighting}=await import('../lighting.ts');
const car=+(process.argv[3]??99); // something that stands in the way of the dust, metres from the middle, on the player's side
const ctx:any={tier:'high',camera:cam,scene:new T.Scene(),params:new URLSearchParams(),environment:{wind:[.8,0,.3],weather:'clear',wetness:0},
  world:{raycast:(o:any,d:any,m:number)=>{const t=(car-o[2])/d[2];return o[1]<1.9&&d[2]>.2&&t>0&&t<m&&Math.abs(o[0]+d[0]*t)<2.6?{distance:t}:null}},local:{zoom:0}};
await initLighting(ctx);
// Without the noise volume it would fall back to clouds alone, as on Low.
lighting(ctx)!.render.shapes=new T.Data3DTexture(new Uint8Array(4),1,1,1);
const h:any=new Haze(ctx,{random,emit(){throw 1}} as any);
cam.position.set(0,1.9,eye);cam.lookAt(0,1.9,0);cam.updateMatrixWorld();
h.collapse([0,.3,0],6,0x9d9fa4,0xc9ccd1);
// Light that gets through between the eye and a target. A cloud lets less through in its middle; the shader's holes grow with its age.
const from=new T.Vector3(),to=new T.Vector3(),d=new T.Vector3(),q=new T.Vector3();
const through=(a:number[],b:number[])=>{from.fromArray(a);to.fromArray(b);d.copy(to).sub(from);const len=d.length();d.normalize();let left=1;
  for(let i=0;i<h.mesh.count;i++){const m=h.mesh.instanceMatrix.array as Float32Array;q.set(m[i*16+12],m[i*16+13],m[i*16+14]).sub(from);const z=q.dot(d);if(z<.8||z>len)continue;
    const across=Math.sqrt(Math.max(0,q.lengthSq()-z*z)),R=h.form.array[i*4+3]/2*Math.sqrt(h.form.array[i*4+2]);if(across>=R)continue;
    const age=h.form.array[i*4],near=Math.min(1,Math.max(0,(z-.6)/4));left*=1-Math.min(1,h.look.array[i*4+3])*Math.max(0,1-(across/R)**2-age*.7)*near*near*(3-2*near);}
  // The dome: 22 m from the edge of what fell, 12 m high (collapse() in haze.ts, BILLOW in wear.ts).
  const wide=6*Math.min(1,.4+now*2)+reached({t:0,at:[0,0,0],far:22,speed:12},now),high=12*pall.high(now);
  let lost=0;for(let k=0;k<60;k++){const t=(k+.5)/60*Math.min(len,26),y=(from.y+d.y*t)/high,o=Math.hypot(from.x+d.x*t,from.z+d.z*t)/wide,b=1-o*o-y*y;{const q=Math.min(1,Math.max(0,(t-.5)/4.1));const v=Math.min(1,Math.max(0,(t-3.2)/2));lost+=mean(b,Math.max(0,y),now)*(q*q*(3-2*q)+1.4*v*v*(3-2*v))*Math.min(len,26)/60;}}
  return left*Math.exp(-BILLOW*pall.thick(now)*lost);};let now=0;
const targets:[string,number[],number[]][]=[['himself, 3 m ahead',[0,1.9,eye],[0,1.2,eye-3]],['rubble 6 m ahead',[0,1.9,eye],[0,1,eye-6]],['the heap in the middle',[0,1.9,eye],[0,1.5,0]],['the broken edge, 9 m up',[0,1.9,eye],[0,9,-3]],['the street left',[0,1.9,eye],[-22,2,eye-14]],['the street right',[0,1.9,eye],[22,2,eye-14]],['behind the player',[0,1.9,eye],[4,1.9,eye+16]]];
console.log('light blocked, percent; player',eye,'m from the middle; obstacle',car);
console.log(' s  '+targets.map(t=>t[0].padStart(22)).join('')+'   clouds within 3 m of the player');
for(let f=0;f<=60*13;f++){h.update(1/60);now=(f+1)/60;if(f===30||f%60===0&&f)console.log((f/60).toFixed(1).padStart(4)+targets.map(t=>String(Math.round(100-100*through(t[1],t[2]))).padStart(22)).join('')+String(h.slots.filter((w:any)=>w.age<w.life&&w.stays&&w.pos.distanceTo(cam.position)<3+w.size).length).padStart(8));}
export {};
