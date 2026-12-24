// node --test --experimental-strip-types tests/lab/film.browser.ts      Half a minute. Not part of `npm test`, because it needs a real Chrome.
// Films a stand-in for the game, with the graphics chip switched off: does the film leave the page as it is made, does it arrive whole, and is a
// page that crashes filmed once more? A real film waits an hour for its turn. This finds a broken recorder without one.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { chromium, type Browser } from 'playwright';
import { again, capture } from '../../tools/lab/film.ts';
import { flash } from '../../tools/lab/picture.ts';

const folder = mkdtempSync(join(tmpdir(), 'lab-film-')), launch = chromium.launch.bind(chromium);
const SECONDS = 5, GAME = `<title>King</title><style>body{margin:0;background:#345}i{position:fixed;width:30vw;height:60vh;background:#c84}</style><i></i><script>
  const lab = window.__lab = { tick: 0, until: 0, speed: 0, film: [], apart: null, build: 'stand-in', anatomy: { wounds: [], players: 1, soldiers: 0, problem: '' } };
  window.__game = { ctx: { snapshot: {}, renderer: { info: { memory: { geometries: 1, textures: 1 } } } } };
  let last = performance.now(), rest = 0;
  const frame = () => { const t = performance.now(), every = t - last; last = t; if (lab.speed) { rest += every * 0.03; while (rest >= 1) { rest--; if (++lab.tick >= lab.until) { lab.speed = 0; rest = 0; } } }
    document.querySelector('i').style.left = (lab.tick % 60) + 'vw'; lab.film.push([t, lab.tick, every, 1, 0, 0, 0, 0, 0, 0, 0, 0]); requestAnimationFrame(frame); }; frame();
</script>`;
const server = createServer((_, a) => { a.setHeader('content-type', 'text/html'); a.end(GAME); });
/** Browsers that were started for a film, by its name. The name says how many of them have to crash. */
const started = new Map<string, number>();
test.before(async () => {
  await new Promise<void>((r) => { server.listen(0, '127.0.0.1', r); });
  mkdirSync(join(folder, 'tools/bench'), { recursive: true });
  // The queue has its own tests. Nothing here needs the chip.
  writeFileSync(join(folder, 'tools/bench/page.mjs'), 'export const takeTurn = async (kind, patience, near) => { near?.(); globalThis.__turns = (globalThis.__turns ?? 0) + 1; return async () => {}; };\nexport const chrome = (flags) => globalThis.__chrome(flags);');
  (globalThis as never as { __chrome: unknown }).__chrome = (flags: string[]) => chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', ...flags] });
  chromium.launch = async (o) => {
    const browser: Browser = await launch({ ...o, args: [...(o?.args ?? []).filter((a) => !a.startsWith('--use-angle')), '--disable-gpu'] }), open = browser.newPage.bind(browser);
    browser.newPage = async (options) => {
      const page = await open(options);
      // Without the chip Chrome only encodes the simple kind of H.264.
      await page.addInitScript(() => { const Real = MediaRecorder; (window as never as { MediaRecorder: unknown }).MediaRecorder = class extends Real { constructor(s: MediaStream, x: MediaRecorderOptions) { super(s, { ...x, mimeType: x.mimeType!.replace('640034', '42E034'), videoBitsPerSecond: 6e6 }); } static override isTypeSupported(t: string) { return Real.isTypeSupported(t.replace('640034', '42E034')); } }; });
      page.once('request', (r) => {
        const name = new URL(r.url()).searchParams.get('name') ?? '', n = (started.get(name) ?? 0) + 1;
        started.set(name, n);
        if (n <= Number(/\d/.exec(name)?.[0] ?? 0)) setTimeout(() => { void page.context().newCDPSession(page).then((c) => c.send('Page.crash')).catch(() => {}); }, 6500);
      });
      return page;
    };
    return browser;
  };
});
test.after(() => { server.closeAllConnections(); server.close(); rmSync(folder, { recursive: true, force: true }); });
const go = (name: string) => capture({ url: `http://127.0.0.1:${(server.address() as { port: number }).port}`, query: `name=${name}`, begin: 30, to: 30 + 30 * SECONDS, master: join(folder, name), project: folder, alone: false });

test('the recorder', { concurrency: true }, async (t) => { await Promise.all([
t.test('the film leaves the page while it is made, and arrives whole', async () => {
  const taken = await go('none-0.mkv');
  assert.ok(taken && taken !== 'died');
  assert.equal(taken.crashed, undefined);
  const [, all, most] = /The recording: (\d+) MB, the largest piece (\d+) MB/.exec(taken.memory)!.map(Number);
  assert.ok(most <= Math.max(2, all * 0.7), taken.memory);
  assert.ok(await flash(join(folder, 'none-0.mkv')) < 2);
  // How many pictures there are depends on how busy the machine is. The time they cover does not.
  const times = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'packet=pts_time', '-of', 'csv=p=0', join(folder, 'none-0.mkv')], { encoding: 'utf8' }).trim().split('\n').map(Number);
  // On a busy machine the last few pictures are not drawn any more.
  assert.ok(times.at(-1)! >= SECONDS - 0.5, `only ${times.at(-1)} s`);
  assert.ok(!/page 0 MB/.test(taken.memory), taken.memory);
  // Something goes wrong afterwards: the recording stays, and the film is made from it later without a new turn.
  const home = join(folder, 'stand-in'), out = join(home, '20260101-000000'), master = join(out, 'master.mkv'), from = 60, to = 30 + 30 * SECONDS;
  mkdirSync(out, { recursive: true });
  const p = { recording: { build: 'stand-in' }, from, to, moments: [{ tick: 90, what: 'moment', act: '' }], share: { wall: 0, people: 0, fight: 0 }, acts: [], ended: '', marks: Array(to - from).fill(0) };
  writeFileSync(join(out, 'taken.json'), JSON.stringify({ mission: 'stand-in', id: 'none', tier: 'high', alone: false, taken, p }));
  writeFileSync(master, 'no film at all');
  assert.equal(await again(out), 1); assert.ok(existsSync(master) && existsSync(join(out, 'taken.json')) && !existsSync(join(out, 'FILM.md')));
  copyFileSync(join(folder, 'none-0.mkv'), master);
  assert.equal(await again(out), 0); assert.match(readFileSync(join(out, 'FILM.md'), 'utf8'), /exactly the game/);
  assert.ok(existsSync(join(out, 'film.mp4')) && !existsSync(master) && !existsSync(join(out, 'taken.json')));
  assert.equal(await again(out), 2);
  // As large as it was recorded, and it says so. It ends with the last step, although the page went on drawing.
  const facts = (file: string) => execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'csv=p=0:s=x', file], { encoding: 'utf8' }).trim().split('\n'), [size, length] = facts(join(out, 'film.mp4'));
  assert.equal(size, facts(join(folder, 'none-0.mkv'))[0]); assert.match(readFileSync(join(out, 'FILM.md'), 'utf8'), new RegExp(`high, ${size},`));
  const ends = taken.rows.find((r) => r[1] >= to)!, drawn = taken.rows.at(-1)!, starts = taken.rows.find((r) => r[1] >= from)!;
  assert.ok(drawn[0] > ends[0] + 50, 'the page did not go on drawing, so this proves nothing');
  assert.ok(Math.abs(Number(length) - (ends[0] - starts[0]) / 1000) < 0.15, `${length} s, the game ended after ${(ends[0] - starts[0]) / 1000}`);
}),
t.test('a page that crashes is filmed once more, and the film says so', async () => {
  const taken = await go('once-1.mkv');
  assert.ok(taken && taken !== 'died'); assert.equal(started.get('once-1.mkv'), 2);
  assert.match(taken.crashed!, /crashed on the first try.*Memory of the first/);
}),
t.test('a page that crashes twice is given up', async () => { assert.equal(await go('twice-2.mkv'), 'died'); assert.equal(started.get('twice-2.mkv'), 2); }),
]); });
