import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {levelFor,simBuild} from './level.ts';
import {person} from './person.ts';
import {Session,Tape} from '../../src/lab/session.ts';
import {led} from '../../src/lab/adapter.ts';
import {CHARACTERS} from '../../src/shared/constants.ts';
import {rider,stable,RIDE} from '../../content/missions/15-open-gym/ride.ts';
import {walled} from '../../content/missions/15-open-gym/reins.ts';
const rec=JSON.parse(readFileSync(new URL('./ride-source.json',import.meta.url)));
const tape=Tape.unpack(rec.inputs,1),level=await levelFor(rec.recipe.mission),build=simBuild();
assert.equal(rec.commands.length,0);
for(const crew of [1,4]){
 const recipe={...rec.recipe, players:CHARACTERS.slice(0,crew).map((character,id)=>({id,character,name:''}))};
 assert.equal(recipe.players[0].character,rec.recipe.players[0].character);
 const session=new Session(recipe,level()),game=session.game,g=game.s;
 const people=recipe.players.slice(1).map(({id})=>person(game,recipe.seed+31*id,id));
 let snap={tick:0,players:g.players,soldiers:g.army.view,vehicles:g.vehicles,objective:g.objective,props:g.props,people:g.people,pickups:g.pickups},events=[];
 let first=0,last=0,near=0,miss=0,over=0,blink=0,swaps=0,drops=0,previous=[],big={};
 const slots=new Set();
 if(crew===1)for(let k=1;k<4;k++){
   const {at,yaw}=stable(k,1);
   console.log('stall',k,at,walled(game,...at,yaw,true),game.world.groundHeight(at[0],at[2],at[1]+.5));
 }
 for(let t=0;t<rec.ticks;t++){
   const target=crew>1?led(game,snap):null;
   const frames=[tape.frame(t,0),...people.map(p=>p.play(target))],looks=[tape.look(t,0),...people.map(p=>[...p.look])];
   ({snapshot:snap,events}=session.step(frames,...looks));
   for(const e of events){
     if(e.type==='brought'){if(e.player)people[e.player-1]?.brought(e.yaw);blink++;}
     if(e.type==='mission'&&e.phase.startsWith('big/'))big[e.phase]=session.tick;
   }
   const age=game.runtime.piece('pen0');
   if(age<=0||age>=RIDE)continue;
   first||=session.tick;last=session.tick;
   for(const p of g.players){
      const own=g.vehicles[p.vehicle];
      if(!own||!own.occupants.includes(p.id)){miss++;continue}
      if(previous[p.id]&&previous[p.id]!==own.tag)swaps++;
      previous[p.id]=own.tag;
      slots.add(own.tag);
      const yaw=rider(Number(own.tag.slice(4)),age).yaw;
      if(g.vehicles.some(v=>v.kind==='horse'&&!v.occupants.length&&v.health>0&&Math.hypot(v.position[0]-own.position[0],v.position[2]-own.position[2])<6&&(v.position[0]-own.position[0])*Math.sin(yaw)+(v.position[2]-own.position[2])*Math.cos(yaw)>0))near++;
   }
 }
 const recording=session.recording(build);
 console.log({caught:g.counters["ride/caught"]??0,build,crew,first,last,near,miss,swaps,slots:[...slots],blink,big,final:game.runtime.id});
 if(crew===1)assert.equal(recording.inputs,rec.inputs);
 assert.ok(first>0&&last-first>800&&near===0&&swaps===0&&miss===0&&slots.size===crew);
 const from=first-30,to=crew===4?from+240:last+30;
 writeFileSync(process.env.OUT_DIR+'/tape'+crew+'.json',JSON.stringify({recording,meta:{mission:recipe.mission,film:{from,to,acts:['ride'],moments:[],marks:[]}}}));
}
