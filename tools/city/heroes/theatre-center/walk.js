if(!game)return;
// --eval for tools/bench/shot.mjs. Select ?site=slug&views=a,b,c,d
const {ctx,THREE:T,view,input}=game
const slug=ctx.params.get('site'),path='/tools/city/heroes/'+slug+'/'
const get=async name=>(await fetch(path+name)).json()
const [site,hero]=await Promise.all([get('site.json'),get('hero.json')])
const {readMeshes}=await import('/src/client/world/buildings/mesh-file.ts')
const {render,markStatic,surface}=await import('/src/client/render/api.ts')
const data=readMeshes(await ctx.assets.buffer('city/buildings/heroes/'+slug+'.mesh'))
const group=new T.Group()
group.position.fromArray(hero.origin)
// During development the buildings client can be an empty module. Show the actual compiled panel ranges in that case.
if(!ctx.params.has('native')&&!(await ctx.assets.json('city/buildings/index.json')).heroes?.[hero.replaces[0]]){
  for(const key of ['near','inside','glass']){
    const m=data[key]
    if(!m.index.length)continue
    const g=new T.BufferGeometry()
    const vertex=(name,array)=>g.setAttribute(name,new T.BufferAttribute(array,3))
    vertex('position',m.position)
    vertex('normal',Float32Array.from(m.position,(_,i)=>m.normal[Math.floor(i/3)*4+i%3]/127))
    vertex('color',Float32Array.from(m.position,(_,i)=>(m.tint[Math.floor(i/3)*4+i%3]/255)**2))
    g.setIndex(new T.BufferAttribute(m.index,1))
    const pane=key==='glass'
    const mat=surface(new T.MeshStandardNodeMaterial({vertexColors:true,roughness:pane?.17:.72,transparent:pane,opacity:pane?.64:1,side:pane?T.DoubleSide:T.FrontSide}),{sheltered:key==='inside'})
    const mesh=new T.Mesh(g,mat)
    mesh.castShadow=!pane;mesh.receiveShadow=true;group.add(mesh)
  }
  ctx.scene.add(group);markStatic(group)
}
if(site.probes&&ctx.params.has('show')){
  const {install}=await import('/tools/city/heroes/theatre-center/show.mjs')
  const control=await install(ctx,site,path)
  game.modules.push({name:'site',update:dt=>control.tick(dt)})
}else for(const lamp of site.lights)render.lights.add(lamp)
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const names=ctx.params.get('views').split(',')
const [from,to]=site.shots[names[0]]
input.scripted={moveX:0,moveY:1,yaw:Math.atan2(from[0]-to[0],from[2]-to[2])-view.yaw,pitch:0}
console.log('PLAY start',JSON.stringify(ctx.local?.position))
await wait(850)
input.scripted.moveY=0
console.log('PLAY end',JSON.stringify(ctx.local?.position))
game.takeView=name=>{
  const [eye,target,fov]=site.shots[name]
  view.update=()=>{ctx.camera.position.fromArray(eye);ctx.camera.lookAt(...target);ctx.camera.fov=fov;ctx.camera.updateProjectionMatrix();ctx.environment.hour=Number(ctx.params.get('hour')??13)}
}
game.takeView(names[0])
