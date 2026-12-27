import {play} from './zz-curve.ts';
import {CAMPAIGN} from '../../content/missions/index.ts';
import {levelFor} from './level.ts';
import {writeFileSync} from 'node:fs';
const mission=CAMPAIGN.find(m=>m.startsWith(process.argv[2]+'-')),load=await levelFor(mission);
const results=[];
for (const crew of [1,4]) for (const seed of [1,2,3]) for (const side of (seed+crew===3||seed+crew===5||seed+crew===7?[1,0]:[0,1])){
 const source=()=>{const l=load();return !side?{...l,mission:{...l.mission,fittings:undefined}}:l};
 const r=await play({mission,crew,seed,minutes:25},source,1600);
 results.push({crew,seed,side,...r});
 const {tick,ms,put,help,downs,severe,wall,done}=r;
 console.log("GAME",mission,crew,seed,side,tick,ms,put,help,downs,severe,wall,done);
 if(process.env.OUT_DIR)writeFileSync(process.env.OUT_DIR+'/'+mission+'-compare.json',JSON.stringify(results));
}
