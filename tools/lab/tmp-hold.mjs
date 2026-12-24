import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { takeTurn } from '../bench/page.mjs';
const mb = (pids) => Math.max(0, ...execFileSync('ps', ['-axo', 'pid=,rss=,command='], { encoding: 'utf8', maxBuffer: 3e7 }).split('\n').flatMap((l) => { const m = /^\s*(\d+)\s+(\d+)\s+.*--type=renderer/.exec(l); return m && !pids.has(m[1]) ? [m[2] / 1024] : []; }));
const all = () => new Set([...execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8', maxBuffer: 3e7 }).matchAll(/^\s*(\d+)\s+.*--type=renderer/gm)].map((m) => m[1]));
const end = await takeTurn('picture'); console.log('began', new Date().toTimeString().slice(0, 5));
try {
  for (const [key, seconds] of [[3_600_000, 50], [15_000, 35]]) {
    const before = all(), b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] }), p = await b.newPage(); let line = [];
    try {
      await p.evaluate((key) => {
        const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 720 }), g = c.getContext('2d'); window.on = true; window.got = [];
        const draw = () => { for (let i = 0; i < 300; i++) { g.fillStyle = `hsl(${Math.random() * 360} 80% 50%)`; g.fillRect(Math.random() * 1280, Math.random() * 720, 60, 40); } if (window.on) requestAnimationFrame(draw); }; draw();
        window.m = new MediaRecorder(c.captureStream(60), { mimeType: 'video/mp4;codecs=avc1.640034', videoBitsPerSecond: 34e6, videoKeyFrameIntervalDuration: key }); window.m.ondataavailable = (d) => window.got.push(+(d.data.size / 1e6).toFixed(1)); window.m.start(1000);
      }, key);
      for (let t = 0; t < seconds; t += 5) { await p.waitForTimeout(5000); line.push(Math.round(mb(before))); }
      const got = await p.evaluate(async () => { await new Promise((r) => { window.m.onstop = r; window.m.stop(); }); window.on = false; return window.got; }); line.push(Math.round(mb(before)));
      console.log(`key ${key}: page MB every 5 s ${line.join(' ')} | pieces ${got.filter(Boolean).join(' ')}`);
    } catch (e) { console.log(`key ${key}: ${String(e).split('\n')[0]} after ${line.join(' ')}`); } finally { await b.close(); }
  }
} finally { await end(); }
