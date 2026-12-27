// node --experimental-strip-types tools/characters/physical/bars.mjs [kinds, by commas] [n=16] [seed=1] [only=-1]   LOG=1 what he did
import { gait } from '../../../src/shared/gait.ts';
gait.on = true; const { bars, table } = await import('./bars.ts');
for (const kind of (process.argv[2] ?? 'throw,dead,push,wall').split(',')) { const rows = await bars(kind, +(process.argv[3] ?? 16), +(process.argv[4] ?? 1), undefined, +(process.argv[5] ?? -1)); console.log(kind); console.table(rows); console.log(kind, 'least · middle · most', JSON.stringify(table(rows)).replace(/"/g, '')); }
process.stdout.write('', () => process.exit(0));
