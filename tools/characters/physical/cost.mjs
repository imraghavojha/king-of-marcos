// node tools/characters/physical/cost.mjs : milliseconds for 1, 4 and 16 bodies. The machine is shared, so the median says more than the mean.
try { console.table(await (await import('./cost.ts')).cost('assets/built/characters/players')); } catch (e) { console.error(e); process.exitCode = 1; }
process.stdout.write('', () => process.exit(process.exitCode ?? 0)); // the engine keeps node awake
