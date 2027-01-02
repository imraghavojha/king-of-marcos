// Replays a selected set of events from the sound recorder through the game
// mixer and worklet. No speaker, renderer, bot, camera or simulation needed.
// node --experimental-strip-types tools/audio/listen/attack-replay.mjs LOG.json OUT [old source root]
// Supply either m13rain.json or m9start.json. The original log contains
// post-placement levels but no sample indices. Use take zero for both builds.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { execFileSync } from 'node:child_process';
const [file, out, root='.'] = process.argv.slice(2);
const source = name => import(resolve(root,name));
const {stage}=await source('tools/audio/listen/bench.mjs');
const {dsp, small, OP, SIZE}=await source('src/client/audio/dsp.ts');
const {specOf}=await source('src/client/audio/sounds.ts');
const {FLAT}=await source('src/client/audio/mixer.ts');
const tape=JSON.parse(readFileSync(file)), shot=tape.mission.startsWith('13');
const first=shot?14:15, duration=shot?5:6, rate=48000;
const keep=/^(line\.|gun\.battleRifle\.(close|burst)$|horn\.|crowd\.roar|imp\.concrete)/;
const events=tape.sounds.filter(([t,id])=>t>=first && t<first+duration && keep.test(id)).sort((a,b)=>a[0]-b[0]);
const bank=JSON.parse(readFileSync('assets/built/audio/sounds.json'));
const cache=new Map();
function take(id) {
  if(cache.has(id)) return cache.get(id);
  const entry=bank.voice[id]||bank.sfx[id];
  if(!entry) return null;
  const [offset,length]=bank.voice[id]?entry.v:entry.v[0];
  const input=readFileSync('assets/built/audio/'+(bank.voice[id]?'voice':entry.extra?'extra':'sfx')+'.bin').subarray(offset,offset+length);
  const raw=execFileSync('ffmpeg',['-nostdin','-loglevel','error','-i','pipe:0','-ac','1','-ar',String(rate),'-f','f32le','-'],{input,maxBuffer:8e6});
  const samples=small(new Float32Array(raw.buffer,raw.byteOffset,raw.length/4));
  const item={samples,slot:cache.size+1,seconds:samples.length/rate};
  cache.set(id,item);
  return item;
}
const {scene,clock,spoken}=stage();
let seed=1;
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
scene.bank.pick=take;scene.bank.has=id=>!!bank.sfx[id]||!!bank.voice[id];
const starts=[];
for(const [t,id,gain] of events) {
  const when=t-first;
  clock.currentTime=scene.mixer.now=when;
  if(id.startsWith('gun.')) {
    starts.push(when);
    scene.fight.events([{type:'shot',shooter:0,origin:[0,1,0],weapon:'battleRifle'}]);
  } else scene.mixer.play(id,0,0,0,20*Math.log10(gain)-specOf(id).gain,FLAT);
}
const ids=new Map([...cache].map(([id,v])=>[v.slot,id]));
const chosen=spoken.filter(c=>c[0]===OP.start && keep.test(ids.get(c[2])));
const focus=id=>shot?id.startsWith('gun.'):id.startsWith('line.');
function render(track) {
  const work=dsp(rate,OP,{voices:80,lean:false,meter:false},()=>{});
  const send=(...args)=>{const c=new Float64Array(SIZE);c.set(args);work.command(c,0);};
  send(OP.set,.65,0,0,0,1,1,0);
  // Keep the silent voices scheduled in both isolation passes, including
  // the shot/line sidechain. The limiter still runs separately per pass.
  for(const [id,item] of cache)work.put(item.slot,track===null||focus(id)===track?item.samples:new Int16Array(item.samples.length),null);
  const data=new Float32Array(Math.ceil(duration*rate/128)*128),right=new Float32Array(128);
  let n=0;
  for(let i=0;i<data.length;i+=128){
    while(n<chosen.length && chosen[n][3]<i+128)send(...chosen[n++]);
    work.render(data.subarray(i,i+128),right,i);
  }
  return data;
}
const mix=render(null),a=render(true),b=render(false);
function rms(x,at,len){const y=x.subarray(Math.round(at*rate),Math.round((at+len)*rate));return 10*Math.log10(y.reduce((s,v)=>s+v*v,0)/y.length+1e-12);}
const windows=shot?starts.map(t=>[t+.002,.041]):[[.98,1.45]];
const levels=windows.map(([t,len])=>({t:t+first,wanted:rms(a,t,len),other:rms(b,t,len),margin:rms(a,t,len)-rms(b,t,len)}));
mkdirSync(out,{recursive:true});
const dest=join(out,shot?'shots':'order');
execFileSync('ffmpeg',['-y','-v','error','-f','f32le','-ar',String(rate),'-ac','1','-i','pipe:0',dest+'.wav'],{input:Buffer.from(mix.buffer)});
writeFileSync(dest+'.json',JSON.stringify({events,starts:chosen.map(c=>[ids.get(c[2]),c[3]/rate+first,c[10]]),levels},null,2));
console.log(dest,levels.map(x=>x.margin.toFixed(1)));
