if(!game)return;
const {ctx}=game;
const {render}=await import('/src/client/render/api.ts');
const modules=ctx.campus;
const infos=await Promise.all(['alkek','lbj-center','lbj-garage'].map(name=>fetch('/tools/city/heroes/'+name+'/hero.json').then(r=>r.json())));
const site=Number(ctx.params.get('site')||0);
for(let i=0;i<42;i++)await new Promise(requestAnimationFrame);
game.input.scripted={moveX:0,moveY:1,yaw:infos[site].yaw+(site===1?Math.PI/2:0)-game.view.yaw,pitch:0};
const start=ctx.local?.position.slice();
for(let i=0;i<72;i++)await new Promise(requestAnimationFrame);
game.input.scripted=null;
const end=ctx.local?.position.slice();
if(start&&end&&Math.hypot(start[0]-end[0],start[2]-end[2])<.6)console.error('Walk test stopped '+start+' to '+end);
game.pause(true);
const toWorld=(id,x,y,z)=>{
  const {origin:[X,,Z],yaw}=infos[id],c=Math.cos(yaw),s=Math.sin(yaw);
  return [X+c*x-s*y,z,Z-s*x-c*y];
};
game.shot=(id,x,y,z,u,v,w,mode='day',fov=65)=>{
  const night=mode==='night',storm=mode==='storm';
  Object.assign(ctx.environment,{hour:night?22:storm?17.5:mode==='lit'?19.5:mode==='west'?15.3:mode==='north'?7.36:9.6,weather:storm?'storm':'clear',wetness:storm?1:0});
  render.snapWeather();
  modules.forEach((m,i)=>m.change(!night,night&&i===0));
  const eye=toWorld(id,x,y,z+1.62),aim=toWorld(id,u,v,w);
  game.view.update=()=>{
    ctx.camera.position.fromArray(eye);ctx.camera.lookAt(...aim);
    ctx.camera.fov=fov;ctx.camera.updateProjectionMatrix();
  };
};
game.spill=async()=>{
  const {shelves}=await fetch('/tools/city/heroes/alkek/fixtures.json').then(r=>r.json());
  const [u,y,v]=toWorld(0,-6.65,-29,17.4);
  const d=([,x,Y,z])=>Math.hypot(x-u,Y-y,z-v);
  shelves.sort((a,b)=>d(a)-d(b));
  const [panel,x,,z]=shelves[0];
  const event={type:'panelBreak',building:0,panel,impulse:[0,0,1],point:[x,y+1,z],seed:12};
  game.modules.find(m=>m.name==='buildings').events([event],ctx);
};
