// What the sound costs the processor, thread by thread, in milliseconds and million cycles for each frame of a 30 fps game.
// node tools/audio/listen/cost.mjs [--scenes battle,mass,storm,quiet] [--tier low] [--seconds 20] [--old DIR] [--pack DIR]
// Scripted scenes are rendered offline, one at a time, and the processor time of every thread of the page is read before and after.
// Rendered as fast as it goes, so caches stay warm: a game that also draws pays somewhat more. Compare runs of the same machine only.
import { readFileSync } from 'node:fs';
import { open, options, pack, threads } from './pages.mjs';
const args = options(), seconds = Number(args.seconds ?? 20), scenes = (args.scenes ?? 'battle,mass,storm,quiet').split(','), MHZ = Number(args.mhz ?? /cpu MHz\s*:\s*([\d.]+)/.exec(readFileSync('/proc/cpuinfo', 'utf8'))?.[1] ?? 2800);
const base = pack(args), room = await open('scenes.html', args), rows = [];
// Names are cut at 15 letters by the system.
const PART = [['audio thread', /Audio/], ['decoding', /Decod|ThreadPool|DedicatedWorker|HRTF|Reverb/]];
try {
  for (const tier of (args.tier ?? 'low').split(',')) for (const name of scenes) {
    const page = await room.page(`tier=${tier}&pack=${encodeURIComponent(base)}`);
    const at = {}; await page.exposeFunction('__mark', (when) => { at[when] = threads(); });
    await page.load();
    // The same scene for a moment, so that nothing is compiled during the measurement.
    await page.evaluate((n) => window.__scenes.render(n, 'all', 1, 3).then(() => 0), name);
    const info = await page.evaluate(([n, s]) => window.__scenes.render(n, 'all', 1, s).then((r) => r.info), [name, seconds]), before = at.begin, after = at.end, frames = info.seconds * 30;
    const spent = (re) => Object.keys(after).filter((k) => re.test(k)).reduce((sum, k) => sum + after[k] - (before[k] ?? 0), 0) / 1e6 / frames, M = (ms) => ms * MHZ / 1000;
    const audio = spent(PART[0][1]), decode = spent(PART[1][1]);
    rows.push({ tier, scene: name, audio, logic: info.logicMs, decode, total: audio + info.logicMs + decode });
    console.log(`${tier.padEnd(6)} ${name.padEnd(10)} audio thread ${audio.toFixed(2)} ms = ${M(audio).toFixed(1).padStart(5)} M | game thread ${info.logicMs.toFixed(2)} ms = ${M(info.logicMs).toFixed(1)} M | decoding ${decode.toFixed(2)} ms = ${M(decode).toFixed(1)} M | together ${M(audio + info.logicMs + decode).toFixed(1).padStart(5)} M cycles a frame | voices ${info.live} mean, ${info.channels} most, played ${info.played}, refused ${info.dropped}${info.errors.length ? '\n  ' + info.errors.join('\n  ') : ''}`);
    if (args.threads) console.log(Object.entries(after).map(([k, v]) => [k, (v - (before[k] ?? 0)) / 1e6 / frames]).filter(([, v]) => v > 0.01).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', '));
    await page.close();
  }
  if (args.json) (await import('node:fs')).writeFileSync(args.json, JSON.stringify({ MHZ, rows }, null, 1));
} finally { await room.close(); }
