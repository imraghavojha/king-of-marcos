// What the player sees of his stride, as a sheet of pictures: from the side above, from behind below. No browser, no graphics chip.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/sheet.ts <file.jpg> [jog|sprint|aim|back] [from second] [pictures] [every nth sixtieth]
import { spawnSync } from 'node:child_process';
import { Button as K } from '../../../src/shared/types.ts';
import { load, Picture, sheet, type V } from '../physical/picture.ts';
import { shots } from './leaps.ts';

const [file, how = 'sprint', from = '3', count = '12', every = '3'] = process.argv.slice(2), folder = 'assets/built/characters/players', skin = load(folder, 'raghav'), m = new Float32Array(120 * 16), rows: Picture[][] = [[], []];
const go = { jog: { move: [0, 1] }, sprint: { move: [0, 1], keys: K.sprint }, aim: { move: [0, 1], keys: K.aim }, back: { move: [0, -1] } }[how] as { move: [number, number]; keys?: number }; let n = 0;
shots([{ name: 'stand', time: 1 }, { name: 'go', time: +from + 1.5, ...go }], {}, (a, t, leg, s) => {
  if (leg !== 'go' || t < +from || n >= +count * +every || n++ % +every) return; a.rig.write(a.pose, m);
  for (const [i, turn] of [Math.PI / 2, 0.12].entries()) { const pic = new Picture(150, 230, [s.position[0], s.position[1] + 0.9, s.position[2]], [s.yaw + turn, 0.08, 4.3] as V); pic.floor(() => 0, s.position[0], s.position[2], 3); pic.skin(skin, m, s.position as V, a.yaw); rows[i].push(pic); }
});
const all = sheet(rows.flat(), +count) as unknown as { width: number; height: number; pixels: Buffer };
spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${all.width}x${all.height}`, '-i', '-', '-frames:v', '1', '-update', '1', '-q:v', '3', file], { input: all.pixels, stdio: ['pipe', 'inherit', 'inherit'] });
