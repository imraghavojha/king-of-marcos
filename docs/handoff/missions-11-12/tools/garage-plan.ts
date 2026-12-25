// Read only: where a truck fits in the LBJ garage, storey by storey.
const R=process.cwd()+'/';
const { levelFor } = await import(R+'tools/lab/level.ts');const { Game } = await import(R+'src/sim/index.ts');
const g:any=new Game({mission:'11-last-mile',seed:1,players:[{id:0,name:'',character:'raghav'}]} as any,(await levelFor('11-last-mile'))() as any);const w=g.world;
for(const y of [14.05,17.67,21.29,24.91]){console.log('level',y,' x from -668 (left) to -586, step 2; . no floor here, x blocked for a car (0.9 m, 2 m high), # free, u/d the floor goes up or down');
 for(let z=-92;z<8;z+=3){let r='';for(let x=-668;x<-586;x+=2){const h=w.groundHeight(x,z,y+1.6);if(Math.abs(h-y)>2){r+='.';continue;}const s=h-y;r+=w.blocked(x,h+0.45,z,0.9,1.7)?'x':s>0.35?'u':s<-0.35?'d':'#';}console.log(String(z).padStart(4),r);}}
const b=new Map();for(let j=0;j<w.boxes.length;j++){const p=w.boxes[j].panel,[x,y,z]=p.center;if(x>-668&&x<-586&&z>-92&&z<8&&y>12){const k=w.boxes[j].b+' '+p.kind+' '+p.build;b.set(k,(b.get(k)??0)+1);}}console.log([...b].map(e=>e.join(': ')).join('\n'));
