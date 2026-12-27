import { spawn } from 'node:child_process';

/** What was in front of the lens for one picture. Written by the page, see Lab.film. */
export interface Row { at: number; tick: number; loop?: number; every: number; cpu: number; eye: [number, number, number]; yaw: number; pitch: number; hidden: boolean; wall: boolean; scene: boolean;
  /** Share of the full width the game drew in, and what the graphics chip needed, in ms. Films from before Christmas 2026 do not have them. */ scale?: number; chip?: number }
export const row = (r: number[]): Row => ({ at: r[0], tick: r[1], every: r[2], cpu: r[3], eye: [r[4], r[5], r[6]], yaw: r[7], pitch: r[8], hidden: r[9] === 1, wall: r[10] === 1, scene: r[11] === 1, ...(r[12] > 0 && { scale: r[12], chip: r[13] }) });

/** The loop starts before CPU work, the film samples after drawing. Keep both clocks.
 * A skipped draw has no row, so its time belongs to the next picture. */
export function drawnRows(raw: number[][]): Row[] {
  return raw.map((data, i) => {
    const r = row(data);
    r.loop = r.every;
    if (i) r.every = r.at - raw[i - 1][0];
    return r;
  });
}

/** How sharp a film is: the game draws smaller when the graphics chip falls behind. `drops` says when it went down, from and to, and what the chip needed then. */
export interface Sharpness { least: number; most: number; median: number; /** Share of the time at the least the game allows itself. */ floor: number; drops: { at: number; from: number; to: number; every: number; chip: number }[] }
export function sharpness(rows: Row[], least = 0): Sharpness | null {
  const known = rows.filter((r): r is Row & { scale: number } => r.scale !== undefined); if (!known.length) return null;
  const drops: Sharpness['drops'] = [], sorted = known.map((r) => r.scale).sort((a, b) => a - b);
  for (let i = 1; i < known.length; i++) {
    const from = known[i - 1].scale, to = known[i].scale, at = (known[i].at - rows[0].at) / 1000, last = drops.at(-1); if (to >= from - 0.001) continue;
    // Steps close together are one fall. What the pictures before it took is the reason.
    if (last && at - last.at < 1 && from <= last.to + 0.001) { last.to = to; continue; }
    const before = known.slice(Math.max(0, i - 6), i), mean = (of: (r: Row) => number) => before.reduce((a, r) => a + of(r), 0) / before.length; drops.push({ at, from, to, every: mean((r) => r.every), chip: mean((r) => r.chip ?? 0) });
  }
  return { least: sorted[0], most: sorted.at(-1)!, median: sorted[sorted.length >> 1], floor: known.filter((r) => r.scale <= least + 0.005).length / known.length, drops };
}
/** The same in words, for FILM.md. `budget` is how long the chip may take. */
export function sharp(s: Sharpness | null, least: number, budget: number, alone: boolean): string {
  const of = (x: number) => Math.round(x * 100), when = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`; if (!s) return 'Resolution: not written down in this film.';
  const range = of(s.least) === of(s.most) ? `${of(s.most)}% all the time` : `${of(s.least)} to ${of(s.most)}%, median ${of(s.median)}`, bottom = s.floor > 0.005 ? ` At the lowest it may go, ${of(least)}%, for ${of(s.floor)}% of the time.` : '';
  if (!s.drops.length) return `Resolution: ${range}.${bottom}`;
  const why = (d: Sharpness['drops'][number]) => `${when(d.at)} from ${of(d.from)} to ${of(d.to)}% (pictures took ${d.every.toFixed(0)} ms, ${d.chip ? `the chip ${d.chip.toFixed(1)} of ${budget} allowed` : 'the chip did not say'})`;
  return `Resolution: ${range}.${bottom} It went down ${s.drops.length} ${s.drops.length === 1 ? 'time' : 'times'}${alone ? '' : ', and others used the chip meanwhile'}: ${s.drops.slice(0, 8).map(why).join(', ')}${s.drops.length > 8 ? ', and so on' : ''}.`;
}

/** Something that looks wrong, from and to in seconds of the film. */
export interface Fault { what: string; from: number; to: number; how: number; note: string }

const W = 160, H = 90, FPS = 30, COLS = 16, ROWS = 9;

/** Small pictures of a film, one after the other. */
async function* pictures(file: string, fps = FPS, seconds = 1e4): AsyncGenerator<Buffer> {
  const child = spawn('ffmpeg', ['-loglevel', 'error', ...(process.platform === 'darwin' ? ['-hwaccel', 'videotoolbox'] : []), '-t', String(seconds), '-i', file, '-vf', `fps=${fps},scale=${W}:${H}:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { stdio: ['ignore', 'pipe', fps === FPS ? 'inherit' : 'ignore'] });
  let rest: Buffer = Buffer.alloc(0);
  for await (const part of child.stdout) {
    rest = rest.length ? Buffer.concat([rest, part as Buffer]) : (part as Buffer);
    for (; rest.length >= W * H * 3; rest = rest.subarray(W * H * 3)) yield rest.subarray(0, W * H * 3);
  }
}
/** Second of the film at which the white flash appears. On a busy machine the first picture can stand for many seconds. */
export async function flash(file: string): Promise<number> {
  let i = 0;
  for await (const p of pictures(file, 60, 40)) { let sum = 0; for (let k = 0; k < p.length; k += 30) sum += p[k]; if (sum / (p.length / 30) > 235) return i / 60; i++; }
  throw new Error('The film has no beginning');
}
interface Look { light: number; spread: number; one: number; change: number; blocks: Float32Array }
function look(p: Buffer, before: Buffer | null): Look {
  const n = W * H, blocks = new Float32Array(COLS * ROWS), bins = new Map<number, number>();
  let sum = 0, square = 0, change = 0;
  for (let i = 0; i < n; i++) {
    const r = p[i * 3], g = p[i * 3 + 1], b = p[i * 3 + 2], y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    sum += y; square += y * y;
    blocks[Math.floor((i % W) / (W / COLS)) + COLS * Math.floor(Math.floor(i / W) / (H / ROWS))] += y / (n / (COLS * ROWS));
    if (before) change += Math.abs(r - before[i * 3]) + Math.abs(g - before[i * 3 + 1]) + Math.abs(b - before[i * 3 + 2]);
    const key = (r >> 3) * 1024 + (g >> 3) * 32 + (b >> 3);
    bins.set(key, (bins.get(key) ?? 0) + 1);
  }
  // Neighbouring shades are the same colour to an eye.
  const top = [...bins].sort((a, b) => b[1] - a[1]).slice(0, 3);
  let one = 0;
  for (const [key] of top) { const r = key >> 10, g = (key >> 5) & 31, b = key & 31; let share = 0; for (const [k, c] of bins) if (Math.abs((k >> 10) - r) <= 1 && Math.abs(((k >> 5) & 31) - g) <= 1 && Math.abs((k & 31) - b) <= 1) share += c; one = Math.max(one, share / n); }
  return { light: sum / n, spread: Math.sqrt(Math.max(0, square / n - (sum / n) ** 2)), one, change: change / n / 3, blocks };
}

/** Joins what holds for a while into faults. */
function stretches(what: string, seconds: number, times: number[], bad: (i: number) => number, note: (i: number) => string): Fault[] {
  const out: Fault[] = [];
  let start = -1, how = 0, worst = 0;
  for (let i = 0; i <= times.length; i++) {
    const h = i < times.length ? bad(i) : 0;
    if (h > 0) { if (start < 0) { start = i; how = 0; } if (h > how) { how = h; worst = i; } }
    else if (start >= 0) { const from = times[start], to = times[Math.min(i, times.length - 1)]; if (to - from >= seconds) out.push({ what, from, to, how, note: note(worst) }); start = -1; }
  }
  return out;
}

/** Share of the picture that may burn out white from one picture to the next. */
const BURNS = 0.1;
/**
 * White flashes: more than a tenth of the picture burns out at once and comes back within half a second. Only an explosion may do that, and
 * it takes four drawn pictures or more to die. `white`: the burnt share, 60 a second, because one drawn picture of it is over before anything else looks again.
 */
function burnt(white: number[], near: (second: number) => Row, blast: (tick: number) => boolean): Fault[] {
  const out: Fault[] = [];
  for (let i = 1; i < white.length; i++) {
    const was = white[i - 1], from = i; if (white[i] - was <= BURNS) continue;
    while (i < white.length && white[i] - was > BURNS) i++;
    const drawn = new Set(Array.from({ length: i - from }, (_, n) => near((from + n) / 60))).size, before = near((from - 1) / 60), first = near(from / 60);
    if (i - from > 30 || i === white.length || before.scene !== first.scene || (blast(first.tick) && drawn >= 4)) continue;
    out.push({ what: 'white flash', from: from / 60, to: i / 60, how: 3, note: `${Math.round((Math.max(...white.slice(from, i)) - was) * 100)}% more of the picture burnt white, for ${drawn} drawn picture${drawn === 1 ? '' : 's'}` });
  }
  return out;
}
const whiteOf = (p: Buffer): number => { let n = 0; for (let i = 0; i < p.length; i += 3) if (0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2] > 225) n++; return n / (W * H); };

/** Everything a machine can say about how a film looks. `rows` and `marks` begin with the film. */
export async function faults(file: string, rows: Row[], marks: number[]): Promise<{ list: Fault[]; looks: Look[] }> {
  const looks: Look[] = [], list: Fault[] = [], began = rows[0].at, first = rows[0].tick;
  let before: Buffer | null = null;
  const white: number[] = [];
  // Read once, at 60 a second. Everything but the white flashes looks at every second picture.
  for await (const p of pictures(file, 2 * FPS)) { if (white.push(whiteOf(p)) % 2) { looks.push(look(p, before)); before = Buffer.from(p); } }
  const times = looks.map((_, i) => i / FPS), seconds = rows.map((r) => (r.at - began) / 1000);
  let k = 0;
  const near = times.map((t) => { while (k < rows.length - 1 && seconds[k + 1] <= t) k++; return rows[k]; }), scene = (i: number) => near[i].scene;
  const pct = (v: number) => `${Math.round(v * 100)}%`;

  list.push(...stretches('black', 0.1, times, (i) => (looks[i].light < 5 && !scene(i) ? 3 : 0), (i) => `brightness ${looks[i].light.toFixed(0)} of 255`));
  list.push(...stretches('flat', 0.3, times, (i) => (looks[i].light >= 5 && looks[i].spread < 9 ? 2 + (9 - looks[i].spread) / 9 : 0), (i) => `almost no contrast, ${looks[i].spread.toFixed(1)} of 255`));
  list.push(...stretches('one colour', 0.5, times, (i) => (looks[i].one > 0.5 && looks[i].light >= 5 ? looks[i].one * 2 : 0), (i) => `one colour fills ${pct(looks[i].one)}`));

  // Flicker: the camera stands still, and a part of the picture goes up and down, up and down.
  const still = (i: number) => i > 0 && Math.hypot(...near[i].eye.map((v, n) => v - near[i - 1].eye[n])) < 0.012 && Math.abs(near[i].yaw - near[i - 1].yaw) + Math.abs(near[i].pitch - near[i - 1].pitch) < 0.0022;
  const flick = times.map((_, i) => {
    if (i < 10 || scene(i)) return 0;
    for (let n = i - 9; n <= i; n++) if (!still(n)) return 0;
    let most = 0;
    for (let b = 0; b < COLS * ROWS; b++) { let turns = 0, was = 0, least = 99; for (let n = i - 9; n <= i; n++) { const d = looks[n].blocks[b] - looks[n - 1].blocks[b], s = Math.abs(d) > 5 ? Math.sign(d) : 0; if (s && was && s !== was) { turns++; least = Math.min(least, Math.abs(d)); } if (s) was = s; } if (turns >= 4) most = Math.max(most, least); }
    return most ? 2 + most / 20 : 0;
  });
  list.push(...stretches('flicker', 0, times, (i) => flick[i], () => 'light goes up and down with a still camera'));

  // Something appears: far more change than in the pictures around it, although the camera moves as before and nothing blew up.
  for (let i = 12; i < looks.length - 12; i++) {
    const around = [...looks.slice(i - 10, i), ...looks.slice(i + 1, i + 11)].map((l) => l.change).sort((a, b) => a - b), usual = around[10], tick = near[i].tick - first;
    const turn = Math.abs(near[i].yaw - near[i - 1].yaw) + Math.abs(near[i].pitch - near[i - 1].pitch), moved = Math.hypot(...near[i].eye.map((v, n) => v - near[i - 1].eye[n]));
    // After a long frame everything has moved on. That is listed as a long frame.
    let excused = scene(i) !== scene(i - 1) || near[i].at - near[i - 1].at > 90 || moved > 0.45 || turn > 0.12;
    for (let n = tick - 12; n <= tick + 6 && !excused; n++) if ((marks[n] ?? 0) & 4) excused = true;
    if (!excused && looks[i].change > 9 && looks[i].change > usual * 4 + 4) list.push({ what: 'sudden change', from: times[i], to: times[i] + 1 / FPS, how: Math.min(3, looks[i].change / 14), note: `${(looks[i].change / Math.max(usual, 0.1)).toFixed(0)} times the usual change between two pictures` });
  }

  list.push(...burnt(white, (t) => { let n = 0, m = rows.length - 1; while (n < m) { const c = (n + m + 1) >> 1; if (seconds[c] <= t) n = c; else m = c - 1; } return rows[n]; }, (tick) => { for (let n = tick - first - 12; n <= tick - first + 6; n++) if ((marks[n] ?? 0) & 4) return true; return false; }));
  list.push(...stretches('player hidden', 1, seconds, (i) => (rows[i].hidden ? 2.5 : 0), () => 'something stands between the camera and the player'));
  list.push(...stretches('camera in a wall', 0.35, seconds, (i) => (rows[i].wall && !rows[i].scene ? 3 : 0), (i) => `at ${rows[i].eye.map((v) => v.toFixed(1)).join(', ')}`));
  list.push(...stretches('empty fight', 2, marks.map((_, i) => i / 30), (i) => ((marks[i] & 3) === 3 ? 1.5 : 0), () => 'a fight with nobody alive within 30 m'));
  for (const [i, r] of rows.entries()) if (i && r.every > 50) list.push({ what: 'long frame', from: seconds[i] - r.every / 1000, to: seconds[i], how: Math.min(3, r.every / 60), note: `${r.every.toFixed(0)} ms` });
  // Worst first: how bad, and for how long.
  return { list: list.sort((a, b) => b.how * (0.5 + Math.min(4, b.to - b.from)) - a.how * (0.5 + Math.min(4, a.to - a.from))), looks };
}
