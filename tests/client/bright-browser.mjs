// Can it be read on any ground? Goal, captions, count, key, names and the way over pure white, a bright sky and sand, in a real page: the colour of the letters against what lies round them.
// W3C: 4.5:1, and 3:1 for large letters (24 px, or 18.7 px and bold).   KOM_QUICK=1 sh tools/heavy.sh node tests/client/bright-browser.mjs        SHOTS=folder keeps pictures.
import assert from './assert-all.mjs';
import { contrast } from './contrast.mjs';
import { hudPage } from './hud-page.mjs';

const { page, errors, close, shot } = await hudPage('bright'), rows = [];
try {
  await page.evaluate(() => { const c = window.__ctx; c.film.names = false; window.__speak = () => window.__hud.events([{ type: 'line', speaker: 'marshal', id: 'That awning was four hundred dollars! And nobody in this street has that much left.' }], c);
    c.snapshot.players[1].position = [-3, 0, -6]; c.snapshot.players[2].position = [3.4, 0, -7]; c.snapshot.players[3].position = [5, 0, -8]; Object.assign(c.snapshot.players[3], { stance: 'downed', bleeds: 0.6, health: 0 }); c.snapshot.objective = { id: 'w', goal: 'Join the backstage line', target: [-3.5, 2, -20] };
    Object.assign(c.snapshot.players[0], { reserve: 30, use: 'work', on: ['prop', 0], holds: true, health: 60 }); });
  await page.keyboard.down('Tab'); await page.waitForTimeout(1500);
  const grounds = { white: '#fff', sky: '#cfe3f5', sand: 'linear-gradient(90deg, #f0e2b8, #fffbe8)' };
  const sizes = {};
  for (const [width, height] of [[1280, 720], [1920, 1080]]) {
    await page.setViewportSize({ width, height }); await page.evaluate(() => { const c = window.__ctx.camera; c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); });
    for (const [name, ground] of Object.entries(grounds)) {
      await page.evaluate((g) => { document.body.style.background = g; document.querySelector('#ui').style.background = g; window.__speak(); window.__ctx.snapshot.players[0].ammo--; }, ground); await page.waitForTimeout(750);
      await shot(`bright-${name}-${height}`);
      const found = await contrast(page, ['.line', '.line b', '.goal', '.ammo', '.ammo small', '.mark b', '.use:not(.rocks) > span', '.friend:not(.down)', '.friend.down', '.mate span', '.mate em']);
      for (const f of found) assert.ok(f.width > 0, `${f.q} is not there`);
      for (const f of found.filter((f) => f.width)) {
        const want = f.px >= 24 || (f.px >= 18.66 && f.bold) ? 3 : 4.5; (sizes[f.q] ??= {})[height] = f.px;
        rows.push(`${height} ${name.padEnd(5)} ${f.q.padEnd(20)} ${f.px.toFixed(0)} px  box ${f.box}  worst tenth beside the letters ${f.edge}  wants ${want}`);
        // Round the letters everywhere. What is a sentence has to stand on quiet ground as well.
        assert.ok(f.edge >= want && (f.box >= want || !/line|goal/.test(f.q)), rows.at(-1));
      }
    }
  }
  // And it grows with the screen.
  for (const [q, s] of Object.entries(sizes)) assert.ok(Math.abs(s[1080] / s[720] - 1.5) < 0.02, `${q}: ${s[720]} px at 720 lines, ${s[1080]} at 1080`);
  assert.deepEqual(errors, []);
} finally { console.log(rows.join('\n')); await close(); }
console.log('ok');
