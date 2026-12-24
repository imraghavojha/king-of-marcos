// node tools/models/vehicles/riders.mjs [kind...] : seats people in every vehicle for preview.py and prints where their heads are. The work is in riders.ts.
import { createServer } from 'vite';
const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
try {
  const { seatAll } = await server.ssrLoadModule('/tools/models/vehicles/riders.ts');
  for (const kind of process.argv.slice(2).length ? process.argv.slice(2) : ['pickup', 'sedan', 'suburban', 'golfCart', 'bus']) console.log(`${kind}\n  ${seatAll(kind).join('\n  ')}`);
} finally { await server.close(); }
