// Run with the project's muted, disposable browser. No user's save is read.
// tools/heavy.sh node tests/core/solo-exit.mjs [mission] [directory]
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { headless } from '../stage/film/headless.mjs';
import { open } from '../../tools/bench/page.mjs';

const [mission = '01-quiet-hours', out] = process.argv.slice(2);
if (out) mkdirSync(out, { recursive: true });
const game = await open({ query: 'mission=' + mission + '&tier=low&drs=0', size: '896x504', ready: 180000, before: headless });
try {
  const { page } = game;
  page.setDefaultTimeout(150000);
  const button = name => page.getByRole('button', { name, exact: true });
  const picture = name => out && page.screenshot({ path: join(out, name+'.jpg'), type: 'jpeg' });
  const enter = async () => {
    await button('Start').click();
    await page.waitForFunction(() => window.__game?.ctx.snapshot?.players.length && !document.querySelector('.card:not(.off)'));
  };
  const state = () => page.evaluate(() => {
    const s = window.__game.ctx.snapshot, p = s.players[0];
    return { act: s.objective.id, tick: s.tick, at: p.position, weapon: p.weapon, ammo: p.ammo };
  });
  await enter();
  await page.waitForFunction(() => window.__game.ctx.film?.active);
  await page.keyboard.down('Space');
  await page.waitForFunction(() => !window.__game.ctx.film?.active);
  await page.keyboard.up('Space');
  const start = await state();
  await page.keyboard.down('KeyS');
  await page.waitForTimeout(800);
  await page.keyboard.up('KeyS');
  await page.waitForTimeout(900);
  await picture('playing');
  await page.keyboard.press('Escape');
  // Synthetic Escape may leave Chrome holding the pointer.
  await page.evaluate(() => { if (document.pointerLockElement) document.exitPointerLock(); });
  await button('Leave').waitFor({ timeout: 5000 });
  const before = await state();
  console.log('Paused', before);
  assert.ok(Math.hypot(...start.at.map((v,i) => v-before.at[i])) > 0.35,'actually left spawn');
  await button('Leave').click();
  await button('Play').click();
  await button('Continue').waitFor();
  await picture('continue');
  await button('Continue').click();
  await enter();
  const after = await state();
  await page.waitForFunction(() => !document.querySelector('#ui > .card'));
  await picture('resumed');
  console.log({ before, after, errors: game.errors() });
  assert.equal(after.act, before.act);
  assert.equal(after.weapon, before.weapon);
  assert.equal(after.ammo, before.ammo);
  assert.ok(after.tick >= before.tick && after.tick < before.tick + 60);
  assert.ok(Math.hypot(...after.at.map((v,i) => v-before.at[i])) < 0.35);
} finally {
  await game.close();
}
