if(!game){window.setView=()=>{};return;}
const {ctx,THREE:T}=game;
const {readMeshes}=await import('/src/client/world/buildings/mesh-file.ts');
const {loadCityTile}=await import('/src/shared/city-load.ts');
const {World}=await import('/src/sim/world.ts');
const {markStatic,surface}=await import('/src/client/render/api.ts');
const render=window.__render.render;
const {installVenue,selectSet}=await import('/tools/city/heroes/stadium/runtime.mjs');
const slug=ctx.params.get('venue')||'stadium',set=ctx.params.has('set'),lit=ctx.params.has('lit');
let layout,controller;
const other=[];
const models=[];
const city=game.modules.find(m=>m.name==='buildings');
const materials=ctx.params.has('palette')&&!city?.materials?await (await import('/src/client/world/buildings/material.ts')).createMaterials(ctx.assets,ctx.tier,ctx.renderer):null;
if(materials){materials.states.set(0,0,1);materials.states.set(0,2,1)}
for(const name of slug==='strahan'?['strahan','jowers']:[slug]){
  const root='/tools/city/heroes/'+name+'/',src='city/buildings/heroes/'+name;
  const info=await fetch(root+'hero.json').then(r=>r.json()),data=await fetch(root+'venue.json').then(r=>r.json());
  const {building,meshes}=selectSet(data,loadCityTile(await ctx.assets.buffer(src+'.panels')).buildings[0],readMeshes(await ctx.assets.buffer(src+'.mesh')),set);
  building.id=models.length;models.push(building);
  if(name===slug){
    layout=info;
    const probes=await Promise.all(data.volumes.filter(v=>v.file).map(async v=>[name+v.name,await fetch(root+v.file).then(r=>r.arrayBuffer())]));
    controller=installVenue(ctx,T,render,data,{field:lit,set,probes});
    controller.score(7,3,'23:59');controller.update(10);
  }
  else {
    const probes=await Promise.all(data.volumes.filter(v=>v.file).map(async v=>[name+v.name,await fetch(root+v.file).then(r=>r.arrayBuffer())]));
    other.push(installVenue(ctx,T,render,data,{probes}));
  }
  const id=city?.index?.buildings.findIndex(b=>b.source===info.replaces[0]&&b.hero);
  if(id>=0&&city.heroes?.get(info.replaces[0])===name){
    if(!set&&data.firstSet!=null){
      const key=name==='stadium'?'tournament':'prison';
      // The host rebuild of index.json may trail a standalone mesh regeneration.
      const sets=(city.index.sets??={});(sets[name]??={})[key]=[[data.firstSet,data.panels-data.firstSet]];
      city.set(name,key,false);
    }
    city.light(id,1);
    continue;
  }
  // Isolate these panels when the shared city package has not yet been rebuilt.
  for(const key of ['near','inside','glass']){
    const g=meshes[key];if(!g.index.length)continue;
    const geo=new T.BufferGeometry(),colors=new Float32Array(g.position.length),norm=new Float32Array(g.position.length);
    for(let j=0;j<colors.length;j++){
      const k=Math.floor(j/3)*4+j%3;colors[j]=(g.tint[k]/255)**2;norm[j]=g.normal[k]/127;
    }
    geo.setAttribute('position',new T.BufferAttribute(g.position,3));geo.setAttribute('normal',new T.BufferAttribute(norm,3));geo.setAttribute('color',new T.BufferAttribute(colors,3));
    geo.setIndex(new T.BufferAttribute(g.index,1));
    geo.setAttribute('tint',new T.BufferAttribute(g.tint,4,true));
    geo.setAttribute('info',new T.BufferAttribute(g.info,4,true));
    geo.setAttribute('uv',new T.BufferAttribute(g.uv,2,true));
    geo.setAttribute('slot',new T.BufferAttribute(new Uint16Array(g.position.length*2/3),2,true));
    const mat=materials?(key==='glass'?materials.glass:materials.solid):surface(new T.MeshStandardNodeMaterial({vertexColors:true,roughness:key==='glass'?.17:.71,transparent:key==='glass',opacity:key==='glass'?.55:1}),{sheltered:key==='inside'});
    const obj=new T.Mesh(geo,mat);obj.position.fromArray(info.origin);obj.castShadow=key==='near';obj.receiveShadow=true;ctx.scene.add(obj);markStatic(obj);
  }
}
const world=new World(models,ctx.level.world.ground);
ctx.level.world=world;game.predictor.world=world;
const coord=([x,y,z])=>[layout.origin[0]+x*Math.cos(layout.yaw)+z*Math.sin(layout.yaw),layout.origin[1]+y,layout.origin[2]+z*Math.cos(layout.yaw)-x*Math.sin(layout.yaw)];
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// The solo worker loaded before the isolated panels. Keep the local predictor authoritative for this check.
for(let i=0;i<100&&!game.predictor.current;i++)await wait(50);
ctx.transport.close();
const start=[...game.predictor.current.position];
const script=game.input.scripted={moveX:0,moveY:1,yaw:layout.yaw-game.view.yaw,pitch:0};
game.pause(false);
for(let i=0;i<36;i++)await new Promise(requestAnimationFrame);
script.moveY=0;
const finish=game.predictor.current.position;
if(!ctx.params.has('profile')){
  const marker=document.createElement('meta');
  marker.name='venue-walk';marker.content=JSON.stringify({start,finish});document.head.appendChild(marker);
  if(Math.hypot(finish[0]-start[0],finish[2]-start[2])<.3)throw Error('Walk stalled '+JSON.stringify({start,finish}));
}
let audience;
if(ctx.params.has('poster')){
  const {previewStand}=await import('/tools/city/heroes/stadium/poster.mjs');
  audience=await previewStand(ctx);
  ctx.environment.wetness=.78;
}
window.foldSeats=()=>{if(city?.index?.sets?.strahan?.bleachers)city.set('strahan','bleachers',false)};
const draw=ctx.draw;
if(ctx.params.has('profile')){
  let at=performance.now();
  ctx.draw=()=>{
    const now=performance.now(),dt=Math.min(.1,(now-at)*.001);at=now;
    controller.update(dt);for(const v of other)v.update(dt);
    draw();
  }
}
window.setView=(from,to,hour,field,power=true,age=0)=>{
  controller.power(power);
  ctx.draw=()=>{
    ctx.environment.hour=hour;if(materials)materials.night.value=hour>19?1:0;
    ctx.camera.position.fromArray(coord(from));ctx.camera.lookAt(...coord(to));audience?.();controller.update(0);for(const v of other)v.update(0);draw();
  };
  controller.floodlights(field);controller.update(9);render.snapWeather();
  if(age>0){
    controller.events([{type:'mission',phase:'stadium/salvo'}]);controller.update(age);
  }
};
