import {spawnSync} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
const out='refs/shots/stage';
mkdirSync(out,{recursive:true});
const missions={
'01-quiet-hours':[
  ['door',{id:'Help next door',at:['neighbour',1.7,-.8,-1.7],to:['neighbour',0,.42],active:['door']}],
  ['ladder',{id:'Get downstairs',at:['out'],to:['ladder',0,2.4],active:['unhook']}],
  ['crossing',{id:'Hold the courtyard',at:['court'],to:['clinic',0,1],hour:7.24,seconds:62}]],
'02-toll-road':[
  ['van',{id:'Find the ambulance',at:['siren',-2],to:['glass',0,1.1]}],
  ['tow',{id:'Hook the tow line',at:['cable',1.4,-.6,1.5],to:['cable'],active:['winch']}],
  ['cart',{id:'Break the toll line',at:['grille'],to:['cart',0,.95],active:['tollCart']}]],
'03-dine-in':[
  ['supper',{id:'Stay for supper',at:['booth'],to:['table',.36,.34,.38],phase:'supper',seconds:8,active:['bread']}],
  ['parcel',{id:'Stay for supper',at:['booth'],to:['table',.36,.31,.38],phase:'supper',seconds:28,aim:true}],
  ['chain',{id:'Bury him under supplies',at:['prep'],to:['chain',0,.46],phase:'rack',active:['pullChain','shootLatch']}]],
'04-new-year':[
  ['breaker',{id:'Restore power',at:['relay'],to:['breaker',0,1.2],active:['breaker']}],
  ['terms',{id:'Enter the ring',at:['dais',.5,0,-3.3],to:['dais',0,1.25],hour:23.93}],
  ['fuse',{id:'Lure him over fireworks',at:['fuse',-2.5,-1.14,.61],to:['fuse'],phase:'midnight',active:['lightFuse','touchOff'],hour:23.93}]],
'05-still-water':[
  ['pier',{id:'Slip the mooring',at:['slip'],to:['landing'],pickups:[['crossbow',['landing']]]}],
  ['spring',{id:'Look through the glass',at:['reflection'],to:['reflection',-1.6,0,.83],boat:true}],
  ['last',{id:'Put out the lamp',at:['lamp',-2,0,2],to:['lamp',0,1.36],active:['hood']}]],
};
for(const [mission,list] of Object.entries(missions)){
  const num=mission.slice(0,2);
  if(process.argv.length>2&&!process.argv.slice(2).includes(num))continue;
  const path=out+'/'+num+'.json';
  writeFileSync(path,JSON.stringify(list.map(([name,beat],i)=>({out:out+'/'+num+'-'+name+'.png',eval:'window.beat('+JSON.stringify(beat)+')',wait:i?1300:2400}))));
  const result=spawnSync(process.execPath,['tools/bench/shot.mjs','--query','play&mission='+mission+'&tier=low&only=render,terrain,buildings,vehicles,stage','--eval','tests/stage/eye.js','--shots',path,'--size','1088x612'],{stdio:'inherit'});
  if(result.status)process.exitCode=1;
}
