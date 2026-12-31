// What the player sees of his stride, as a sheet of pictures: from the side above, from behind below. No browser, no graphics chip.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/sheet.ts <file.jpg> [jog|sprint|aim|back|stand|sight|crouch] [from second] [pictures] [every nth sixtieth] [weapon]
// `stand`, `sight` (stands and aims) and `crouch` are drawn from near by: who asks for them wants to see hands and weapon.
import { spawnSync } from 'node:child_process';
import { Button as K } from '../../../src/shared/types.ts';
import { load, Picture, sheet, type V } from '../physical/picture.ts';
import { gun, held } from './gun.ts';
import { shots } from './leaps.ts';

const [file, how = 'sprint', from = '3', count = '12', every = '3', weapon = 'carbine'] = process.argv.slice(2), folder = 'assets/built/characters/players', skin = load(folder, 'raghav'), m = new Float32Array(120 * 16), rows: Picture[][] = [[], [], []], shape = await gun(weapon), near = ['stand', 'sight', 'crouch', 'low'].includes(how) || !!process.argv[7];
const go = { jog: { move: [0, 1] }, sprint: { move: [0, 1], keys: K.sprint }, aim: { move: [0, 1], keys: K.aim }, back: { move: [0, -1] }, stand: {}, sight: { keys: K.aim }, crouch: { keys: K.crouch }, low: { keys: K.crouch | K.aim }, sneak: { move: [0, 1], keys: K.crouch } }[how] as { move?: [number, number]; keys?: number }; let n = 0;
shots([{ name: 'stand', time: 1 }, { name: 'go', time: +from + 1.5, ...go }], {}, (a, t, leg, s) => {
  if (leg !== 'go' || t < +from || n >= +count * +every || n++ % +every) return; a.rig.write(a.pose, m);
  for (const [i, turn] of [Math.PI / 2, 0.12, Math.PI + 0.3].entries()) { const pic = new Picture(near ? 220 : 150, near ? 220 : 230, [s.position[0], s.position[1] + (how === 'crouch' || how === 'low' ? 0.65 : near ? 1.25 : 0.9), s.position[2]], [s.yaw + turn, 0.08, near ? 1.7 : 4.3] as V), v = held(shape, a.mountPosition as unknown as number[], a.mountQuaternion as Float32Array); pic.floor(() => 0, s.position[0], s.position[2], 3); pic.skin(skin, m, s.position as V, a.yaw); for (let k = 0; k < shape.tri.length; k += 3) pic.triangle(v, shape.tri[k] * 3, shape.tri[k + 1] * 3, shape.tri[k + 2] * 3, 190, 90, 40); rows[i].push(pic); }
});
const all = sheet(rows.flat(), +count) as unknown as { width: number; height: number; pixels: Buffer };
spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${all.width}x${all.height}`, '-i', '-', '-frames:v', '1', '-update', '1', '-q:v', '3', file], { input: all.pixels, stdio: ['pipe', 'inherit', 'inherit'] });
