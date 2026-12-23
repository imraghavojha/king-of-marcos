import * as T from 'three/webgpu';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {surface,nits} from '../../../../src/client/render/api.ts';

const oak=0xb88351,steel=0x666970,wine=0x8b3542,ink=0x32353a,ivory=0xe4dfd3;
const vec=(x,y,z)=>new T.Vector3(x,y,z);
function model(draw){
  const parts=[];
  function add(geo,tint,x,y,z,rx=0,ry=0,rz=0){
    const a=geo.index?geo.toNonIndexed():geo;
    a.rotateX(rx);a.rotateY(ry);a.rotateZ(rz);a.translate(x,y,z);
    const colors=new Float32Array(a.attributes.position.count*3),c=new T.Color(tint);
    for(let j=0;j<colors.length;j+=3)c.toArray(colors,j);
    a.setAttribute('color',new T.BufferAttribute(colors,3));
    a.deleteAttribute('uv');parts.push(a);
  }
  const box=(m,x,y,z,w,h,d,...a)=>add(new T.BoxGeometry(w,h,d),m,x,y,z,...a);
  const soft=(m,x,y,z,w,h,d,r,...a)=>add(new RoundedBoxGeometry(w,h,d,1,r),m,x,y,z,...a);
  const pipe=(m,r,A,B)=>{
    const a=vec(...A),b=vec(...B),d=b.clone().sub(a),q=new T.Quaternion().setFromUnitVectors(vec(0,1,0),d.clone().normalize());
    add(new T.CylinderGeometry(r,r,d.length(),7,1,true).applyQuaternion(q),m,...a.lerp(b,.5).toArray());
  };
  draw({add,box,soft,pipe});
  const result=mergeGeometries(parts);
  parts.forEach(p=>p.dispose());return result;
}
function chair(kind){
  return model(({box,soft,pipe})=>{
    const lab=kind==='lab',frame=kind==='oak'?oak:steel;
    soft(wine,0,.452,0,.453,.077,.441,.033);
    soft(lab?ink:wine,0,.721,.206,.434,.369,.064,.03,.115);
    for(const s of [-1,1]){
      pipe(frame,.018,[s*.206,.38,.164],[s*.206,.87,.227]);
      if(!lab)for(const k of [-1,1])pipe(frame,.02,[s*.21,.018,k*.209],[s*.18,.427,k*.153]);
      box(frame,s*.184,.395,0,.043,.056,.417);
    }
    if(lab){
      pipe(steel,.034,[0,.06,0],[0,.409,0]);
      for(let k=0;k<5;k++){
        const x=Math.cos(k*1.2566)*.24,z=Math.sin(k*1.2566)*.24;
        pipe(ink,.022,[0,.118,0],[x,.065,z]);box(ink,x,.034,z,.063,.062,.057);
      }
    }
  });
}
function terminal(){
  return model(({box,soft,pipe})=>{
    soft(ink,0,.762,0,.242,.025,.164,.011);
    box(steel,0,.877,0,.077,.237,.042);
    soft(ink,0,1.073,0,.56,.344,.039,.016,-.081);
    box(0x43596c,0,1.075,.023,.529,.303,.008,-.081);
    box(0xc9c9c0,0,.917,.014,.038,.007,.006);
    soft(ink,0,.769,.263,.404,.024,.142,.009);
    for(let i=0;i<5;i++)box(steel,0,.782,.215+i*.024,.372,.005,.007);
    soft(ink,.268,.773,.262,.06,.044,.089,.022);
    pipe(ink,.004,[.268,.775,.226],[.255,.755,.053]);
    pipe(ink,.004,[.255,.755,.053],[0,.756,-.06]);
  });
}
function flooring(kind){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const g=canvas.getContext('2d');let seed=1973;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function rect(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h);}
  if(kind==='brick'){
    rect('#88786b',0,0,512,512);
    for(let j=0;j<8;j++)for(let i=0;i<8;i++)for(let k=0;k<2;k++){
      const a=(i+j)%2;
      rect(['#a86953','#965242','#ad6653','#bc735f','#984e40'][Math.floor(random()*5)],
        64*i+32*k*a+1,64*j+32*k*(1-a)+1,a?30:62,a?62:30);
    }
  }else if(kind==='carpet'){
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      g.save();g.translate(i*64+32,j*64+32);
      if((i+j)%2)g.rotate(Math.PI/2);
      rect(random()<.5?'#b6b7b4':'#a9aaa7',-32,-32,64,64);
      for(let k=0;k<32;k++){
        const c=random()<.35?'#858b8f66':'#d3d2cb99';
        rect(c,-32,k*2-32,64,random()*2);
      }
      if(random()<.37)rect(['#b49659','#60434c','#51595c'][Math.floor(3*random())],-32,random()*54-30,64,1.8);
      g.restore();
    }
  }else if(kind==='ceiling'){
    rect('#ebeae5',0,0,512,512);
    for(let i=0;i<8;i++){rect('#bebbb5',64*i,0,1.25,512);rect('#bebbb5',0,64*i,512,1.25);}
  }else{
    rect('#bfbcbc',0,0,512,512);
    for(let i=0;i<26000;i++)rect(random()<.5?'#6f554766':'#ebdfcdbb',random()*512,random()*512,random()*3,random()*3);
  }
  const pixels=g.getImageData(0,0,512,512);
  for(let i=0;i<pixels.data.length;i+=4){
    const noise=(random()-.5)*(kind==='ceiling'?11:33);
    for(let c=0;c<3;c++)pixels.data[i+c]+=noise;
  }
  g.putImageData(pixels,0,0);
  const tex=new T.CanvasTexture(canvas);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;tex.colorSpace=T.SRGBColorSpace;
  return tex;
}
function finishes(root,info,fixtures){
  const library=info.slug==='alkek',garage=info.slug==='lbj-garage',batches=[];
  if(garage)return batches;
  for(const [kind,repeat] of [['carpet',4],['terrazzo',2.3],['brick',1.76],['ceiling',4.88]]){
    const pos=[],uv=[],indices=[],span=new Map();
    for(const [id,f,h,mat,poly] of fixtures.surfaces){
      const ceiling=kind==='ceiling',z=ceiling?h-.255:h+.012;
      const cx=poly.reduce((a,p)=>a+p[0],0)/poly.length,cy=poly.reduce((a,p)=>a+p[1],0)/poly.length;
      if(ceiling){
        if(f<1||mat.includes('concreteWorn')||cx>43||h<8||(!library&&f===2&&cy<-21&&cx>9))continue;
      }else if(kind==='brick'){
        if(!library||h!==-3.69)continue;
      }else if(kind==='carpet'){
        if(!library||!(f===0||f===3||f===2||f===1&&cy>16))continue;
      }else if(!library||f!==1||cy<=11||cy>16)continue;
      const first=indices.length,base=pos.length/3;
      for(const [x,y] of poly){pos.push(x,z,-y);uv.push(x/repeat,y/repeat);}
      for(let i=2;i<poly.length;i++)indices.push(base,base+(ceiling?i:i-1),base+(ceiling?i-1:i));
      span.set(id,[first,indices.length]);
    }
    if(!indices.length)continue;
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
    const m=new T.Mesh(g,surface(new T.MeshStandardNodeMaterial({map:flooring(kind),roughness:kind==='terrazzo'?.34:.84}),{sheltered:kind!=='brick'}));
    m.receiveShadow=true;root.add(m);batches.push({span,index:g.index});
  }
  return batches;
}
export function dress(root,ctx,info,fixtures){
  const batches=finishes(root,info,fixtures);
  const types=new Map(),dummy=new T.Object3D();
  function add(name,id,x,y,z,turn,create,w=1,d=1){
    if(!types.has(name))types.set(name,{geo:create(),parts:[]});
    dummy.position.set(x,z,-y);dummy.rotation.set(0,turn,0);dummy.scale.set(w,1,d);dummy.updateMatrix();
    types.get(name).parts.push({id,matrix:dummy.matrix.clone(),x,y,z});
  }
  for(const [id,x,y,z,w,d,count,pc,style] of fixtures.furniture){
    if(style==='banquet'){
      for(let i=0;i<count;i++){
        const a=i*2*Math.PI/count;
        add('red',id,x+1.28*Math.sin(a),y-1.28*Math.cos(a),z,a,()=>chair('red'));
      }
    }else{
      add('lip',id,x,y,z,0,()=>model(({soft})=>soft(oak,0,.717,0,1,.06,1,.019)),w,d);
      for(const s of [-1,1])for(let i=0;i<count;i++){
        const u=x+w*((i+.5)/count-.5),v=y-s*(d/2+.306),a=s>0?0:Math.PI;
        const kind=pc?'lab':'oak';
        add(kind,id,u,v,z,a+Math.sin(id+i+s)*.115,()=>chair(kind));
        if(pc)add('monitor',id,u,y-s*.165,z,a,terminal);
      }
    }
  }
  const prev=vec(1e5,0,0),eye=new T.Vector3(),missing=new Set();
  for(const group of types.values()){
    const mat=surface(new T.MeshStandardNodeMaterial({vertexColors:true,roughness:.64}),{sheltered:true});
    const m=group.mesh=new T.InstancedMesh(group.geo,mat,group.parts.length);
    m.count=0;m.frustumCulled=false;m.receiveShadow=true;m.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(m);
  }
  function update(){
    root.worldToLocal(eye.copy(ctx.camera.position));
    if(prev.distanceToSquared(eye)<1)return;
    prev.copy(eye);
    const range=ctx.tier==='low'?21:32;
    for(const {mesh,parts} of types.values()){
      mesh.count=0;
      for(const {id,matrix,x,y,z} of parts)if(!missing.has(id)&&Math.abs(z-eye.y+1.35)<3.6&&(x-eye.x)**2+(y+eye.z)**2<range*range)mesh.setMatrixAt(mesh.count++,matrix);
      mesh.visible=mesh.count>0;mesh.instanceMatrix.needsUpdate=true;
    }
  }
  return {update,break(id){
    missing.add(id);prev.x=1e5;
    for(const {span,index} of batches)if(span.has(id)){const [a,b]=span.get(id);index.array.fill(0,a,b);index.needsUpdate=true;}
  }};
}
