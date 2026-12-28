import { read, pct, vel, lens, bone, delta, span } from './read.mjs';
const fmt = (x) => (x == null ? '-' : (+x).toFixed(2));
for (const file of process.argv.slice(2)) {
  const { frames: f, pts, meta, events, applied, boxes } = read(file),
    arr = f.map((r) => r.t),
    gaps = delta(arr),
    dt = delta(pts).map((v) => v / 1000);
  const quant = (l) => [0, 0.5, 0.95, 0.99, 1].map((q) => fmt(pct(l, q))).join('/');
  console.log(
    file,
    'draw',
    f.length,
    quant(gaps),
    'compositor',
    pts.length,
    quant(dt),
    'first,last',
    pts[0],
    pts.at(-1),
    'film',
    f.filter((r) => r.film).length,
  );
  console.log(
    'v',
    quant(f.map(vel)),
    'lens',
    quant(f.map(lens)),
    'fov',
    quant(f.map((r) => r.fov)),
    'y',
    quant(f.map((r) => r.local[1])),
    'sick',
    f.filter((r) => r.hp < 100).length,
  );
  console.log(
    'neighbours',
    quant(f.map((r) => r.people?.length || 0)),
    'soldiers',
    quant(f.map((r) => r.soldiers?.length || 0)),
    'boxes',
    Object.keys(boxes).length,
    'cars',
    Object.keys(boxes).filter((k) => k.startsWith('car')).length,
  );
  const transitions = f.filter((r, i) => r.body !== f[i - 1]?.body || r.stance !== f[i - 1]?.stance);
  console.log(
    'states',
    transitions
      .map((r) => fmt(r.t / 1000) + ' ' + r.stance + '/' + r.body)
      .join(' ')
      .slice(0, 700),
  );
  console.log(
    'body',
    events
      .slice(0, 10)
      .map(([t, e]) => [fmt(t / 1000), e.what, e.cause].join(':'))
      .join(' '),
  );
  console.log(
    'max stall',
    gaps
      .map((v, i) => [v, arr[i]])
      .sort((a, b) => b[0] - a[0])
      .slice(0, 4)
      .map(([v, t]) => fmt(t / 1000) + ' ' + fmt(v))
      .join(', '),
  );
}
