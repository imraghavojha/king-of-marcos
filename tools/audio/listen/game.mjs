// Plays the real game with a simple bot, silently, and saves what the player would hear.
// node tools/audio/listen/game.mjs --mission yard --seconds 25 --out /tmp/yard.wav [--tier low] [--script file.js]
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { arguments_, open } from '../../bench/page.mjs';

const args = arguments_(), out = args.out ?? '/tmp/game.wav', raw = `${out}.f32`, seconds = Number(args.seconds ?? 25);
const session = await open({ query: `play&audio=file&mission=${args.mission ?? 'yard'}&tier=${args.tier ?? 'low'}${args.query ? '&' + args.query : ''}`, size: '960x540', flags: ['--autoplay-policy=no-user-gesture-required'], ready: 120_000 });
try {
  const { page, errors } = session;
  writeFileSync(raw, '');
  await page.exposeFunction('__write', (data) => appendFileSync(raw, Buffer.from(data, 'base64')));
  const result = await page.evaluate(async ([seconds, script]) => {
    const { ctx, input } = window.__game, audio = window.__audio;
    if (!audio) return { error: 'no audio' };
    const { scene, end, context } = audio;
    await context.resume();
    const code = 'registerProcessor("tap",class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(48000);this.n=0}process(i){const a=i[0];if(!a.length)return true;const l=a[0],r=a[1]||l;for(let k=0;k<l.length;k++){this.b[this.n++]=l[k];this.b[this.n++]=r[k];if(this.n===48000){this.port.postMessage(this.b);this.b=new Float32Array(48000);this.n=0}}return true}})';
    await context.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
    const tap = new AudioWorkletNode(context, 'tap'), parts = [];
    tap.port.onmessage = (e) => parts.push(e.data);
    end.connect(tap); tap.connect(new GainNode(context, { gain: 0 })).connect(context.destination);
    const counts = {}, seen = scene.events.bind(scene), log = [];
    scene.events = (events) => { for (const e of events) counts[e.type] = (counts[e.type] ?? 0) + 1; seen(events); };
    const update = scene.update.bind(scene); let spent = 0, frames = 0, worst = 0, channels = 0;
    scene.update = (dt) => { const t = performance.now(); update(dt); const d = performance.now() - t; spent += d; frames++; worst = Math.max(worst, d); channels = Math.max(channels, scene.mixer.active); };
    if (script) await new Function('game', 'scene', 'log', `return (async () => { ${script} })()`)(window.__game, scene, log);
    const until = performance.now() + seconds * 1000, places = [], music = [];
    while (performance.now() < until) {
      // Turn to the nearest living soldier and hold the trigger in bursts.
      const s = ctx.snapshot?.soldiers, me = ctx.local?.position; let best = 1e9, who = -1;
      if (s && me) for (let i = 0; i < s.count; i++) if (s.anim[i] !== 21) { const d = (s.x[i] - me[0]) ** 2 + (s.z[i] - me[2]) ** 2; if (d < best) { best = d; who = i; } }
      if (who >= 0 && best < 6400 && !script) { window.__game.view.yaw = Math.atan2(me[0] - s.x[who], me[2] - s.z[who]); window.__game.view.pitch = -0.04; }
      const p = (key, code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key, bubbles: true }));
      p('w', 'KeyW', Math.floor(performance.now() / 2500) % 3 === 0);
      if (best < 2500) { document.querySelector('#game').dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true })); await new Promise((r) => setTimeout(r, 90)); window.dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true })); }
      if (places.at(-1) !== scene.space.place) places.push(scene.space.place);
      if (music.at(-1) !== scene.music.playing) music.push(scene.music.playing);
      await new Promise((r) => setTimeout(r, 160));
    }
    tap.disconnect(); end.disconnect(tap);
    for (const part of parts) { const b = new Uint8Array(part.buffer); let t = ''; for (let i = 0; i < b.length; i += 32768) t += String.fromCharCode(...b.subarray(i, i + 32768)); await window.__write(btoa(t)); }
    return { state: context.state, frames, meanMs: +(spent / frames).toFixed(3), worstMs: +worst.toFixed(2), channels, played: scene.mixer.played, dropped: scene.mixer.dropped, soldiers: ctx.snapshot?.soldiers.count, places, music, counts, log };
  }, [seconds, args.script ? readFileSync(args.script, 'utf8') : '']);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', raw, '-c:a', 'pcm_s16le', out]);
  rmSync(raw);
  const level = execFileSync('sh', ['-c', `ffmpeg -hide_banner -nostats -i "${out}" -af ebur128=peak=true -f null - 2>&1 | tail -16 | grep -E "I:|LRA:|Peak:" | tr -s ' ' | tr '\\n' ' '`]).toString();
  console.log(JSON.stringify({ level, ...result, errors: errors().slice(0, 6) }, null, 1));
} finally { await session.close(); }
