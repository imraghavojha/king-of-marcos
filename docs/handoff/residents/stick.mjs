// Stick figures of what folk/mind.ts and folk/body.ts make of a pose, from the built motion file, without a picture.
// node --experimental-strip-types stick.mjs list.json joints.json; python3 stick.py joints.json out.png
// list.json: an array of {key,who,steps:[[t,pose,speed]],at:[...],struck:[x,y,z]}
import { readFileSync, writeFileSync } from 'node:fs';
const R=new URL('../../../',import.meta.url).pathname;
const { loadMotion, loadCast } = await import(R+'src/client/stage/folk/data.ts');
const { Body } = await import(R+'src/client/stage/folk/body.ts');
const { Mind, around } = await import(R+'src/client/stage/folk/mind.ts');
const assets={ json: async p=>JSON.parse(readFileSync(R+'assets/built/'+p)), buffer: async p=>Uint8Array.from(readFileSync(R+'assets/built/'+p)).buffer };
const motion=await loadMotion(assets), cast=await loadCast(assets);
const out=[];
for (const s of JSON.parse(readFileSync(process.argv[2]))) {
  const who=cast.find(w=>w.id===(s.who??'denim')), seed=s.seed??12345, b=new Body(motion,who,seed), m=new Mind(who,seed), shots=[], key=s.key??'x';
  let t=0,z=0,v=0,clip='';const clips=[];
  for (const at of s.at) { for (; t<at; t+=1/60) {
      const [,pose,speed]=s.steps.findLast(x=>x[0]<=t); v+=(speed-v)*(1-Math.exp(-9/60)); z-=v/60; around.time=100+t;
      around.sights.length=0; if (s.bang!==undefined && t>=s.bang && t<s.bang+1.2) around.sights.push({at:[0,1,8],pull:1,fear:.8,kind:'bang'}); for (const x of s.fear??[]) around.sights.push({at:[x[0],1,x[1]+(x[2]?z:0)],pull:1,fear:.6,kind:'soldier'});
      if (s.struck && t>=s.struck[0] && t<s.struck[1]) around.struck.set(key,{at:[0,1,8],back:false}); else around.struck.delete(key);
      if (s.bang!==undefined && Math.abs(t-s.bang)<1/120) b.startle(.9);
      const w=m.think(pose,[0,0,z],0,v,false,key,motion); b.update(1/60,w,v,[0,0,z],0);
      const name=w.clip+(w.arms?'+'+w.arms:''); if(name!==clip) clips.push(t.toFixed(1)+' '+(clip=name)); }
    shots.push({t:at,p:Array.from(b.p,v=>v*b.tall),face:Array.from(b.face,x=>+x.toFixed(2))}); }
  out.push({name:(s.name??key)+': '+clips.join(', '),shots}); if(s.show) console.log(s.name??key,shots.map(x=>x.t+':'+x.face.join('/')).join('  '));
}
writeFileSync(process.argv[3],JSON.stringify({parent:motion.parent,out}));
