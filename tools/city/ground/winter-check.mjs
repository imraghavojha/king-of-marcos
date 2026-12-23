// Count actual game classes, including the areas between the 2 m samples.
// Each material span is counted by its length in 25 cm cells.
import {readFileSync} from 'node:fs';
import {loadHeight} from '../../../src/shared/height.ts';
const file=process.argv[2]??'assets/built/city/ground/height.bin';
const h=loadHeight(readFileSync(file).buffer);
const counts=new Float64Array(16);
for(let row=0;row<h.rows.length-1;row++){
  const end=h.rows[row+1];
  for(let i=h.rows[row];i<end;i++){
    const to=i+1<end?h.spans[i+1]>>>8:(h.fine.width-1)*8+1;
    counts[h.spans[i]&255]+=to-(h.spans[i]>>>8);
  }
}
const grass=counts[0]+counts[1]+counts[5];
const sqm=ids=>Math.round(ids.reduce((n,i)=>n+counts[i],0)/16);
console.log(JSON.stringify({
  openTurfM2:sqm([0,1,5]),winterRyeM2:sqm([1]),greenPct:+(counts[1]*100/grass).toFixed(3),
  duffM2:sqm([2]),asphaltM2:sqm([8]),concreteM2:sqm([9])
},null,2));
