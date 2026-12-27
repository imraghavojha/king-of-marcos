// CPU only. Exercise retention, a live mark and a reload in an isolated browser profile.
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { personal } from './personal.mjs';
import { stripTypeScriptTypes } from 'node:module';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const source = stripTypeScriptTypes(readFileSync(new URL('../../src/client/core/tape.ts', import.meta.url), 'utf8'));
const browser = await chromium.launch({ channel: 'chrome', args: ['--disable-gpu', '--disable-software-rasterizer', '--mute-audio'] });
try {
  const page = await browser.newPage();
  await page.route('**/*', (route) => route.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' }));
  await page.goto('http://localhost:9998/');
  const install = async () => {
    await page.addScriptTag({ type: 'module', content: source + '\nwindow.tools={localTape,store,replay,openStore,localMac};' });
    await page.waitForFunction(() => !!window.tools);
  };
  await install();
  const result = await page.evaluate(async () => {
    const { localMac, store, openStore, localTape } = window.tools;
    const db = await openStore();
    const meta = { mission: '01-quiet-hours', tier: 'high', character: 'raghav', seed: 1, difficulty: 'regular', drs: '0', build: 'test' };
    for (let i = 0; i < 22; i++) {
      const id = '00' + String(i).padStart(2, '0'),
        end = 1,
        rows = [[0, 'clear']];
      await store(db, { ...meta, id }, { id, end, rows }, { id, end, rows, label: 'this felt wrong' });
    }
    const canvas = document.querySelector('canvas');
    Object.defineProperty(document, 'pointerLockElement', { value: canvas });
    const real = performance.now.bind(performance);
    let t = 0;
    performance.now = () => t;
    const tape = localTape(canvas, meta);
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }));
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP' }));
    tape.picture(t, [0, 1, 2], 0, 0, 56);
    t = 601000;
    tape.picture(t, [2, 1, 2], 0, 0, 56);
    t = 602000;
    window.dispatchEvent(new MouseEvent('mousemove', { movementX: 96, movementY: -107 }));
    tape.tick({ seq: 1234, moveX: 0, moveY: 1, yaw: 0, pitch: 0, buttons: 2, weaponSlot: 1 });
    t = 602500;
    tape.picture(t, [3, 1, 2], 0, 0, 56);
    t = 603000;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'F9' }));
    t = 640000;
    tape.picture(t, [3, 1, 2], 1, 0, 56);
    const current = await tape.get(),
      list = await tape.list();
    performance.now = real;
    return [
      current.header.id,
      list.length,
      list[0].id,
      current.rows,
      current.marks,
      localMac('other.test', 'MacIntel'),
      localMac('localhost', 'Win32'),
    ];
  });
  const [id, count, first, rows, marks, wrongHost, wrongPlatform] = result;
  assert.equal(count, 20);
  assert.equal(first, '0003');
  assert.equal(wrongHost || wrongPlatform, false);
  assert.equal(rows.length, 5);
  assert.equal(marks.length, 1);
  assert.deepEqual(
    marks[0].rows.map((r) => r[1]),
    ['picture', 'mouse', 'tick', 'picture'],
  );
  assert.equal(marks[0].label, 'this felt wrong');
  await page.reload();
  await install();
  const saved = await page.evaluate(async (id) => window.tools.replay(await window.tools.openStore(), id), id);
  assert.deepEqual(saved.rows, rows);
  assert.deepEqual(saved.marks, marks);
  const dir = mkdtempSync(join(tmpdir(), 'motion-test-'));
  try {
    const file = join(dir, 'owner.json'),
      lab = join(dir, 'lab.json');
    writeFileSync(file, JSON.stringify(saved));
    const clip = personal(file);
    assert.deepEqual(clip.at, [2, 1, 2]);
    assert.equal(clip.duration, 1500);
    assert.deepEqual(clip.rows[0], [0, 'key', 'KeyW', 1]);
    assert.equal(
      clip.rows.some((r) => r.includes('KeyP')),
      false,
    );
    execFileSync(process.execPath, [fileURLToPath(new URL('./lab.mjs', import.meta.url)), file, lab, '-1']);
    const rec = JSON.parse(readFileSync(lab));
    assert.equal(rec.ticks, 1);
    assert.equal(rec.commands[0][1].do, 'teleport');
    assert.equal(Buffer.from(rec.inputs, 'base64').length, 27);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  console.log('Local F9, ten-minute ring, newest twenty sessions and reload passed.');
} finally {
  await browser.close();
}
