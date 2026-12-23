// Pose a local review snapshot, keeping the game's normal collision-tested chase camera.
if(!game) return;
const {ctx,view,predictor}=game;
const m=ctx.level.mission, stage=game.modules.find(x=>x.name==='stage');
while(!ctx.snapshot)await new Promise(requestAnimationFrame);
game.pause(true);
await new Promise(resolve=>setTimeout(resolve,160));
// A rehearsal can exercise announced phases against the author's marks
// before an objective script is published. Never write to the running sim.
if(!m.objectives.length){
  const {areas}=await import('/content/missions/'+m.id+'/places.ts');
  m.areas=areas;
  console.log('PLAY rehearsal only',m.id);
}
const base=structuredClone(ctx.snapshot);
const {render}=await import('/src/client/render/api.ts');
window.beat=({id,at,to,phase='',progress,seconds=0,active=[],cues=[],hour,weather,props=[],aim=false,boat=false,pickups=[]})=>{
  const s=structuredClone(base);
  const resolve=([name,x=0,y=0,z=0])=>{
    const p=name==='start'?m.start:m.areas[name].center;
    return [p[0]+x,p[1]+y,p[2]+z];
  };
  const p=resolve(at),target=resolve(to);
  const hero=s.players[0];
  hero.position=p;hero.velocity=[0,0,0];hero.aiming=aim;
  if(boat){hero.vehicle=0;s.vehicles[0].position=p;}
  s.tick=9000+seconds*30;
  s.objective={id,target,progress:progress??seconds/(m.objectives.find(o=>o.id===id)?.seconds||1)};
  s.bossPhase=phase;
  for(const prop of s.props??[])prop.active=active.includes(prop.id);
  if(props.length)s.props=props.map(([id,mark])=>({id,position:resolve(mark),active:true}));
  s.pickups=pickups.map(([reward,mark])=>({position:resolve(mark),reward}));
  if(hour!==undefined)ctx.environment.hour=hour;
  if(weather)ctx.environment.weather=weather;
  stage.reset({},ctx);
  ctx.snapshot=s;ctx.previous=s;
  stage.events(cues.map(phase=>({type:'mission',id:m.id,phase})),ctx);
  predictor.current=null;predictor.answer(hero);
  view.yaw=Math.atan2(p[0]-target[0],p[2]-target[2]);
  view.pitch=Math.atan2(target[1]-p[1]-(boat?2.1:1.66),Math.hypot(p[0]-target[0],p[2]-target[2]));
  render.snapWeather();
};
