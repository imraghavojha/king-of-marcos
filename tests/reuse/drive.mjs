import assert from 'node:assert/strict';
import { driving, driveBatch, push } from './driving.ts';
import { readChassis } from '../../src/shared/car-grid.ts';
const f = n => +n.toFixed(3);
for (const mode of ['game','rapier']) {
  for (const [s,{path,repeat,restored}] of Object.entries(driving(mode))) {
    assert.deepStrictEqual(path, repeat, s+' repeat');
    assert.deepStrictEqual(path.slice(20), restored, s+' restore');
    const end = path.at(-1), cs = path.map(v=>readChassis(v.chassis,{}));
    const z = path.map(v=>v.position[2]), maxRoll = Math.max(...cs.map(c=>Math.abs(c.roll)*180/Math.PI));
    const half = path.find(v=>Math.abs(v.yaw)>=Math.PI);
    const bend = path.slice(36,81).reduce((n,v,i)=>n+Math.abs(cs[36+i].yawRate*v.speed)/9.81,0)/45;
    console.log(mode,s,end.position.map(f),'km/h',f(end.speed*3.6),'yaw',f(end.yaw),'roll',f(maxRoll), f(cs.at(-1).roll*180/Math.PI),
      s==='turn' ? ['diameter',half?.position[0],path[2].steer] : s==='launch' ? ['to60', (path.findIndex(v=>v.speed>=60/3.6)+1)/30,'v3',path[2].speed] :
      s==='bend' ? ['g',f(bend)] : s==='land' ? [path[59].position[1],cs[59].rise,Math.min(...path.map(v=>v.position[1]))] :
      s==='slope' ? [z[149],Math.max(...z.slice(0,150).map(Math.abs))] : [f(Math.min(...z)),f(z[99])]);
    if (process.env.SHOW===s) for(let i=0;i<120;i+=5) console.log(i,path[i].position.map(f),f(path[i].speed),f(path[i].yaw),f(cs[i].pitch),f(cs[i].rise),f(cs[i].treadFL),f(cs[i].treadRL));
  }
}
for (const mode of ['game','rapier']) {
  const path = push(mode);
  assert.deepStrictEqual(path,push(mode));
  assert.deepStrictEqual(path.slice(20),push(mode,structuredClone(path[19])));
  console.log(mode,'push',f(-12-path.at(-1)[1].position[2]),'min centre gap',f(Math.min(...path.map(([a,b])=>a.position[2]-b.position[2]))));
}
