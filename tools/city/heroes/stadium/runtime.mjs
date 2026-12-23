// Use from both the client and the host before the World and intact draw ranges are constructed.
// Set panels are appended so persistent ids and every permanent support reference survive.
export function selectSet(data,building,meshes,enabled){
  if(enabled||data.firstSet==null)return {building,meshes};
  const n=data.firstSet;
  return {building:{...building,panels:building.panels.slice(0,n)},meshes:meshes&&Object.fromEntries(Object.entries(meshes).map(([key,g])=>{
    const src=key==='mid'?meshes.near:g;
    return [key,src.ranges.length>n*2?{...src,index:src.index.subarray(0,src.ranges[2*n]),ranges:src.ranges.subarray(0,n*2)}:src];
  }))};
}

// Supply the renderer API so the same code works during isolated hero reviews.
export function installVenue(ctx,THREE,render,data,{powered=true,field=false,set=true,standing=()=>true,probes=[]}={}){
  const lamps=data.lamps.map(({group,...opt})=>render.lights.add({...opt,candela:0,...(group==='fire'?{flicker:.4}:{})}));
  const lampsRoot=new THREE.Group();
  const banks=data.banks.map(({position,target,yaw})=>{
    const lamp=render.lights.floodlight({position,target,angle:.64,candela:0});
    const mat=new THREE.MeshStandardNodeMaterial({emissive:0xf2f6ff,emissiveIntensity:0,color:0xadb0b4});
    const lenses=new THREE.InstancedMesh(new THREE.PlaneGeometry(.56,.55),mat,40);
    for(let i=0;i<40;i++)lenses.setMatrixAt(i,new THREE.Matrix4().makeTranslation((i%10-4.5)*.76,(Math.floor(i/10)-1.5)*.75,0));
    lenses.position.fromArray(position);lenses.rotation.y=yaw;lampsRoot.add(lenses);
    return {lamp,lenses};
  });
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=576;
  const paint=canvas.getContext('2d'),map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const board=new THREE.MeshStandardNodeMaterial({emissive:0xffffff,emissiveMap:map,emissiveIntensity:350,color:0x131418});
  const screens=data.screens.map(({width,height,yaw,position})=>{
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(width,height),board);
    plane.position.fromArray(position);plane.rotation.y=yaw;lampsRoot.add(plane);return plane;
  });
  ctx.scene.add(lampsRoot);
  function score(home,away,time,title='TEXAS STARE'){
    paint.fillStyle='#4b0e22';paint.fillRect(0,0,1024,576);
    paint.fillStyle='#eacf91';paint.fillRect(0,0,1024,12);paint.fillRect(0,564,1024,12);
    paint.textAlign='center';paint.font='900 90px sans-serif';paint.fillText(title,512,122,964);
    paint.font='bold 42px sans-serif';paint.fillText('BOBCADS',226,213);paint.fillText('GUEST',798,213);
    paint.fillStyle='#fff9da';paint.font='bold 216px monospace';paint.fillText(String(home),226,420,396);paint.fillText(String(away),798,420,396);
    paint.fillStyle='#ffca5c';paint.font='bold 86px monospace';paint.fillText(time,512,531,980);map.needsUpdate=true;
  }
  score(0,0,'00:00');
  let elapsed=0,active=false,show=0,clock=-1;
  // Keep the enclosed volume when power fails. Removing it allows the
  // outdoor sky fallback to light the bowl more brightly during a blackout.
  const off=probes.map(([name,bytes])=>{
    const dark=bytes.slice(0);
    new Uint8Array(dark).fill(0,44);
    return [name,dark];
  });
  function power(on){
    powered=on;
    lamps.forEach((l,i)=>{const p=data.lamps[i];l.set({candela:(p.group==='fire'?set:on)?p.candela:0})});
    for(const [name,bytes] of (on?probes:off))render.probes.add(name,bytes);
  }
  function update(dt){
    elapsed=powered&&field?elapsed+dt:0;
    show=Math.max(0,show-dt);
    if(clock>0){
      const next=Math.max(0,clock-dt);
      if(Math.ceil(next)!==Math.ceil(clock))score(0,0,'00:'+String(Math.ceil(next)).padStart(2,'0'));
      clock=next;
    }
    banks.forEach(({lamp,lenses},i)=>{
      const ok=standing(data.banks[i].panel);
      const k=ok?Math.min(1,Math.max(0,(elapsed-i*.84)/.76)):0;
      const color=show>0?0xff3042:0xf2f6ff;
      lamp.set({candela:k*k*440000,color});lenses.material.emissive.set(color);
      lenses.material.emissiveIntensity=k*9400;lenses.visible=k>0;
    });
    active=powered&&(!banks.length||elapsed>1.8);
    screens.forEach((mesh,i)=>{mesh.visible=active&&standing(data.screens[i].panel)});
  }
  function events(list){
    for(const e of list){
      if(e.type!=='mission')continue;
      switch(e.phase){
        case 'stadium/dark': field=false;show=0;power(false);break;
        case 'stadium/relay': power(true);break;
        case 'stadium/floodlights': power(true);field=true;score(0,0,'23:59');break;
        case 'stadium/colour': show=6.3;break;
        case 'stadium/countdown': clock=10;score(0,0,'00:10');break;
        case 'stadium/salvo': clock=-1;score(0,0,'00:00','HAPPY NEW YEAR');break;
        case 'stadium/encore': show=2;break;
        case 'strahan/dark': power(false);break;
        case 'strahan/power': power(true);break;
      }
    }
    update(0);
  }
  power(powered);update(0);
  return {score,update,events,power(on){power(on);update(0)},floodlights(on){field=on;update(0)},dispose(){
    ctx.scene.remove(lampsRoot);for(const l of lamps)l.remove();
    for(const {lamp,lenses} of banks){lamp.remove();lenses.geometry.dispose();lenses.material.dispose();lenses.dispose()}
    for(const s of screens)s.geometry.dispose();board.dispose();map.dispose();
    for(const [name] of probes)render.probes.remove(name);
  }};
}
