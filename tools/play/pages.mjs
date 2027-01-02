import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

/** Count a group as one request for all its seats. A later session cannot occupy a seat the group needs. */
export function seats(words) {
  if (!/(^|\/)node$/.test(words[0] ?? '')) return 0;
  if (words.some((x, i) => x.endsWith('play.mjs') && words[i + 1] === 'serve')) return 1;
  if (!words.some(x => /(^|\/)(together|pad-join)\.mjs$/.test(x))) return 0;
  const i = words.indexOf('--players');
  return i < 0 ? 2 : Number(words[i + 1]);
}

export async function room(want = 1) {
  if (![1, 2, 3, 4].includes(want)) throw Error('Check player count');
  const age = t => t.split(/[-:]/).reverse().reduce((n, x, i) => n + Number(x) * [1, 60, 3600, 86400][i], 0);
  for (let told = false; ; await new Promise(r => setTimeout(r, 2000))) {
    const all = execFileSync('ps', ['-axo', 'pid=,etime=,command='], { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').map(l => {
      const [pid, t, ...words] = l.trim().split(/\s+/);
      return { pid: Number(pid), age: t && age(t), count: seats(words) };
    });
    const mine = all.find(o => o.pid === process.pid)?.age ?? 0;
    const before = all.reduce((n, o) => n + (o.age > mine || (o.age === mine && o.pid < process.pid) ? o.count : 0), 0);
    let most = 6; try { most = Number(readFileSync('/tmp/king-of-marcos-pages.jobs', 'utf8')) || most; } catch { /* nobody has set it */ }
    if (before + want <= most) return;
    if (!told) { told = true; console.log(`Waiting for ${want} pages together. ${before} ahead, ${most} allowed on this Mac.`); }
  }
}
