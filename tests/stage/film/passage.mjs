// node --experimental-strip-types --no-warnings tests/stage/film/passage.mjs 01 [out directory] [--light]
// A transition test, never a playthrough. Seed the final act in a disposable
// worker only. The mission must emit its own ending and complete event.
// Keep the real compositor, sound, end menu, navigation, card and next mission.
import assert from 'node:assert/strict';
import { appendFileSync, mkdirSync, rmSync, writeFileSync, renameSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { CAMPAIGN } from '../../../content/missions/index.ts';
import { open } from '../../../tools/bench/page.mjs';
import { mux } from '../../../tools/rig/mux.mjs';
import { headless } from './headless.mjs';
import { checkBow, checkLight, recordProbe } from './additive.mjs';
import { screen } from './screen.mjs';

const [number, out = 'reports/cutscenes/passages'] = process.argv.slice(2).filter(s=>s!=='--light');
const mission = CAMPAIGN[Number(number)-1], next = CAMPAIGN[Number(number)];
if (!mission || !next) throw Error('Choose a passage from 01 through 15');
mkdirSync(out,{recursive:true});
const file = join(out,mission);
const marks = [], clocks = new Map();
let seeded = false, listening = true;

// The dependencies of the final act normally supplied by the previous
// part of the mission. These are fixtures, not changes to mission logic.
function arrival(g, startAt, place) {
  const id = g.mission.id.slice(0,2);
  startAt(g,g.mission.acts.at(-1).id);
  const { counters, players, props } = g.s, me = players[0];
  const position = name => place(g,0,g.point(name));
  if (id === '01') position('deck');
  if (id === '02') { position('court'); counters['home/one'] = counters['home/two'] = 0; }
  if (id === '03') me.netTicks = 900;
  if (id === '04') {
    const at = props.find(p => p.id === 'road/home').position;
    place(g,0,[at[0],-26,at[2]]);
    g.s.used.push('road/home');
  }
  if (id === '05') {
    const [x,y,z] = props.find(p => p.id === 'hood').position;
    place(g,0,[x+1,y,z]);
  }
  if (id === '06') position('star');
  if (id === '07') counters['wave/over'] = counters['dam/breaks'] = 0;
  if (id === '09') position('clear');
  if (id === '10') counters.asks = 0;
  if (id === '11') position('porch');
}

const session = await open({query:'mission='+mission+'&audio=file&tier=low&drs=0', size:'896x504',
  flags:['--autoplay-policy=no-user-gesture-required'],ready:180000,
  before: async page => {
    await headless(page);
    await page.exposeFunction('passageMark', data => marks.push(data));
    await page.exposeFunction('passageSamples', (id,start,bytes) => {
      if (!listening || ![mission,next].includes(id)) return;
      if (!clocks.has(id)) clocks.set(id,start);
      appendFileSync(file+'.'+id+'.f32',Buffer.from(bytes,'base64'));
    });
    await page.addInitScript(() => {
      const url = new URL(location.href);
      if (!url.searchParams.has('mission')) return;
      const id = url.searchParams.get('mission');
      url.searchParams.set('audio','file');
      url.searchParams.set('tier','low');
      url.searchParams.set('drs','0');
      history.replaceState(null,'',url);
      let last = '';
      const check = () => {
        const ctx = window.__game?.ctx, s = ctx?.snapshot, film = ctx?.film;
        const status = [s?.objective?.id,!!film?.active,!!film?.holds,!!document.querySelector('.card:not(.off)'),!!document.querySelector('.comes')];
        if (JSON.stringify(status) !== last) {
          last = JSON.stringify(status);
          void window.passageMark({ id, at: performance.timeOrigin + performance.now(), tick:s?.tick, status, time:film?.time, control:film?.scene?.control, ending:film?.scene?.black!==undefined });
        }
        requestAnimationFrame(check);
      };
      requestAnimationFrame(check);
      // Same audio=file output as tools/audio/listen/game.mjs. Stream short
      // blocks so the navigation can never lose the previous page's mix.
      const timer = setInterval(async () => {
        if (!window.__audio || !window.capturePassage) return;
        clearInterval(timer);
        const { end, context } = window.__audio;
        await context.resume();
        const body = 'registerProcessor("passage",class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(8192);this.n=0}process(i){const a=i[0];if(a.length){const l=a[0],r=a[1]||l;for(let k=0;k<l.length;k++){this.b[this.n++]=l[k];this.b[this.n++]=r[k];if(this.n===8192){this.port.postMessage(this.b);this.n=0}}}return true}})';
        const src = URL.createObjectURL(new Blob([body],{type:'text/javascript'}));
        await context.audioWorklet.addModule(src); URL.revokeObjectURL(src);
        const tap = new AudioWorkletNode(context,'passage');
        const start = performance.timeOrigin + performance.now();
        tap.port.onmessage = e => void window.passageSamples(id,start,btoa(String.fromCharCode(...new Uint8Array(e.data.buffer))));
        end.connect(tap); tap.connect(new GainNode(context,{gain:0})).connect(context.destination);
      },20);
    });
    await page.route(url => url.pathname.endsWith('/solo-worker.ts'), async route => {
      const response = await route.fetch();
      let body = await response.text();
      const pattern = /let game = await make\(\);/;
      if (pattern.test(body)) {
        seeded = true;
        body = 'import {startAt as lastAct, place as standAt} from "/src/sim/start-at.ts";\n'+body.replace(pattern,
          line => line+'\nif(data.config.mission === '+JSON.stringify(mission)+') ('+arrival.toString()+')(game,lastAct,standAt);');
      }
      await route.fulfill({response,body});
    });
  }});
try {
  const {page} = session;
  page.setDefaultTimeout(150000);
  const start = page.getByRole('button',{name:'Start',exact:true});
  await start.waitFor();
  assert.ok(seeded,'the test could not reach the final act');
  const final = await page.evaluate(() => {
    const {level,snapshot} = window.__game.ctx;
    return { expected:level.mission.acts.at(-1).id, actual:snapshot.objective?.id };
  });
  assert.equal(final.actual,final.expected);
  for (const id of [mission,next]) rmSync(file+'.'+id+'.f32',{force:true});
  await page.addInitScript(() => { window.capturePassage = true; });
  await page.evaluate(() => { window.capturePassage = true; });
  const recording = await screen(page,file), {pts} = recording;
  let error;
  try {
    await start.click();
    if (number === '05' || number === '12') {
      await page.waitForTimeout(1800);
      await page.keyboard.down('KeyE'); await page.waitForTimeout(900); await page.keyboard.up('KeyE');
    }
    const proceed = page.locator('.screen.comes .menu button').first();
    await proceed.waitFor({timeout:90000});
    console.log('Next',await proceed.innerText());
    await page.waitForTimeout(600);
    await proceed.click();
    await page.waitForURL(url => url.searchParams.get('mission') === next);
    await start.click();
    await page.waitForFunction(id => window.__game?.ctx.level?.mission.id === id && !!window.__game.ctx.snapshot, next);
    await page.waitForTimeout(1200);
    await page.waitForFunction(() => !window.__game.ctx.film?.active,null,{timeout:45000});
    await page.keyboard.down('Tab'); await page.waitForTimeout(1500); await page.keyboard.up('Tab');
    await page.keyboard.down('KeyS'); await page.waitForTimeout(700); await page.keyboard.up('KeyS');
    await page.waitForTimeout(3200);
    const state = await page.evaluate(() => {
      const {level,snapshot} = window.__game.ctx;
      return [level.mission.id,snapshot.objective?.id,JSON.parse(localStorage.getItem('kom-save')).done];
    });
    console.log('Playing',state);
    assert.equal(state[0],next);
    assert.ok(state[2].includes(mission));
    const finalFilm = marks.find(m => m.id === mission && m.ending);
    if (finalFilm) {
      const end = marks.find(m => m.id === mission && m.at > finalFilm.at && !m.status[1]);
      assert.ok(end && !end.status[0], 'final film released the camera before the mission ended');
    }
    const opening = marks.find(m => m.id === next && m.status[1]);
    assert.ok(opening,'next opening did not play');
    const finish = marks.find(m => m.id === next && m.at > opening.at && !m.status[1]);
    assert.ok(finish && finish.time >= opening.control,
      'opening interrupted at '+finish?.time+' of '+opening.control+' seconds');
  } catch (e) { error = e; } finally { listening = false; await recording.stop(); }
  const report = {mission,next,final,marks,clocks:Object.fromEntries(clocks),errors:session.errors(),error:error?.message,pts};
  writeFileSync(file+'.json.gz',gzipSync(JSON.stringify(report)));
  console.log({marks,clocks:report.clocks,errors:report.errors, pictures:pts.length});
  mux(file);
  const args = [], pads = [];
  for (const [id,startTime] of clocks) {
    const ms = Math.round(startTime - pts[0]/1000), i = pads.length+1;
    args.push('-f','f32le','-ar','48000','-ac','2','-i',file+'.'+id+'.f32');
    pads.push('['+i+':a]atrim=start='+Math.max(0,-ms/1000)+',asetpts=PTS-STARTPTS,adelay='+Math.max(0,ms)+':all=1[a'+i+']');
  }
  if (pads.length) {
    const filter = pads.join(';')+';'+pads.map((_,i)=>'[a'+(i+1)+']').join('')+'amix=inputs='+pads.length+':normalize=0[mix]';
    execFileSync('ffmpeg',['-v','error','-y','-i',file+'.mp4',...args,'-filter_complex',filter,'-map','0:v','-map','[mix]','-c:v','copy','-c:a','aac','-threads','2',file+'.mix.mp4']);
    renameSync(file+'.mix.mp4',file+'.mp4');
    for (const id of clocks.keys()) rmSync(file+'.'+id+'.f32');
  }
  if (error) throw error;
  assert.equal(clocks.size,2,'missing game audio');
  // Test the actual Low shader with this location’s weather and lighting after the recording.
  if (process.argv.includes('--light')) {
    await recordProbe(page,file+'.probe');
    await checkLight(page);
    if (number==='04') await checkBow(file,marks.find(m=>m.id===next && m.status[1] && !m.status[3]),pts);
  }
} finally { await session.close(); }
