// Isolated test adapter for the regular city panel and texture formats.
import * as T from 'three/webgpu';
export function create(){
  let owners=[];
  return {name:'buildings',async init(ctx){
    const {surface,render,markStatic}=await import('/src/client/render/api.ts');
    const {readMeshes}=await import('/src/client/world/buildings/mesh-file.ts');
    const {installFixtures}=await import('/tools/city/heroes/alkek/fixtures.mjs');
    const {attribute,texture,int}=await import('/src/client/render/tsl.ts').then(m=>m.tsl);
    const read=async path=>{const r=await fetch(path);if(!r.ok)throw Error(path);return r};
    const modules=[];
    const {layers}=await (await read('/src/client/world/buildings/palette.json')).json();
    const scan=async name=>{
      const raw=await (await read('/assets/built/city/buildings/textures/'+name+'512.rgba')).arrayBuffer();
      const map=new T.DataArrayTexture(new Uint8Array(raw),512,512,layers.length);
      if(name==='a')map.colorSpace=T.SRGBColorSpace;
      map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;
      map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
      map.needsUpdate=true;return map;
    };
    const [colour,relief]=await Promise.all(['a','b'].map(scan));
    for(const [id,slug] of ['alkek','lbj-center','lbj-garage'].entries()){
      const root='/tools/city/heroes/'+slug+'/', files='/assets/built/city/buildings/heroes/'+slug;
      const [info,fixtures,probes,m]=await Promise.all([read(root+'hero.json').then(r=>r.json()),read(root+'fixtures.json').then(r=>r.json()),read(root+'indirect.bin').then(r=>r.arrayBuffer()),read(files+'.mesh').then(r=>r.arrayBuffer()).then(readMeshes)]);
      const chunks=[];
      for(const key of ['near','inside','glass']){
        const d=m[key],geo=new T.BufferGeometry();
        if(!d.index.length)continue;
        geo.setAttribute('position',new T.BufferAttribute(d.position,3));
        const normals=new Float32Array(d.position.length),colors=new Float32Array(d.position.length),glow=new Float32Array(d.position.length/3);
        const coord=new Float32Array(d.position.length);
        for(let i=0;i<d.position.length/3;i++){
          const k=d.tint[i*4+3],scale=layers[k].metres;
          coord[i*3]=(d.uv[2*i]/256-128)/scale;
          coord[i*3+1]=(d.uv[2*i+1]/256-128)/scale;
          coord[i*3+2]=k;
          for(let j=0;j<3;j++){
            normals[i*3+j]=d.normal[i*4+j]/127;
            colors[i*3+j]=(d.tint[i*4+j]/255)**2;
          }
          glow[i]=d.info[4*i+2]/255;
        }
        geo.setAttribute('normal',new T.BufferAttribute(normals,3));
        geo.setAttribute('color',new T.BufferAttribute(colors,3));
        geo.setAttribute('power',new T.BufferAttribute(glow,1));
        geo.setIndex(new T.BufferAttribute(d.index,1));
        const pane=key==='glass',mat=new T.MeshStandardNodeMaterial({vertexColors:true,roughness:pane?.18:.75,side:T.DoubleSide,transparent:pane,depthWrite:!pane,opacity:pane?.54:1});
        if(!pane){
          geo.setAttribute('campusUV',new T.BufferAttribute(coord,3));
          const uv=attribute('campusUV','vec3');
          const sample=t=>texture(t,uv.xy).depth(int(uv.z.round()));
          const tone=sample(colour),orm=sample(relief);
          mat.colorNode=tone.rgb.div(.35).mul(orm.a).mul(attribute('color','vec3')).clamp(.02,.85);
          mat.vertexColors=false;mat.roughnessNode=orm.b;
        }
        mat.emissiveNode=attribute('power','float').mul(45).mul(attribute('color','vec3'));
        const mesh=new T.Mesh(geo,surface(mat,{sheltered:key==='inside',dirt:.18}));
        mesh.position.fromArray(info.origin);mesh.castShadow=!pane;mesh.receiveShadow=true;
        ctx.scene.add(mesh);markStatic(mesh);
        chunks.push({mesh,ranges:d.ranges});
      }
      const mod=installFixtures(ctx,{info,fixtures,probes,building:id});
      mod.chunks=chunks;
      modules.push(mod);
    }
    owners=ctx.campus=modules;
    for(const m of owners)m.change(!ctx.params.has('candles'),ctx.params.has('candles'));
  },update(dt){for(const m of owners)m.update(dt);},events(events){
    for(const m of owners)m.events(events);
    for(const e of events)if(e.type==='panelBreak'||e.type==='collapse'){
      for(const {mesh,ranges} of owners[e.building].chunks){
        for(const id of e.type==='panelBreak'?[e.panel]:e.panels){
          const at=ranges[id*2];mesh.geometry.index.array.fill(0,at,at+ranges[id*2+1]);
        }
        mesh.geometry.index.needsUpdate=true;
      }
    }
  }};
}
