// What a real page holds on to while a mission goes on: he stands in the battle, falls, and the act begins again, over and over.
//   node tests/client/grows-browser.mjs [mission] [minutes]        One job in the picture queue, muted, on Low. Six minutes by default.
// Everything the graphics chip was given and not asked to forget is counted at the browser's own door, so no part can be left out.
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { takeTurn } from '../../tools/bench/page.mjs';

const [mission = '01-quiet-hours', minutes = 6] = process.argv.slice(2);
let vite, browser, end;
try {
  end = await takeTurn('picture');
  vite = await createServer({ logLevel: 'error', server: { port: 9900 + Math.floor(Math.random() * 90), strictPort: false, hmr: false } });
  await vite.listen();
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--mute-audio', '--js-flags=--expose-gc'] });
  const page = await (await browser.newContext({ viewport: { width: 640, height: 360 } })).newPage(), errors = [], rows = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(() => {
    localStorage.setItem('kom-settings', JSON.stringify({ tier: 'low' }));
    const live = (window.__live = { listeners: 0, sounds: 0 }), gl = WebGL2RenderingContext.prototype;
    for (const what of ['Buffer', 'Texture', 'VertexArray', 'Framebuffer', 'Renderbuffer', 'Program']) {
      const make = gl['create' + what], drop = gl['delete' + what];
      live[what] = 0;
      gl['create' + what] = function (...a) { live[what]++; return make.apply(this, a); };
      gl['delete' + what] = function (one) { if (one) live[what]--; return drop.call(this, one); };
    }
    // Only what lives as long as the page: a listener on a thrown away element goes with it.
    for (const on of [window, document]) {
      const add = on.addEventListener.bind(on), off = on.removeEventListener.bind(on);
      on.addEventListener = (...a) => { live.listeners++; add(...a); };
      on.removeEventListener = (...a) => { live.listeners--; off(...a); };
    }
    const play = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...a) { live.sounds++; this.addEventListener('ended', () => live.sounds--, { once: true }); return play.apply(this, a); };
  });
  await page.goto(`http://localhost:${vite.config.server.port}/?mission=${mission}`);
  await page.getByRole('button', { name: 'Start', exact: true }).click({ timeout: 240_000 });
  await page.waitForFunction(() => window.__game?.ctx.snapshot?.tick > 0);
  for (let n = 0; n < minutes * 4; n++) {
    await page.waitForTimeout(15_000);
    rows.push(await page.evaluate(() => {
      window.gc?.();
      const { ctx } = __game;
      let things = 0;
      ctx.scene.traverse(() => things++);
      return { tick: ctx.snapshot.tick, ...window.__live, things, elements: document.querySelectorAll('*').length, heapMb: Math.round(performance.memory.usedJSHeapSize / 1048576) };
    }));
    console.log(JSON.stringify(rows.at(-1)));
  }
  // The most of the last third against the most of the middle third: what is filled once and then kept does not count.
  const third = Math.floor(rows.length / 3), most = (from, k) => Math.max(...rows.slice(from, from + third).map((r) => r[k]));
  const grows = Object.keys(rows[0]).filter((k) => k !== 'tick').map((k) => [k, most(third, k), most(rows.length - third, k)]).filter(([, a, b]) => b > a * 1.05 + 3);
  console.log('GROWS', JSON.stringify(grows), 'ERRORS', JSON.stringify(errors));
  if (grows.length || errors.length) process.exitCode = 1;
} finally { await browser?.close(); await vite?.close(); await end?.(); }
