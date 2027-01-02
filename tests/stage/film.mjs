// node tests/stage/film.mjs --scene wake --seconds 16 --out refs/shots/stage/film/wake [--tier high] [--size 1280x720] [--fps 30] [--live] [--walk wake] [--stills 1,2.5,4] [--from 30] [--stage title: another scene's stand-in] [--lead 20: steps before the scene starts] [--file gladiator --mission 04-new-year] [--each "js with ctx, before every frame"]
// Records a scene without sound, one drawn frame at a time on a clock of our own, so it plays at its real speed however busy the machine is.
// Without --live the mission is a quiet stand-in that only puts the player where the scene ends.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { arguments_ } from '../../tools/bench/page.mjs';
import { walker, walks } from './film/walks.mjs';
const args = arguments_(), scene = args.scene ?? 'wake', fps = Number(args.fps ?? (args.stills ? 15 : 30)), out = args.out ?? `refs/shots/stage/film/${scene}`, dir = `${out}.frames`;
// The project's own warm cache, like every other tool. A private one is rebuilt while the game loads, and then it never starts.
const { open } = await import('../../tools/bench/page.mjs');
/** tools/guard freezes a run while the battery is low. A picture waits for that instead of giving up after 30 s. */
const FROZEN = 1_800_000;
const STAND_INS = {
  wake: { file: '01-quiet-hours', mission: `{ id: '01-quiet-hours', day: 0, contingent: 'pilgrims', start: [3517.84, -25.36, -294.47], yaw: 0.7984, areas: { home: { center: [3517.84, -25.36, -294.47], radius: 3 } }, weapons: [], setup: [{ weather: 'mist', hour: 6.68 }], props: [], objectives: [{ id: 'home', kind: 'script', area: 'home' }] }` },
  // Under seven hundred metres of host: the overpass act of mission 1 without the drive that leads to it. The truck stands as it arrives there, and the player beside its door.
  title: { file: '01-quiet-hours', mission: `(() => { const block = (at, count, group) => ({ spawn: { unit: 'levy', at, count, group, yaw: -Math.PI / 2, pose: 'guard', fixed: true } }); return { id: '01-quiet-hours', day: 0, contingent: 'pilgrims', start: [2580.6, -25.5, -425.8], yaw: 1.55, weapons: [], areas: { deck: { center: [2577, -25.5, -426], radius: 26, height: 3 } }, props: [], setup: [{ weather: 'sunrise', hour: 7.48 }, { vehicle: 'pickup', at: [2579.2, -25.5, -427], yaw: 2.47, tag: 'truck' }, { spawn: { unit: 'cavalry', at: [2566, -25.5, -412], count: 1, fixed: true, group: 'lantern', pose: 'guard', yaw: -2.5 } }, block([2508, -31, -418], 210, 'van'), block([2480, -30.6, -418], 210, 'van'), block([2452, -30.3, -418], 210, 'van'), block([2425, -30, -418], 210, 'van'), block([2410, -29.8, -418], 200, 'main'), block([2396, -29.6, -418], 200, 'main'), block([2379, -29.2, -416], 200, 'main'), block([2362, -28.9, -414], 180, 'main'), block([2326, -28.4, -411], 120, 'main')], objectives: [{ id: 'x', kind: 'script', area: 'deck' }] }; })()` },
}, named = STAND_INS[args.stage ?? scene];
// Whoever names another mission wants that one. Without this, a forgotten --scene films the bedroom of mission 1.
const STAND_IN = args.entry ? undefined : named && args.mission && args.mission !== named.file ? undefined : named;
const clock = () => {
  const real = performance.now.bind(performance), native = window.requestAnimationFrame.bind(window); let on = false, at = 0, queue = new Map(), next = 1e6;
  performance.now = () => (on ? at : real());
  window.requestAnimationFrame = (f) => { if (!on) return native((t) => { if (on) { queue.set(++next, f); } else f(t); }); queue.set(++next, f); return next; };
  window.cancelAnimationFrame = (n) => { queue.delete(n); };
  window.__clock = {
    start() { at = real(); on = true; },
    step(ms) { at += ms; const now = [...queue.values()]; queue.clear(); for (const f of now) f(at); return now.length; },
  };
};
/** Twenty people save files here. While one of them is half done no server starts, so this waits for a whole one, up to ten minutes. */
const start = async () => { for (let i = 0; ; i++) try { return await begin(); } catch (error) { if (i > 39 || !/Build failed|SyntaxError|does not provide an export|Cannot find module/.test(String(error))) throw error; if (!i) console.log('A file is half saved, waiting for it'); await new Promise((r) => setTimeout(r, 15_000)); } };
const begin = () => open({ query: `play&mission=${STAND_IN?.file ?? args.mission}&tier=${args.tier ?? 'high'}&drs=0${args.query ? `&${args.query}` : ''}`, size: args.size ?? '1280x720', ready: 150_000, held: !!process.env.FILM_HELD, before: async (page) => {
  await page.addInitScript(clock);
  // --patch '[["src/client/render/index.ts","old","new"]]': tries a change to somebody else's file in this browser only, as evidence for a request.
  const patches = args.patch ? JSON.parse(args.patch) : [];
  for (const file of new Set(patches.map((c) => c[0]))) await page.route((url) => url.pathname.endsWith(file), async (r) => {
    const answer = await r.fetch(); let body = await answer.text(); for (const [, from, to] of patches.filter((c) => c[0] === file)) { if (!body.includes(from)) console.log('PATCH does not fit:', from); body = body.replace(from, to); } await r.fulfill({ response: answer, body });
  });
  // --entry page --mission 08-command-performance: the film as tools/films/list.ts starts it, the same start as in the meter, and only while it runs (and --after 3 seconds more).
  if (args.entry) await page.route((url) => url.pathname.endsWith('/solo-worker.ts'), async (route) => {
    const response = await route.fetch(); let body = await response.text(); const made = /let game = await make\(\);/; if (!made.test(body)) throw new Error('solo-worker.ts has changed: --entry cannot set the start');
    body = `import { FILMS as FILMS_, before as before_ } from "/tools/films/list.ts";\nimport { startAt as startAt_ } from "/src/sim/start-at.ts";\n` + body.replace(made, (line) => `${line}\n{ const e = FILMS_[data.config.mission]?.find((e) => e.film === ${JSON.stringify(args.entry)}); if (e?.act) startAt_(game, e.act); e?.prepare?.(game); entry_ = e; }`).replace(/sim\.input\(data\.player, data\.frame\);/, (line) => `if (entry_) data.frame = { ...data.frame, buttons: data.frame.buttons | before_(entry_, sim) };\n${line}`).replace('let failed = 0;', 'let failed = 0, entry_;');
    if (!body.includes('before_(entry_')) throw new Error('solo-worker.ts has changed: --entry cannot play the start');
    await route.fulfill({ response, body });
  });
  if (STAND_IN && !args.live) await page.route(new RegExp(`content/missions/${STAND_IN.file}/index\\.ts`), (r) => r.fulfill({ contentType: 'text/javascript', body: `export default ${STAND_IN.mission};` }));
} });
let session = await start();
// Somebody else's run can renew the shared module cache while this server starts. Reloading the page does not help then, a new server does.
for (let again = 1; !(await session.page.evaluate(() => !!window.__game)); again++) {
  console.log(`The game did not start, new server ${again} of 4:`, session.errors().slice(0, 2).join(' | ').slice(0, 200)); await session.close();
  if (again > 4) { console.error('Gave up: the game never started.'); process.exit(1); }
  session = await start();
}
try {
  const { page } = session; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  if (args.live) await page.evaluate(() => window.__game?.pause(true));
  await page.waitForFunction(() => window.__game?.ctx.snapshot && window.__game.modules.find((m) => m.name === 'buildings')?.settled !== false, null, { timeout: 120_000 }).catch(() => console.log('buildings still loading'));
  await page.waitForTimeout(Number(args.settle ?? 4000));
  await page.evaluate(async () => { window.__clock.start(); window.__game.pause(false); });
  const step = (ms, extra) => page.evaluate(async ({ ms, extra, each }) => {
    const g = window.__game, was = g.ctx.snapshot; const at = extra ? new Function(`return (${extra.walker})(${extra.steps})`)() : undefined;
    if (each) new Function('ctx', each)(g.ctx);
    window.__clock.step(ms); const until = Date.now() + 250; while (g.ctx.snapshot === was && Date.now() < until) await new Promise((r) => setTimeout(r, 2));
    return { t: g.ctx.film?.time ?? 0, on: g.ctx.film?.active, walk: at, act: g.ctx.snapshot.objective?.id, at: g.ctx.local?.position.map((v) => +v.toFixed(2)) };
  }, { ms, extra, each: args.each });
  const walk = args.walk && { walker: walker.toString(), steps: JSON.stringify(walks[args.walk]) };
  if (!args.live && !args.entry) { for (let i = 0; i < Number(args.lead ?? 20); i++) await step(1000 / fps); // --file gladiator: a scene that is not in SCENES yet, straight from its file, so that nobody else gets it before it has been seen.
    await page.evaluate(async ({ id, file }) => { const g = window.__game; if (file) g.ctx.film.play((await import(`/src/client/stage/film/scenes/${file}.ts`))[id], g.ctx); else g.modules.find((m) => m.name === 'stage').film(id); }, { id: scene, file: args.file }); }
  const stills = args.stills?.split(',').map(Number), total = Math.round(Number(args.seconds ?? 16) * fps); let n = 0, last = 0, info, over;
  if (args.entry) {
    const { wait = 3, end } = await page.evaluate(async ({ mission, film }) => { const e = (await import('/tools/films/list.ts')).FILMS[mission].find((e) => e.film === film); return { wait: e.wait, end: !!e.end }; }, { mission: args.mission, film: args.entry });
    let on = false;
    for (let i = 0; i < 75 * fps && !on; i++) {
      on = (await step(1000 / fps)).on && await page.evaluate(async ({ film, end, mission }) => { const { SCENES, ENDS } = await import('/src/client/stage/film/index.ts'); return window.__game.ctx.film.scene === (end ? ENDS[mission] : SCENES[film]); }, { film: args.entry, end, mission: args.mission }).catch(() => true);
      if (!on && !end && i === Math.ceil(wait * fps)) await page.evaluate((id) => { const g = window.__game; g.ctx.film.stop?.(g.ctx); g.modules.find((m) => m.name === 'stage').film(id); }, args.entry);
    }
    if (!on) {
      const state = await page.evaluate(() => { const { ctx } = window.__game, s = ctx.snapshot; return { tick: s.tick, objective: s.objective?.id, scene: !!ctx.film.scene, seen: ctx.film.time, players: s.players.map((p) => [p.stance, p.health, p.position.map(Math.round)]), told: s.told?.slice(-6).map((e) => e.id), log: window.__li?.log }; });
      throw new Error(`${args.entry} never began: ${JSON.stringify(state)}`);
    }
  }
  // Stills of a scene: large steps through what nobody looks at, and the last 0.6 s before each one at the full rate, so that light, cloth and the lens have settled.
  if (stills && !args.live && !walk && !args.entry) {
    const begun = Date.now(); let steps = 0;
    for (const due of stills) {
      do { const left = due - (info?.t ?? 0); info = await step(left > 0.7 ? Math.min(90, (left - 0.6) * 1000) : 1000 / fps); steps++; } while (info.on !== false && info.t < due - 0.001 && steps < 2000);
      await page.screenshot({ timeout: FROZEN, path: `${out}-${due.toFixed(1)}.png` });
    }
    console.log(`${steps} steps in ${((Date.now() - begun) / 1000).toFixed(1)} s`);
  } else for (let i = 0; i < total; i++) {
    info = await step(1000 / fps, walk && !info?.on && i > 30 ? walk : null);
    if (args.entry && !info.on && (over ??= i) + Number(args.after ?? 3) * fps < i) break;
    if (stills) { const t = i / fps, due = stills.find((s) => s > last && s <= t); if (due === undefined) continue; last = due; await page.screenshot({ timeout: FROZEN, path: `${out}-${due.toFixed(1)}.png` }); continue; }
    // --from 30: walk there first, and film only from then on.
    if (i / fps < Number(args.from ?? 0)) continue;
    await page.screenshot({ timeout: FROZEN, path: `${dir}/${String(n++).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92 });
  }
  console.log(JSON.stringify({ frames: n, info, errors: session.errors().slice(0, 8) }));
  if (n) {
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(fps), '-i', `${dir}/%05d.jpg`, '-an', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${out}.mp4`]);
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', `${out}.mp4`, '-vf', `fps=2,scale=480:-1,tile=6x${Math.ceil((n / fps) * 2 / 6)}`, '-frames:v', '1', `${out}-sheet.jpg`]);
  }
  rmSync(dir, { recursive: true, force: true });
} finally { await session.close(); }
void writeFileSync;
