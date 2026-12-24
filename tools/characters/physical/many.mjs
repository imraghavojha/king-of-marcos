// node tools/characters/physical/many.mjs [crowd|slow|long]   Many deaths at once and one after the other, through the same door as the game. Ends with 1 when a body is lost, stuck or left out of the picture.
try {
  const { many } = await import('./soldiers.ts'), runs = { crowd: [20, 0.4, 9], slow: [30, 12, 18], long: [60, 20, 27] }, name = process.argv[2] ?? 'crowd', [n, over, seconds] = runs[name];
  const r = await many(n, over, seconds, name === 'crowd' ? (f, men, bodies, crowd) => { if (f === 70) { crowd.outfits[men[2].slot] = null; men[5].slot = -1; } } : undefined);
  console.log(name, JSON.stringify(r)); if (r.lost || r.stuck || r.busy || r.gaps.length || r.most > 12) process.exitCode = 1;
} catch (e) { console.error(e); process.exitCode = 1; }
process.stdout.write('', () => process.exit(process.exitCode ?? 0)); // the engine keeps node awake
