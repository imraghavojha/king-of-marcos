import { read, vel, lens, bone, pct } from './read.mjs';
export function stride(data, a, b) {
  const f = data.frames.filter((r) => r.t >= a * 1000 && r.t <= b * 1000);
  const span = (a, b) => Math.hypot(a.local[0] - b.local[0], a.local[2] - b.local[2]);
  const steady = f.filter((r) => r.t >= (a + 1.45) * 1000);
  const hits = [];
  let prev;
  for (const r of steady) {
    const l = bone(r, 22),
      right = bone(r, 26),
      forward = (l[0] - right[0]) * r.vel[0] + (l[2] - right[2]) * r.vel[2];
    if (prev != null && prev < 0 && forward >= 0) hits.push(r);
    prev = forward;
  }
  const secs = (hits.at(-1)?.t - hits[0]?.t) / 1000;
  const meanSpeed = span(steady.at(-1), steady[0]) / ((steady.at(-1).t - steady[0].t) / 1000);
  const target = f.find((r) => vel(r) >= meanSpeed * 0.95);
  const start = data.applied.find(([t]) => t >= 1000 * a - 20)?.[0];
  const rise = (target?.t - start) / 1000;
  const stepRate = (2 * (hits.length - 1)) / secs;
  return {
    meanSpeed,
    rise,
    accel: vel(target ?? f[0]) / rise,
    stepRate,
    strideLength: hits.length > 1 ? span(hits.at(-1), hits[0]) / (hits.length - 1) : null,
    fov: pct(steady.map((r) => r.fov)),
    lens: pct(steady.map(lens)),
    hits: hits.map((h) => h.t / 1000),
  };
}
for (const file of process.argv.slice(2)) {
  const d = read(file);
  for (const [a, b] of [
    [0, 3.75],
    [4.72, 9.08],
  ]) {
    console.log(
      file,
      a,
      JSON.stringify(stride(d, a, b), (_, v) => (typeof v === 'number' ? +v.toFixed(3) : v)),
    );
  }
}
