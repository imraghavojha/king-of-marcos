import { observe } from '../stay/lens.mjs';
// No writes to the tree being measured. Only the initial conditions and a reference to the skinned actor change.
import { createServer } from 'node:http';
import { readFileSync, existsSync, realpathSync } from 'node:fs';
import { join } from 'node:path';

export async function serve(root, fixture, cacheDir) {
  const dist = join(root, 'dist');
  const packed = existsSync(join(dist, 'packs/manifest.json')) && !existsSync(join(root, 'vite.config.ts'));
  const prepare = (source, worker) => {
    if (!worker) return source.replace('this.rig.write(', '(globalThis.__rigActors??=new Map()).set(this.id,this),this.rig.write(');
    if (!fixture.at) return source;
    const { at, yaw, setup = [] } = fixture;
    const patch = JSON.stringify({ start: at, starts: [at], yaw });
    const act = (id) => (fixture.danger ? ',acts:' + id + '.acts.map((a,i)=>i?a:{...a,pace:"run",arrive:[...a.arrive,{signal:"horn"}]})' : '');
    const adjust = (id) => '{...' + id + ',...' + patch + act(id) + ',setup:[...(' + id + '.setup??[]),...' + JSON.stringify(setup) + ']}';
    return packed
      ? source.replace(/(config\.campaign\),.*?\{mission:)(\w+)(,ground:)/s, (_, a, id, b) => a + adjust(id) + b)
      : source.replace('{ mission, ground,', '{ mission: ' + adjust('mission') + ', ground,');
  };
  if (!packed) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      root,
      cacheDir,
      resolve: { dedupe: ['three'] },
      optimizeDeps: { exclude: ['three'] },
      logLevel: 'error',
      server: {
        forwardConsole: false,
        watch: null,
        host: '127.0.0.1',
        port: 0,
        strictPort: false,
        hmr: false,
        fs: { allow: [root, realpathSync(join(root, 'assets/built')), realpathSync(join(root, 'node_modules'))] },
      },
      plugins: [
        {
          name: 'rig',
          enforce: 'pre',
          transform(code, id) {
            if (fixture.stay) { const seen = observe(code, id); if (seen) return seen; }
            if (id.endsWith('/characters/players/index.ts')) return prepare(code, false);
            if (id.includes('/core/solo-worker.ts')) return prepare(code, true);
          },
        },
      ],
    });
    await vite.listen();
    return { port: vite.httpServer.address().port, close: () => vite.close() };
  }
  const { StaticSite } = await import(join(root, 'server/static.ts'));
  const site = new StaticSite(dist);
  await site.index();
  const server = createServer((req, res) => {
    if (/^\/assets\/(players|solo-worker)-[\w-]+\.js$/.test(req.url)) {
      const js = readFileSync(join(dist, req.url), 'utf8');
      res.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store', 'Cross-Origin-Embedder-Policy': 'require-corp' });
      res.end(prepare(js, req.url.includes('solo-worker')));
      return;
    }
    site.handle(req, res).catch(() => res.destroy());
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {
    port: server.address().port,
    close() {
      server.closeAllConnections();
      server.close();
    },
  };
}
