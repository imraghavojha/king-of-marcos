// Only installed on the rig. Record actual per-frame draw selections by stable
// ID, including the far ranks and both car pools after the final cull.
export function observe(code,id) {
  if(id.endsWith('/characters/army/index.ts'))
    return code.replace('m.head[1] = m.position[1] + 0.66;', 'if (this.main) globalThis.__rankIds.add(m.id); m.head[1] = m.position[1] + 0.66;').replace('this.first.fill(-1);','if (this.main) { globalThis.__troops=this; globalThis.__rankIds=new Set(); } this.first.fill(-1);');
  if(id.endsWith('/characters/army/ranks.ts'))
    return code.replace('const i = this.count++,','if (this===globalThis.__troops?.ranks) globalThis.__rankIds.add(m.id); const i = this.count++,');
  if(id.endsWith('/vehicles/index.ts'))
    return code.replace('cull(ctx.camera, true);','globalThis.__lot={parked,cars,pool,still}; cull(ctx.camera, true);');
}
export function picture() {
  const { __troops:a, __lot:l, __rankIds:r, __game:{THREE,ctx} }=window;
  if (!l) throw Error('No vehicles');
  const cam=ctx.camera, q=new THREE.Vector3(), rows=[], ids=new Set(), s=ctx.snapshot.soldiers;
  function check(id,x,y,z,h,submitted,veil=0,body) {
    function height() {
      q.applyMatrix4(cam.matrixWorldInverse);
      const px=h*cam.projectionMatrix.elements[5]*innerHeight*devicePixelRatio/(-2*q.z);
      if(!(px>12))return 0;
      q.applyMatrix4(cam.projectionMatrix);
      return Math.abs(q.x)<1 && Math.abs(q.y)<1 && Math.abs(q.z)<=1 ? px : 0;
    }
    q.set(x,y+h*.5,z);
    let pixels=height();
    // A car can fill the frame with its centre behind the camera.
    if(!pixels && body && Math.abs(x-cam.position.x)<8 && Math.abs(z-cam.position.z)<8) {
      const {min,max}=body.model;
      for(const X of [min.x,max.x]) for(const Z of [min.z,max.z]) for(const Y of [min.y,max.y]) {
        q.set(X,Y,Z).applyMatrix4(body.body);
        pixels=Math.max(pixels,height());
      }
    }
    if(!pixels)return;
    rows.push([id,submitted?1:0,Math.round(veil*100),Math.round(pixels),Math.round(x*10),Math.round(z*10)]);
  }
  for(let i=0;i<s.count;i++) {
    const id=s.id[i], m=a?.men[id];
    if(m) check('m'+id,...m.position,m.alive?(m.unit===10?.85:m.flags&8?2.7:1.8):.38,m.drawn===a.frame||r?.has(id),m.veil);
    else check('m'+id,s.x[i],s.y[i],s.z[i],1.8,false);
  }
  for(const pool of [l.pool,l.still]) {
    ids.clear();
    for(const batch of pool.batches.values()) for(const draw of batch.open) if(draw?.mesh.visible)
      for(let i=0;i<draw.geometry.instanceCount;i++) ids.add(Math.round(draw.slots.array[i]));
    const car=(id,row,body)=>{
      const k=row*4, f=pool.spheres;
      if(Math.abs(f[k]-cam.position.x)>300||Math.abs(f[k+2]-cam.position.z)>300)return;
      check(id,f[k],f[k+1]-.75,f[k+2],1.5,ids.has(row),pool.gone.get(row),body);
    };
    for(const b of l.parked.spots) if((b.slide?l.pool:l.still)===pool) car('p'+b.id,b.slide?.row??b.row,b);
    if(pool===l.pool) for(const [id,c] of l.cars) car('v'+id,c.row,c);
  }
  return rows;
}
export const lot={at:[3484.93,-32.4,-283.10], yaw:3.927,
  setup:[[3483,-286],[3479,-284],[3487,-279]].map(([x,z],i)=>({spawn:{
    unit:'levy',at:[x,-32.4,z],count:1,group:'rig'+i,yaw:Math.PI,pose:'guard',wakes:'hurt',fixed:true}}))};
export function flips(n=40) {
  let t=350; const rows=[];
  for(let i=0;i<n;i++) {
    const dir=i%2?1:-1, pause=[330,470,854,401,378,910,620,302][i%8];
    rows.push([t,'',dir*180,200],[t+200+pause,'',-dir*180,200]);
    t+=700+pause;
  }
  return rows;
}
