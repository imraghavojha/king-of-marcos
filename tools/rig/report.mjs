import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { read, pct, delta } from './read.mjs';
import { check } from './check.mjs';

export function worst(flags) {
  // A long single collision must not hide a different kind of failure.
  const chosen = [],
    seen = new Set();
  for (const [mix, spacing] of [
    [true, 0.36],
    [false, 0.36],
    [false, 0.1],
  ])
    for (const f of flags) {
      if (chosen.length === 10) return chosen;
      if ((mix && seen.has(f.kind)) || chosen.some((a) => Math.abs(a.t - f.t) < spacing)) continue;
      seen.add(f.kind);
      chosen.push(f);
    }
  return chosen;
}
export function report(base) {
  const data = read(base),
    flags = check(data),
    out = base + '-worst';
  mkdirSync(out, { recursive: true });
  const { frames, pts } = data,
    gaps = delta(frames.map((f) => f.t));
  const counts = {};
  for (const f of flags) counts[f.kind] = (counts[f.kind] ?? 0) + 1;
  if (!frames.length || !pts.length || !frames.every((r) => r.bones.length === 196 && r.bones.every(Number.isFinite)))
    throw Error('Incomplete drawn skeleton or film');
  const items = worst(flags);
  console.log(base, frames.length, 'draws', pts.length, 'Chrome frames, p95 / max ms', pct(gaps, 0.95).toFixed(1), pct(gaps, 1).toFixed(1));
  for (const [i, item] of items.entries()) {
    const t = item.t - pts[0] / 1e6;
    item.picture = resolve(out, i + 1 + '-' + item.t.toFixed(3) + '-' + item.kind + '.jpg');
    // Include the lead-in and compositor lag. The game and Chrome expose different clocks.
    const when = Math.max(0, Math.min(t - 0.1, (pts.at(-1) - pts[0]) / 1e6 - 0.41));
    execFileSync('ffmpeg', [
      '-loglevel',
      'error',
      '-threads',
      '1',
      '-ss',
      String(when),
      '-i',
      base + '.mp4',
      '-filter_threads',
      '1',
      '-vf',
      'fps=30,scale=512:-2,tile=3x4:padding=2',
      '-frames:v',
      '1',
      '-q:v',
      '2',
      '-y',
      item.picture,
    ]);
    if (!existsSync(item.picture)) throw Error('Missing picture');
    console.log(item.t.toFixed(3), item.kind, item.what, item.value.toFixed(2), '>', item.limit, item.picture);
  }
  writeFileSync(join(out, 'index.json'), JSON.stringify({ meta: data.meta, counts, items }, null, 2));
  if (!items.length) console.log('No numerical rejection. Film and owner review still required.');
  return items;
}
