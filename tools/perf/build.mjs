// Keep the live build and the installer's dist/ untouched.
import { build } from 'vite';
import { pack, loadRules } from '../pack/pack.ts';
import { arguments_ } from '../bench/page.mjs';
import { resolve } from 'node:path';
import { readFile } from 'node:fs/promises';

const args = arguments_(), dist = resolve(args.dist ?? 'refs/perf/dist');
if (!dist.startsWith(resolve('refs/perf') + '/')) throw Error('Use a dedicated folder below refs/perf');
await build({ root: args.src, logLevel: 'warn', build: { outDir: dist, sourcemap: args.maps ? 'hidden' : false, emptyOutDir: true, ...(args.profile ? { minify: false } : {}) } });
const rules = args.rules ? JSON.parse(await readFile(args.rules)) : await loadRules();
await pack({ built: args.assets ?? 'assets/built', dist, rules });
