// node tools/characters/physical/many.mjs [crowd|slow|long|mixed]   Many deaths at once and one after the other, through the same door as the game. Ends with 1 when a body is lost, stuck or left out of the picture.
try {
  // slow, 20 s: the last one is shot at 12.1 s, and a body needs up to 7.5 s until it lies still, with either walk. 18 s only did as long as the last one was a quick one.
  const { many } = await import('./soldiers.ts'), runs = { crowd: [20, 0.4, 9], slow: [30, 12, 20], long: [60, 20, 27], mixed: [40, 14, 20] }, name = process.argv[2] ?? 'crowd', [n, over, seconds] = runs[name];
  
  // mixed: pushes, shots, blasts and "up" by chance, several in one tick, and often in the tick before he dies, far from the middle of the world.
  let c = 7 + 131 * Number(process.argv[3] ?? 4); const chance = () => (c = (c * 16807) % 2147483647) / 2147483647, pick = (a) => a[Math.floor(chance() * a.length)];
  const mixed = (f, men, bodies) => { if (!f) for (const m of men) { m.position[0] += 1458; m.position[2] -= 241; } for (const [i, m] of men.entries()) if (m.alive && chance() < (Math.round(30 + i / men.length * over * 60) - f === 1 ? 0.8 : 0.004)) for (let k = 1 + Math.floor(chance() * 4); k > 0; k--) {
    const a = chance() * 6.28, v = pick([1, 2.9, 3.7, 7.5, 10, 14]), p = m.position; bodies.event({ type: 'body', who: m.id, what: pick(['stagger', 'stagger', 'shove', 'kneel', 'fall', 'drop', 'up']), part: pick(['torso', 'head', 'armL', 'armR', 'legL', 'legR']), cause: pick(['bullet', 'bullet', 'blast', 'hands']), push: [Math.sin(a) * v, chance() < 0.2 ? chance() * 4 : 0, Math.cos(a) * v], ticks: pick([0, 6, 14, 60]), metres: chance() * 0.7, at: chance() < 0.7 ? [p[0] + chance() - 0.5, chance() * 1.8, p[2] + chance() - 0.5] : undefined }, m, f / 60 + 3, f - 1); } };
  const r = await many(n, over, seconds, name === 'mixed' ? mixed : name === 'crowd' ? (f, men, bodies, crowd) => { if (f === 70) { crowd.outfits[men[2].slot] = null; men[5].slot = -1; } } : undefined);
  console.log(name, JSON.stringify(r)); if (r.lost || r.stuck || r.busy || r.gaps.length || r.most > 12) process.exitCode = 1;
} catch (e) { console.error(e); process.exitCode = 1; }
process.stdout.write('', () => process.exit(process.exitCode ?? 0)); // the engine keeps node awake
