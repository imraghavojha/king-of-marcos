// All seven habits, one seed: <mission> <act> <seed>
const { watch, HABITS, IMPATIENT } = await import('./lab/moments.ts'); const { levelFor } = await import('./lab/level.ts');
const [mission, act, seed] = [process.argv[2], process.argv[3], Number(process.argv[4])], level = (await levelFor(mission)) as any, only = process.argv[5];
for (const h of HABITS) if (!only || h === only) { const r = watch(mission, level, 'x', h as any, seed, act); console.log(`${mission} seed ${seed} ${h}: ${r.misses.length ? (h === IMPATIENT ? 'may miss' : 'MISSED') : 'saw it'} ${r.seen.map((x: any) => `${x.player ? '2nd ' : ''}${x.step} ${Math.round(x.good / x.ticks * 100)}`).join(', ')}${r.allowed.length ? ` (allowed ${r.allowed})` : ''}`); for (const m of r.misses) console.log('   ', m.what); }
