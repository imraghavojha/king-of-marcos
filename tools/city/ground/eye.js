const {ctx,THREE:T}=game;
const {camera,scene,params,world}=ctx;
const {ground,setRiver}=await import('/src/client/world/terrain/index.ts');
const h=ground();
const points={
  slope:[1458,-240,1458,-340],
  bank:[463,99,472,86],
  field:[460,68,440,114],
  i35:[2524,-427,2563,-395],
  asphalt:[-187,684,-180,685],
  concrete:[-188,697,-173,696],
  deck:[2540,-408,2576,-456],
  aquarena:[1210,-270,1308,-312],
  square:[-187,684,-173,718],
  quad:[-261,23,-158,8],
  bobcat:[-1070,143,-1012,132],
  stream:[463.4,123.7,449,136],
  sewell:[462,99,476,74],
  lake:[513,-207,654,-304],
};
const name=params.get('place')||'i35';
const [x,z,a,b]=points[name];
const y=Math.max(h.waterLevel(x,z),name==='i35'?h.terrainHeight(x,z):world.groundHeight(x,z))+(name==='stream'?1.10:1.68);
camera.position.set(x,y,z);
// Rebuild after the renderer has selected WebGPU depth and clip conventions.
camera.updateProjectionMatrix();
camera.lookAt(a,y-Math.hypot(a-x,b-z)*(params.has('down')?.51:name==='slope'?0:.105),b);
if(params.has('scars')){
  const {markGround}=await import('/src/client/world/terrain/index.ts');
  ['blood','rut','mud','scorch','crater'].forEach((kind,i)=>{
    const u=x+5,v=z+(i-2)*1.35;
    markGround({kind,position:[u,h.heightAt(u,v),v],radius:.74,yaw:1.7,seed:87+i});
  });
  camera.lookAt(x+5,y-1.5,z);
}
if(params.has('drain'))setRiver({drawdown:3,frontZ:Number(params.get('drain')),crest:1.35});
if(params.has('rain'))Object.assign(ctx.environment,{wetness:1,weather:'rain'});
if(!game.modules.some(m=>m.name==='render')&&!scene.children.some(o=>o.isLight)){
  scene.background=new T.Color(params.has('rain')?0xacb5ba:0x9ebfe2);
  scene.fog=new T.FogExp2(scene.background,params.has('rain')?.004:.00155);
  const sun=new T.DirectionalLight(0xffeed2,params.has('rain')?1:2.6);
  sun.position.set(-35,40,-53);
  if(game.modules.some(m=>m.name==='vegetation')){
    ctx.renderer.shadowMap.enabled=true;
    ctx.renderer.shadowMap.type=T.PCFShadowMap;
    sun.castShadow=true;
    sun.shadow.mapSize.set(2048,2048);
    const target=camera.getWorldDirection(new T.Vector3()).multiplyScalar(19).add(camera.position);
    sun.target.position.copy(target);
    sun.position.copy(target).add(new T.Vector3(-52,77,-37));
    Object.assign(sun.shadow.camera,{left:-50,right:50,top:50,bottom:-50,near:1,far:210});
    sun.shadow.bias=-.00032;sun.shadow.normalBias=.056;
    sun.shadow.camera.updateProjectionMatrix();
    scene.add(sun.target);
  }
  scene.add(sun,new T.HemisphereLight(0xdfebff,0x927963,1.84));
}
if(params.has('timing')&&!window.__render){
  const renderer=ctx.renderer,timer=new T.GPUTimer(renderer);
  const mod=game.modules.find(m=>m.name==='terrain');
  const cpu=[],gpu=[],updates=[];
  const update=mod.update;
  let distance=0;
  const dir=new T.Vector3(a-x,0,b-z).normalize();
  let t0=0;
  mod.update=(dt,c)=>{
    if(params.has('drive')){
      distance+=.44;
      const u=x+dir.x*distance,v=z+dir.z*distance;
      camera.position.set(u,h.heightAt(u,v)+1.68,v);
    }
    t0=performance.now();update(dt,c);updates.push(performance.now()-t0);};
  const previous=ctx.draw;
  const draw=previous||(()=>renderer.render(scene,camera));
  const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  for(let i=0;i<32;i++)await next();
  updates.length=0;
  ctx.draw=()=>{
    timer.begin();draw();
    cpu.push(performance.now()-t0);
    timer.end().then(v=>{if(v)gpu.push(v.delta);});
  };
  for(let i=0;i<120;i++)await next();
  ctx.draw=previous;
  mod.update=update;
  const el=document.createElement('pre');
  el.style='position:fixed;top:12px;left:12px;background:#121820;color:white;padding:12px;font:16px monospace;z-index:99999';
  const fmt=(arr)=>{
    arr.sort((a,b)=>a-b);
    return arr.length?arr.length+' frames median '+arr[arr.length>>1].toFixed(3)+' ms p95 '+arr[Math.floor(arr.length*.95)].toFixed(3)+' ms max '+arr.at(-1).toFixed(3)+' ms':'unsupported';
  };
  el.textContent=name+' '+ctx.tier+' '+innerWidth+'x'+innerHeight+'\nGPU '+fmt(gpu)+'\nCPU incl. draw '+fmt(cpu)+'\nUpdate '+fmt(updates);
  document.body.append(el);
}

// Profile through the renderer's own timestamps. Do not nest a second
// frame timer around the renderer or count sky and post as terrain work.
if(params.has('timing')&&window.__render){
  const {gpu}=window.__render;
  const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const el=document.createElement('pre');
  el.style='position:fixed;top:12px;left:12px;background:#121820;color:white;padding:12px;font:16px monospace;z-index:99999';
  for(let i=0;i<45;i++)await next();
  gpu.profiling=true;gpu.timings.clear();
  for(let i=0;i<120;i++)await next();
  gpu.profiling=false;
  const rows=[name+' '+ctx.tier+' '+innerWidth+'x'+innerHeight];
  for(const key of ['Scene','Transparent','frame']){
    const sorted=(gpu.timings.get(key)??[]).slice().sort((a,b)=>a-b);
    if(sorted.length)rows.push(key+' '+sorted.length+' samples median '+sorted[sorted.length>>1].toFixed(3)+' ms p95 '+sorted[Math.floor(sorted.length*.95)].toFixed(3)+' ms');
  }
  el.textContent=rows.join('\n');document.body.append(el);
}
