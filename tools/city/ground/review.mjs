// Generate one muted batch for the exterior critic route, plus paired HTML.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const winter=process.argv.includes('--winter');
const folder='refs/shots/terrain/'+(winter?'v5':'v4');
mkdirSync(folder+'/raw',{recursive:true});
const cameras=JSON.parse(readFileSync('refs/review/art/CAMERAS.json'));
const list=Object.keys(cameras).filter(k=>/^(R|S)\d\d$/.test(k));
const priority=['R59','S15','R62','R63','R64','R65','X08','R66','R53','R51','R16','R15','R09','S02','S05','S06','R10','R11','R12','R13','R17','R52','R71','D18','X07','W06'];
const ids=winter?'R05 R13 R16 R27 R30 R34 R38 R49 R51 R52 R53 R55 R59 R66 R71'.split(' '):[...new Set([...priority,...list])];
const shots=ids.map(id=>{
  const view=cameras[id];
  return {
    out:folder+'/raw/'+id+'.png',wait:130,eval:`
      if(!game) return;
      const {ctx,modules}=game;
      for(let i=0;i<150&&!ctx.local;i++)await new Promise(requestAnimationFrame);
      game.pause(true);
      ctx.ui.style.visibility='hidden';
      const site=${JSON.stringify(view)};
      game.reviewCamera=()=>{
        ctx.camera.position.fromArray(site.from);
        ctx.camera.lookAt(...site.to);
        ctx.camera.updateProjectionMatrix();ctx.camera.updateMatrixWorld();
      };
      if(!modules.some(m=>m.name==='reviewCam'))modules.unshift({name:'reviewCam',update(){game.reviewCamera()}});
      game.reviewCamera();
      ctx.camera.fov=60;
      const env={day:5,wetness:0,snow:0,...site.env};
      if(game.reviewWeather!==JSON.stringify(env)){
        game.reviewWeather=JSON.stringify(env);
        await window.__render?.jump(env);
      }
      ctx.params.set('drs','0');
      ctx.params.set('scale',String(site.scale??1));
      let stable=0;
      for(let j=0;j<320&&stable<7;j++){
        await new Promise(requestAnimationFrame);
        stable=j>7&&modules.every(m=>typeof m.settled==='function'?m.settled(ctx):m.settled??true)?stable+1:0;
      }
      console.log('PLAY',site.id,stable);
    `
  };
});
const props=new Float32Array(readFileSync('assets/built/city/ground/props.bin').buffer);
const sign=JSON.parse(readFileSync('assets/built/city/ground/blades.json')).find(s=>s.id==='n151490615');
const [x,y,z]=props.subarray(sign.prop*8,sign.prop*8+3);
for(let i=0;!winter&&i<sign.roads.length;i++){
  const [,u,v]=sign.roads[i];
  const direction=i===0?1:-1;
  shots.splice(i,0,{out:folder+'/raw/blade'+i+'.png',wait:700,eval:`
    if(!game)return;
    const ctx=game.ctx;
    game.reviewCamera=()=>{
      ctx.camera.position.set(${x-15*v*direction},${y+1.65},${z+15*u*direction});
      ctx.camera.lookAt(${x},${y+5},${z});ctx.camera.updateProjectionMatrix();
    };
    if(!game.modules.some(m=>m.name==='reviewCam'))game.modules.unshift({name:'reviewCam',update(){game.reviewCamera()}});
    for(let i=0;i<150&&!ctx.local;i++)await new Promise(requestAnimationFrame);
    game.pause(true);ctx.ui.style.visibility='hidden';game.reviewCamera();
    await window.__render?.jump({hour:14,weather:'clear',day:5});
    ctx.params.set('drs','0');ctx.params.set('scale','1');
    let stable=0;
    for(let j=0;j<320&&stable<7;j++){
      await new Promise(requestAnimationFrame);
      stable=j>8&&game.modules.every(m=>typeof m.settled==='function'?m.settled(ctx):m.settled??true)?stable+1:0;
    }
    console.log('PLAY sign',${i},stable,ctx.level?.world?.ground?.fine.values.buffer.byteLength);
  `});
}
writeFileSync(folder+'/shots.json',JSON.stringify(shots));
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
writeFileSync(folder+'/pairs.html',`<!doctype html><meta charset="UTF-8"><title>San Marcos street review</title>
<style>body{margin:3%;font:16px system-ui;background:#191d22;color:#eee}section{margin-bottom:2em;display:grid;grid-template-columns:1fr 1fr;gap:10px}h2{grid-column:span 2;margin-bottom:0;font-size:16px}img{display:block;width:100%;aspect-ratio:16/9}a{color:#a9d9e8;text-decoration:none}nav{position:sticky;top:0;background:#191d22;padding:10px 0}</style>
<h1>San Marcos at street level</h1><p>Matching outdoor viewpoints. The shared checkout, lighting and other city modules have also changed. Open either frame to inspect the original.</p>
<nav><section style="margin:0"><b>${winter?'Previous ground pass':'Critic’s capture'}</b><b>${winter?'Winter revision':'New ground pass'}</b></section></nav>
${ids.map(k=>`<section id="${k}"><h2>${k} · ${escape(cameras[k].title)}</h2>${[winter?'../v4/raw/':'../../../review/art/raw/','raw/'].map(d=>`<a href="${d}${k}.png"><img loading="lazy" src="${d}${k}.png"></a>`).join('')}</section>`).join('')}`);
console.log(ids.length,'critic cameras');
