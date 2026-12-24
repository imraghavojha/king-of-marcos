// node tools/models/vehicles/riders.mjs [kind...] [only=0,1] [lower=.07] [name=pickup-low] : seats people in every vehicle for preview.py and prints where their heads are. The work is in riders.ts.
import { createServer } from 'vite';
const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
try {
  const { seatAll } = await server.ssrLoadModule('/tools/models/vehicles/riders.ts');
  const words = process.argv.slice(2), opt = Object.fromEntries(words.filter((w) => w.includes('=')).map((w) => w.split('='))), kinds = words.filter((w) => !w.includes('='));
  for (const kind of kinds.length ? kinds : ['pickup', 'sedan', 'suburban', 'golfCart', 'bus']) console.log(`${kind}\n  ${seatAll(kind, 0, opt.only ? opt.only.split(',').map(Number) : null, Number(opt.lower ?? 0), opt.name ?? kind).join('\n  ')}`);
} finally { await server.close(); }
