import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { drawnRows, faults, flash, row, sharp, sharpness, type Row } from '../../tools/lab/picture.ts';

const missing = spawnSync('ffmpeg', ['-version']).error ? 'needs ffmpeg' : false, folder = mkdtempSync(join(tmpdir(), 'lab-picture-'));
test.after(() => rmSync(folder, { recursive: true, force: true }));
/** Draws a film from ffmpeg's own patterns, with the trouble that a test asks for. */
const draw = (name: string, source: string, filter = 'null', rate = 30) => { const file = join(folder, `${name}.mp4`); execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', source, '-vf', filter, '-t', '3', '-r', String(rate), '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', file]); return file; };
const rows = (more: (i: number) => Partial<Row> = () => ({})): Row[] => Array.from({ length: 180 }, (_, i) => ({ at: (i * 1000) / 60, tick: Math.floor(i / 2), every: 16.7, cpu: 6, eye: [0, 0, 0], yaw: 0, pitch: 0, hidden: false, wall: false, scene: false, ...more(i) }));
const calm = Array.from({ length: 90 }, () => 0), kinds = async (file: string, r = rows(), marks = calm) => [...new Set((await faults(file, r, marks)).list.map((f) => f.what))].sort();
// Many colours that hardly move, as in a real picture.
const SCENE = 'testsrc2=size=640x360:rate=30,noise=alls=4,boxblur=2', still = "select='eq(n,0)',loop=-1:1,setpts=N/30/TB";

test('a delayed draw is timed once where it appears, even across a skipped draw', () => {
  const raw = [[100, 1, 16, 4], [236, 2, 16, 124], [280, 4, 24, 4]].map((r) => [...r, 0, 0, 0, 0, 0, 0, 0, 0]);
  const frames = drawnRows(raw);
  assert.deepEqual(frames.map((r) => r.every), [16, 136, 44]);
  assert.deepEqual(frames.map((r) => r.loop), [16, 16, 24]);
  assert.deepEqual(frames.map((r) => r.cpu), [4, 124, 4]);
});

test('a good film has no faults', { skip: missing }, async () => assert.deepEqual(await kinds(draw('good', SCENE, still)), []));
test('black, flat and single-coloured pictures are found', { skip: missing }, async () => {
  assert.ok((await kinds(draw('black', 'color=black:size=640x360:rate=30'))).includes('black'));
  assert.ok((await kinds(draw('grey', 'color=0x606468:size=640x360:rate=30'))).includes('flat'));
  assert.ok((await kinds(draw('wall', SCENE, `${still},drawbox=x=0:y=0:w=430:h=360:color=0x6b4a2a:t=fill`))).includes('one colour'));
});
test('flicker counts only while the camera stands still', { skip: missing }, async () => {
  const file = draw('flicker', SCENE, `${still},eq=brightness='if(mod(n,2),0.12,-0.12)':eval=frame`);
  assert.ok((await kinds(file)).includes('flicker'));
  assert.ok(!(await kinds(file, rows((i) => ({ yaw: i * 0.02 })))).includes('flicker'));
});
test('something that appears is found, unless a blast explains it', { skip: missing }, async () => {
  const file = draw('pop', SCENE, `${still},drawbox=x=200:y=60:w=260:h=260:color=white:t=fill:enable='gte(t,1.5)'`);
  assert.deepEqual(await kinds(file), ['sudden change']);
  assert.deepEqual(await kinds(file, rows(), calm.map((_, i) => (i === 43 ? 4 : 0))), []);
});
test('a picture that burns out white for a moment is found, unless it is an explosion that dies slowly', { skip: missing }, async () => {
  const white = (from: number, to: number) => draw(`white-${from}-${to}`, SCENE.replace('rate=30', 'rate=60'), `${still.replace('30', '60')},drawbox=x=0:y=0:w=260:h=360:color=white:t=fill:enable='between(t,${from},${to})'`, 60);
  const blast = calm.map((_, i) => (i === 44 ? 4 : 0)), once = white(1.495, 1.51), slow = white(1.495, 1.65);
  assert.ok((await kinds(once)).includes('white flash'), 'one picture of sixty in a second');
  assert.ok((await kinds(once, rows(), blast)).includes('white flash'), 'one picture is no explosion either');
  assert.ok((await kinds(slow)).includes('white flash'), 'nothing went off');
  assert.ok(!(await kinds(slow, rows(), blast)).includes('white flash'), 'an explosion');
  assert.ok(!(await kinds(white(1.495, 9))).includes('white flash'), 'a white wall that comes into view and stays');
});
test('what the page noticed becomes faults', { skip: missing }, async () => {
  const file = draw('page', SCENE, still);
  assert.deepEqual(await kinds(file, rows((i) => ({ hidden: i > 60 && i < 150 }))), ['player hidden']);
  assert.deepEqual(await kinds(file, rows((i) => ({ hidden: i > 60 && i < 80 }))), [], 'a pillar in passing is no fault');
  assert.deepEqual(await kinds(file, rows((i) => ({ every: i === 90 ? 120 : 16.7 }))), ['long frame']);
  assert.deepEqual(await kinds(file, rows(), calm.map(() => 3)), ['empty fight']);
});
test('the white flash gives the moment to the picture', { skip: missing }, async () => assert.ok(Math.abs(await flash(draw('flash', SCENE, `${still},drawbox=color=white:t=fill:enable='between(t,1,1.25)'`)) - 1) < 0.05));
test('a film says how large the game drew, and why it went down', () => {
  // Two steps right after each other are one fall. Then it climbs again.
  const size = (i: number) => (i < 60 ? 1 : i < 66 ? 0.86 : i < 120 ? 0.7 : 0.75), list = rows((i) => ({ scale: size(i), chip: 19, every: i > 50 && i < 66 ? 24 : 16.7 })), s = sharpness(list, 0.65)!;
  assert.deepEqual([s.least, s.most, s.median, s.drops.length], [0.7, 1, 0.75, 1]); assert.deepEqual([s.drops[0].from, s.drops[0].to, Math.round(s.drops[0].every)], [1, 0.7, 24]);
  assert.equal(sharp(s, 0.65, 13.5, false), 'Resolution: 70 to 100%, median 75. It went down 1 time, and others used the chip meanwhile: 0:01.0 from 100 to 70% (pictures took 24 ms, the chip 19.0 of 13.5 allowed).');
  assert.equal(sharp(sharpness(rows(() => ({ scale: 0.65, chip: 0 })), 0.65), 0.65, 13.5, true), 'Resolution: 65% all the time. At the lowest it may go, 65%, for 100% of the time.');
  // A film from before the numbers were written down.
  assert.equal(sharpness([row([0, 1, 16, 5, 0, 0, 0, 0, 0, 0, 0, 0])]), null); assert.equal(row([0, 1, 16, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0.8, 11]).scale, 0.8);
});
