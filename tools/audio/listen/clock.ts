/** A lab tape counts steps. A film counts elapsed time and may show the same step several times.
 * For each step use its first picture, including after a stall. Skipped steps arrive with the next picture. */
export interface Timing { from: number; to: number; seconds: number; rows?: number[][] }
export function clock(t: Timing) {
  const { from, to, seconds, rows } = t;
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to <= from || !Number.isFinite(seconds) || seconds <= 0) throw Error('Empty or invalid recording range');
  // Warm the room, score and held sounds as lab/film.ts does. Cut the preroll in samples, not frames.
  const first = Math.max(1, rows?.[0]?.[1] ?? from), start = Math.max(1, from - 13 * 30), lead = (first - start) / 30;
  const frames: { at: number; tick: number; view?: number[] }[] = [];
  const add = (at: number, tick: number, view?: number[]) => {
    const last = frames.at(-1);
    if (last && (tick < last.tick || at < last.at)) throw Error('Film clock ran backwards');
    if (last && tick === last.tick) return;
    // Web Audio suspends on 128-sample boundaries. Never suspend twice in the same quantum.
    if (last && Math.floor(at * 375) === Math.floor(last.at * 375)) frames.pop();
    frames.push({ at, tick, view });
  };
  for (let i = start; i < first; i++) add((i - start) / 30, i);
  if (rows) {
    if (!rows.length || rows[0][0] !== 0) throw Error('No opening picture');
    for (const row of rows) {
      if (row[0] >= seconds) break;
      if (row[1] > 0) add(lead + row[0], Math.min(to, row[1]), row);
    }
  } else {
    for (let i = first; i <= to && (i - first) / 30 < seconds; i++) add(lead + (i - first) / 30, i);
  }
  if (!frames.length) throw Error('No replay frames');
  return { lead, frames };
}
