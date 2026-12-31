import assert from 'node:assert/strict';
import { walking, native, walkBatch } from './walking.ts';
const f = x => +x.toFixed(3);
for (const mode of ['game', 'rapier']) {
  const paths = walking(mode);
  for (const [s, {path, repeat, restored}] of Object.entries(paths)) {
    assert.deepStrictEqual(path, repeat, s + ' repeat');
    assert.deepStrictEqual(path.slice(20), restored, s + ' restore');
    const pos = path.map(p => p.position);
    console.log(mode, s, pos.at(-1).map(f), 'peak', f(Math.max(...pos.map(p=>p[1]))),
      s === 'flat' ? path.filter((_,i)=>i<10||i>=45&&i<54).map(p=>f(-p.velocity[2])) :
      s === 'friend' ? f(Math.min(...pos.map(([x,,z])=>Math.hypot(x,z+1.6)))) :
      s === 'retreat' ? f(pos[42][2]-pos[34][2]) : '');
  }
}
for (const s of ['kerb','limit','high','stairs','gentle','steep']) for (const floor of [true,false])
  console.log('native',s,floor,...[.1,.2,.3].map(width => native(s,floor,width).map(f)));
if (process.argv.includes('--cost')) for (const crowd of [false,true]) for (const mode of ['game','rapier']) {
  const b=walkBatch(mode,crowd);
  for (let t=0;t<180;t++) b.step(t);
  const times=[];
  for(let i=0;i<9;i++) {
    const start=performance.now();
    for(let t=0;t<180;t++) b.step(t);
    times.push((performance.now()-start)/180);
  }
  console.log(mode,crowd,'ms/4',times.sort((a,b)=>a-b).map(f));
  b.free();
}
