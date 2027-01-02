// What the signs on the screen say and when they are silent, each found by somebody who read the screen for the first time (docs/evidence/codex/review-way-1.md).
//   KOM_QUICK=1 sh tools/heavy.sh node tests/client/cues-browser.mjs        Half a minute, no graphics chip. SHOTS=folder keeps pictures.
import assert from './assert-all.mjs';
import { hudPage } from './hud-page.mjs';

const { page, errors, close, has, text, shot, shown } = await hudPage('cues', 800);
const set = (more) => page.evaluate((more) => Object.assign(window.__ctx.snapshot.players[0], more), more);
/** As in the game: what is not there is not there. */
const drop = (...keys) => page.evaluate((keys) => { for (const k of keys) delete window.__ctx.snapshot.players[0][k]; }, keys);
try {
  await page.evaluate(() => { window.__ctx.film.names = false; window.__ctx.snapshot.objective = { id: 'quiet', goal: 'Look around', target: [0, 0, -60] }; }); await page.waitForTimeout(8500);
  // Under a menu Tab is the menu's, and so is View on the pad. Nobody has asked for the way when it closes.
  await page.evaluate(async () => { const { pauseScreen } = await import('/src/client/ui/menu.ts'); window.__pause = pauseScreen(document.querySelector('#ui'), { resume: () => window.__pause.show(false), code: () => null, leave() {}, again() {} }); window.__pause.show(true); });
  const on = () => page.evaluate(() => document.activeElement?.textContent), walk = [await on()];
  for (let i = 0; i < 5; i++) { await page.keyboard.press('Tab'); walk.push(await on()); } await page.keyboard.press('Shift+Tab'); walk.push(await on());
  assert.deepEqual(walk, ['Resume', 'Last checkpoint', 'Settings', 'Controls', 'Leave', 'Resume', 'Leave']);
  await page.keyboard.press('Escape'); await page.waitForTimeout(200); assert.ok(!(await shown()) && !(await has('.goal', 'on')), 'Tab in the pause has asked for the way');

  // Where he stands already there is nothing to show, also when he asks: a mark there hung with 0 m over whoever was behind it.
  await page.keyboard.down('Tab'); await set({ far: 2.5 }); await page.waitForTimeout(200); assert.ok(await shown(), 'two steps before the place');
  await set({ far: 0.3 }); await page.waitForTimeout(200); assert.ok(!(await shown()), 'a mark at 0 m');
  // And on his knees nothing but getting up.
  await set({ far: 30, stance: 'downed', health: 0, use: 'help', holds: true, bleeds: 0.7 }); await page.waitForTimeout(250); assert.ok(!(await shown()), 'on his knees he is sent somewhere');
  assert.equal((await text('.use:not(.rocks) span')).trim(), 'Hold to get up', 'the first time he is told how'); await shot('kneels'); await page.keyboard.up('Tab');
  // Once he has got up by himself he knows.
  await set({ done: 0.95 }); await page.waitForTimeout(100); await set({ use: null, holds: undefined, bleeds: undefined, done: undefined, stance: 'stand', health: 30 }); await page.waitForTimeout(200);
  await set({ use: 'help', holds: true, bleeds: 0.7, stance: 'downed', health: 0 }); await page.waitForTimeout(200); assert.equal((await text('.use:not(.rocks) span')).trim(), 'Get up');
  await drop('far', 'use', 'holds', 'bleeds', 'done'); await set({ stance: 'stand', health: 100 });

  await set({ use: 'work', on: ['prop', 0], holds: true }); await page.waitForTimeout(200);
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
  await set({ deck: 7 }); await page.waitForTimeout(200); assert.equal((await text('.use:not(.rocks) span')).trim(), 'Steer');
  // And the key is at the wheel, 3.15 m before the middle and 0.55 m to the left of it, not at his feet.
  { const at = await page.evaluate(() => { const v = window.__ctx.camera.position.clone().set(-0.55, 1, -5.15).project(window.__ctx.camera), n = document.querySelector('.use kbd').getBoundingClientRect(); return [n.left + n.width / 2 - ((v.x + 1) / 2) * innerWidth, n.top + n.height / 2 - ((1 - v.y) / 2) * innerHeight]; }); assert.ok(Math.hypot(...at) < 30, `${at} px from the wheel`); }
  await page.evaluate(() => { window.__ctx.snapshot.vehicles[0].occupants = [1]; }); await page.waitForTimeout(150); assert.equal((await text('.use:not(.rocks) span')).trim(), 'Sit down'); await set({ deck: undefined, use: null, on: undefined }); await page.evaluate(() => { window.__ctx.snapshot.vehicles = []; });

  // Who speaks: an order of the enemy has his name before it, unless one sees him say it. A friend is heard as ever.
  const says = (speaker, id, mouth) => page.evaluate(async ([speaker, id, mouth]) => { window.__hud.events([{ type: 'line', speaker, id }], window.__ctx); if (mouth) { const { publish } = await import('/src/client/stage/lines.ts'); publish({ mission: 'x', id, speaker, position: mouth, tick: 1, duration: 2, source: 'soldier', entity: 1 }); } await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))); return document.querySelector('.line').textContent; }, [speaker, id, mouth]);
  assert.equal(await says('marshal', 'Into the house!'), 'Marshal: Into the house!'); await page.waitForTimeout(250); await shot('marshal');
  assert.equal(await says('manAtArms', 'Halt!', [0, 1.5, -60]), 'Man at arms: Halt!', 'too far to see him say it');
  assert.equal(await says('marshal', 'Into the house!', [0, 1.5, -5]), 'Marshal: Into the house!', 'an order shouted in a fight has its name also if he stands there');
  assert.equal(await says('marshal', 'He asks, you nod.', [0, 1.5, -5]), 'He asks, you nod.', 'one sees who is talking');
  assert.equal(await says('marshal', 'Move along.', [0, 1.5, -60]), 'Marshal: Move along.');
  assert.equal(await says('student', 'This way.'), 'This way.');
  // And the same is not said three times at once: while a friend says where to, goal and mark wait for somebody who asks or gets nowhere.
  const both = async (first) => {
    await page.evaluate(([first]) => { const c = window.__ctx, go = () => { c.snapshot.objective = { id: 'tower' + first, goal: 'Climb the watchtower', target: [0, 0, -40] }; }, say = () => window.__hud.events([{ type: 'line', speaker: 'student', id: 'Watchtower! Up the lit ladder!' }], c); if (first === 'goal') { go(); setTimeout(say, 300); } else { say(); setTimeout(go, 300); } }, [first]);
    await page.waitForTimeout(900); return [await has('.line', 'on'), await has('.goal', 'on'), await shown()];
  };
  for (const first of ['goal', 'line']) { assert.deepEqual(await both(first), [true, false, false], `${first} first`); if (first === 'line') await shot('tower'); await page.evaluate(() => { window.__ctx.snapshot.objective = { id: 'between', goal: 'Look around', target: null }; }); await page.waitForTimeout(100); }
  await both('line'); await page.waitForTimeout(500); await page.keyboard.press('Tab'); await page.waitForTimeout(200); assert.ok(await shown() && await has('.goal', 'on'), 'whoever asks gets both');
  await page.evaluate(() => { window.__ctx.snapshot.objective = { id: 'c', goal: 'Load the truck', target: [0, 0, -60] }; }); await page.waitForTimeout(4200);

  // The mark stands on nobody: not on his own head, not on the chest of somebody before him, and it does not jump when that one walks away.
  const onBody = await page.evaluate(async () => {
    const { bodies } = await import('/src/client/ui/bodies.ts'), c = window.__ctx, s = c.snapshot, me = c.local.state, out = {}, wait = (n) => new Promise((done) => { const f = () => (n-- ? requestAnimationFrame(f) : done()); f(); });
    const look = async (name, target, people) => {
      s.people = people; s.objective = { id: `body-${name}`, goal: 'Go there', target }; await wait(90);
      const b = document.querySelector('.mark').getBoundingClientRect(), m = document.querySelector('.mark b').getBoundingClientRect(), all = bodies(c.camera, s, me, 200, innerWidth, innerHeight);
      out[name] = { all: all.length, shown: document.querySelector('.mark').style.display !== 'none', on: all.some((p) => m.right > p.left && m.left < p.right && m.bottom > p.top && b.top - 8 < p.bottom), x: b.left, y: b.top };
    };
    const [x, y, z] = me.position, at = c.camera.position, far = (px, py, pz, k) => [at.x + (px - at.x) * k, at.y + (py - at.y) * k - 1.6, at.z + (pz - at.z) * k];
    await look('own', far(x, y + 1.5, z, 8), []);
    const man = [x + 1.5, y, z - 7]; await look('chest', far(man[0], man[1] + 1.3, man[2], 5), [{ id: 'm', position: man, down: false }]);
    await look('free', far(man[0], man[1] + 1.3, man[2], 5), []); return out;
  });
  for (const [name, o] of Object.entries(onBody)) assert.ok(o.shown && o.all >= (name === 'chest' ? 2 : 1) && !o.on, `${name}: ${JSON.stringify(o)}`);
  assert.ok(onBody.chest.y < onBody.free.y - 10, JSON.stringify(onBody));

  // A friend who leaves does not vanish without a word: for five seconds he stands in the list as "Left".
  const list = () => page.evaluate(() => [...document.querySelectorAll('.mate')].map((n) => n.textContent));
  const had = (await list()).filter((t) => t.startsWith('Dhruv')).length;
  await page.evaluate(() => { const s = window.__ctx.snapshot; s.players.push({ ...s.players[0], id: 77, character: 'dhruv', position: [2, 0, -6] }); }); await page.waitForTimeout(200); const before = await list(); assert.equal(before.filter((t) => t.startsWith('Dhruv')).length, had + 1, before.join());
  await page.evaluate(() => { const s = window.__ctx.snapshot; s.players = s.players.filter((p) => p.id !== 77); }); await page.waitForTimeout(200); assert.ok((await list()).includes('DhruvLeft'), (await list()).join()); await shot('left');
  await page.waitForTimeout(5200); assert.equal((await list()).filter((t) => t.startsWith('Dhruv')).length, had, (await list()).join());

  assert.deepEqual(errors, []);
  console.log('ok');
} finally { await close(); }
