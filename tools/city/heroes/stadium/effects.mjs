import {cameraPosition,modelWorldMatrix,positionLocal,smoothstep,vec3} from 'three/tsl';
// Dynamic detail that cannot be folded into the destruction mesh.
export function venueEffects(T,ctx,root,data,set,standing,render){
  const local=new T.Group();
  local.position.fromArray(data.origin);local.rotation.y=data.yaw;root.add(local);
  const eye=new T.Vector3(),camera=ctx.camera,obj=new T.Object3D(),tint=new T.Color(),up=new T.Vector3(0,1,0);
  const resources=new Set();
  let seed=7439;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const own=r=>{resources.add(r);return r};
  function mesh(geometry,material,count){
    const m=count?new T.InstancedMesh(own(geometry),own(material),count):new T.Mesh(own(geometry),own(material));
    if(count)own(m);
    m.frustumCulled=false;local.add(m);return m;
  }
  function radial(){
    const pixels=new Uint8Array(64*64*4);
    for(let i=0;i<4096;i++){
      const r=Math.hypot((i%64-31.5)/32,((i>>6)-31.5)/32);
      pixels.set([255,255,255,Math.max(0,1-r*r)**3*255],i*4);
    }
    const t=own(new T.DataTexture(pixels,64,64));t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter;t.needsUpdate=true;return t;
  }
  const glow=radial();
  const add=(color,opacity)=>new T.MeshBasicNodeMaterial({color,opacity,map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
  const stadium=data.slug==='stadium',arena=data.slug==='strahan';
  let fibres,scuff,fire,sparks,smoke,reflection,haze,halos,plumes;
  if(stadium||arena){
    reflection=mesh(new T.PlaneGeometry(),add(0xfff4dc,.32),36);
    reflection.renderOrder=11;
  }
  if(stadium){
    // Small repeated carpet of slit fibres and loose grains around the active camera.
    const fibre=new T.BufferGeometry(),p=[],colors=[];
    const count=ctx.tier==='low'?8400:14800;
    for(let i=0;i<count;i++){
      const x=rand()*2-1,z=rand()*2-1,h=.009+.014*rand(),k=rand(),w=.0018;
      if(i%6){
        p.push(x-w,0,z,x+w,0,z,x+.008*k,h,z+.004);
        for(const v of [.29,.34,.73])colors.push(.07*v,(.21+k*.15)*v,.046*v);
      }else{
        p.push(x-.004,.002,z,x+.004,.002,z+.003,x,.004,z-.004);
        for(let j=0;j<3;j++)colors.push(.023,.018,.017);
      }
    }
    fibre.setAttribute('position',new T.Float32BufferAttribute(p,3));fibre.setAttribute('color',new T.Float32BufferAttribute(colors,3));fibre.computeVertexNormals();
    const surface=new T.MeshStandardNodeMaterial({side:T.DoubleSide,vertexColors:true,roughness:.74});
    // Sink the tips before the last tile ends. Position is post-instancing,
    // so the edge is circular and continuous across all nine carpet tiles.
    const distance=modelWorldMatrix.mul(positionLocal).xyz.sub(cameraPosition).xz.length();
    surface.positionNode=vec3(positionLocal.x,positionLocal.y.sub(smoothstep(.64,1.96,distance).mul(.032)),positionLocal.z);
    fibres=mesh(fibre,surface,9);
  }
  if(arena){
    // Thin clear lacquer over the existing plank texture.
    scuff=mesh(new T.PlaneGeometry(18.94,33.98),new T.MeshPhysicalNodeMaterial({color:0xfad496,transparent:true,opacity:.115,depthWrite:false,roughness:.19,clearcoat:1,clearcoatRoughness:.12}));
    scuff.rotation.x=-Math.PI/2;scuff.position.set(-36,.403,-4);scuff.renderOrder=10;
  }
  const flash=new T.Color(1,1,.86),shells=[],v=new T.Vector3(),world=new T.Vector3(),offsets=[];
  const troughs=[[-26,-2],[-26,22],[-26,46],[26,-2],[26,22],[26,46]];
  if(stadium){
    fire=mesh(new T.PlaneGeometry(),add(0xff7e24,.79),6);
    smoke=mesh(new T.PlaneGeometry(),new T.MeshBasicNodeMaterial({map:glow,transparent:true,opacity:.24,color:0xb1a296,depthWrite:false,side:T.DoubleSide}),72);
    smoke.renderOrder=20;fire.renderOrder=22;
    for(let i=0;i<72;i++)offsets.push(rand());
    sparks=mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicNodeMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false}),2500);
    sparks.renderOrder=23;
    halos=mesh(new T.PlaneGeometry(),add(0xffffff,.61),1200);
    halos.renderOrder=22;
    plumes=mesh(new T.PlaneGeometry(),add(0xffffff,.15),8);
    plumes.renderOrder=18;
    const bursts=[[-87,46,1],[-115,62,40],[-103,39,68],[-79,53,-43],[18,48,130],[61,43,112],[-35,68,126],[-90,70,23]];
    for(const [i,[x,y,z]] of bursts.entries()){
      const stars=[];
      for(let j=0;j<137;j++){
        const k=2*rand()-1,a=rand()*Math.PI*2,r=12+rand()*14,h=Math.sqrt(1-k*k)*r;
        stars.push({x:h*Math.cos(a),y:k*r,z:h*Math.sin(a),life:1.4+1.3*rand(),twinkle:rand()});
      }
      shells.push({x,y,z,stars,start:[0,.34,.79,.21,0,.52,.88,1.16][i],col:new T.Color([0xffb838,0xef3055,0xffda9b,0xff3a5c,0xffc35c,0xe82a57,0xffeaba,0xffdb64][i])});
    }
    haze=mesh(new T.PlaneGeometry(),add(0xb7d7ff,.23),4);haze.renderOrder=18;
  }
  let time=0,salvo=-1;
  const face=new T.Quaternion();
  function bill(g,i,x,y,z,w,h){
    obj.position.set(x,y,z);obj.quaternion.copy(face);obj.scale.set(w,h,1);obj.updateMatrix();g.setMatrixAt(i,obj.matrix);
  }
  function burst(){
    const age=salvo;let index=0,heads=0;
    for(const [b,shell] of shells.entries()){
      const t=age-shell.start;
      const active=t>0&&t<=2.72;
      bill(plumes,b,shell.x,shell.y,shell.z,active?66:0,51);
      plumes.setColorAt(b,tint.copy(shell.col).multiplyScalar(active?Math.max(0,1-t/2.72):0));
      if(!active)continue;
      const drag=(1-Math.exp(-.61*t))/.61;
      for(const star of shell.stars){
        if(t>star.life)continue;
        const power=Math.min(1,(star.life-t)*1.6),dx=star.x*drag,dy=star.y*drag-4.905*t*t,dz=star.z*drag;
        v.set(star.x,star.y-9.81*t*Math.exp(.61*t),star.z).normalize();
        const radius=1.1+star.twinkle*1.21;
        bill(halos,heads,shell.x+dx,shell.y+dy,shell.z+dz,radius,radius);
        halos.setColorAt(heads++,tint.copy(shell.col).multiplyScalar(power*1.7));
        obj.quaternion.setFromUnitVectors(up,v);
        for(const j of [0,1]){
          obj.position.set(shell.x+dx,shell.y+dy,shell.z+dz).addScaledVector(v,j?-1.04:0);
          const w=j?.112:.236;
          obj.scale.set(w,j?3.46:.85,w);
          obj.updateMatrix();sparks.setMatrixAt(index,obj.matrix);
          tint.copy(shell.col).lerp(flash,j?.03:.28).multiplyScalar((j?2.9:12)*power*(.7+.3*Math.sin(17*t+star.twinkle*31)));
          sparks.setColorAt(index++,tint);
        }
      }
    }
    halos.count=heads;halos.instanceMatrix.needsUpdate=plumes.instanceMatrix.needsUpdate=true;
    if(halos.instanceColor)halos.instanceColor.needsUpdate=true;
    plumes.instanceColor.needsUpdate=true;
    sparks.count=index;sparks.instanceMatrix.needsUpdate=true;
    if(sparks.instanceColor)sparks.instanceColor.needsUpdate=true;
  }
  function update(dt,power,banks){
    time+=dt;eye.copy(camera.position);local.worldToLocal(eye);
    local.getWorldQuaternion(face).invert().multiply(camera.quaternion);
    if(fibres){
      fibres.visible=eye.y<3.7&&Math.abs(eye.x)<22&&Math.abs(eye.z-27)<43;
      if(fibres.visible){
        let i=0;
        for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
          const x=(Math.round(eye.x/2)+j)*2,z=(Math.round(eye.z/2)+k)*2;
          if((Math.abs(x)<8&&Math.abs(z-27)<8)||!standing(Math.floor((z-27)/4.572)+12))continue;
          obj.position.set(x,.141,z);obj.rotation.set(0,0,0);obj.scale.setScalar(1);obj.updateMatrix();fibres.setMatrixAt(i++,obj.matrix);
        }
        fibres.count=i;fibres.instanceMatrix.needsUpdate=true;
      }
    }
    if(scuff)scuff.visible=standing(data.court);
    // Project ceiling lights across a horizontal reflecting plane from the eye.
    if(reflection){
      const y=arena?.406:.169;
      let i=0;
      const project=(x,h,z,w,d)=>{
        const k=(eye.y-y)/(eye.y+h-2*y);
        if(k<=0||k>1)return;
        const u=eye.x+(x-eye.x)*k,v=eye.z+(z-eye.z)*k;
        if(arena?(Math.abs(u+36)>8.6||Math.abs(v+4)>15.8):Math.abs(u)>24||Math.abs(v-27)>51)return;
        obj.position.set(u,y,v);obj.rotation.set(-Math.PI/2,0,Math.atan2(x-eye.x,z-eye.z));obj.scale.set(w,d,1);obj.updateMatrix();
        reflection.setMatrixAt(i++,obj.matrix);
      };
      if(arena&&power&&scuff.visible)for(const x of [-47,-36,-25])for(const z of [-30,-17,-4,9,22])project(x,13,z,.77,2.8);
      if(stadium)for(const [j,b] of data.banks.entries()){
        if(!banks[j].lenses.visible)continue;
        const source=local.worldToLocal(world.fromArray(b.position));
        project(source.x,source.y,source.z,1.75,8);
      }
      reflection.material.opacity=arena?.17:.37*ctx.environment.wetness;
      reflection.count=i;reflection.instanceMatrix.needsUpdate=true;
    }
    if(smoke){
      for(const [i,[x,z]] of troughs.entries()){
        bill(fire,i,x,1.89,z,set?2.5+.22*Math.sin(20*time+i):0,3);
        for(let j=0;j<12;j++){
          const k=i*12+j,f=(offsets[k]+.19*time)%1;
          bill(smoke,k,x+f*1.73+.35*Math.sin(6*f+i),1.9+f*5.08,z+f*.82,set?1.25+f*4.3:0,1.55+f*3.37);
        }
      }
      smoke.instanceMatrix.needsUpdate=fire.instanceMatrix.needsUpdate=true;
      for(const [i,b] of data.banks.entries()){
        const pt=local.worldToLocal(world.fromArray(b.position)),s=banks[i].lenses.visible?1:0;
        bill(haze,i,pt.x,pt.y,pt.z,32*s,21*s);
      }
      haze.instanceMatrix.needsUpdate=true;sparks.visible=halos.visible=plumes.visible=salvo>=0;
      if(salvo>=0){salvo+=dt;burst();if(salvo>4.2)salvo=-1}
    }
  }
  return {update,launch(){salvo=0},dispose(){local.removeFromParent();for(const r of resources)r.dispose()}};
}
