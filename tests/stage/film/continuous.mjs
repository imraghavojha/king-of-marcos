// tools/heavy.sh node tests/stage/film/continuous.mjs <out stem> <mission> [act]
// Real time and live input. Tap only the game mix, with speakers muted.
// With an act, try a disordered route, stop, and hold movement on a wipe.
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, writeFileSync, rmSync, renameSync } from 'node:fs';
import { dirname } from 'node:path';
import { gzipSync } from 'node:zlib';
import { headless } from './headless.mjs';
import { open } from '../../../tools/bench/page.mjs';
import { mux } from '../../../tools/rig/mux.mjs';

const [file, mission, act] = process.argv.slice(2);
if (!file || !mission) throw Error('Expected output stem and mission');
mkdirSync(dirname(file), { recursive: true });
const params = new URLSearchParams({ mission, audio: 'file', tier: 'low', drs: '0' });
if (act) for (const [key, value] of Object.entries({ lab: '', go: '', play: '', act })) params.set(key, value);
const session = await open({ query: params.toString(), size: '896x504', ready: 160000, before: headless, flags: ['--autoplay-policy=no-user-gesture-required'] });
try {
  const { page } = session;
  if (act) await page.evaluate(() => document.querySelector('canvas').requestPointerLock());
  else await page.getByRole('button', { name: 'Start', exact: true }).waitFor({ timeout: 150000 });
  const cdp = await page.context().newCDPSession(page), pts = [];
  const frames = [];
  let trace;
  // Like tools/audio/listen/game.mjs, tap the game's existing audio=file
  // endpoint. No microphone, system output, or other tabs.
  await page.evaluate(async () => {
    const { end, context } = window.__audio;
    await context.resume();
    const destination = context.createMediaStreamDestination();
    end.connect(destination);
    const recorder = new MediaRecorder(destination.stream, {mimeType:'audio/webm;codecs=opus'});
    const pieces = [];
    recorder.ondataavailable = e => pieces.push(e.data);
    window.endMix = () => new Promise(resolve => {
      recorder.onstop = async () => {
        const data = new Uint8Array(await new Blob(pieces).arrayBuffer());
        let sample = '';
        for (let i = 0; i < data.length; i += 16384) sample += String.fromCharCode(...data.subarray(i,i+16384));
        resolve(btoa(sample));
      };
      recorder.stop();
    });
    window.mixStart = performance.timeOrigin + performance.now();
    recorder.start();
  });
  const ff = spawn('ffmpeg', ['-v','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-',
    '-pix_fmt','yuv420p','-vcodec','libx264','-threads','2','-preset','veryfast','-bf','0','-crf','23','-f','h264',file+'.h264'],
    { stdio: ['pipe','ignore','inherit'] });
  const done = once(ff,'close');
  cdp.on('Page.screencastFrame', ({metadata,data,sessionId}) => {
    void cdp.send('Page.screencastFrameAck',{sessionId}).catch(() => {});
    const stamp = Math.round(metadata.timestamp*1e6);
    if (stamp <= (pts.at(-1) ?? 0) || ff.stdin.writableEnded) return;
    pts.push(stamp);
    ff.stdin.write(Buffer.from(data,'base64'));
  });
  try {
    await cdp.send('Page.startScreencast',{format:'jpeg',quality:86});
    trace = await page.evaluate(async () => {
      const { curtain } = await import('/src/client/core/curtain.ts');
      const g = window.__game, start = performance.now();
      const frames = window.filmFrames = [];
      const observe = () => {
        const s = g.ctx.snapshot, p = s?.players[0];
        if (p) frames.push({ ms: Math.round(performance.now()-start), tick: s.tick, act: s.objective?.id, health: p.health,
          position: [...p.position], speed: Math.hypot(p.velocity[0],p.velocity[2]), stance: p.stance,
          curtain: curtain.shut, holding: !!g.ctx.film?.holds, film: !!g.ctx.film?.active, shotTime: g.ctx.film?.time,
          lens: g.ctx.camera.position.toArray(), keys: window.filmKeys ?? '' });
        requestAnimationFrame(observe);
      };
      requestAnimationFrame(observe);
      return performance.timeOrigin + start;
    });
    const move = async (keys,ms) => {
      await page.evaluate(keys => { window.filmKeys = keys.join('+'); },keys);
      for (const k of keys) await page.keyboard.down(k);
      await page.waitForTimeout(ms);
      for (const k of keys) await page.keyboard.up(k);
    };
    if (!act) {
      await page.getByRole('button',{name:'Start',exact:true}).click();
      await page.waitForFunction(() => window.__game.ctx.film?.active, null, {timeout:10000});
      await page.waitForFunction(() => !window.__game.ctx.film?.holds, null, {timeout:45000});
      await move(['Tab'],1400);
      await move(['KeyS'],900);
      await move(['KeyW','KeyD'],1200);
      await move([],3000);
    } else {
      await move(['Tab'],1000);
      await move(['KeyS','Shift'],1050);
      await move(['KeyA'],1050);
      await move(['KeyW','Shift'],2000);
      await move(['KeyE'],700);
      await move([],500);
      await page.waitForFunction(() => window.__game.ctx.snapshot.players[0].health <= 0, null, {timeout:30000}).catch(() => {});
      await move(['KeyS'],6600);
    }
    frames.push(...await page.evaluate(() => window.filmFrames));
  } finally {
    await cdp.send('Page.stopScreencast').catch(() => {});
    ff.stdin.end();
    if ((await done)[0]) throw Error('Encoder failed');
  }
  const {audio, first} = await page.evaluate(async () => ({ audio: await window.endMix(), first: window.mixStart }));
  const offset = (first - pts[0]/1000) / 1000;
  writeFileSync(file+'.webm',Buffer.from(audio,'base64'));
  writeFileSync(file+'.json.gz',gzipSync(JSON.stringify({mission,act,pts,frames,offset,traceOffsetMs: trace - pts[0]/1000,errors:session.errors()})));
  mux(file);
  execFileSync('ffmpeg', ['-v','error','-y','-i',file+'.mp4','-itsoffset',String(offset),'-i',file+'.webm',
    '-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-threads','2','-t',String((pts.at(-1)-pts[0])/1e6+0.033),file+'.mix.mp4']);
  renameSync(file+'.mix.mp4',file+'.mp4');
  rmSync(file+'.webm');
  const down = frames.find(f => f.health <= 0);
  const back = down && frames.find(f => f.ms > down.ms && f.health > 0 && f.speed > 0.1 && f.keys && !f.curtain && !f.holding);
  const held = frames.find(f => f.holding);
  const free = held && frames.find(f => f.ms > held.ms && !f.holding);
  const home = free && frames.find(f => f.ms >= free.ms && !f.film);
  const retryMs = back ? back.ms-down.ms : undefined;
  const returnMs = home ? home.ms-free.ms : undefined;
  console.log({ retryMs, returnMs, pictures: pts.length, ms: frames.at(-1)?.ms, down, back, free, errors:session.errors() });
  // Recording alone cannot accept a scene. Flag impossible timings and
  // incomplete attempts instead of counting an uneventful run as a pass.
  if (act && !down) throw Error('Retry not exercised. No fall recorded.');
  if (act && (retryMs === undefined || retryMs > 5000)) throw Error('No response on an open screen within 5 s of the fall');
  if (!act && (returnMs === undefined || returnMs > 500)) throw Error('No handoff within 0.5 s of control release');
  if (!act && frames.at(-1).ms < home.ms + 5000) throw Error('Need five seconds after the film');
} finally { await session.close(); }
