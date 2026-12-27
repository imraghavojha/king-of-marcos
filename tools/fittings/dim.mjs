import {points} from './mesh.ts'
for (const name of process.argv.slice(2)){
 const v=points(name),ranges=[];
 for(let i=0;i<3;i++){
 const q=v.map(a=>a[i]);ranges.push([Math.min(...q).toFixed(2),Math.max(...q).toFixed(2)].join('..'));
 }
 console.log(name,v.length,...ranges)
}
