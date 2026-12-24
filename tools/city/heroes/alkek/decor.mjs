import { NAMES } from '../../../../content/names.ts';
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
    rect('#b99681',0,0,512,512);
    for(let j=0;j<8;j++)for(let i=0;i<8;i++)for(let k=0;k<2;k++){
      const a=(i+j)%2;
      rect(['#b7745c','#99553d','#bd7755','#c37b61','#ac5f49'][Math.floor(random()*5)],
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
      const ceiling=kind==='ceiling',z=ceiling?h-.255:h+.017;
      const cx=poly.reduce((a,p)=>a+p[0],0)/poly.length,cy=poly.reduce((a,p)=>a+p[1],0)/poly.length;
      if(ceiling){
        if(f<1||mat.includes('concreteWorn')||cx>43||h<8||(!library&&f===2&&cy<-21&&cx>9))continue;
      }else if(kind==='brick'){
        if(!library||h!==-3.69)continue;
      }else if(kind==='carpet'){
        if(!library||!(f===0&&h===-3||f===3&&h===13||f===2&&h===8.6||f===1&&h===3.18&&cy>16))continue;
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
  const mural=info.slug==='alkek'?frieze(root):null;
  posters(root,info.slug);planting(root,info.slug);
  const signPower=signs(root,info,fixtures);
  const types=new Map(),dummy=new T.Object3D();
  function add(name,id,x,y,z,turn,create,w=1,d=1){
    if(!types.has(name))types.set(name,{geo:create(),parts:[]});
    dummy.position.set(x,z,-y);dummy.rotation.set(0,turn,0);dummy.scale.set(w,1,d);dummy.updateMatrix();
    types.get(name).parts.push({id,matrix:dummy.matrix.clone(),x,y,z});
  }
  smallThings(info,add);
  for(const [id,x,y,z,w,d,count,pc,style] of fixtures.furniture){
    if(style==='theatre'){
      add('theatre',id,x,y,z,w,()=>model(({soft,box,pipe})=>{
        soft(wine,0,.46,0,.535,.124,.48,.056);
        soft(ink,0,.78,.187,.573,.745,.135,.061,.13);
        soft(0x972e3c,0,.782,.123,.54,.71,.12,.056,.13);
        for(const k of [-1,1]){
          box(ink,.274*k,.326,0,.045,.643,.131);
          soft(ink,.274*k,.647,0,.067,.063,.54,.027);
          pipe(steel,.031,[k*.277,.036,-.22],[k*.277,.036,.22]);
        }
        for(let j=0;j<5;j++)box(0xd7ae63,.027*Math.sin(j*1.2566),.915+.027*Math.cos(j*1.2566),.039,.012,.065,.008,.136,0,-j*1.2566);
      }));
    }else if(style==='banquet'){
      for(let i=0;i<count;i++){
        const a=i*2*Math.PI/count;
        add('red',id,x+1.28*Math.sin(a),y-1.28*Math.cos(a),z,a,()=>chair('red'));
      }
    }else{
      if(!count)continue;
      if(id%4===0)add('bottle',id,x+w*.37,y+.22,z,0,()=>model(({add})=>{
        add(new T.CylinderGeometry(.039,.037,.195,10),0x72a6a6,0,.852,0);
        add(new T.CylinderGeometry(.021,.039,.04,10),0xaeccbf,0,.971,0);
        add(new T.CylinderGeometry(.023,.023,.02,10),ink,0,1,0);
      }));
      if(id%5===1)add('charger',id,x+w*.25,y,z,0,()=>model(({soft,pipe})=>{
        soft(ivory,0,.78,0,.077,.043,.095,.012);
        for(let i=0;i<10;i++)pipe(ink,.005,[.152+.118*Math.cos(i*.6),.754,.09*Math.sin(i*.6)],[.152+.118*Math.cos(i*.6+.6),.754,.09*Math.sin(i*.6+.6)]);
      }));
      if(id%9===3)add('jacket',id,x-w*(.5-.5/count),y-d/2-.54,z,0,()=>model(({soft})=>{
        soft(0x384459,0,.68,0,.44,.61,.135,.061,-.12);
        soft(0x45566f,.04,.945,.042,.34,.12,.18,.052);
        for(const k of [-1,1])soft(0x45566f,k*.209,.65,.05,.147,.61,.13,.064,.19,0,.12*k);
      }));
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
  return {update,change(on){signPower(on);if(mural)mural.emissiveIntensity=on?55:0;},break(id){
    missing.add(id);prev.x=1e5;signPower.remove?.(id);
    for(const batch of batches)if(batch.span.has(id)){const {span,index}=batch,[a,b]=span.get(id);batch.whole??=index.array.slice();index.array.fill(0,a,b);index.needsUpdate=true;}
  },mend(){
    missing.clear();prev.x=1e5;signPower.mend?.();
    for(const batch of batches)if(batch.whole){batch.index.array.set(batch.whole);batch.index.needsUpdate=true;}
  }};
}

function canvasTexture(width,height,paint){
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  paint(canvas.getContext('2d'));
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}
// A painted strip of hill country and mounted riders on the oval bulkhead.
function frieze(root){
  const map=canvasTexture(512,128,g=>{
    g.fillStyle='#f1d496';g.fillRect(0,0,512,128);
    for(const [j,col] of ['#e1b974','#c88a49','#b06534','#82442b'].entries()){
      g.beginPath();g.moveTo(0,128);
      for(let i=0;i<=512;i+=4){
        const t=i*Math.PI/256;
        g.lineTo(i,45+16*j+11*Math.sin(t*3+j)+8*Math.sin(t*5-j)+Math.sin(t*41)*1.75);
      }
      g.lineTo(512,128);g.fillStyle=col;g.fill();
    }
    const horse=new Path2D('M1 72 Q7 59 22 60 L40 62 Q55 62 61 45 L72 33 L73 25 L78 35 L91 49 L88 54 L75 49 L68 53 L64 72 L80 84 L74 99 L70 98 L73 87 L56 80 L53 99 L47 99 L48 82 L26 79 L18 91 L19 100 L13 101 L12 89 L17 79 L10 81 L3 99 L-2 98 L1 84 L8 74 L4 70 L-10 88 L-15 86 Z');
    const rider=new Path2D('M33 29 L35 20 L30 18 L36 16 L39 9 L49 10 L50 17 L57 18 L48 21 L48 29 L57 42 L66 44 L66 47 L53 47 L45 40 L43 55 L55 61 L48 76 L42 76 L45 65 L29 58 Z');
    for(let i=0;i<5;i++){
      g.save();g.translate(10+i*101,9+i%2*24);g.scale(i%2?.76:1,i%2?.76:1);
      g.fillStyle=['#694021','#9f5428','#6e3a24','#9c542d','#74472f'][i];g.fill(horse);
      g.fillStyle='#4f3524';g.fill(rider);g.strokeStyle='#edc875';
      g.beginPath();g.moveTo(58,46);g.quadraticCurveTo(65,72,82,49);g.stroke();
      g.restore();
    }
    for(let i=0;i<3400;i++){g.fillStyle=i%2?'#47210712':'#fff1d42a';g.fillRect(i*17.43%512,Math.sin(i*13)*64+64,1+i%4,2);}
  });
  map.wrapS=T.RepeatWrapping;map.repeat.set(4,1);
  const mat=surface(new T.MeshStandardNodeMaterial({map,emissiveMap:map,emissive:0xffe0a2,emissiveIntensity:55}),{sheltered:true});
  const mesh=new T.Mesh(new T.CylinderGeometry(1,1,1.515,80,1,true).scale(4.79,1,3.034),mat);
  mesh.position.set(-2,7.15,-24);root.add(mesh);
  return mat;
}
function posters(root,slug){
  const titles=['POETRY','DESIGN',NAMES['TEXAS STATE'],'JAZZ','FILM NIGHT','FIELD NOTES','VOICES','STUDY GROUP'];
  const map=canvasTexture(512,512,g=>{
    for(let i=0;i<16;i++){
      g.save();g.translate(i%4*128,Math.floor(i/4)*128);
      g.fillStyle=['#883545','#385360','#f8ebc2','#e9b252'][i%4];g.fillRect(0,0,128,128);
      g.fillStyle='#fff6dc';g.beginPath();g.arc(49,62,32,0,Math.PI*2);g.fill();
      g.fillStyle=['#d99248','#8ea690','#873e37'][i%3];
      for(let k=0;k<6;k++)g.fillRect(18+15*k,40+Math.sin(k+i)*16,11,49);
      g.fillStyle=i%4>1?'#342f2b':'#f7edde';
      g.font='bold 17px Arial';g.fillText(titles[i%8],8,21,112);
      g.font='bold 8px Arial';g.fillText('JAN  '+(9+i)+'     /     6 PM',9,112);
      if(i===14){
        g.fillStyle='#e7e8df';g.fillRect(0,0,128,128);
        g.fillStyle='#285d82';g.font='italic 14px serif';g.fillText('f(x) = 3x² + 2x',8,26);
        g.fillText('f′(x) = 6x + 2',8,46);g.strokeStyle='#b14b44';g.beginPath();g.moveTo(26,68);g.quadraticCurveTo(66,153,100,68);g.stroke();
      }
      if(i===15){
        g.fillStyle='#303238';g.fillRect(0,0,128,128);
        g.fillStyle='#eeeee4';g.beginPath();g.arc(64,64,57,0,Math.PI*2);g.fill();
        g.strokeStyle='#343733';g.lineWidth=3;
        for(let j=0;j<12;j++){g.save();g.translate(64,64);g.rotate(j*Math.PI/6);g.fillStyle='#323232';g.fillRect(-1,46,2,6);g.restore();}
        g.beginPath();g.moveTo(47,40);g.lineTo(64,64);g.lineTo(99,52);g.stroke();
      }
      g.restore();
    }
  });
  const pos=[],uv=[],idx=[];
  function print(x,y,z,w,h,turn,i){
    const base=pos.length/3;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      pos.push(x+(u-.5)*w*Math.cos(turn),z+v*h,-y-(u-.5)*w*Math.sin(turn));
      uv.push((i%4+.02+.96*u)/4,(3-Math.floor(i/4)+.02+.96*v)/4);
    }
    idx.push(base,base+1,base+2,base,base+2,base+3);
  }
  if(slug==='alkek'){
    for(const base of [-6.15,2.45])for(let i=0;i<8;i++)print(base+(i%4-1.5)*.426,18.91,4.12+Math.floor(i/4)*.58,.38,.53,0,(i+3)%8);
    for(const z of [8.6,17.4]){
      for(let j=0;j<4;j++)print(-17.38,-35.84+j*4.6,z+.87,1.48,1.13,Math.PI/2,14);
    }
    print(-10,-39.694,14.42,4.16,2.25,Math.PI,14);
    print(3,-39.694,14.42,4.16,2.25,Math.PI,14);
    print(-3.5,-39.64,16.13,.58,.58,Math.PI,15);
  }else if(slug==='lbj-center'){
    for(const [i,x] of [16,20,24].entries())print(x,-31.038,10.07,1.76,2.59,Math.PI,[3,2,0][i]);
    for(const h of [14.27,18.78,23.22])for(const x of [-8,4,19,39])print(x+2.35,20.15,h+1.13,2.5,1.23,Math.PI,14);
    print(-10,3.546,5.99,6.1,2.93,0,3);
    print(17.84,30.5,10.86,.44,.44,0,15);
  }else{
    for(const [x,y,z,a] of [[27,3,13.08,.21],[23.1,-15.3,13.49,.04],[35.8,-37,13.94,0],[43.9,-42,13.91,-.23]])
      print(x-.88*Math.cos(a)+3.19*Math.sin(a),y-.88*Math.sin(a)-3.19*Math.cos(a),z+.96,1,1.21,a+Math.PI/2,2);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
  root.add(new T.Mesh(geo,surface(new T.MeshStandardNodeMaterial({map,side:T.DoubleSide}),{sheltered:true})));
}
function smallThings(info,add){
  const item=(type,x,y,z,make,angle=0)=>add(type,-1,x,y,z,angle,()=>model(make));
  function bin(x,y,z){item('bin',x,y,z,({add,box})=>{
    add(new T.CylinderGeometry(.286,.25,.86,16),ink,0,.43,0);
    add(new T.TorusGeometry(.272,.029,6,18),steel,0,.86,0,Math.PI/2);
    for(let i=0;i<16;i++)box(0x474745,.268*Math.cos(i*Math.PI/8),.43,.268*Math.sin(i*Math.PI/8),.032,.78,.032);
  });}
  if(info.slug==='alkek'){
    for(const x of [-6.15,2.45])item('board',x,19.03,3.18,({box,pipe})=>{
      box(steel,0,1.53,0,1.89,1.32,.065);box(ivory,0,1.53,.051,1.81,1.25,.04);
      for(const s of [-1,1]){
        pipe(steel,.028,[s*.82,.02,0],[s*.82,1.2,0]);box(ink,s*.82,.08,0,.052,.052,.68);
      }
    });
    for(const [x,y,z] of [[-8.9,18,3.18],[5,16.2,3.18],[4.76,9.38,3.18],[-7,8,3.18],[-13,-16,17.4]])bin(x,y,z);
    for(const [x,y,z] of [[-10.3,19,3.18],[-11.8,-24,17.4],[-13,-32,8.6],[3,19,3.18]]){
      item('cart',x,y,z,({pipe,box,add})=>{
        for(const s of [-1,1])for(const t of [-1,1]){
          pipe(steel,.024,[s*.46,.1,t*.22],[s*.46,1.2,t*.22]);
          add(new T.CylinderGeometry(.063,.063,.048,8),ink,s*.46,.073,t*.22,0,0,Math.PI/2);
        }
        for(const h of [.16,.53,.9]){
          box(0x52696e,0,h,0,1.01,.047,.5);
          for(let j=0;j<12;j++)box([wine,oak,ivory,ink][j%4],-.4+j*.058,h+.15,0,.055,.21+.061*Math.sin(j),.24);
        }
      });
    }
  }else if(info.slug==='lbj-center'){
    for(const [x,y,z] of [[-3,-28,9.56],[2,-30,9.56],[26,32,9.56],[18,-29.7,9.56],[17,-16,14.27],[29,36,5.12]])bin(x,y,z);
  }else{
    for(const [x,y,z] of [[24,-12,13.5],[27,6,13.1],[34,-34,13.94],[11,-33,14.05]])bin(x,y,z);
  }
}

function planting(root,slug){
  const trees=slug==='alkek'?[[39,-18,-1.17,1.35],[48,-19,-2.01,1.24],[34,16,-.85,.8],[54,16,-2.56,.66]]:
    slug==='lbj-center'?[[54,-39,9.08,.84],[67,-15,8.68,1],[48,-48,9.5,.79],[26,-73,11.52,1.17],[40,-63,10.42,.72]]:[];
  if(!trees.length)return;
  let seed=71;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const geo=model(({add,pipe})=>{
    const trunk=0x57483e;
    pipe(trunk,.32,[0,0,0],[.16,3.5,-.19]);
    for(let i=0;i<9;i++){
      const t=i*2.4,r=2.8+rnd()*1.65;
      const x=r*Math.cos(t),z=r*Math.sin(t),y=5.3+2.2*rnd();
      pipe(trunk,.145,[.12,2.6+.85*rnd(),-.15],[x*.55,y-.83,z*.63]);
      pipe(trunk,.085,[x*.55,y-.83,z*.63],[x,y,z]);
      for(let j=0;j<29;j++){
        const a=j*2.4,b=2.28*rnd(),w=.61+rnd()*.85;
        const g=new T.IcosahedronGeometry(w,0).scale(1,.73,1.19);
        add(g,[0x3f542f,0x637238,0x6a7944,0x52663b,0x837d44][j%5],x+b*Math.cos(a),y+(rnd()-.5)*1.58,z+b*Math.sin(a),rnd()*.4,rnd()*5);
      }
    }
  });
  const m=new T.InstancedMesh(geo,surface(new T.MeshStandardNodeMaterial({vertexColors:true,roughness:.97}),{snow:.4}),trees.length);
  const dummy=new T.Object3D();
  trees.forEach(([x,y,z,k],i)=>{
    dummy.position.set(x,z,-y);dummy.scale.setScalar(k);dummy.rotation.y=i*1.31;dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);
  });
  m.castShadow=true;m.receiveShadow=true;root.add(m);
}
function signs(root,info,fixtures){
  const lib=info.slug==='alkek',center=info.slug==='lbj-center',bright=[],slots=new Map();
  let bookLabels,whole;
  function add(map,x,y,z,w,h,a,power=0){
    const m=surface(new T.MeshStandardNodeMaterial({map,alphaTest:.1,roughness:.63,emissiveMap:map,emissive:0xffecd6,emissiveIntensity:power}),{sheltered:true});
    const panel=new T.Mesh(new T.PlaneGeometry(w,h),m);panel.position.set(x,z,-y);panel.rotation.y=a;root.add(panel);
    if(power)bright.push([m,power]);
  }
  if(lib){
    const name=canvasTexture(512,128,g=>{
      g.shadowBlur=8;g.shadowColor='#ffe5a1';g.fillStyle='#2c2724';g.font='bold 96px Arial';g.textAlign='center';
      for(let j=0;j<2;j++)g.fillText('Ask Alkek',256,99,467);
    });
    add(name,-2,21.706,3.736,2.72,.644,0,68);
    const label=canvasTexture(256,128,g=>{
      g.fillStyle='#f8f4ec';g.fillRect(0,0,256,128);g.fillStyle='#492837';g.font='bold 28px Arial';g.fillText('PN 2100',16,45);
      g.fillText('PN 2659',16,95);g.fillRect(12,56,226,3);
    });
    const m=surface(new T.MeshStandardNodeMaterial({map:label}),{sheltered:true});
    const labels=new T.InstancedMesh(new T.PlaneGeometry(.31,.15),m,fixtures.shelves.length*2);
    const dummy=new T.Object3D();bookLabels=labels;labels.count=0;
    const c=Math.cos(info.yaw),s=Math.sin(info.yaw);
    for(const [id,X,h,Z,w] of fixtures.shelves){
      slots.set(id,labels.count);
      const x=X-info.origin[0],z=Z-info.origin[2];
      for(const k of [-1,1]){
        dummy.position.set(x*c-z*s+k*(w/2+.027),h+1.714,x*s+z*c);
        dummy.rotation.y=k*Math.PI/2;dummy.updateMatrix();labels.setMatrixAt(labels.count++,dummy.matrix);
      }
    }
    root.add(labels);
    const ext=canvasTexture(256,96,g=>{g.fillStyle='#f3eee4';g.fillRect(0,0,256,96);g.fillStyle='#c72b30';g.font='bold 83px Arial';g.fillText('EXIT',26,78);});
    add(ext,-1.5,11.35,7.15,.76,.306,Math.PI,36);
  }
  if(center){
    const shop=canvasTexture(512,80,g=>{
      g.lineWidth=4;g.strokeStyle='#fff7df';g.fillStyle='#8a213e';g.font='bold 56px Arial';
      g.strokeText('THE '+NAMES.BOBCAT+' STORE',10,62,492);g.fillText('THE '+NAMES.BOBCAT+' STORE',10,62,492);
    });
    add(shop,6,-31.071,13.11,8.29,.79,Math.PI,87);
    const menu=canvasTexture(512,240,g=>{
      g.fillStyle='#273338';g.fillRect(0,0,512,240);
      g.fillStyle='#eadbad';g.font='bold 36px Arial';g.fillText(NAMES['BURGER 512'],26,52);
      g.fillStyle='#fffaef';g.font='23px Arial';
      for(const [i,t] of ['Classic   5.95','Crispy onion   6.95','Pepper jack   6.45','Fries   2.15'].entries())g.fillText(t,26,98+i*32);
      g.fillStyle='#bb6745';g.beginPath();g.arc(374,134,84,0,Math.PI*2);g.fill();
      g.fillStyle='#f9cf75';g.font='bold 50px Arial';g.fillText('512',330,151);
    });
    add(menu,35,38.63,11.38,2.54,1.16,0,74);
    const wall=canvasTexture(512,256,g=>{
      g.fillStyle='#204460';g.fillRect(0,0,512,256);g.fillStyle='#295d65';g.fillRect(0,158,512,98);
      g.fillStyle='#cadcbe';g.font='bold 47px Arial';g.fillText(NAMES['TEXAS STATE'],88,96);
      g.font='bold 28px Arial';g.fillText('WINTER LEAGUE',132,143);
      for(let x=0;x<512;x+=40)g.fillRect(x,181,2,72);
    });
    add(wall,-10,3.49,7.46,6.02,2.89,0,195);
  }
  const change=on=>{for(const [m,power] of bright)m.emissiveIntensity=on?power:0;};
  change.remove=id=>{
    if(!slots.has(id))return;
    const i=slots.get(id),hide=new T.Matrix4().makeScale(0,0,0);
    whole??=bookLabels.instanceMatrix.array.slice();
    bookLabels.setMatrixAt(i,hide);bookLabels.setMatrixAt(i+1,hide);
    bookLabels.instanceMatrix.needsUpdate=true;
  };
  change.mend=()=>{if(whole){bookLabels.instanceMatrix.array.set(whole);bookLabels.instanceMatrix.needsUpdate=true;}};
  return change;
}
