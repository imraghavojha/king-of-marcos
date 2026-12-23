// node tools/pack/build.mjs            Builds the game and its packs into dist/.
// node tools/pack/build.mjs --zip      Also makes dist/king-of-marcos-<tier>.zip, a folder to play from. [--tier low|medium|high]
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { loadRules, pack } from './pack.ts';
import { makeZip } from './zip.ts';

const root = fileURLToPath(new URL('../../', import.meta.url)), args = process.argv.slice(2);
// Never let a previous build's hashed chunks enter the new offline shell.
await build({ root, logLevel: 'warn', build: { emptyOutDir: true } });
await pack({ built: `${root}assets/built`, dist: `${root}dist`, rules: await loadRules() });
if (args.includes('--zip')) {
  const at = args.indexOf('--tier'), tier = at < 0 ? 'medium' : args[at + 1];
  if (!['low', 'medium', 'high'].includes(tier)) throw new Error('--tier must be low, medium or high');
  await makeZip({ dist: `${root}dist`, tier });
}
