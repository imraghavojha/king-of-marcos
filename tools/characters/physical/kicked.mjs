// node --experimental-strip-types tools/characters/physical/kicked.mjs [levy,knight,...] [folder for sheets]   Kicked by the simulation: how a soldier falls and gets up. Number 3 is one of those who shake their heads.
import { gait } from '../../../src/shared/gait.ts';
gait.on = true; const { kicked } = await import('./kicked.ts'), rows = [], sheets = process.argv[3] || undefined; for (const who of (process.argv[2] ?? 'levy,manAtArms,knight,spearman').split(',')) { rows.push(await kicked(who, { id: 1, sheets })); rows.push(await kicked(who, { id: 3, stays: true, sheets })); }
console.table(rows); process.stdout.write('', () => process.exit(0));
