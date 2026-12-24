import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { faults, flash, type Row } from '../../tools/lab/picture.ts';

const missing = spawnSync('ffmpeg', ['-version']).error ? 'needs ffmpeg' : false, folder = mkdtempSync(join(tmpdir(), 'lab-picture-'));
test.after(() => rmSync(folder, { recursive: true, force: true }));
/** Draws a film from ffmpeg's own patterns, with the trouble that a test asks for. */
const draw = (name: string, source: string, filter = 'null') => { const file = join(folder, `${name}.mp4`); execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', source, '-vf', filter, '-t', '3', '-r', '30', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', file]); return file; };
const rows = (more: (i: number) => Partial<Row> = () => ({})): Row[] => Array.from({ length: 180 }, (_, i) => ({ at: (i * 1000) / 60, tick: Math.floor(i / 2), every: 16.7, cpu: 6, eye: [0, 0, 0], yaw: 0, pitch: 0, hidden: false, wall: false, scene: false, ...more(i) }));
const calm = Array.from({ length: 90 }, () => 0), kinds = async (file: string, r = rows(), marks = calm) => [...new Set((await faults(file, r, marks)).list.map((f) => f.what))].sort();
// Many colours that hardly move, as in a real picture.
const SCENE = 'testsrc2=size=640x360:rate=30,noise=alls=4,boxblur=2', still = "select='eq(n,0)',loop=-1:1,setpts=N/30/TB";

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
test('what the page noticed becomes faults', { skip: missing }, async () => {
  const file = draw('page', SCENE, still);
  assert.deepEqual(await kinds(file, rows((i) => ({ hidden: i > 60 && i < 150 }))), ['player hidden']);
  assert.deepEqual(await kinds(file, rows((i) => ({ hidden: i > 60 && i < 80 }))), [], 'a pillar in passing is no fault');
  assert.deepEqual(await kinds(file, rows((i) => ({ every: i === 90 ? 120 : 16.7 }))), ['long frame']);
  assert.deepEqual(await kinds(file, rows(), calm.map(() => 3)), ['empty fight']);
});
test('the white flash gives the moment to the picture', { skip: missing }, async () => assert.ok(Math.abs(await flash(draw('flash', SCENE, `${still},drawbox=color=white:t=fill:enable='between(t,1,1.25)'`)) - 1) < 0.05));
