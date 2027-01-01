// What stands on the screen in play, in a real page without a picture: one text at a time in the corner, names apart, and who is helped sees it.
//   KOM_QUICK=1 sh tools/heavy.sh node tests/client/screen-browser.mjs        Half a minute, no graphics chip. SHOTS=folder keeps pictures.
import assert from './assert-all.mjs';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const USE = 1 << 7;
const vite = await createServer({ cacheDir: 'node_modules/.vite-screen', logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false } });
let browser;
try {
  await vite.listen();
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--disable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${vite.httpServer.address().port}/`);
  await page.locator('#ui button').first().waitFor({ timeout: 60_000 });
  await page.evaluate(async () => {
    const { create } = await import('/src/client/ui/index.ts'), T = await import('/node_modules/three/build/three.webgpu.js');
    const ui = document.querySelector('#ui'), camera = new T.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 900), hud = create();
    camera.position.set(0.5, 2, 4); camera.lookAt(0, 1.4, -10); camera.updateMatrixWorld();
    const player = (id, character, position) => ({ id, character, position, velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'pistol', ammo: 15, reserve: 0, vehicle: null, aiming: false, reloading: false });
    const me = player(0, 'raghav', [0, 0, 0]), army = { count: 0, id: [], x: [], y: [], z: [], anim: [] };
    const snapshot = { tick: 1, players: [me, player(1, 'aadin', [0, 0, -9]), player(2, 'mohit', [0.1, 0, -10]), player(3, 'dhruv', [-0.1, 0, -11])], soldiers: army, vehicles: [], props: [{ id: 'lamp', position: [0, 1, -1.5], active: true }], people: [], pickups: [], objective: { id: 'a', goal: 'Load the truck', target: [0, 0, -60] } };
    const film = { names: true, holds: false };
    const ctx = window.__ctx = { ui, camera, film, snapshot, previous: null, alpha: 1, local: { state: me }, transport: { playerId: 0 }, level: { mission: { id: 'x', areas: {}, props: [{ id: 'lamp', says: 'Hold: light the lamp', via: 'use', work: 1 }] } } };
    window.__hud = hud; ui.replaceChildren(); hud.init(ctx);
    // Every drawn frame is looked at, not only the moment a test asks for: two texts in one corner may be there for a second only.
    const seen = window.__seen = { both: 0, frames: 0 }, has = (q) => +getComputedStyle(document.querySelector(q) ?? document.body).opacity;
    const name = document.createElement('div'); name.className = 'name'; ui.append(name);
    (function frame() { hud.update(1 / 60, ctx); seen.frames++; if (film.names && has('.goal') > 0.02) seen.both++; requestAnimationFrame(frame); })();
  });
  const has = (q, c) => page.evaluate(([q, c]) => document.querySelector(q).classList.contains(c), [q, c]), text = (q) => page.locator(q).innerText();
  const shot = (name) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${name}.png` });

  await page.waitForTimeout(1500);
  assert.ok(!(await has('.goal', 'on')), 'the name of the mission stands there');
  await page.evaluate(() => { window.__ctx.film.names = false; });
  await page.waitForTimeout(400); assert.ok(!(await has('.goal', 'on')), 'and fades first');
  await page.waitForTimeout(1300); assert.ok(await has('.goal', 'on'), 'then the goal is said'); assert.equal(await text('.goal'), 'Load the truck');
  assert.ok((await page.evaluate(() => window.__seen.frames)) > 30 && !(await page.evaluate(() => window.__seen.both)), 'never both at once');

  // An act without a goal of its own: the mark, and no words that say nothing. Whoever asks gets an answer.
  await page.evaluate(() => { window.__ctx.snapshot.objective = { id: 'b', goal: 'Reach the marker', target: [0, 0, -60] }; });
  await page.waitForTimeout(300); assert.ok(!(await has('.goal', 'on')) && await page.evaluate(() => document.querySelector('.mark').style.display === ''), 'the mark alone');
  // A tap is enough: words and mark stay long enough to read them and to turn round, and then they go.
  const shown = () => page.evaluate(() => document.querySelector('.mark').style.display === '');
  await page.waitForTimeout(7200); assert.ok(!(await shown()), 'nobody asked');
  await page.keyboard.press('Tab'); await page.waitForTimeout(2800); assert.ok(await shown() && await has('.goal', 'on'), 'a tap on Tab is over before anybody has read it');
  await page.waitForTimeout(1600); assert.ok(!(await shown()) && !(await has('.goal', 'on')), 'and it goes again');
  // Behind him it is an arrow at the edge that points out of the picture, and not the mark that stands on the place.
  const aside = () => page.evaluate(() => { const m = document.querySelector('.mark'), a = getComputedStyle(m, '::before'); return [m.classList.contains('aside'), a.clipPath !== 'none', m.style.getPropertyValue('--out')]; });
  await page.keyboard.down('Tab'); await page.waitForTimeout(200); assert.deepEqual((await aside()).slice(0, 2), [false, false]);
  for (const [to, out] of [[[-30, 0, 20], '180deg'], [[30, 0, 20], '0deg']]) {
    // A new place: until the way there is known nothing is shown, or the mark would stand behind a wall and jump. The metres say that it is known.
    await page.evaluate((to) => { const { snapshot } = window.__ctx; delete snapshot.players[0].far; snapshot.objective.target = to; }, to); await page.waitForTimeout(100); assert.ok(!(await shown()), 'a mark before the way is known');
    await page.evaluate(() => { window.__ctx.snapshot.players[0].far = 36; }); await page.waitForTimeout(100); assert.ok(await shown()); assert.deepEqual(await aside(), [true, true, out]);
  }
  await shot('aside'); await page.evaluate(() => { window.__ctx.snapshot.objective.target = [0, 0, -60]; });
  await page.waitForTimeout(4000); assert.ok(await shown(), 'held it stays'); await page.keyboard.up('Tab'); await page.waitForTimeout(400); assert.ok(!(await shown()), 'and goes with the key');
  // The place lies behind a wall: the mark stands at the next door on the way, with the metres he has to walk and not those through the wall. In a car it is the place again.
  const marked = () => page.evaluate(() => {
    const { snapshot, camera } = window.__ctx, at = (t) => { const v = camera.position.clone().set(t[0], t[1] + 1.6, t[2]).project(camera); return ((v.x + 1) / 2) * innerWidth; };
    const r = document.querySelector('.mark').getBoundingClientRect(), x = (r.left + r.right) / 2, me = snapshot.players[0];
    return { metres: document.querySelector('.mark b').textContent, door: Math.round(x - at([-6, 0, -20])), place: Math.round(x - at(snapshot.objective.target)), me: me.way };
  });
  await page.evaluate(() => Object.assign(window.__ctx.snapshot.players[0], { way: [-6, 0, -20], far: 87 })); await page.keyboard.down('Tab'); await page.waitForTimeout(300);
  let mark = await marked(); assert.equal(mark.metres, '87 m'); assert.ok(Math.abs(mark.door) < 12 && Math.abs(mark.place) > 60, `the mark is not at the door: ${JSON.stringify(mark)}`);
  await page.evaluate(() => { const me = window.__ctx.snapshot.players[0]; delete me.way; delete me.far; }); await page.waitForTimeout(300);
  mark = await marked(); assert.equal(mark.metres, '60 m'); assert.ok(Math.abs(mark.place) < 12, `the mark is not at the place: ${JSON.stringify(mark)}`);
  // Two steps before the place he has not got there yet: whoever asks is shown it still.
  await page.evaluate(() => { const { snapshot } = window.__ctx, o = snapshot.objective, me = snapshot.players[0]; window.__far = o.target; const l = Math.hypot(o.target[0] - me.position[0], o.target[2] - me.position[2]); o.target = o.target.map((v, k) => (k === 1 ? v : me.position[k] + ((v - me.position[k]) * 2.5) / l)); me.far = 2.5; });
  await page.waitForTimeout(300); assert.ok(await shown(), 'he asks two steps before the place and is shown nothing');
  // He stands on it: nothing to show. A mark there hung over whoever was behind it, with 0 m (1 January, review-way-1).
  await page.evaluate(() => { window.__ctx.snapshot.players[0].far = 0.3; }); await page.waitForTimeout(300); assert.ok(!(await shown()), 'a mark at 0 m');
  await page.evaluate(() => { window.__ctx.snapshot.players[0].far = 2.5; });
  await page.evaluate(() => { window.__ctx.snapshot.objective.target = window.__far; delete window.__ctx.snapshot.players[0].far; }); await page.keyboard.up('Tab'); await page.waitForTimeout(3700);

  // Under a menu Tab is the menu's, and so is View on the pad. Nobody has asked for the way when it closes.
  await page.evaluate(async () => { const { pauseScreen } = await import('/src/client/ui/menu.ts'); window.__pause = pauseScreen(document.querySelector('#ui'), { resume: () => window.__pause.show(false), code: () => null, leave() {}, again() {} }); window.__pause.show(true); });
  const on = () => page.evaluate(() => document.activeElement?.textContent), walk = [await on()];
  for (let i = 0; i < 5; i++) { await page.keyboard.press('Tab'); walk.push(await on()); } await page.keyboard.press('Shift+Tab'); walk.push(await on());
  assert.deepEqual(walk, ['Resume', 'Last checkpoint', 'Settings', 'Controls', 'Leave', 'Resume', 'Leave']);
  await page.keyboard.press('Escape'); await page.waitForTimeout(200); assert.ok(!(await shown()) && !(await has('.goal', 'on')), 'Tab in the pause has asked for the way');

  // In the first act of all nothing is said until somebody asks, and then he hears where to and not "Look around".
  await page.evaluate(() => { const c = window.__ctx; window.__before = [c.level.mission.id, c.snapshot.objective]; c.level.mission.id = '01-quiet-hours'; c.snapshot.objective = { id: 'home', goal: 'Look around', target: null }; });
  await page.waitForTimeout(300); assert.ok(!(await has('.goal', 'on')));
  await page.keyboard.down('Tab'); await page.waitForTimeout(200); assert.ok(await has('.goal', 'on')); assert.equal(await text('.goal'), 'Leave the apartment'); await page.keyboard.up('Tab'); await page.waitForTimeout(4000);
  await page.evaluate(() => { const c = window.__ctx; [c.level.mission.id, c.snapshot.objective] = window.__before; });

  // Three friends in one line of sight: every name can be read.
  const boxes = await page.evaluate(() => [...document.querySelectorAll('.friend')].map((n) => { const r = n.getBoundingClientRect(); return [n.textContent, r.left, r.right, r.top, r.bottom]; }));
  assert.equal(boxes.length, 3);
  for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) assert.ok(a[2] <= b[1] || b[2] <= a[1] || a[4] <= b[3] + 1 || b[4] <= a[3] + 1, `${a[0]} lies on ${b[0]}: ${JSON.stringify(boxes)}`);
  await shot('names');

  // While somebody speaks, whatever is marked behind his words stands above them: the way, and the three friends.
  await page.evaluate(() => {
    const { snapshot, camera } = window.__ctx, hud = window.__hud;
    hud.events([{ type: 'line', id: 'Ofelia Trevino. An oven that speaks. And one more, so that it is a long one.' }], window.__ctx);
    const r = document.querySelector('.line').getBoundingClientRect();
    /** Twelve metres off, and on the screen just there. */
    const behind = (x, y, up) => { const v = camera.position.clone().set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2, 0.5).unproject(camera).sub(camera.position).setLength(12).add(camera.position); return [v.x, v.y - up, v.z]; };
    const middle = (r.top + r.bottom) / 2;
    window.__was = snapshot.players.map((p) => [...p.position]);
    snapshot.objective = { id: 'c', goal: 'Load the truck', target: behind(r.left + 80, middle - 10, 1.6) };
    snapshot.players[0].far = 12;
    for (const p of snapshot.players.slice(1)) p.position = behind(r.right - 200, middle, 2.05);
  });
  await page.waitForTimeout(400); await shot('spoken');
  const at = await page.evaluate(() => { const box = (n) => { const r = n.getBoundingClientRect(); return [n.className, r.left, r.right, r.top, r.bottom]; }; return { line: box(document.querySelector('.line.on')), rest: [...document.querySelectorAll('.friend, .mark b')].map(box), mark: document.querySelector('.mark').style.top }; });
  assert.equal(at.rest.length, 4);
  for (const b of at.rest) assert.ok(b[2] <= at.line[1] || at.line[2] <= b[1] || b[4] <= at.line[3] + 1 || at.line[4] <= b[3] + 1, `${b[0]} lies on what is said: ${JSON.stringify(at)}`);
  for (const b of at.rest) assert.ok(at.line[3] - b[4] < 60 && b[2] > at.line[1] && b[1] < at.line[2], `${b[0]} is not near it, so nothing was tried: ${JSON.stringify(at)}`);
  await page.evaluate(() => { const { snapshot } = window.__ctx; snapshot.players.forEach((p, i) => { p.position = window.__was[i]; }); });

  // At a thing: the key and what it does, without "Hold", and a ring that says so.
  const set = (more) => page.evaluate((more) => Object.assign(window.__ctx.snapshot.players[0], more), more);
  await set({ use: 'work', on: ['prop', 0], holds: true, done: 0.4 }); await page.waitForTimeout(300);
  assert.equal((await text('.use:not(.rocks) span')).trim(), 'Light lamp'); assert.ok(await has('.use', 'on') && await has('.use', 'holds') && await has('.use', 'there'));
  await shot('held');
  // The thing is gone: the key is gone in the very next picture, and does not fade over an empty place.
  const left = await page.evaluate(() => new Promise((done) => {
    const me = window.__ctx.snapshot.players[0], node = document.querySelector('.use'), seen = [];
    Object.assign(me, { use: null, on: undefined, holds: undefined, done: undefined });
    const look = () => { if (!node.classList.contains('on')) seen.push(Number(getComputedStyle(node).opacity)); if (seen.length === 3) done(seen); else requestAnimationFrame(look); };
    requestAnimationFrame(look);
  }));
  assert.deepEqual(left, [0, 0, 0]);
  await set({ use: 'work', on: ['prop', 0], holds: true, done: 0.4 }); await page.waitForTimeout(300);

  // Tapped, and nothing has come of it: it says that it wants to be held, and only to him. Whoever holds it and lets go knows.
  const use = (down) => page.evaluate((down) => { window.__ctx.local.state.motion = { buttons: down }; }, down ? USE : 0);
  await set({ done: undefined }); await use(true); await page.waitForTimeout(120); assert.equal((await text('.use:not(.rocks) span')).trim(), 'Light lamp');
  await use(false); await page.waitForTimeout(400); assert.equal((await text('.use:not(.rocks) span')).trim(), 'Hold'); await shot('hold');
  await page.waitForTimeout(1900); assert.equal((await text('.use:not(.rocks) span')).trim(), 'Light lamp');
  await use(true); await page.waitForTimeout(900); await use(false); await page.waitForTimeout(400); assert.equal((await text('.use:not(.rocks) span')).trim(), 'Light lamp', 'he knows it already');

  // One tap takes it, and the same key is still down when the next thing stands there: "Hold" is not said about a word nobody has read yet.
  await set({ use: 'take', on: ['pickup', 0], holds: undefined, done: undefined }); await page.waitForTimeout(200); await use(true); await page.waitForTimeout(60);
  await set({ use: 'work', on: ['prop', 0], holds: true }); await page.waitForTimeout(60); await use(false);
  for (let i = 0; i < 8; i++) { await page.waitForTimeout(150); assert.equal((await text('.use:not(.rocks) span')).trim(), 'Light lamp', 'Hold, before he has pressed for it'); }
  // And where a sign may stand: never on what is said, on the goal or on the count, and wholly in the picture.
  const where = await page.evaluate(async () => {
    const { snapshot, camera } = window.__ctx, prop = snapshot.props[0], was = [...prop.position], me = snapshot.players[0], out = [], goal = snapshot.objective;
    const wait = (n) => new Promise((done) => { const f = () => (n-- ? requestAnimationFrame(f) : done()); f(); });
    window.__hud.events([{ type: 'line', id: 'Ofelia Trevino. An oven that speaks. And one more, so that it is a long one.' }], window.__ctx);
    snapshot.objective = { id: 'sign', goal: 'Load the truck', target: null }; me.ammo--; await wait(30);
    for (const q of ['.line', '.goal', '.ammo', '.hud > .health']) for (const along of [0.05, 0.5, 0.95]) {
      if (q.includes('health')) me.health = 60; await wait(4);
      const r = document.querySelector(q).getBoundingClientRect(), x = r.left + r.width * along, y = (r.top + r.bottom) / 2;
      const v = camera.position.clone().set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2, 0.5).unproject(camera).sub(camera.position).setLength(3).add(camera.position);
      prop.position = [v.x, v.y, v.z]; await wait(12);
      const s = document.querySelector('.use'), b = [...s.children].map((n) => n.getBoundingClientRect()), u = { left: Math.min(...b.map((n) => n.left)), right: Math.max(...b.map((n) => n.right)), top: Math.min(...b.map((n) => n.top)), bottom: Math.max(...b.map((n) => n.bottom)) };
      const on = ['.line', '.goal', '.ammo', '.hud > .health'].filter((k) => { const n = document.querySelector(k), t = n.getBoundingClientRect(); return (n.classList.contains('on') || k === '.ammo') && u.right > t.left && u.left < t.right && u.bottom > t.top && u.top < t.bottom; });
      out.push({ q, along, there: s.classList.contains('there'), on, inside: u.right <= innerWidth && u.left >= 0 });
    }
    prop.position = was; me.health = 100; snapshot.objective = goal; return out;
  });
  assert.ok(where.filter((w) => w.there).length >= 8, JSON.stringify(where)); assert.deepEqual(where.filter((w) => w.on.length || !w.inside), []);
  await page.waitForTimeout(5200);

  // A thing that is not in the picture: the key stands at the rim on its side, whole, with an arrow that points out to it.
  const outside = await page.evaluate(async () => {
    const { snapshot } = window.__ctx, prop = snapshot.props[0], was = [...prop.position], out = [], wait = (n) => new Promise((done) => { const f = () => (n-- ? requestAnimationFrame(f) : done()); f(); });
    for (const [side, at] of Object.entries({ left: [-9, 1, -1.5], right: [9, 1, -1.5], under: [0.5, -3, 0], back: [6, 1, 9] })) {
      prop.position = at; await wait(30);
      const n = document.querySelector('.use'), b = [...n.children].map((c) => c.getBoundingClientRect()), a = getComputedStyle(n, '::before');
      out.push({ side, there: n.classList.contains('there') && n.classList.contains('on'), arrow: a.content !== 'none', way: parseFloat(n.style.getPropertyValue('--out')), x: b[0].left + b[0].width / 2, y: b[0].top + b[0].height / 2, whole: Math.min(...b.map((r) => r.left)) >= 0 && Math.max(...b.map((r) => r.right)) <= innerWidth && Math.max(...b.map((r) => r.bottom)) <= innerHeight });
    }
    prop.position = was; await wait(4); out.push(document.querySelector('.use').classList.contains('aside')); return out;
  });
  assert.equal(outside.pop(), false, 'an arrow at a thing one sees');
  for (const o of outside) assert.ok(o.there && o.arrow && o.whole, JSON.stringify(o));
  const [l, r, u, b] = outside; assert.ok(l.x < 100 && Math.abs(Math.abs(l.way) - 180) < 30, JSON.stringify(l)); assert.ok(r.x > 1180 && Math.abs(r.way) < 30, JSON.stringify(r)); assert.ok(u.y > 560 && Math.abs(u.way - 90) < 30, JSON.stringify(u)); assert.ok(b.x > 1180, JSON.stringify(b));
  await page.evaluate(() => { window.__ctx.snapshot.props[0].position = [-9, 1, -1.5]; }); await page.waitForTimeout(200); await shot('outside'); await page.evaluate(() => { window.__ctx.snapshot.props[0].position = [0, 1, -1.5]; });
  // He stands on the deck already: there is nothing to get into, only a wheel to take.
  await page.evaluate(() => { window.__ctx.snapshot.vehicles = [{ id: 7, kind: 'glassBoat', occupants: [], position: [0, 0, -2], rotation: [0, 0, 0, 1], velocity: [0, 0, 0], health: 100 }]; });
  await set({ use: 'drive', on: ['car', 7], holds: undefined, done: undefined }); await page.waitForTimeout(200); assert.equal((await text('.use:not(.rocks) span')).trim(), 'Get in');
  await set({ deck: 7 }); await page.waitForTimeout(200); assert.equal((await text('.use:not(.rocks) span')).trim(), 'Steer'); await set({ deck: undefined, use: null, on: undefined }); await page.evaluate(() => { window.__ctx.snapshot.vehicles = []; });

  // Who speaks: an order of the enemy has his name before it, unless one sees him say it. A friend is heard as ever.
  const says = (speaker, id, mouth) => page.evaluate(async ([speaker, id, mouth]) => { window.__hud.events([{ type: 'line', speaker, id }], window.__ctx); if (mouth) { const { publish } = await import('/src/client/stage/lines.ts'); publish({ mission: 'x', id, speaker, position: mouth, tick: 1, duration: 2, source: 'soldier', entity: 1 }); } return document.querySelector('.line').textContent; }, [speaker, id, mouth]);
  assert.equal(await says('marshal', 'Into the house!'), 'Marshal: Into the house!'); await page.waitForTimeout(250); await shot('marshal');
  assert.equal(await says('manAtArms', 'Halt!', [0, 1.5, -60]), 'Man at arms: Halt!', 'too far to see him say it');
  assert.equal(await says('marshal', 'Into the house!', [0, 1.5, -5]), 'Into the house!', 'he stands there');
  assert.equal(await says('student', 'This way.'), 'This way.');
  // And the same is not said three times at once: while a friend says where to, goal and mark wait for somebody who asks or gets nowhere.
  const both = async (first) => {
    await page.evaluate(([first]) => { const c = window.__ctx, go = () => { c.snapshot.objective = { id: 'tower' + first, goal: 'Climb the watchtower', target: [0, 0, -40] }; }, say = () => window.__hud.events([{ type: 'line', speaker: 'student', id: 'Watchtower! Up the lit ladder!' }], c); if (first === 'goal') { go(); setTimeout(say, 300); } else { say(); setTimeout(go, 300); } }, [first]);
    await page.waitForTimeout(900); return [await has('.line', 'on'), await has('.goal', 'on'), await shown()];
  };
  for (const first of ['goal', 'line']) { assert.deepEqual(await both(first), [true, false, false], `${first} first`); if (first === 'line') await shot('tower'); await page.evaluate(() => { window.__ctx.snapshot.objective = { id: 'between', goal: 'Look around', target: null }; }); await page.waitForTimeout(100); }
  await both('line'); await page.keyboard.press('Tab'); await page.waitForTimeout(200); assert.ok(await shown() && await has('.goal', 'on'), 'whoever asks gets both');
  await page.evaluate(() => { window.__ctx.snapshot.objective = { id: 'c', goal: 'Load the truck', target: [0, 0, -60] }; }); await page.waitForTimeout(4200);

  // What a box gave him, and for which gun if it is another than the one in his hand.
  const gave = (weapon) => page.evaluate((weapon) => window.__hud.events([{ type: 'supply', player: 0, reward: 'ammo', amount: 12, weapon }], window.__ctx), weapon);
  await gave('pistol'); await page.waitForTimeout(100); assert.ok(await has('.ammo em', 'on')); assert.equal(await text('.ammo em'), '+12'); await shot('gain');
  await gave('huntingRifle'); await page.waitForTimeout(100); assert.equal(await text('.ammo em'), '+12 rifle');
  await page.waitForTimeout(1900); assert.ok(!(await has('.ammo em', 'on')));

  // At the wheel no cross and no count, beside the driver both, and the same on a horse.
  await set({ use: null, on: undefined, holds: undefined, done: undefined });
  for (const [kind, seat, shoots] of [['sedan', 0, false], ['sedan', 1, true], ['horse', 0, true]]) {
    await page.evaluate(([kind, seat]) => { const { snapshot } = window.__ctx, me = snapshot.players[0]; me.vehicle = 7; me.ammo--; snapshot.vehicles = [{ id: 7, kind, occupants: seat ? [1, 0] : [0], position: [0, 0, 0], rotation: [0, 0, 0, 1], velocity: [0, 0, 0], health: 100 }]; }, [kind, seat]);
    await page.waitForTimeout(600);
    assert.deepEqual(await page.evaluate(() => ['.cross', '.ammo'].map((q) => document.querySelector(q).style.opacity === '1')), [shoots, shoots], `${kind}, seat ${seat}`);
  }
  await page.evaluate(() => { const { snapshot } = window.__ctx; snapshot.players[0].vehicle = null; snapshot.vehicles = []; });

  // On the ground, and a friend at work on him: no key, and how far it is. Let go of: gone.
  await set({ use: null, on: undefined, holds: undefined, stance: 'downed', health: 0, done: 0.5 }); await page.waitForTimeout(300);
  assert.ok(!(await shown()), 'whoever lies on the ground is sent somewhere'); await page.keyboard.press('Tab'); await page.waitForTimeout(200); assert.ok(!(await shown()) && await has('.goal', 'on'), 'he asks on his knees and is sent somewhere');
  assert.equal((await text('.use:not(.rocks) span')).trim(), 'Getting up'); assert.ok(await has('.use', 'on') && await has('.use', 'raised'));
  await shot('raised');
  // The bar is his time and nothing else, before, while and after somebody helps.
  const bar = () => page.evaluate(() => document.querySelector('.hud > .health i').style.width);
  for (const done of [undefined, 0.05, 0.9]) { await set({ bleeds: 0.8, done }); await page.waitForTimeout(120); assert.equal(await bar(), '80%', `helped ${done}`); }
  await set({ bleeds: undefined, done: undefined }); await page.waitForTimeout(300); assert.ok(!(await has('.use', 'on')), 'nobody helps him any more');
  // Alone: the ring is the time he has left, and the bar with it, until he holds the key. Then it fills.
  const ring = () => page.evaluate(() => { const n = document.querySelector('.use'), f = n.querySelector('.fill'); return [n.classList.contains('runs'), Math.round(100 - (100 * Number(f.getAttribute('stroke-dashoffset'))) / Number(f.getAttribute('stroke-dasharray'))), document.querySelector('.hud > .health i').style.width]; });
  await set({ use: 'help', holds: true, bleeds: 0.7 }); await page.waitForTimeout(300); assert.deepEqual(await ring(), [true, 70, '70%']); assert.equal((await text('.use:not(.rocks) span')).trim(), 'Hold to get up', 'the first time he is told how'); await shot('runs');
  await set({ done: 0.25 }); await page.waitForTimeout(100); assert.deepEqual(await ring(), [false, 25, '70%'], 'the bar stays the time he has, also while he gets up');
  // Once he has got up by himself he knows.
  await set({ done: 0.95 }); await page.waitForTimeout(100); await set({ use: null, holds: undefined, bleeds: undefined, done: undefined, stance: 'stand', health: 30 }); await page.waitForTimeout(200);
  await set({ use: 'help', holds: true, bleeds: 0.7, stance: 'downed', health: 0 }); await page.waitForTimeout(200); assert.equal((await text('.use:not(.rocks) span')).trim(), 'Get up');
  await set({ use: null, holds: undefined, bleeds: undefined, done: undefined });
  // Something in his hand while everybody keeps his hands down: the throw is not offered before it works.
  await set({ use: null, on: undefined, stance: 'stand', health: 100, holding: 'brick' });
  await page.evaluate(() => { window.__ctx.snapshot.weaponsLowered = true; }); await page.waitForTimeout(250); assert.ok(!(await has('.toss', 'on')), 'Throw is offered during a truce');
  await page.evaluate(() => { window.__ctx.snapshot.weaponsLowered = false; }); await page.waitForTimeout(250); assert.ok(await has('.toss', 'on'), 'Throw is offered when the truce is over');
  await set({ holding: undefined }); await page.waitForTimeout(100);
  // Whoever presses for something that does not answer hears it, once: a bag he has not got, a truck that does not run.
  await set({ stance: 'stand', health: 100, use: null, no: undefined }); assert.equal(await text('.no'), '');
  await page.evaluate((bag) => { window.__ctx.local.state.motion = { buttons: bag }; }, 1 << 12); await page.waitForTimeout(200); assert.equal(await text('.no'), 'No bag');
  await page.evaluate(() => { window.__ctx.local.state.motion = { buttons: 0 }; }); await page.waitForTimeout(1500); assert.equal(await text('.no'), '');
  await set({ no: 'dead', use: 'drive' }); await page.waitForTimeout(200); assert.equal(await text('.no'), 'Won’t start'); assert.ok(!(await has('.use', 'on')));
  // It can be read in passing: as bright as any other word, and clear of the cross even with the widest gun.
  await set({ no: 'locked', use: null, weapon: 'doubleBarrel', ammo: 2, velocity: [0, 0, -5] }); await page.waitForTimeout(600);
  const refusal = await page.evaluate(() => {
    const no = document.querySelector('.no'), r = no.getBoundingClientRect(), of = (n) => getComputedStyle(n).color;
    return { colour: of(no) === of(document.querySelector('.hud')), gap: Math.round(r.top - Math.max(...[...document.querySelectorAll('.cross i')].map((i) => i.getBoundingClientRect().bottom))), cross: getComputedStyle(document.querySelector('.cross')).opacity };
  });
  assert.equal(refusal.cross, '1'); assert.ok(refusal.colour, 'paler than the rest'); assert.ok(refusal.gap > 8, `${refusal.gap} px below the cross`);
  assert.deepEqual(errors, []);
  console.log('ok');
} finally { await browser?.close(); await vite.close(); }
