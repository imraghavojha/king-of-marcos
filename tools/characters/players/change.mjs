// Changes the level of detail on the same body while it stands on the screen, 2.8 m away, and compares the pictures. A check of the files alone cannot see a mesh that
// is drawn with the numbers of another one. Fails when a level looks different, or when the first one does not come back exactly.
// node tools/characters/players/change.mjs [--who raghav,aadin,dhruv,mohit] [--look street] [--folder /tmp/players/change]
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { arguments_, open } from '../../bench/page.mjs';

const args = arguments_(), who = (args.who ?? 'raghav,aadin,dhruv,mohit').split(','), folder = args.folder ?? '/tmp/players/change', look = args.look ?? 'street', ORDER = [0, 1, 2, 3, 0, 3, 1, 0], problems = [], W = 90, H = 100;
mkdirSync(folder, { recursive: true });
/** Largest difference a level may have: mean of the body, and the share of small squares with clearly another colour. Levels 2 and 3 are made for 20 m and more; here they are seen from 2.8 m. */
const MEAN = [2, 5, 9, 12], SQUARES = [0.004, 0.04, 0.12, 0.2];
const small = (file) => execFileSync('ffmpeg', ['-loglevel', 'error', '-i', file, '-vf', `scale=${W}:${H}:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 26 });
const session = await open({ query: `only=render,terrain,characters&play&mission=yard&hour=5.2&gear=0&drs=0&character=${who[0]}&${args.query ?? 'tier=high'}`, size: '900x1000' });
try {
  const { page } = session; await page.waitForFunction(() => window.__game?.ctx.scene.getObjectByName('player:0'), null, { timeout: 60000 });
  await page.evaluate(async (o) => { const { stand } = await import('/tools/characters/players/faces.ts'); window.__faces = await stand(window.__game, o); }, { who, look, mood: '', behind: true });
  const rows = [];
  for (const w of who) {
    await page.evaluate((w) => window.__faces(w, 'game'), w); const files = [];
    for (const [i, l] of ORDER.entries()) { await page.evaluate((l) => window.__faces.level(l), l); const f = `${folder}/${w}-${i}-level${l}.png`; await page.screenshot({ path: f }); files.push(f); }
    // Breathing moves him a little, so the wall behind and the body are told apart by the first picture and small squares are compared, not points.
    const first = small(files[0]), wall = [first[0], first[1], first[2]], body = []; for (let i = 0; i < W * H; i++) if (Math.max(...wall.map((v, k) => Math.abs(first[i * 3 + k] - v))) > 14) body.push(i);
    if (body.length < W * H * 0.08) problems.push(`${w}: hardly anything of the body is in the picture`);
    ORDER.forEach((l, n) => { if (!n) return; const now = small(files[n]); let bad = 0; const mean = [0, 0, 0]; for (const i of body) { let worst = 0; for (let k = 0; k < 3; k++) { const d = now[i * 3 + k] - first[i * 3 + k]; mean[k] += d; worst = Math.max(worst, Math.abs(d)); } if (worst > 40) bad++; }
      const off = Math.max(...mean.map(Math.abs)) / body.length, share = bad / body.length; console.log(`${w} picture ${n} level ${l}: mean ${off.toFixed(1)}, squares ${(share * 100).toFixed(1)}%`); if (off > MEAN[l] || share > SQUARES[l]) problems.push(`${w}: level ${l} (picture ${n}) looks different: mean ${off.toFixed(1)} of ${MEAN[l]}, squares ${(share * 100).toFixed(1)}% of ${SQUARES[l] * 100}%`); });
    rows.push(files.slice(0, 5));
  }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...rows.flat().flatMap((f) => ['-i', f]), '-filter_complex', `${rows.map((r, i) => `${r.map((_, j) => `[${i * 5 + j}]`).join('')}hstack=5[r${i}]`).join(';')};${rows.map((_, i) => `[r${i}]`).join('')}${rows.length > 1 ? `vstack=${rows.length}` : 'null'},scale='min(2000,iw)':-1`, '-frames:v', '1', '-update', '1', '-q:v', '2', `${folder}/change.jpg`]);
  const errors = session.errors(); if (errors.length) problems.push(`the page said: ${JSON.stringify(errors.slice(0, 3)).slice(0, 600)}`);
} finally { await session.close(); }
console.log(problems.length ? problems.join('\n') : 'The same person at every level, and the first one comes back.', `${folder}/change.jpg`);
process.exit(problems.length ? 1 : 0);
