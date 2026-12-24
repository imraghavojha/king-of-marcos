// node tools/lean/pilot.mjs out.js : the pilot as one plain script.
import { build } from 'vite'; import { resolve, basename, dirname } from 'node:path';
const out = resolve(process.argv[2]); await build({ configFile: false, logLevel: 'error', build: { outDir: dirname(out), emptyOutDir: false, target: 'es2023', minify: true, lib: { entry: 'tools/lean/pilot.ts', formats: ['iife'], name: 'pilot', fileName: () => basename(out) } } });
