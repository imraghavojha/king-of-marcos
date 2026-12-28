// Reproduce the hand in a saved F9 window. Restores the first observed position and look.
// The world starts fresh, so report later differences from the recorded route too.
import { readFileSync } from 'node:fs';
export function personal(path, index = -1) {
  const data = JSON.parse(readFileSync(path, 'utf8'));
  if (data.version !== 1 || !/^[\w-]+$/.test(data.header.mission)) throw Error('Not a local session');
  const rows = data.marks.at(index)?.rows ?? data.rows;
  const pictures = rows.filter((r) => r[1] === 'picture' && r.length >= 11);
  const first = pictures[0],
    last = pictures.at(-1);
  if (!first || last[0] <= first[0]) throw Error('A replay needs two pictures');
  const initial = first.slice(8, 11);
  if (!initial.every(Number.isFinite)) throw Error('Missing initial position');
  const held = (first[11] ?? '')
    .split(' ')
    .filter(Boolean)
    .map((k) => (k.startsWith('M') ? [0, 'button', Number(k.slice(1)), 1] : [0, 'key', k, 1]));
  return {
    at: initial,
    yaw: first[5],
    pitch: first[6],
    mission: data.header.mission,
    header: data.header,
    duration: last[0] - first[0],
    rows: held.concat(rows.filter((r) => r[0] >= first[0] && r[0] <= last[0]).map(([t, ...args]) => [t - first[0], ...args])),
  };
}
