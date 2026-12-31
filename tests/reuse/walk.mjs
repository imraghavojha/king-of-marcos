import assert from 'node:assert/strict';
import { walking, native } from './walking.ts';
const f = x => +x.toFixed(3);
for (const mode of ['game', 'rapier']) {
  const paths = walking(mode);
  for (const [s, {path, repeat, restored}] of Object.entries(paths)) {
    assert.deepStrictEqual(path, repeat, s + ' repeat');
    assert.deepStrictEqual(path.slice(20), restored, s + ' restore');
    const pos = path.map(p => p.position);
    console.log(mode, s, pos.at(-1).map(f), 'peak', f(Math.max(...pos.map(p=>p[1]))),
      s === 'flat' ? { start:path.findIndex(p=>p.velocity[2]<0)+1, full:path.findIndex(p=>-p.velocity[2]>=3.199)+1, stop:path.slice(45).findIndex(p=>p.velocity[2]===0)+1, ninth:-path[8].velocity[2], eighth:-path[52].velocity[2] } :
      s === 'friend' ? f(Math.min(...pos.map(([x,,z])=>Math.hypot(x,z+1.6)))) :
      s === 'retreat' ? f(pos[42][2]-pos[34][2]) : '');
  }
}
for (const s of ['kerb','limit','high','stairs','gentle','steep']) for (const floor of [true,false])
  console.log('native',s,floor,...[.1,.2,.3].map(width => native(s,floor,width).map(f)));
