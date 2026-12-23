// Optional client companion for all three buildings. Supply the compiled building
// ID, matching hero.json and fixtures.json, and the KMPB bytes from the asset pack.
import * as T from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { markStatic, nits, render, surface } from '../../../../src/client/render/api.ts';

const bindings=[0x543438,0x44727c,0x503f37,0xaf844b,0x354357,0xc5b697,0x793d33,0x4a5844];
const material=()=>surface(new T.MeshStandardNodeMaterial({roughness:.78}),{sheltered:true,snow:0});
function batch(group, emit, glow=0){
  const parts=[];
  function shape(geo,color,x,y,z,a=0,b=0,c=0){
    const g=geo.index?geo.toNonIndexed():geo;
    g.rotateX(a);g.rotateY(b);g.rotateZ(c);g.translate(x,y,z);
    const col=new T.Color(color),arr=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<arr.length;i+=3)col.toArray(arr,i);
    g.setAttribute('color',new T.BufferAttribute(arr,3));
    parts.push(g);
  }
  const box=(m,x,y,z,w,h,d,...a)=>shape(new T.BoxGeometry(w,h,d),m,x,y,z,...a);
  const cone=(m,x,y,z,r,R,h,...a)=>shape(new T.CylinderGeometry(r,R,h,10),m,x,y,z,...a);
  const ball=(m,x,y,z,w,h,d,...a)=>shape(new T.SphereGeometry(1,10,7).scale(w,h,d),m,x,y,z,...a);
  emit({shape,box,cone,ball});
  if(!parts.length)return;
  const mat=material();mat.vertexColors=true;
  if(glow)mat.emissiveNode=nits(glow>2000?0xffb446:0xfff4db,glow);
  const mesh=new T.Mesh(mergeGeometries(parts),mat);
  mesh.receiveShadow=true;group.add(mesh);
  for(const g of parts)g.dispose();
}
function scriptorium(root,lights){
  // Work in local plan coordinates with +z towards the south.
  const candles=[];
  batch(root,({box,cone,ball})=>{
    const robe=0x453932,wax=0xeacc93,quill=0xeee4c6;
    for(const x of [-14,11.5]){
      for(const z of [21,26,32,37]){
        box(0x79502e,x,18.175,z,2.53,.055,1.12);
        box(0xd9bd83,x+.7,18.25,z,.37,.099,.49,0,.1);
        for(let k=0;k<4;k++)box(0xf2dcaa,x+.71,18.22+.028*k,z,.4,.012,.5,0,.07*k);
        cone(0x333536,x-.04,18.257,z+.17,.052,.076,.11);
        cone(0x38332f,x-.04,18.315,z+.17,.036,.039,.029);
        box(quill,x-.53,18.215,z+.12,.52,.015,.37,0,-.1);
        for(let k=0;k<6;k++)box(0x714c32,x-.55,18.225,z+.05+k*.032,.32-.015*k,.003,.009,0,-.1);
        for(const u of [x-1,x+.97]){
          cone(0x926127,u,18.24,z-.32,.12,.09,.08);
          cone(wax,u,18.38,z-.32,.043,.047,.24);
          candles.push([u,18.55,z-.32]);
        }
        const u=x-.55,v=z+.88;
        // Bent, seated scribes with a deep cowl, tonsure shadow and quill.
        cone(robe,u,18.18,v,.205,.304,.68,-.28);
        ball(0x574939,u,18.46,v-.11,.318,.183,.22);
        ball(0x655341,u,18.67,v-.24,.217,.27,.24,.28);
        ball(0x302d2a,u,18.61,v-.39,.162,.18,.121,.37);
        ball(0x95684b,u,18.58,v-.42,.116,.136,.088);
        cone(0x574939,u,18.91,v-.22,.038,.18,.21,.41);
        for(const s of [-1,1]){
          cone(robe,u+s*.26,18.355,v-.23,.108,.116,.415,.67);
          cone(0x594939,u+s*.23,18.265,v-.435,.118,.083,.32,1.39,0,s*.25);
          ball(0xb27c54,u+s*.17,18.26,v-.591,.081,.053,.093);
        }
        cone(quill,u+.13,18.37,v-.645,.018,.004,.32,.61,0,-.32);
        ball(quill,u+.177,18.47,v-.578,.037,.14,.019,.6,0,-.32);
      }
    }
    for(let i=0;i<4;i++){
      box(0x765c42,-17.25,17.49,-21-i*3,.88,.18,1.98);
      cone(0x5c4938,-17.25,17.64,-20.31-i*3,.16,.16,.92,0,0,Math.PI/2);
    }
    cone(0x8a683c,14.6,8.07,-26,.028,.028,14.1);
    cone(0x9d7337,14.6,15.11,-26,.23,.39,.52);
    cone(0x9d7337,14.6,14.78,-26,.38,.53,.16);
    ball(0x584d3d,14.6,14.68,-26,.095,.131,.095);
    box(0x583f31,14.6,15.51,-26,5.3,.21,.21);
    for(const z of [-8,1,11,21,31,41]){
      for(const h of [8.6,17.4]){
        cone(0x584433,-2.27,h+.46,z,.041,.083,.92);
        cone(0xb8894c,-2.27,h+.89,z,.177,.124,.077);
        cone(wax,-2.27,h+1.04,z,.056,.057,.24);
        candles.push([-2.27,h+1.21,z]);
      }
    }
  });
  root.updateMatrixWorld(true);
  batch(root,({ball,cone})=>{
    for(const [x,y,z] of candles){
      ball(0xffb451,x,y,z,.023,.049,.023);
      cone(0xffd8a7,x+.004,y+.04,z,.002,.017,.064,0,0,-.18);
      const position=root.localToWorld(new T.Vector3(x,y+.03,z)).toArray();
      lights.push(render.lights.add({position,candela:2.1,color:0xffa44e,radius:4.15,flicker:.28}));
    }
  },7800);
}
function stacks(scene,info,shelves){
  const colors=bindings.map(v=>new T.Color(v));
  const max=5400, dummy=new T.Object3D(), pages=new T.InstancedMesh(new T.BoxGeometry(),material(),max);
  pages.frustumCulled=false;pages.instanceMatrix.setUsage(T.DynamicDrawUsage);pages.count=0;
  pages.receiveShadow=true;scene.add(pages);
  const broken=new Set(), falling=[], previous=new T.Vector3(Infinity,0,0);
  const c=Math.cos(info.yaw),s=Math.sin(info.yaw);
  function topple(id){
    const row=shelves.find(a=>a[0]===id);
    if(!row||broken.has(id))return;
    broken.add(id);previous.x=Infinity;
    const [,x,y,z,w]=row;
    const group=new T.Group();
    group.position.set(x,y,z);group.rotation.y=info.yaw;scene.add(group);
    const rack=new T.Group();group.add(rack);
    batch(rack,({box})=>{
      for(const edge of [-1,1])box(0xb7a787,edge*w/2,1.1,0,.06,2.2,.62);
      for(let i=0;i<=6;i++)box(0xbaa982,0,.075+i*.35,0,w,.041,.63);
    });
    const books=new T.InstancedMesh(new T.BoxGeometry(.09,.26,.21),material(),144);
    group.add(books);
    for(let i=0;i<144;i++)books.setColorAt(i,colors[i%8]);
    falling.push({group,rack,books,t:0,w});
    if(falling.length>9){
      const old=falling.shift();scene.remove(old.group);dispose(old.group);
    }
  }
  function update(dt,eye){
    for(const f of falling){
      if(f.t>2.4)continue;
      f.t+=dt;
      const angle=Math.min(Math.PI/2,1.72*f.t*f.t+.34*f.t);
      f.rack.rotation.x=angle;f.rack.position.y=.315*Math.sin(angle);
      for(let i=0;i<144;i++){
        const t=Math.max(0,f.t-(i%7)*.04),h=.25+(i%6)*.346,v=.56+(i%23)*.15;
        const hit=(1+Math.sqrt(1+19.62*(h-.06)))/9.81;
        const travel=Math.min(t,hit+.27),sign=i%2?1:-1;
        dummy.position.set(f.w*(i/144-.5)+Math.sin(i)*travel*.72,Math.max(.052,h+t-4.905*t*t),sign*(.19+travel*v));
        dummy.rotation.set(t>hit?0:i*t,i+travel*4,t>hit?Math.PI/2:t*i*.3);
        dummy.updateMatrix();f.books.setMatrixAt(i,dummy.matrix);
      }
      f.books.instanceMatrix.needsUpdate=true;f.books.frustumCulled=false;
    }
    if(previous.distanceToSquared(eye)<.36)return;
    previous.copy(eye);
    let n=0;
    for(const [id,x,y,z,w] of shelves){
      if(broken.has(id)||Math.abs(eye.y-y-1.3)>2.7)continue;
      const u=(eye.x-x)*c-(eye.z-z)*s,v=(eye.x-x)*s+(eye.z-z)*c;
      if(Math.abs(u)>w/2+4.8||Math.abs(v)>5)continue;
      for(let j=0;j<6;j++)for(let k=0;k<113&&n<max;k++){
        const dx=(k-56)*.069;
        if((dx-u)**2+v*v>25)continue;
        const seed=(Math.imul(id*913+j*991+k,2654435761)>>>8);
        const h=.215+(seed%31)*.003, d=Math.sign(v)*(.302+(seed%9)*.003);
        dummy.position.set(x+dx*c+d*s,y+.119+.35*j+h/2,z-dx*s+d*c);
        dummy.rotation.set(0,info.yaw,0);dummy.scale.set(.058+.001*(seed%10),h,.102);
        dummy.updateMatrix();pages.setMatrixAt(n,dummy.matrix);
        pages.setColorAt(n++,colors[(seed>>>4)%8]);
      }
    }
    pages.count=n;pages.instanceMatrix.needsUpdate=true;
    if(pages.instanceColor)pages.instanceColor.needsUpdate=true;
  }
  return {update,topple,clear(){scene.remove(pages);dispose(pages);for(const f of falling){scene.remove(f.group);dispose(f.group);}}};
}
function dispose(root){
  root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();if(o.isInstancedMesh)o.dispose();}});
}
export function installFixtures(ctx,{info,fixtures,building,probes,power=true,occupied=false}){
  const {scene}=ctx, name='campus-'+info.slug;
  const electrical=[],candles=[],set=new T.Group(),lamps=new T.Group();
  const bookcase=fixtures.shelves.length?stacks(scene,info,fixtures.shelves):null;
  set.position.set(info.origin[0],0,info.origin[2]);set.rotation.y=info.yaw;
  scene.add(set,lamps);
  if(bookcase)scriptorium(set,candles);
  batch(lamps,({box})=>{
    for(const [x,y,z,cd,radius] of fixtures.lights){
      box(0xfff4df,x,y+.03,z,1.18,.035,.48,0,info.yaw);
      electrical.push(render.lights.add({position:[x,y,z],candela:cd,radius,color:0xfff2de,direction:[0,-1,0],angle:1.36,softness:.62}));
    }
  },950);
  markStatic(lamps);markStatic(set);
  function change(on,army){
    lamps.visible=on;set.visible=army;
    electrical.forEach((l,i)=>l.set({candela:on?fixtures.lights[i][3]:0}));
    candles.forEach(l=>l.set({candela:army?2.1:0}));
    render.probes.remove(name);
    if(on&&probes)render.probes.add(name,probes);
    render.staticChanged();
  }
  change(power,occupied);
  return {name,change,update(dt){bookcase?.update(dt,ctx.camera.position);},
    events(events){
      if(!bookcase)return;
      for(const e of events)if(e.building===building){
        if(e.type==='panelBreak')bookcase.topple(e.panel);
        if(e.type==='collapse')for(const panel of e.panels)bookcase.topple(panel);
      }
    },
    dispose(){
      for(const l of [...electrical,...candles])l.remove();
      render.probes.remove(name);bookcase?.clear();
      for(const g of [lamps,set]){scene.remove(g);dispose(g);}
      render.staticChanged();
    }};
}
