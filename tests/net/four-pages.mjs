// Four real pages of the built game in one room: the last act of a mission, its own ending, and the next mission. Low, muted, one Chrome.
//
//   SITE=<a built game>/dist node tests/net/four-pages.mjs <from> <act> <plain|skip|away|host|late|slow|slowhost|ride> [folder]        One job in the picture queue, about four minutes.
//
// plain  everybody watches the last scene.                      skip  two skip it, the others do not.
// away   the last one's page is closed while the next mission loads, and opened again by the link.
// host   the page of whoever leads is closed on the end screen, and opened again by the link.
// slow   the last one's page needs 140 s for the new mission before it asks the room again.      slowhost  the same with the page of whoever leads.
// late   three play, and the fourth opens the link just when the next mission is being loaded.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { startServer } from '../../server/main.ts';
import { chrome, takeTurn } from '../../tools/bench/page.mjs';

const [from, act, way = 'plain', out = `reports/net/four-${from.slice(0, 2)}-${way}`] = process.argv.slice(2), next = CAMPAIGN[CAMPAIGN.indexOf(from) + 1];
const began = Date.now(), wrong = [], errors = new Map(), secs = () => ((Date.now() - began) / 1000).toFixed(1).padStart(6);
const note = (t) => console.log(`${secs()} s  ${t}`), bad = (t) => { wrong.push(t); note('WRONG ' + t); };
mkdirSync(out, { recursive: true });
const steer = resolve(out, 'steer.json'), wish = (w) => writeFileSync(steer, JSON.stringify(w));
process.env.STEER = steer;
// Decisions of earlier missions, as the host's save has them.
const given = { captains: { redBoar: 'dead', guild: 'paroled' }, sky: 'closed', car: 'lost', bus: 'relief', freed: { kitchen: true, court: true, river: true, theatre: true, binder: false } };
let end, server, browser, lines = 0;
const words = [], said = new Map();

/** Runs in every page before the game: writes down what a player reads, hears and is, four times a second, across the change of page. */
const watch = (given) => {
  if (location.protocol !== 'http:') return;
  if (sessionStorage.getItem('four-hold')) { sessionStorage.removeItem('four-hold'); const x = new XMLHttpRequest(); x.open('GET', '/hold-still', false); x.send(); }
  if (!localStorage.getItem('kom-settings')) localStorage.setItem('kom-settings', JSON.stringify({ tier: 'low' }));
  if (!localStorage.getItem('kom-save')) localStorage.setItem('kom-save', JSON.stringify({ version: 2, done: [], campaign: given ?? {}, character: 'raghav', name: '', difficulty: 'regular' }));
  const key = 'four-log', log = JSON.parse(sessionStorage.getItem(key) ?? '[]'), keep = () => sessionStorage.setItem(key, JSON.stringify(log)), text = (q) => [...document.querySelectorAll(q)].map((e) => e.innerText?.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' / ');
  let last = '', tap = null, buffer = null;
  const add = (k, v) => { log.push({ t: Date.now(), k, v }); };
  add('page', document.referrer ? 'again' : 'opened'); keep();
  // The sound just before the speakers.
  const plain = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (to, ...rest) { if (to instanceof AudioDestinationNode && to.context instanceof AudioContext) { tap ??= new AnalyserNode(to.context, { fftSize: 8192 }); buffer ??= new Float32Array(8192); plain.call(this, tap); } return plain.call(this, to, ...rest); };
  const db = () => { if (!tap || tap.context.state !== 'running') return null; tap.getFloatTimeDomainData(buffer); let s = 0; for (const v of buffer) s += v * v; return Math.round(10 * Math.log10(s / buffer.length + 1e-10)); };
  let n = 0;
  setInterval(() => {
    const g = window.__game, level = db();
    if (level !== null) add('db', level);
    if (!document.querySelector('#ui')) return;
    const now = JSON.stringify({ card: text('#ui > .card:not(.off)'), menu: text('#ui > .screen:not(.card):not([hidden])'), film: text('.film .say.on, .film .title, .film .name'), note: text('#ui > .note'), says: g ? text('.caption, .captions, .subtitle, .line') : '', act: g?.ctx.snapshot?.objective?.id ?? '', goal: g ? text('.goal') : '', status: g?.net?.status });
    if (now !== last) { last = now; add('sees', JSON.parse(now)); }
    if (++n % 10 === 0) keep();
  }, 100);
  addEventListener('pagehide', () => { add('gone', ''); keep(); });
};
const state = (page) => page.evaluate(() => {
  const g = window.__game; if (!g?.ctx.snapshot || !g.net) return null;
  const { ctx, net, predictor } = g, world = ctx.level?.world, own = predictor.current;
  return {
    me: net.playerId, status: net.status, leads: net.leads, mission: net.mission, loaded: ctx.level?.mission.id, act: ctx.snapshot.objective?.id, campaign: net.campaign, over: net.completed, ping: Math.round(net.latencyMs),
    goal: ctx.snapshot.objective?.text ?? ctx.snapshot.objective?.title ?? null, target: ctx.snapshot.objective?.target?.map(Math.round) ?? null, film: !!ctx.film?.active, waits: !!document.querySelector('#ui > .card:not(.off)'), sound: g.modules.some((m) => m.name === 'audio'),
    people: ctx.snapshot.players.map((p) => ({ id: p.id, who: p.character, at: p.position.map((v) => +v.toFixed(2)), stance: p.stance, health: p.health, weapon: p.unarmed ? 'none' : p.weapon, ammo: `${p.ammo}+${p.reserve}`, vehicle: p.vehicle,
      // Above the floor under him, in metres.
      above: world && p.vehicle === null ? +(p.position[1] - world.groundHeight(p.position[0], p.position[2], p.position[1] + 0.6)).toFixed(2) : null })),
    own: own && own.position.map((v) => +v.toFixed(2)), props: ctx.snapshot.props?.filter((p) => p.active).length ?? 0, backend: ctx.renderer.backend?.constructor.name, air: `${ctx.environment.weather} ${ctx.environment.hour.toFixed(2)} h, wet ${ctx.environment.wetness.toFixed(2)}`, saved: JSON.parse(localStorage.getItem('kom-save') ?? '{}'),
  };
}).catch(() => null);
const until = async (what, f, ms, every = 250) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => false)) return true; await new Promise((r) => setTimeout(r, every)); } bad(`${what}: not after ${ms / 1000} s`); return false; };

try {
  const marks = act === 'after' && from === '07-high-water' ? { marks: ['wave/over', 'dam/breaks', 'lake/over'] } : {};
  rmSync(steer, { force: true }); wish({ mission: from, act, ...marks });
  end = await takeTurn('picture');
  note('our turn');
  server = await startServer({ port: 0, host: '127.0.0.1', site: process.env.SITE, sim: new URL('./steer-sim.ts', import.meta.url).href, log: (l) => { if (/fail|error|cannot|closed|stopped/i.test(l)) note('server: ' + l); } });
  browser = await chrome(['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows']);
  // Each has an address of his own, so each has his own save and his own place in the room, as on four machines.
  // The weather everybody starts in has to be the same picture, so it is written down when the card opens.
  const names = ['localhost', 'b.localhost', 'c.localhost', 'd.localhost'], base = (i) => `http://${names[i]}:${server.port}/`, pages = [], logs = [[], [], [], []];
  const sit = async (i, query) => {
    const page = await browser.newPage({ viewport: { width: 640, height: 360 } }); pages[i] = page;
    page.on('pageerror', (e) => { const t = `${'ABCD'[i]}: ${e}`; errors.set(t, (errors.get(t) ?? 0) + 1); });
    page.on('response', (r) => { if (r.status() >= 400) { const t = `${'ABCD'[i]}: ${r.status()} ${new URL(r.url()).pathname}`; errors.set(t, (errors.get(t) ?? 0) + 1); } });
    page.on('console', (m) => { if (m.type() === 'error') { const t = `${'ABCD'[i]}: ${m.text().slice(0, 260)}`; errors.set(t, (errors.get(t) ?? 0) + 1); } });
    // What the page and the room say to each other in words. The tickets are secrets, only their first letters are shown.
    page.on('websocket', (w) => {
      const n = ++lines, say = (way) => ({ payload }) => {
        if (typeof payload !== 'string' || !payload.startsWith('{')) return;
        const m = JSON.parse(payload); if (m.t === 'roster' || (m.t === 'building' && said.get(i) === m.mission)) return;
        if (m.t === 'building') said.set(i, m.mission);
        words.push(`${secs()} s  ${'ABCD'[i]} line ${n} ${way} ${m.t} ${[m.action, m.code, m.token?.slice(0, 4), m.mission, m.reason, m.loading && 'loading'].filter(Boolean).join(' ')}`);
      };
      words.push(`${secs()} s  ${'ABCD'[i]} line ${n} opens`); w.on('framesent', say('>')); w.on('framereceived', say('<')); w.on('close', () => words.push(`${secs()} s  ${'ABCD'[i]} line ${n} is closed`));
    });
    page.on('framenavigated', (f) => { if (f === page.mainFrame()) words.push(`${secs()} s  ${'ABCD'[i]} opens the page ${new URL(f.url()).search}`); });
    await page.addInitScript(watch, i ? null : given);
    await page.goto(base(i) + query);
    return page;
  };
  const button = (page, name) => page.getByRole('button', { name, exact: true });
  const shoot = (i, name) => pages[i].screenshot({ path: join(out, `${name}-${'ABCD'[i]}.jpg`), type: 'jpeg', quality: 80, timeout: 20_000 }).catch(() => note(`no picture ${name}`));
  const each = (f) => Promise.all(pages.map((p, i) => (p && !p.isClosed() ? f(p, i) : null)));
  const fetchLog = async (i) => { const l = await pages[i].evaluate(() => JSON.parse(sessionStorage.getItem('four-log') ?? '[]')).catch(() => []); if (l.length) logs[i] = [...logs[i].filter((x) => x.t < l[0].t), ...l]; };

  // ---- The first mission, by the lobby like friends do it ----
  await sit(0, `?host=${from}&lobby=1`);
  await button(pages[0], 'Start game').waitFor({ timeout: 120_000 });
  const code = await pages[0].evaluate(() => JSON.parse(localStorage.getItem('kom-room')).code), link = `?join=${code}`, first = way === 'late' ? 3 : 4;
  for (let i = 1; i < first; i++) { await sit(i, link); await button(pages[i], 'Ready').click({ timeout: 90_000 }); }
  await pages[0].waitForFunction(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent === 'Start game'); return b && !b.disabled; }, null, { timeout: 60_000 });
  await button(pages[0], 'Start game').click();
  note(`room ${code}, ${first} press Start`);
  const inside = (mission) => async () => (await Promise.all(pages.map((p) => (p && !p.isClosed() ? state(p) : null)))).filter(Boolean).filter((s) => s.loaded === mission && s.status === 'connected' && !s.waits).length === pages.filter((p) => p && !p.isClosed()).length;
  await until('everybody in ' + from, inside(from), 240_000);
  note('in ' + from + ': ' + JSON.stringify((await state(pages[0]))?.act));
  await shoot(0, '1-act');
  if (way === 'ride') {
    // In the middle of the set piece one page goes, and comes back by the link.
    const seat = async () => { const q = await state(pages[3]), b = q?.people.find((x) => x.id === q.me); return b && { me: q.me, who: b.who, vehicle: b.vehicle, stance: b.stance, health: b.health, act: q.act, weapon: b.weapon }; };
    const had = await seat(); note('D before: ' + JSON.stringify(had));
    await fetchLog(3); await pages[3].close(); note('the page of D is closed in the middle of it');
    await pages[0].waitForTimeout(8000); await shoot(0, '1-without'); note(`the others: ${JSON.stringify(await Promise.all([0, 1, 2].map(async (i) => { const q = await state(pages[i]); return [q?.status, q?.act, q?.people.length]; })))}`);
    await sit(3, link); const t = Date.now(); note('and opened again');
    const press = setInterval(() => void button(pages[3], 'Start').click({ timeout: 500 }).catch(() => {}), 900);
    await until('D is back with a body', async () => !!(await seat())?.stance && (await state(pages[3])).status === 'connected', 120_000); clearInterval(press);
    await pages[0].waitForTimeout(6000); const has = await seat(); note(`D after ${((Date.now() - t) / 1000).toFixed(1)} s: ` + JSON.stringify(has));
    if (!has || has.me !== had.me || has.who !== had.who) bad('D is somebody else'); if (!(has?.health > 0)) bad('D has no health');
    if ((had.vehicle === null) !== (has?.vehicle === null)) bad(`D rode ${had.vehicle}, now ${has?.vehicle}`);
    await shoot(0, '1-back'); await shoot(3, '1-back');
  }
  // The lamp of mission 5 wants a hand on it. In mission 10 whoever is carried to the names stands among living guards.
  wish({ mission: from, act, lead: act !== 'names' || from !== '10-epiphany', ...(act === 'lamp' && { use: 'hood' }), ...marks });
  await until('the last scene', async () => (await Promise.all(pages.map((p) => p.evaluate(() => document.querySelector('#ui').classList.contains('over') || !!window.__game.net.completed)))).every(Boolean), 120_000);
  note('the last scene begins');
  if (way === 'skip') for (const i of [1, 2]) { await pages[i].waitForTimeout(1500); await pages[i].keyboard.down('Space'); void pages[i].waitForTimeout(2500).then(() => pages[i].keyboard.up('Space')); }
  await pages[0].waitForTimeout(3500); await shoot(0, '2-scene'); if (way === 'skip') await shoot(1, '2-skipped');

  // ---- The end screen ----
  const onward = (page) => page.locator('#ui > .screen .menu .pick').filter({ hasNotText: 'Leave' }).first();
  await onward(pages[0]).waitFor({ timeout: 120_000 }).then(() => note('the host can choose'), () => bad('no end screen for the host'));
  await until('the end screen for all', async () => (await Promise.all(pages.map((p) => p.locator('#ui > .screen .menu').count()))).every(Boolean), 30_000);
  await each((_, i) => shoot(i, '3-end'));
  const before = await state(pages[1]);
  await pages[0].waitForTimeout(1500);
  if (way === 'host') {
    await fetchLog(0); await pages[0].close(); note('the page of whoever leads is closed on the end screen');
    await pages[1].waitForTimeout(6000); await shoot(1, '3-host-gone');
    note('the others read: ' + await pages[1].locator('#ui').innerText().then((t) => t.replace(/\s+/g, ' ')) + ' | leads ' + (await Promise.all(pages.slice(1).map((p) => p.evaluate(() => window.__game.net.leads)))).join(' '));
    await sit(0, link); note('and opened again by the link');
    // Whoever has the key now goes on, as people would.
    const t = Date.now(); let who = -1;
    while (who < 0 && Date.now() - t < 60_000) { for (let i = 0; i < 4 && who < 0; i++) if (await onward(pages[i]).isVisible().catch(() => false)) who = i; await new Promise((r) => setTimeout(r, 200)); }
    if (who < 0) bad('nobody has the key'); else { note(`${'ABCD'[who]} has the key`); await onward(pages[who]).click(); }
  } else {
    if (way === 'slow' || way === 'slowhost') {
      // Its next page stands still for so long before its first line runs, as on a machine that is busy with something else.
      const p = pages[way === 'slow' ? 3 : 0];
      await p.route('**/hold-still', async (route) => { const t = Date.now(); note(`${way === 'slow' ? 'D' : 'A'} stands still`); await new Promise((r) => setTimeout(r, 140_000)); note(`and goes on after ${((Date.now() - t) / 1000).toFixed(0)} s`); await route.fulfill({ status: 200, body: '' }).catch(() => {}); });
      await p.evaluate(() => sessionStorage.setItem('four-hold', '1'));
    }
    await onward(pages[0]).click();
  }
  const pressed = Date.now(); note('pressed');
  if (way === 'away') { await pages[3].waitForTimeout(2500); await fetchLog(3); await pages[3].close(); note('the page of D is closed'); await pages[0].waitForTimeout(3000); await sit(3, link); note('and opened again'); }
  if (way === 'late') { await pages[0].waitForTimeout(2500); await sit(3, link); note('a fourth opens the link'); }
  await pages[0].waitForTimeout(1200); await each((_, i) => shoot(i, '4-card'));

  // ---- The next mission ----
  // Somebody who opened a link by himself may be asked for a click. The others must not be.
  const own = way === 'away' || way === 'late' ? 3 : way === 'host' ? 0 : -1, asked = new Set();
  const start = setInterval(() => pages.forEach((p, i) => void button(p, 'Start').isVisible().then((v) => { if (!v) return; if (!asked.has(i)) { asked.add(i); note(`${'ABCD'[i]} is asked for Start`); if (i !== own) bad(`${'ABCD'[i]} is asked for Start again`); } void button(p, 'Start').click({ timeout: 2000 }).catch(() => {}); }, () => {})), 700);
  await until('everybody in ' + next, inside(next), way.startsWith('slow') ? 420_000 : 240_000);
  clearInterval(start);
  note(`all in ${next}, ${((Date.now() - pressed) / 1000).toFixed(1)} s after the key`);
  await each((_, i) => shoot(i, '5-in'));
  await pages[0].waitForTimeout(9000);
  // Scenes at the beginning of a mission may hold him; everybody skips them.
  for (let k = 0; k < 4 && (await state(pages[0]))?.film; k++) { await each((p) => p.keyboard.down('Space')); await pages[0].waitForTimeout(1800); await each((p) => p.keyboard.up('Space')); await pages[0].waitForTimeout(700); }
  await pages[0].waitForTimeout(2500); await each((_, i) => shoot(i, '6-play'));
  // One step each, so that we know their keys arrive.
  const stood = await Promise.all(pages.map(state));
  // A Chrome gives the mouse to one page only, and without it the keys do nothing. So the hands are held directly.
  const hands = (moveY) => each((p) => p.evaluate((y) => { window.__game.input.scripted = y === null ? null : { moveX: 0, moveY: y, yaw: 0, pitch: 0 }; }, moveY));
  await hands(1); await pages[0].waitForTimeout(1600); await hands(0);
  // On a busy machine the last steps arrive late. Compared is where he stands, not where he goes.
  for (let k = 0, last = ''; k < 20; k++) { await pages[0].waitForTimeout(500); const now = JSON.stringify((await Promise.all(pages.map(state))).map((q) => q?.own)); if (now === last) break; last = now; }
  await pages[0].waitForTimeout(700);
  const all = await Promise.all(pages.map(state));
  await each((_, i) => fetchLog(i)); await Promise.all(pages.map((_, i) => fetchLog(i)));
  writeFileSync(join(out, 'states.json'), JSON.stringify({ before, stood, all, logs }, null, 1));
  all.forEach((s, i) => {
    const me = 'ABCD'[i], was = stood[i];
    if (!s) return bad(`${me} has no game`);
    const p = s.people.find((x) => x.id === s.me), q = was?.people.find((x) => x.id === was.me);
    note(`${me}: player ${s.me} ${p?.who}, ${s.act}, goal ${JSON.stringify(s.goal)} ${s.target}, ${p?.stance} ${p?.health} at ${p?.at} (${p?.above} above the floor), ${p?.weapon} ${p?.ammo}, sees ${s.people.length}, ping ${s.ping}, ${s.air}, leads ${s.leads}`);
    if (s.mission !== next || s.loaded !== next) bad(`${me} is in ${s.mission}`);
    if (s.people.length !== 4) bad(`${me} sees ${s.people.length} people`);
    if (!p) return bad(`${me} has no body`);
    if (!(p.health > 0)) bad(`${me} is ${p.stance}`);
    if (p.vehicle === null && p.stance !== 'air' && !(Math.abs(p.above) < 0.25)) bad(`${me} stands ${p.above} m above the floor`);
    if (q && p.vehicle === null && Math.hypot(p.at[0] - q.at[0], p.at[2] - q.at[2]) < 0.3) bad(`${me} did not walk: ${q.at} to ${p.at}`);
    if (Math.hypot(...p.at.map((v, k) => v - s.own[k])) > 0.6) bad(`${me} sees himself elsewhere than the room: ${s.own} and ${p.at}`);
    if (JSON.stringify(s.campaign) !== JSON.stringify(all[0]?.campaign)) bad(`${me} knows other decisions`);
    if (s.act !== all[0]?.act) bad(`${me} is in act ${s.act}, the host in ${all[0]?.act}`);
  });
  if (new Set(all.map((s) => s?.me)).size !== 4 || new Set(all[0].people.map((p) => p.who)).size !== 4) bad('two are the same person');
  note('decisions: ' + JSON.stringify(all[0].campaign));
  const holds = (a, b, name) => { for (const [k, v] of Object.entries(a)) if (typeof v === 'object') holds(v, b?.[k] ?? {}, `${name}${k}.`); else if (b?.[k] !== v) bad(`${name}${k} was ${v}, now ${b?.[k]}`); };
  holds(given, all[0].campaign, '');
  all.forEach((s, i) => { if (s && !(i === 3 && way === 'late') && !s.saved.done?.includes(from)) bad(`${'ABCD'[i]} did not keep that ${from} is done`); });

  // ---- What each of them read and heard ----
  logs.forEach((log, i) => {
    const me = 'ABCD'[i], sees = log.filter((x) => x.k === 'sees' && x.t > pressed - 25_000);
    console.log(`--- ${me}`);
    for (const x of log.filter((y) => y.t > pressed - 25_000 && y.k !== 'db')) console.log(`  ${((x.t - pressed) / 1000).toFixed(1).padStart(6)} ${x.k === 'sees' ? Object.entries(x.v).filter(([, v]) => v).map(([k, v]) => `${k}: ${String(v).slice(0, 90)}`).join(' | ') : x.k + ' ' + x.v}`);
    // Loud, and a tenth of a second later nothing: that is a cut and no fade.
    const db = log.filter((x) => x.k === 'db'), cuts = db.filter((x, n) => n && x.t > pressed - 30_000 && db[n - 1].v > -38 && x.v < db[n - 1].v - 34 && x.t - db[n - 1].t < 250);
    const gone = log.filter((x) => x.k === 'gone').map((x) => x.t), atEnd = gone.map((t) => db.filter((x) => x.t <= t).at(-1)).filter(Boolean).map((x) => x.v);
    console.log(`  loudness each second: ${Array.from({ length: 70 }, (_, k) => { const at = pressed - 25_000 + k * 1000, v = db.filter((x) => x.t >= at && x.t < at + 1000).map((x) => x.v); return (k === 25 ? '| ' : '') + (v.length ? Math.max(...v) : '.'); }).join(' ')}`);
    if (cuts.length) bad(`${me}: sound cut off at ${cuts.map((x) => ((x.t - pressed) / 1000).toFixed(1)).join(', ')} s`);
    if (atEnd.some((v) => v > -45)) bad(`${me}: the page goes while there is sound (${atEnd.join(', ')} dB)`);
    void sees;
  });
  if (errors.size) note('errors in the pages:\n  ' + [...errors].slice(0, 14).map(([t, n]) => `${n}x ${t}`).join('\n  '));
} catch (error) {
  bad('stopped: ' + String(error.stack ?? error).slice(0, 700));
  for (const [i, p] of (browser?.context.pages() ?? []).entries()) {
    const seen = await p.evaluate(() => JSON.parse(sessionStorage.getItem('four-log') ?? '[]')).catch(() => []), last = seen.at(-1)?.t ?? 0;
    console.log(`--- page ${i}: ${(await p.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 160)}`);
    for (const x of seen.filter((y) => y.k !== 'db').slice(-30)) console.log(`  ${((x.t - last) / 1000).toFixed(1).padStart(6)} ${x.k} ${JSON.stringify(x.v ?? '').slice(0, 180)}`);
  }
  for (const [i, p] of (browser?.context.pages() ?? []).entries()) await p.screenshot({ path: join(out, `failed-${i}.jpg`), type: 'jpeg', timeout: 8000 }).catch(() => {});
  if (errors.size) note('errors: ' + [...errors.keys()].slice(0, 8).join('\n  '));
} finally { await browser?.close().catch(() => {}); await end?.(); await server?.close?.().catch(() => {}); }
if (wrong.length || process.env.WORDS) console.log('--- in words\n  ' + words.join('\n  '));
console.log(wrong.length ? `${wrong.length} WRONG\n  ${wrong.join('\n  ')}` : 'good');
process.exit(wrong.length ? 1 : 0);
