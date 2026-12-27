import {CAMPAIGN} from '../../content/missions/index.ts';
import {CHARACTERS,UNITS} from '../../src/shared/constants.ts';
import {isComplete,led,actOf} from '../../src/lab/adapter.ts';
import {Session} from '../../src/lab/session.ts';
import {levelFor} from './level.ts';
import {person} from './person.ts';
async function run(mission,crew,seed){
 const players=CHARACTERS.slice(0,crew).map((character,id)=>({id,character,name:''}));
 const session=new Session({mission,seed,players},(await levelFor(mission))()),game=session.game,g=game.s;
 const people=players.map((_,i)=>person(game,seed+i*31,i));
 let s={tick:0,players:g.players,soldiers:g.army.view,vehicles:g.vehicles,objective:g.objective,props:g.props,people:g.people,pickups:g.pickups},events=[];
 const seen=new Set(),before=new Map(),runs=new Map(),trace={}, cavalry=UNITS.indexOf('cavalry');
 let mounted=0,emptyBehind=0,following=0,longest=0,armyRiding=0,broken=0,complete=false,emptyMoving=0;
 while(session.tick<45000){
   const to=led(game,s),frames=people.map(p=>p.play(to)),looks=people.map(p=>[...p.look]);
   ({snapshot:s,events}=session.step(frames,...looks));
   for(const e of events)if(e.type==='brought')people[s.players.findIndex(p=>p.id===e.player)]?.brought(e.yaw);
   const horses=g.vehicles.filter(v=>v.kind==='horse'&&v.health>0),army=g.army.view;
   for(let n=0;n<army.count;n++)if(!army.engine[n]&&g.army.hp[n]>0&&((army.flags[n]&8)||army.unit[n]===cavalry)){armyRiding++;break;}
   const moving=new Map();
   if(mission.startsWith('15'))for(const v of horses){
      const [x,y,z]=v.position, dist=Math.hypot(x+1284.72,z+1.19);
      if(!before.has(v.id)||dist<1&&!seen.has(v.id)){
        console.log('entry',session.tick,s.objective?.id,v.id,v.tag,...v.position.map(n=>n.toFixed(3)),v.yaw.toFixed(2),v.occupants,Number(dist.toFixed(2)));
        if(dist<1)seen.add(v.id);
      }
   }
   for(const v of horses){ const old=before.get(v.id);const dx=old?v.position[0]-old[0]:0,dz=old?v.position[2]-old[2]:0,d=Math.hypot(dx,dz);before.set(v.id,[...v.position]); if(d>0.067&&d<1){moving.set(v.id,[dx/d,dz/d]);if(!v.occupants.length)emptyMoving++} }
   for(const p of g.players){
     const own=g.vehicles[p.vehicle];if(!own||own.kind!=='horse')continue;
     mounted++;if(!own.occupants.includes(p.id))broken++;
     const face=moving.get(own.id)??[-Math.sin(own.yaw),-Math.cos(own.yaw)];
     for(const other of horses){
       if(other.occupants.length)continue;
       const x=other.position[0]-own.position[0],z=other.position[2]-own.position[2];
       if(Math.hypot(x,z)>=6||x*face[0]+z*face[1]>=0)continue;
       emptyBehind++;
       const move=moving.get(other.id);
       if(!moving.has(own.id)||!move||move[0]*face[0]+move[1]*face[1]<0.55)continue;
       following++;
       const key=[s.objective?.id,p.id,own.tag,other.tag].join('/'),r=runs.get(key),n=r?.tick===session.tick-1?r.n+1:1;
       runs.set(key,{tick:session.tick,n});longest=Math.max(longest,n);trace[key]=(trace[key]??0)+1;
     }
   }
   if(isComplete(events)){complete=true;break}
 }
 console.log(JSON.stringify({mission,crew,seed,ticks:session.tick,complete,armyRiding,mounted,broken,emptyMoving,emptyBehind,following,longest,trace}));
}
for(const id of process.argv.slice(2)){
 const [num,crew='1',seed='1']=id.split('/');
 await run(CAMPAIGN.find(x=>x.startsWith(num+'-')),Number(crew),Number(seed));
}
