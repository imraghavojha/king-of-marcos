// Run from the checkout to film. The same file can be shared with other worktrees.
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const { values: args } = parseArgs({ options: Object.fromEntries(
  'mission report keys seed act at seconds tier size out'.split(' ').map(k => [k, { type: 'string' }])) });
const local = path => import(resolve(path));
const { before, read, PIXEL, KEYS, MOUSE } = await local('tools/play/hands.mjs');
const hz = 30, samples = 48000 / hz;
const steps = args.keys ? read(args.keys) : [];
if (args.size && !/^\d+x\d+$/.test(args.size) || args.size?.split('x').some(s => !(+s > 0) || +s % 2)) throw Error('Use even dimensions such as --size 960x540');
if (args.keys !== undefined && !steps.length) throw Error('No keys to play');
const frames = seconds => Math.max(1, Math.round(seconds * hz));
const at = Math.round(Number(args.at ?? 0) * hz);
if (args.keys && (args.report || args.at || args.seconds)) throw Error('Give the duration in the keys, without --report, --at or --seconds');
if (args.report && (args.mission || args.act || args.seed)) throw Error('The tape already specifies the mission, act and seed');
if (!args.mission && !args.report) throw Error('Give --mission 03 [--keys "w 2"] or --report DIR');
if (!Number.isSafeInteger(at) || at < 0) throw Error('Invalid --at');
const out = resolve(args.out ?? 'reports/sound/film.mp4');
if (!out.endsWith('.mp4')) throw Error('--out must name an MP4 file');
mkdirSync(dirname(out), { recursive: true });
const base = out.slice(0, -4);
// Vite also checks this, but only after a potentially long GPU queue.
const { whole } = await local('tools/whole.ts');
whole();
let recording, mission;
const count = steps.length ? steps.reduce((n, s) => n + frames(s.seconds), 0) : Math.round(hz * Number(args.seconds ?? 12));
if (!(count > 0 && count <= 180 * hz)) throw Error('Film between one frame and 180 seconds');
if (!steps.length) {
  // Keep the CPU turn only while making the tape. Never wait for the GPU inside it.
  if (!args.report) {
    const dir = base + '.tapes';
    const script = "import { tape } from './tools/audio/listen/tape.ts'; const [name, opts, out] = process.argv.slice(1); console.log(await tape(name, JSON.parse(opts), out));";
    args.report = execFileSync('tools/heavy.sh', [process.execPath, '--input-type=module', '-e', script, args.mission,
      JSON.stringify({ ...args, at: at / hz, seconds: count / hz }), dir], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, KOM_QUICK: at + count <= 900 ? '1' : '' } }).trim().split('\n').at(-1);
  }
  recording = JSON.parse(readFileSync(join(args.report, 'recording.json'), 'utf8'));
  mission = recording.recipe.mission;
  if (at + count > recording.ticks) throw Error('Tape ends at ' + recording.ticks / hz + ' s');
  steps.push({ keys: [], seconds: count / hz, by: [0, 0] });
} else {
  const { CAMPAIGN } = await local('content/missions/index.ts');
  mission = CAMPAIGN.find(id => id === args.mission || id.startsWith(args.mission.padStart(2, '0') + '-'));
  if (!mission) throw Error('Unknown mission ' + args.mission);
}
const lead = Math.min(at, 13 * hz), start = at - lead, total = count + lead;
const query = new URLSearchParams({ play: '', lab: '', film: '', audio: 'file', mission, tier: args.tier ?? 'high', drs: '0',
  ...(recording ? { report: 'sound-tape', from: start / hz } : { seed: args.seed ?? 1, ...(args.act && { act: args.act }) }) });
// One continuous picture turn, like tests/stage/film.mjs. No resident play session.
const { open } = await local('tools/bench/page.mjs');
const tmp = mkdtempSync(base + '-'), pcm = join(tmp, 'mix.s16'), pictures = join(tmp, '%05d.jpg');
// The GPU guard can end a turn with process.exit(), bypassing finally.
const clear = () => rmSync(tmp, { recursive: true, force: true });
process.once('exit', clear);
console.log(mission, 'frames', count, 'start', at, 'waiting for picture turn');
try {
  const failed = new Set();
  const session = await open({ query, size: args.size ?? '960x540', ready: 150000, before: async page => {
    await before(page);
    // A shared Vite cache can change during a take. Keep the resource names
    // beside the page errors so reviewers can tell which module was affected.
    page.on('response', r => {
      if (r.status() >= 400) failed.add(r.status() + ' ' + new URL(r.url()).pathname);
    });
    if (recording) await page.route('**/lab/reports/sound-tape/recording.json', route => route.fulfill({ json: recording }));
    // audio=file exposes the real mix before a zero-gain node. An offline graph can
    // advance one picture at a time, even if a screenshot takes half a second.
    await page.addInitScript(length => {
      // While loading, the lab normally advances up to eight ticks on its first
      // slow draw. Prime exactly one snapshot. Subsequent time comes from steps.
      Object.defineProperty(window, '__lab', { configurable: true, set(lab) {
        Object.defineProperty(window, '__lab', { value: lab, configurable: true });
        const first = lab.tick, time = lab.time.bind(lab);
        lab.time = dt => lab.tick === first ? 1 / 30 : !lab.game.ctx.snapshot ? 0 : time(dt);
      } });
      window.AudioContext = class extends OfflineAudioContext {
        constructor() { super(2, length, 48000); }
        // Only the film clock may resume it. Ignore the game's focus/key waker.
        async resume() {}
      };
    }, total * samples);
  } });
  try {
    const { page } = session;
    if (!await page.evaluate(() => !!window.__game)) throw Error(session.errors().join('\n'));
    await page.waitForFunction(() => window.__game.ctx.local, null, { timeout: 120000 });
    await page.waitForTimeout(3000);
    await page.exposeFunction('__pcm', data => appendFileSync(pcm, Buffer.from(data, 'base64')));
    const status = await page.evaluate(async ({ total, start }) => {
      const lab = window.__lab, sound = window.__audio;
      if (!sound?.scene.mixer || !(sound.context instanceof OfflineAudioContext)) throw Error('No offline game mixer');
      if (lab.replay && lab.build !== lab.replay.build) throw Error('Tape and game builds differ: ' + lab.replay.build + ' / ' + lab.build);
      if (lab.tick !== start + 1) throw Error('Unexpected first tick ' + lab.tick);
      // Let the native callback already in flight enter the manual queue.
      window.__clock.start();
      await new Promise(resolve => setTimeout(resolve, 150));
      await document.querySelector('canvas').requestPointerLock();
      const { scene, end, context: ac } = sound;
      end.connect(ac.destination);
      const log = [], positions = [];
      scene.mixer.heard = (kind, id, _, when, gain, bus) => {
        if (kind === 'play' || kind === 'loop') log.push([when, id, gain, bus]);
      };
      let rendered, i = 0;
      window.__frame = async (x, y) => {
        if (x || y) window.dispatchEvent(new MouseEvent('mousemove', { movementX: x, movementY: y }));
        lab.steps = 1;
        const tick = lab.tick;
        window.__clock.step(1000 / 30);
        // On a loaded GPU Chrome may still be delivering its last native frame.
        for (let retry = 0; !i && lab.tick === tick && retry < 100; retry++) {
          await new Promise(resolve => setTimeout(resolve, 20));
          window.__clock.step(0);
        }
        if (lab.tick !== tick + 1) throw Error('Expected one game step at picture ' + i + ', got ' + (lab.tick - tick));
        const until = Date.now() + 10000;
        while (lab.shownTick < lab.tick && lab.shownTick < (lab.replay?.ticks ?? Infinity) && Date.now() < until) await new Promise(r => setTimeout(r, 1));
        if (lab.apart != null) throw Error('Replay diverged at ' + lab.apart);
        if (lab.shownTick < lab.tick && lab.shownTick < (lab.replay?.ticks ?? Infinity)) throw Error('Worker stopped at ' + lab.shownTick);
        const p = scene.ctx.local;
        positions.push([tick, scene.act, ...p.position.map(n => +n.toFixed(2)), scene.music.playing]);
        // Let decoded samples reach the worklet before it consumes their commands.
        await scene.core.arrived();
        const next = ++i < total ? ac.suspend(i / 30) : null;
        if (!rendered) rendered = ac.startRendering();
        else await OfflineAudioContext.prototype.resume.call(ac);
        await (next ?? rendered);
      };
      window.__finish = async offset => {
        const buffer = await rendered, l = buffer.getChannelData(0), r = buffer.getChannelData(1);
        let peak = 0;
        for (let first = offset; first < l.length; first += 48000 * 4) {
          const block = new Int16Array(2 * Math.min(l.length - first, 48000 * 4));
          for (let i = 0; i < block.length / 2; i++) {
            const a = l[first + i], b = r[first + i];
            peak = Math.max(peak, Math.abs(a), Math.abs(b));
            block[2 * i] = 32767 * Math.min(1, Math.max(-1, a));
            block[2 * i + 1] = 32767 * Math.min(1, Math.max(-1, b));
          }
          const bytes = new Uint8Array(block.buffer);
          let data = '';
          for (let n = 0; n < bytes.length; n += 32768) data += String.fromCharCode(...bytes.subarray(n, n + 32768));
          await window.__pcm(btoa(data));
        }
        return { peak, positions: positions.slice(offset / 1600), sounds: log.map(([t, ...rest]) => [t - offset / 48000, ...rest]) };
      };
      return { build: lab.build, tick: lab.tick, start };
    }, { total, start });
    console.log('Ready', status);
    const button = (k, action) => k in KEYS ? page.keyboard[action](KEYS[k]) : page.mouse[action]({ button: MOUSE[k] });
    const cdp = await page.context().newCDPSession(page);
    let index = 0 - lead;
    for (const { keys, seconds, by, click, wheel } of steps) {
      for (const k of keys) await button(k, 'down');
      if (click) await page.mouse.click(...click);
      if (wheel) await page.mouse.wheel(0, 100 * wheel);
      const n = frames(seconds), turn = Math.PI / 180 / PIXEL / n;
      for (let i = Math.min(0, index); i < n; i++, index++) {
        await page.evaluate(([x, y]) => window.__frame(x, y), [by[0] * turn, -by[1] * turn]);
        if (index < 0) continue;
        const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 90, optimizeForSpeed: true });
        writeFileSync(join(tmp, String(index).padStart(5, '0') + '.jpg'), Buffer.from(data, 'base64'));
        if (index % 450 === 0) console.log(index / hz, 'seconds filmed', new Date().toISOString());
      }
      for (const k of keys) await button(k, 'up');
    }
    const result = await page.evaluate(offset => window.__finish(offset), lead * samples);
    if (!(result.peak > 0)) throw Error('The mix was silent');
    if (index !== count || result.positions.length !== count) throw Error('Incomplete sequence of pictures');
    writeFileSync(base + '.json', JSON.stringify({ mission, args, ...status, ...result, errors: session.errors(), failed: [...failed] }));
    console.log('Peak', result.peak, 'sounds', result.sounds.length, session.errors().slice(0, 3));
  } finally { await session.close(); }
  const codec = process.platform === 'darwin' ? ['-c:v', 'h264_videotoolbox', '-b:v', '6M'] : ['-c:v', 'libx264', '-threads', '2', '-crf', '20'];
  const encode = ['ffmpeg', '-nostdin', '-v', 'error', '-y', '-framerate', '30', '-i', pictures, '-f', 's16le', '-ar', '48000', '-ac', '2', '-i', pcm,
    ...codec, '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', out];
  if (process.platform !== 'darwin' || count > 360) encode.unshift('tools/heavy.sh');
  execFileSync(encode[0], encode.slice(1), { stdio: 'inherit', env: { ...process.env, KOM_QUICK: process.platform === 'darwin' ? '1' : '' } });
  // A truncated JPEG sequence can still produce a playable MP4 with a long audio tail.
  const { streams } = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', out]));
  const video = streams.find(s => s.codec_type === 'video'), audio = streams.find(s => s.codec_type === 'audio');
  if (+video?.nb_frames !== count || +audio?.sample_rate !== 48000 || audio.channels !== 2 ||
      ![video, audio].every(s => +s.start_time === 0 && Math.abs(+s.duration - count / hz) < 0.002)) {
    throw Error('Encoded streams do not match the picture clock');
  }
  console.log(out);
} finally { clear(); process.off('exit', clear); }
