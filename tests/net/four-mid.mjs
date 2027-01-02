// Four real pages of the built game in the middle of a mission. Low, muted, one Chrome.
//
//   SITE=<a built game>/dist node tests/net/four-mid.mjs <mission> <act> [late,host,guest,wipe,wipe] [folder]        One job in the picture queue, about four minutes.
//   SITE=<a built game>/dist node tests/net/four-mid.mjs <mission> <act> restart [folder]                          The app: the host's machine is started again.
//
// late     three play, and the fourth opens the link.                     host, guest  that page is closed for 8 s and opened again by the link.
// wipe     all four are struck down at once: back to the checkpoint, everybody on his feet and to be seen on every page.
// restart  the host's app ends without a word, is opened again, he goes on with his save, and three friends come in by the new code.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { startServer } from '../../server/main.ts';
import { chrome, takeTurn } from '../../tools/bench/page.mjs';

const [mission, act, what = 'late,host,guest,wipe,wipe', out = `reports/net/mid-${mission.slice(0, 2)}-${what === 'restart' ? what : act}`] = process.argv.slice(2), steps = what.split(','), app = what === 'restart';
const began = Date.now(), wrong = [], errors = new Map(), secs = () => ((Date.now() - began) / 1000).toFixed(1).padStart(6), since = (t) => ((Date.now() - t) / 1000).toFixed(1), rest = (ms) => new Promise((r) => setTimeout(r, ms));
const note = (t) => console.log(`${secs()} s  ${t}`), bad = (t) => { wrong.push(t); note('WRONG ' + t); };
mkdirSync(out, { recursive: true });
const steer = resolve(out, 'steer.json'), wish = (w) => writeFileSync(steer, JSON.stringify({ mission, act, ...w })), dir = mkdtempSync(join(tmpdir(), 'kom-mid-'));
rmSync(steer, { force: true }); process.env.STEER = steer;
// Decisions of earlier missions, as the host's save has them. A guest's own save says something else.
const given = { captains: { redBoar: 'dead', guild: 'paroled' }, sky: 'closed', car: 'lost', bus: 'relief', freed: { kitchen: true, court: true, river: true, theatre: true, binder: false } };
const done = CAMPAIGN.slice(0, CAMPAIGN.indexOf(mission)), pages = [], servers = [], places = []; let end, browser, down = 0;
const serve = async (more = {}) => { const s = await startServer({ port: 0, host: '127.0.0.1', site: process.env.SITE, sim: new URL('./steer-sim.ts', import.meta.url).href, log: (l) => { if (/fail|error|cannot/i.test(l)) note('server: ' + l); }, ...more }); servers.push(s); return s; };
const button = (page, name) => page.getByRole('button', { name, exact: true });
const open = async (i, address) => {
  const page = pages[i] = await browser.newPage({ viewport: { width: 640, height: 360 } }), said = (t) => errors.set(`${'ABCD'[i]}: ${t}`, (errors.get(`${'ABCD'[i]}: ${t}`) ?? 0) + 1);
  page.setDefaultTimeout(60_000);
  page.on('pageerror', (e) => said(String(e.stack ?? e).slice(0, 400))); page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) said(m.text().slice(0, 260)); });
  await page.addInitScript(([campaign, done, app]) => {
    if (location.protocol !== 'http:') return;
    if (app) window.desktop = { quit() {} };
    if (!localStorage.getItem('kom-settings')) localStorage.setItem('kom-settings', JSON.stringify({ tier: 'low' }));
    if (!localStorage.getItem('kom-save')) localStorage.setItem('kom-save', JSON.stringify({ version: 2, done, campaign, character: 'raghav', name: '', difficulty: 'regular' }));
  }, [i ? {} : given, i ? [] : done, app]);
  await page.goto(address);
  return page;
};
const state = (page) => page.evaluate(() => {
  const g = window.__game; if (!g?.ctx.snapshot || !g.net) return null;
  const { ctx, net } = g, world = ctx.level?.world, mounts = g.modules.find((m) => m.name === 'characters')?.army.mounts;
  // The people are drawn by a module inside a module. Every picture it hands them to the horses, and there we look.
  if (mounts && !mounts.shows) { const riders = mounts.riders; mounts.shows = {}; mounts.riders = function (ctx, bodies) { mounts.shows.bodies = bodies; return riders.call(this, ctx, bodies); }; }
  const bodies = mounts?.shows.bodies;
  return {
    me: net.playerId, status: net.status, leads: net.leads, mission: net.mission, act: ctx.snapshot.objective?.id, campaign: net.campaign, tick: ctx.snapshot.tick, waits: !!document.querySelector('#ui > .card:not(.off)'), film: !!ctx.film?.active, found: !!bodies, air: `${ctx.environment.weather} wet ${ctx.environment.wetness.toFixed(2)}`,
    reads: [...document.querySelectorAll('#ui > *')].filter((e) => e.checkVisibility?.({ opacityProperty: true })).map((e) => e.innerText?.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' / ').slice(0, 200),
    people: ctx.snapshot.players.map((p) => { const b = bodies?.get(p.id); return { id: p.id, who: p.character, at: p.position.map((v) => +v.toFixed(1)), stance: p.stance, floored: !!p.floored, health: p.health, weapon: p.weapon, ammo: `${p.ammo}+${p.reserve}`, vehicle: p.vehicle,
      above: world && p.vehicle === null ? +(p.position[1] - world.groundHeight(p.position[0], p.position[2], p.position[1] + 0.6)).toFixed(2) : null,
      // What is drawn of him: is he there at all, and how high is his head over his feet.
      seen: !!b && b.group.visible && (p.id === net.playerId || b.materials.state.fade.value >= 0.5), head: b ? +b.animator.pose.p[16].toFixed(2) : null, lens: Math.hypot(p.position[0] - ctx.camera.position.x, p.position[2] - ctx.camera.position.z) }; }),
  };
}).catch(() => null);
const all = () => Promise.all(pages.map((p) => (p && !p.isClosed() ? state(p) : null)));
const until = async (what, f, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => false)) return true; await rest(150); } bad(`${what}: not after ${ms / 1000} s`); note(JSON.stringify((await all()).map((s) => s && { status: s.status, waits: s.waits, reads: s.reads, act: s.act, people: s.people.map((p) => `${p.id} ${p.stance} ${p.health}`) }))); return false; };
const shoot = (name) => Promise.all(pages.map((p, i) => (p && !p.isClosed() ? p.screenshot({ path: join(out, `${name}-${'ABCD'[i]}.jpg`), type: 'jpeg', quality: 80, timeout: 20_000 }).catch(() => note(`no picture ${name}`)) : null)));
const own = (s) => s?.people.find((p) => p.id === s.me);
const inside = (n) => async () => { const s = (await all()).filter(Boolean); return s.length === n && s.every((x) => x.status === 'connected' && !x.waits && x.people.length === n && own(x)?.health > 0); };
/** Everybody is somebody, on his feet, and to be seen on every page. */
const look = async (name, n = 4) => {
  const s = await all(); await shoot(name);
  s.forEach((x, i) => {
    const me = 'ABCD'[i]; if (!x) { if (pages[i] && !pages[i].isClosed()) bad(`${name}: ${me} has no game`); return; }
    const p = own(x); note(`${name} ${me}: ${p ? `player ${x.me} ${p.who} ${p.stance} ${p.health} at ${p.at} ${p.weapon} ${p.ammo}${p.vehicle === null ? '' : ` in ${p.vehicle}`}` : 'NO BODY'}, ${x.act}, ${x.air}, leads ${x.leads}, sees ${x.people.map((q) => `${q.id}${q.seen ? '' : ' UNSEEN'} ${q.stance} ${q.head}`).join(', ')}`);
    if (!x.found) return bad(`${name}: no list of bodies`);
    if (x.mission !== mission || x.act !== s[0]?.act && s[0]) bad(`${name}: ${me} is in ${x.mission} ${x.act}`);
    if (x.people.length !== n) bad(`${name}: ${me} sees ${x.people.length} people`);
    for (const q of x.people) {
      if (!(q.health > 0) || q.stance === 'downed' || q.stance === 'dead') bad(`${name}: on ${me} player ${q.id} is ${q.stance} ${q.health}`);
      // Whoever stands right in front of the lens fades, that is meant.
      if (!q.seen && !(q.head !== null && q.lens < 2.5)) bad(`${name}: ${me} does not see player ${q.id}`);
      if (q.stance === 'stand' && q.vehicle === null && !q.floored && q.head !== null && q.head < 1.1) bad(`${name}: on ${me} player ${q.id} stands, and his head is ${q.head} m high`);
      if (q.vehicle === null && q.stance !== 'air' && Math.abs(q.above) > 0.3) bad(`${name}: on ${me} player ${q.id} is ${q.above} m above the floor`);
    }
    if (JSON.stringify(x.campaign) !== JSON.stringify(s.find(Boolean).campaign)) bad(`${name}: ${me} knows other decisions`);
  });
  return s;
};
const walk = async (name) => {
  const was = await all(), hands = (y) => Promise.all(pages.map((p) => p.evaluate((y) => { window.__game.input.scripted = y === null ? null : { moveX: 0, moveY: y, yaw: window.__game.ctx.local?.yaw ?? 0, pitch: 0 }; }, y)));
  await hands(1); await rest(1600); await hands(0); await rest(1200); const now = await all(); await hands(null);
  was.forEach((s, i) => { const a = own(s), b = own(now[i]); if (!a || !b) return bad(`${name}: ${'ABCD'[i]} has no body`); const d = Math.hypot(a.at[0] - b.at[0], a.at[2] - b.at[2]); note(`${name}: ${'ABCD'[i]} walks ${d.toFixed(1)} m`); if (d < 0.3 && b.vehicle === null) bad(`${name}: ${'ABCD'[i]} does not walk`); });
};
/** Whoever opened a page by himself may be asked for a click. */
const press = (i) => { const t = setInterval(() => void button(pages[i], 'Start').click({ timeout: 500 }).catch(() => {}), 900); return () => clearInterval(t); };

try {
  end = await takeTurn('picture'); note('our turn'); wish({});
  browser = await chrome(['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows']);
  if (!app) {
    const server = await serve(), names = ['localhost', 'b.localhost', 'c.localhost', 'd.localhost'], base = (i) => `http://${names[i]}:${server.port}/`, first = steps[0] === 'late' ? 3 : 4;
    await open(0, base(0) + `?host=${mission}&lobby=1`); await button(pages[0], 'Start game').waitFor({ timeout: 120_000 });
    const code = await pages[0].evaluate(() => JSON.parse(localStorage.getItem('kom-room')).code), link = `?join=${code}`;
    await Promise.all(Array.from({ length: first - 1 }, async (_, k) => { const page = await open(k + 1, base(k + 1) + link); await button(page, 'Ready').click({ timeout: 90_000 }); }));
    await pages[0].waitForFunction(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent === 'Start game'); return b && !b.disabled; }, null, { timeout: 60_000 });
    await button(pages[0], 'Start game').click(); let t = Date.now(); note(`${first} press Start`);
    await until('everybody in ' + mission, inside(first), 240_000); note(`all in after ${since(t)} s`);
    await rest(4000); await look('0-first', first);
    for (const [n, step] of steps.entries()) {
      const name = `${n + 1}-${step}`;
      if (step === 'late') {
        t = Date.now(); await open(3, base(3) + link); const stop = press(3); await until('the fourth is in', inside(4), 150_000); stop();
        note(`the fourth plays ${since(t)} s after he opened the link`); await rest(4000); await look(name);
      } else if (step === 'host' || step === 'guest') {
        const i = step === 'host' ? 0 : 2, had = await state(pages[i]), was = own(had); await pages[i].close(); t = Date.now(); note(`the page of ${'ABCD'[i]} is closed in ${had.act}`);
        await rest(8000); const others = (await all()).filter(Boolean); await shoot(name + '-gone'); note(`the others: ${others.map((s) => `${s.status} ${s.act} tick ${s.tick} sees ${s.people.length} leads ${s.leads} reads "${s.reads.slice(0, 80)}"`).join(' | ')}`);
        if (others.length !== 3 || others.some((s) => s.status !== 'connected')) bad(`${name}: the others are put out`);
        // A game from the lobby is its host's: while he is away nobody else has the key, and the others play on.
        if (others.filter((s) => s.leads).length !== (i ? 1 : 0)) bad(`${name}: ${others.filter((s) => s.leads).length} lead`);
        const later = (await rest(1000), await all()).filter(Boolean); if (later.some((s, k) => s.tick <= others[k].tick)) bad(`${name}: the game stands still for the others`);
        t = Date.now(); await open(i, base(i) + link); const stop = press(i); await until(`${'ABCD'[i]} is back`, inside(4), 150_000); stop(); note(`${'ABCD'[i]} plays again ${since(t)} s after he opened the link`);
        await rest(3000); const is = own((await look(name))[i]);
        if (is?.id !== was.id || is?.who !== was.who) bad(`${name}: he was ${was.id} ${was.who}, now ${is?.id} ${is?.who}`);
        if (is?.weapon !== was.weapon) bad(`${name}: he had ${was.weapon} ${was.ammo}, now ${is?.weapon} ${is?.ammo}`);
      } else if (step === 'wipe') {
        wish({ down: ++down }); t = Date.now();
        await until('all four lie', async () => (await all()).every((s) => s?.people.every((p) => p.health <= 0)), 20_000); const lay = Date.now(); note(`all lie after ${since(t)} s`); await shoot(name + '-down');
        await until('all four stand', async () => (await all()).every((s) => s?.people.length === 4 && s.people.every((p) => p.health > 0)), 30_000); note(`and are on their feet ${since(lay)} s later`);
        await rest(2500); await look(name);
      }
    }
    await walk('last');
  } else {
    const his = await serve({ desktop: true, saveDir: join(dir, 'host') }), { port } = his, at = `http://127.0.0.1:${port}/`, friends = await Promise.all([1, 2, 3].map((i) => serve({ desktop: true, saveDir: join(dir, 'g' + i) })));
    const come = async (i, info, fresh) => {
      const page = fresh ? await open(i, `http://127.0.0.1:${friends[i - 1].port}/`) : pages[i]; if (!fresh) await page.goto(`http://127.0.0.1:${friends[i - 1].port}/`);
      await button(page, 'Play with friends').click(); await button(page, 'Join').click(); await page.getByLabel('5-character code or invite link').fill(`127.0.0.1:${info.port} ${info.code}`); await button(page, 'Join').click();
      await button(page, 'Ready').click({ timeout: 90_000 });
    };
    const info = async () => (await fetch(`${at}friends/host`, { headers: { 'x-kom': 'friends' } })).json();
    const together = async (fresh) => {
      await button(pages[0], 'Start game').waitFor({ timeout: 90_000 }); const game = await info(); await Promise.all([1, 2, 3].map((i) => come(i, game, fresh)));
      await pages[0].waitForFunction(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent === 'Start game'); return b && !b.disabled; }, null, { timeout: 60_000 });
      await button(pages[0], 'Start game').click(); const t = Date.now(), stops = [0, 1, 2, 3].map(press); await until('everybody in ' + mission, inside(4), 240_000); stops.forEach((s) => s()); note(`all in ${since(t)} s after Start`);
    };
    await open(0, at); await button(pages[0], 'Play with friends').click(); await button(pages[0], 'Open my game').click(); note('it offers: ' + (await pages[0].locator('.days .pick.on').innerText()).replace(/\s+/g, ' ')); await button(pages[0], 'Open my game').click();
    await together(true); await walk('0-first'); await rest(5000); const before = await look('0-first');
    await pages[0].close(); await his.close(); rmSync(steer, { force: true }); note('the host\'s machine is off'); await rest(7000); await shoot('1-off');
    note('the friends read: ' + (await Promise.all([1, 2, 3].map((i) => pages[i].locator('#ui').innerText().catch(() => '?')))).map((t) => t.replace(/\s+/g, ' ').slice(0, 200)).join(' | '));
    await serve({ desktop: true, saveDir: join(dir, 'host'), port }); const t = Date.now(); await open(0, at); await button(pages[0], 'Play with friends').click();
    const go = pages[0].getByRole('button', { name: /^Continue · / }); await go.waitFor(); note('it offers: ' + await go.innerText()); await go.click();
    await together(false); note(`everybody plays again ${since(t)} s after the app was opened`); await rest(3000); const after = await look('2-again');
    before.forEach((s, i) => { const a = own(s), b = own(after[i]); if (a?.who !== b?.who || a?.weapon !== b?.weapon) bad(`${'ABCD'[i]} was ${a?.who} with ${a?.weapon}, now ${b?.who} with ${b?.weapon}`); if (s?.act !== after[i]?.act) bad(`${'ABCD'[i]} was in ${s?.act}, now in ${after[i]?.act}`); });
    note('decisions: ' + JSON.stringify(after[0]?.campaign)); const same = (a, b, name) => { for (const [k, v] of Object.entries(a)) if (typeof v === 'object') same(v, b?.[k], `${name}${k}.`); else if (b?.[k] !== v) bad(`${name}${k} was ${v}, now ${b?.[k]}`); }; same(given, after[0]?.campaign, '');
    await walk('last');
  }
} catch (error) { bad('stopped: ' + String(error.stack ?? error).slice(0, 700)); await shoot('failed').catch(() => {}); }
finally { await browser?.close().catch(() => {}); await end?.(); for (const s of servers) await s.close().catch(() => {}); rmSync(dir, { recursive: true, force: true }); }
if (errors.size) note('errors in the pages:\n  ' + [...errors].slice(0, 14).map(([t, n]) => `${n}x ${t}`).join('\n  '));
console.log(wrong.length ? `${wrong.length} WRONG\n  ${wrong.join('\n  ')}` : 'good');
process.exit(wrong.length ? 1 : 0);
