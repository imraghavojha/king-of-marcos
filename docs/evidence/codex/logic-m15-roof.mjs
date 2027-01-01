// Isolate Blanco Hall, with the occupied set present. No movement, population or renderer.
import { readFileSync } from 'node:fs';
import { loadCityTile } from '../../../src/shared/city-load.ts';
import { Game } from '../../../src/sim/index.ts';
import { shoot } from '../../../src/sim/combat.ts';
import { propInReach } from '../../../src/sim/offers.ts';
import { lastDoor, housePieces } from '../../../content/missions/15-open-gym/stairs.ts';
import { banner } from '../../../content/missions/15-open-gym/works.ts';
import gym from '../../../content/missions/15-open-gym/index.ts';

const bytes=readFileSync('assets/built/city/buildings/tiles/-11_1.bin');
const buildings=loadCityTile(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)).buildings.filter(b=>b.id===31);
const mission={ id:gym.id, start:[-1327.7,32.25,212.6], areas:gym.areas, set:{things:gym.set.things.filter(t=>t.key==='halyard')}, course:{pieces:housePieces}, objectives:[], props:gym.props.filter(p=>p.id==='rope') };
const g=new Game({seed:1,mission:gym.id,players:[{id:0,character:'raghav',name:''}]},{mission,buildings});
const c=g.runtime,w=g.world,base=w.panelBase(31),[x,,z]=gym.areas.banner.center;
function report(when){
  for(const j of [3499,3500]){
    const [X,Y,Z]=w.boxes[base+j].panel.center;
    console.log(when,j,[X,Y,Z],Math.hypot(X-x,Z-z),w.hp[base+j]);
  }
  console.log(c.counters['banner/down'],g.s.falls,g.events.map(e=>e.phase??e.type));
}
const initial=g.save();
report('before');
g.s.time=105;c.activate(0);banner(c);report('cut');
g.s.time+=166;console.log('officers done',gym.acts[6].done(c));
g.restore(initial);
const [X,,Z]=w.boxes[base+3499].panel.center;
for(let i=0;i<30 && w.hp[base+3499];i++)shoot(g,'leverAction',[X,33.8,Z+3],[0,0,-1],0);
banner(c);report('shot');console.log('still offered',c.prop('rope').active);

// One keeper in position and a muzzle pointing away from the door for every shot.
g.restore(initial);
c.act({spawn:{unit:'levy',at:[-1338.2,32.25,222.9],pose:'guard',fixed:true,group:'hall/watch'}});
c.counters['hall/door/man']=g.s.army.view.id[0];
c.counters['hall/door/west']=1;
c.players[0].position=[-1340.5,32.25,224.4];
for(let i=0;i<12;i++){
  g.s.time+=16;g.events.length=0;
  g.events.push({type:'shot',weapon:'leverAction',shooter:0,origin:[-1340.5,33.8,224.4],direction:[-1,0,0],seed:i});
  lastDoor(c);
}
console.log('shots away',c.counters['hall/door/level'],c.counters['hall/door/gives']);

// Evaluate only the dialogue conditions with no grooms and no competing line.
g.restore(initial);c.players[0].position=[...gym.areas.middle.center];
for(const [name,t] of [['groom',271],['groom2',460]]){
  g.s.time=t;
  const word=gym.acts[1].beats.find(b=>b.id==='word/'+name);
  console.log('speaker',c.alive('grooms'),word.when(c),g.events.at(-1));
}

// Slabs, front wall and cap. Resolve any supported pieces that fell with them.
g.restore(initial);
for(const j of [1977,1978,1089,3143]){
  const i=base+j;
  if(w.hp[i]>0)w.damage(g,i,w.hp[i],[0,-1,0],w.boxes[i].panel.center);
}
for (const f of g.s.falls.splice(0)) w.settle(g,f.building,f.panels,f.seed,f.staged);
const [u,y,v]=c.prop('rope').position;
let samples=0, nearest=Infinity,example;
for(let a=-52;a<=52;a++)for(let b=-52;b<=52;b++){
  const X=u+a/20,Z=v+b/20,Y=w.groundHeight(X,Z,y+2.6);
  if(w.blocked(X,Y+0.04,Z,0.31,1.7) || !propInReach(g,{...c.players[0],position:[X,Y,Z]},0))continue;
  samples++;
  const d=Math.hypot(a/20,b/20);
  if(d<nearest){nearest=d;example=[X,Y,Z]}
}
console.log('after roof loss',c.prop('rope').active,w.hp[base+3499],samples,example);
