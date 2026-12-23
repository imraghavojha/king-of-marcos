// Each bay has two representations generated from one set of spine outlines.
// A flat strip takes over from the extruded volumes outside touching distance.
import * as T from 'three/webgpu';
import {surface} from '../../../../src/client/render/api.ts';
function shelfGeometry(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const g=canvas.getContext('2d'),catalog=[];
  let seed=1990;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const bindings=['70412d','406357','953e40','cab17b','e3daba','465885','824c36','9c773e','36404a','825572','41797f','545254'];
  for(let row=0;row<5;row++){
    const books=[],base=102*row+100;
    for(let i=3;i<498;){
      const w=Math.floor(6+rnd()*12),h=Math.floor(59+rnd()*34),lean=rnd()<.12?Math.floor(4+rnd()*14):0;
      if(i+w+lean>509)break;
      const x=i+lean;
      g.save();g.translate(x,base);g.transform(1,0,lean/h,1,0,0);
      const col=bindings[Math.floor(rnd()*bindings.length)];
      g.fillStyle='#'+col;g.fillRect(0,-h,w,h);
      g.fillStyle='#f6dfb457';g.fillRect(1,-h,1,h);g.fillRect(0,-h,w,1);
      g.fillStyle='#38241559';g.fillRect(w-1,-h,1,h);
      g.fillStyle=rnd()<.5?'#faf1d6':'#d3b56f';
      if(rnd()<.35)g.fillRect(0,-h+6,w,2);
      for(let j=0;j<3;j++)g.fillRect(1,-h+11+j*3,w*(.34+.51*rnd()),1);
      if(rnd()<.9){
        g.fillStyle='#e8e4d5';g.fillRect(.5,-17,w-1,12);
        g.fillStyle='#383431';g.font='bold 4px monospace';
        g.fillText(['PN','TX','BF','RA','HV'][row],1,-13,w-2);
        g.fillText(String(11+i),1,-9,w-2);
      }
      g.fillStyle='#e4cca483';
      for(let j=0;j<12;j++)g.fillRect(rnd()*w,-rnd()*h,1,1);
      g.restore();
      books.push({x,w,h,base,lean,z:rnd()*.028});i=x+w+1+(rnd()<.08?9:0);
    }
    catalog.push(books);
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const mat=surface(new T.MeshStandardNodeMaterial({map,roughness:.77,alphaTest:.2}),{sheltered:true});
  const meshes=[];
  for(const close of [false,true])for(let i=0;i<5;i++){
    const positions=[],uv=[],indices=[];
    function quad(a,b,c,d){
      const k=positions.length/3;
      for(const [x,y,z] of [a,b,c,d]){
        positions.push(x/512,y*.0033,z);uv.push(x/512,1-(102*i+100-y)/512);
      }
      indices.push(k,k+1,k+2,k,k+2,k+3);
    }
    if(close)for(const {x,w,h,lean,z} of catalog[i]){
      const l=x+.35,r=x+w-.35,t=h-.45;
      const a=[l,.3,z],b=[r,.3,z],c=[r-lean,t,z],d=[l-lean,t,z];
      quad(a,b,c,d);
      const back=([u,v])=>[u,v,-.077];
      quad(back(a),a,d,back(d));quad(b,back(b),back(c),c);quad(d,c,back(c),back(d));
    }else quad([0,0,0],[512,0,0],[512,97,0],[0,97,0]);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
    const mesh=new T.InstancedMesh(geo,mat,close?64:1440);
    mesh.count=0;mesh.frustumCulled=false;mesh.receiveShadow=true;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);meshes.push(mesh);
  }
  return {meshes,map,mat};
}
export function boundBooks(scene,info,shelves){
  const {meshes,map,mat}=shelfGeometry();
  const holder=new T.Object3D(),prev=new T.Vector3(Infinity,0,0);
  const c=Math.cos(info.yaw),s=Math.sin(info.yaw);
  for(const m of meshes)scene.add(m);
  function update(eye,broken,force){
    if(!force&&prev.distanceToSquared(eye)<.25)return;
    prev.copy(eye);
    for(const m of meshes)m.count=0;
    for(const [id,x,y,z,w] of shelves){
      if(broken.has(id)||Math.abs(eye.y-y-1.25)>3.8)continue;
      const u=(eye.x-x)*c-(eye.z-z)*s,v=(eye.x-x)*s+(eye.z-z)*c;
      if(Math.abs(u)>38||Math.abs(v)>38)continue;
      const side=v>=0?1:-1,total=Math.ceil(w/2),span=(w-.06)/total;
      for(let k=0;k<total;k++){
        const dx=(k+.5-total/2)*span;
        const close=(dx-u)**2+v*v<17;
        const start=dx-side*span/2;
        for(let j=0;j<6;j++){
          const key=(id*7+j+3*k)%5;
          const m=meshes[key+(close&&meshes[key+5].count<64?5:0)];
          holder.rotation.y=info.yaw+(side<0?Math.PI:0);
          holder.position.set(x+start*c+side*.279*s,y+.117+j*.35,z-start*s+side*.279*c);
          holder.scale.set(span,1,1);holder.updateMatrix();
          m.setMatrixAt(m.count++,holder.matrix);
        }
      }
    }
    for(const m of meshes){m.visible=m.count>0;if(m.count)m.instanceMatrix.needsUpdate=true;}
  }
  return {update,dispose(){for(const m of meshes){scene.remove(m);m.dispose();m.geometry.dispose();}map.dispose();mat.dispose();}};
}
