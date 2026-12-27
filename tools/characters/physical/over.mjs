// node --experimental-strip-types tools/characters/physical/over.mjs [seed=1] [n=30]   Over a low wall: how long he hangs there and whether it goes through him.
const { over } = await import('./over.ts'), rows = await over(+(process.argv[2] ?? 1), +(process.argv[3] ?? 30));
for (const past of [true, false]) { const R = rows.filter((x) => x.past === past), q = (k, p) => R.map((x) => x[k]).sort((a, b) => a - b)[Math.min(R.length - 1, Math.floor(R.length * p))]?.toFixed(2); console.log(past ? 'game behind it ' : 'game before it ', R.length, ...['hang', 'inside', 'deep', 'floats'].map((k) => `${k} ${q(k, 0.5)} · ${q(k, 0.9)} · ${q(k, 1)}`), 'over 0.6 s:', R.filter((x) => x.hang > 0.6).length); }
process.exit(0);
