// Makes the program that players download.
//   node tools/app/build.mjs                         for this computer
//   node tools/app/build.mjs --for mac-arm64,windows-x64,linux-x64     [--out dist-app] [--keep-game] [--zip]
// Needs `npm ci --prefix tools/app` once: Electron and its packager, with the checksums of the makers.
// The game in it is built apart from dist/: all three graphics levels, no lab, no test yards, no source maps.
import { createHash } from 'node:crypto';
import { signMac } from './sign-mac.mjs';
import { icons } from './icons.mjs';
import { execFileSync } from 'node:child_process';
import { chmodSync, constants, copyFileSync, cpSync, existsSync, linkSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build as bundle } from 'rolldown';
import { build } from 'vite';
import { loadRules, pack } from '../pack/pack.ts';
import { leaks } from './leaks.ts';
import { whole } from '../whole.ts';

const here = fileURLToPath(new URL('./', import.meta.url)), root = fileURLToPath(new URL('../../', import.meta.url)), args = process.argv.slice(2);
const option = (name, or) => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1]; };
const out = join(root, option('out', 'dist-app')), game = join(out, 'game'), code = join(out, 'program'), mine = `${process.platform === 'darwin' ? 'mac' : process.platform === 'win32' ? 'windows' : 'linux'}-${process.arch}`;
const need = createRequire(join(here, 'package.json')), version = JSON.parse(readFileSync(join(here, 'package.json'), 'utf8')).version;

/** What belongs to us only is cut out where it is loaded. If one of these lines changes, the build stops instead of letting it through. */
const cut = {
  name: 'for-players', enforce: 'pre',
  transform(text, id) {
    const at = (end) => id.split('?')[0].endsWith(end), swap = (from, to) => { if (!text.includes(from)) throw new Error(`tools/app/build.mjs has to be looked at again: ${id} has changed`); text = text.replace(from, to); };
    if (at('src/client/core/tape.ts')) return { code: 'export function localTape() {}', map: null };
    if (at('src/client/core/main.ts')) swap("void import('../lab/page.ts').then((lab) => lab.showLab(document.querySelector<HTMLElement>('#ui')!));", 'location.search = \'\';');
    else if (at('src/client/core/game.ts')) swap("await (await import('../lab/index.ts')).openLab(params, ui)", 'null as never');
    else if (at('src/client/combat/index.ts')) { swap("(await import('./bake/load.ts')).load(this,ctx)", 'undefined'); swap("const {Range}=await import('./range.ts');", 'const Range=null as never;'); }
    else if (at('content/missions/index.ts')) { const less = text.replace(/^ {2}'[\w-]+': \(\) => import\('\.\/yard\/.*\n/gm, ''); if (less === text || less.includes('./yard/')) throw new Error('The yards are listed in another way now'); text = less; } else return null;
    return { code: text, map: null };
  },
};
const licences = join(out, 'licences');
if (!args.includes('--package-only')) {
// A copy from git alone lacks the furniture of Arba, and Vite says nothing about it.
whole(root);
if (!args.includes('--keep-game') || !existsSync(join(game, 'packs/manifest.json'))) {
  await build({ root, logLevel: 'error', plugins: [cut], /* The simulation runs in workers, which Vite builds apart. */ worker: { format: 'es', plugins: () => [cut] }, build: { outDir: game, emptyOutDir: true, sourcemap: false } });
  const source = option('packs');
  if (source) {
    // Reuse the same verified content as the web build, with a shell and build ID of our own.
    const { files, shards, packs } = JSON.parse(readFileSync(join(source, 'manifest.json'), 'utf8'));
    const hash = data => createHash('sha256').update(data).digest('hex').slice(0, 32);
    const shell = readdirSync(game, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => {
      const path = join(f.parentPath, f.name);
      return { path: path.slice(game.length).replaceAll('\\', '/'), hash: hash(readFileSync(path)) };
    }).sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
    mkdirSync(join(game, 'packs'));
    for (const { id, size } of shards) {
      const path = join(source, id + '.pack'), bytes = readFileSync(path);
      if (bytes.length !== size || hash(bytes) !== id) throw Error('Bad game pack: ' + id);
      const into = join(game, 'packs', id + '.pack');
      // Packs are immutable and addressed by their content. Some Node builds silently copy instead of cloning.
      try { linkSync(path, into); }
      catch (error) {
        if (!['EXDEV', 'EPERM', 'ENOTSUP', 'EMLINK'].includes(error.code)) throw error;
        copyFileSync(path, into, constants.COPYFILE_FICLONE);
      }
    }
    const body = { files, shards, packs, shell };
    writeFileSync(join(game, 'packs/manifest.json'), JSON.stringify({ format: 1, build: hash(JSON.stringify(body)).slice(0, 16), ...body, local: 'all' }));
  } else {
    const rules = await loadRules();
    const manifest = await pack({ built: join(root, 'assets/built'), dist: game, reuse: option('reuse'), rules: { ...rules, exclude: [...rules.exclude, '^/menu/'] } });
    writeFileSync(join(game, 'packs/manifest.json'), JSON.stringify({ ...manifest, local: 'all' }));
    rmSync(join(game, 'sw.js'));
  }
}

// ---- The program: its window, and the room server as plain JavaScript ----
rmSync(code, { recursive: true, force: true }); mkdirSync(join(code, 'rooms'), { recursive: true });
await bundle({
  input: { rooms: join(here, 'rooms.mjs'), 'room-worker': join(root, 'server/room-worker.ts'), 'host-sim': join(root, 'server/host-sim.ts') }, platform: 'node', logLevel: 'warn',
  external: ['bufferutil', 'utf-8-validate'],
  plugins: [cut, { name: 'names', transform(text, id) {
    if (id.endsWith('server/lab.ts')) return { code: 'export async function handleLab(){return false}', map: null };
    if (!id.endsWith('server/main.ts')) return null;
    // The last part starts the server when this file is the program that was started. Here it never is.
    for (const [from, to] of [["new URL('./room-worker.ts'", "new URL('./room-worker.mjs'"], ["new URL('./host-sim.ts'", "new URL('./host-sim.mjs'"], ['if (process.argv[1] &&', 'if (false &&']]) { if (!text.includes(from)) throw new Error('server/main.ts has changed, tools/app/build.mjs has to be looked at again'); text = text.replace(from, to); }
    return { code: text, map: null };
  } }],
  output: { dir: join(code, 'rooms'), format: 'esm', entryFileNames: '[name].mjs', chunkFileNames: '[name]-[hash].mjs', minify: true },
});
const serverText = readFileSync(join(code, 'rooms/rooms.mjs'), 'utf8');
for (const entry of ['room-worker', 'host-sim']) {
  if (!serverText.includes('./' + entry + '.mjs') || !existsSync(join(code, 'rooms', entry + '.mjs')))
    throw Error('The packaged server cannot find ' + entry);
}
for (const file of ['main.cjs', 'preload.cjs']) cpSync(join(here, file), join(code, file), { recursive: true });
await icons(join(out, 'icon'));
cpSync(join(out, 'icon/icon.png'), join(code, 'icon.png'));
writeFileSync(join(code, 'package.json'), JSON.stringify({ name: 'king-of-marcos', productName: 'King of Marcos', version, main: 'main.cjs' }));

// ---- Everybody who has to be named ----
rmSync(licences, { recursive: true, force: true }); mkdirSync(licences, { recursive: true });
cpSync(join(root, 'LICENSE'), join(licences, 'King of Marcos.txt')); cpSync(join(root, 'CREDITS.md'), join(licences, 'Credits.md')); cpSync(join(root, 'tools/audio/CREDITS.md'), join(licences, 'Credits for sound and music.md'));
for (const name of ['three', '@dimforge/rapier3d-compat', 'meshoptimizer', 'three-mesh-bvh', 'ws', '@fontsource-variable/overpass']) {
  const folder = join(root, 'node_modules', name), file = readdirSync(folder).find((f) => /^licen[cs]e/i.test(f)); if (!file) throw new Error(`${name} has no licence file`);
  cpSync(join(folder, file), join(licences, `${name.split('/').pop()}.txt`));
}
const fonts = join(root, 'tools/city/heroes/square-fonts'); for (const f of readdirSync(fonts)) if (/^OFL-/.test(f)) cpSync(join(fonts, f), join(licences, `Font ${f.slice(4)}`));

const found = [...leaks(game, false, option('checked', join(out, '.checked'))), ...leaks(code), ...leaks(licences, true)];
if (found.length) { console.error(`Not packed. These do not belong into a download:\n  ${found.slice(0, 30).join('\n  ')}`); process.exit(1); }

for (const file of ['START.txt', 'start.sh']) cpSync(join(here, file), join(out, file));
}
if (args.includes('--prepare-only')) process.exit(0);

// ---- One folder for each system ----
const { packager } = await import(need.resolve('@electron/packager')), { flipFuses, FuseV1Options, FuseVersion } = need('@electron/fuses');
const NAME = 'King of Marcos', platforms = { mac: 'darwin', windows: 'win32', linux: 'linux' }, manifest = { mac: 'osx', windows: 'windows', linux: 'linux' };
/** The same bytes, not a second copy: links on this disk. A folder that is zipped or pushed holds them all the same. */
const link = (from, to) => { mkdirSync(to, { recursive: true }); for (const i of readdirSync(from, { withFileTypes: true })) { const a = join(from, i.name), b = join(to, i.name); if (i.isDirectory()) link(a, b); else linkSync(a, b); } };
for (const target of option('for', mine).split(',')) {
  const [system, arch] = target.split('-'), ready = join(out, target);
  if (!['mac-arm64', 'windows-x64', 'linux-x64'].includes(target)) throw Error('Unknown target: ' + target);
  const electronZipDir = option('electron-zips');
  if (electronZipDir) {
    const name = 'electron-v' + need('electron/package.json').version + '-' + platforms[system] + '-' + arch + '.zip';
    const sum = createHash('sha256').update(readFileSync(join(electronZipDir, name))).digest('hex');
    if (sum !== need('electron/checksums.json')[name]) throw Error('Bad Electron zip: ' + name);
  }
  rmSync(ready, { recursive: true, force: true });
  const [made] = await packager({
    dir: code, electronZipDir, out: join(out, 'work'), overwrite: true, quiet: true, platform: platforms[system], arch, electronVersion: need('electron/package.json').version, name: NAME, appVersion: version, asar: false, prune: false,
    icon: join(out, 'icon/icon'), appBundleId: 'game.kingofmarcos', appCategoryType: 'public.app-category.action-games', appCopyright: 'King of Marcos contributors, MIT License',
    extendInfo: { NSLocalNetworkUsageDescription: 'To play with friends in your home, the game connects to their computers.', LSMinimumSystemVersion: '13.0' }, usageDescription: {},
    win32metadata: { CompanyName: NAME, FileDescription: NAME, ProductName: NAME },
  });
  renameSync(made, ready);
  const app = join(ready, `${NAME}.app`), inside = system === 'mac' ? join(app, 'Contents/Resources') : join(ready, 'resources');
  // Inside the Mac's app, because macOS runs a freshly downloaded app from another place, without what lies beside it.
  link(game, join(inside, 'game'));
  await flipFuses(system === 'mac' ? app : join(ready, system === 'windows' ? `${NAME}.exe` : NAME), {
    version: FuseVersion.V1, resetAdHocDarwinSignature: false, [FuseV1Options.RunAsNode]: false, [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false, [FuseV1Options.EnableNodeCliInspectArguments]: false, [FuseV1Options.GrantFileProtocolExtraPrivileges]: false,
  });
  const names = join(ready, 'Licences'); mkdirSync(names); cpSync(licences, names, { recursive: true });
  for (const [from, to] of [['LICENSE', 'Electron.txt'], ['LICENSES.chromium.html', 'Chromium and what is in it.html']]) if (existsSync(join(ready, from))) renameSync(join(ready, from), join(names, to));
  if (!existsSync(join(names, 'Electron.txt'))) cpSync(join(here, 'node_modules/electron/LICENSE'), join(names, 'Electron.txt'));
  rmSync(join(ready, 'version'), { force: true });
  cpSync(join(out, 'START.txt'), join(ready, 'START.txt'));
  cpSync(join(out, 'START.txt'), join(ready, 'README.txt'));
  if (system === 'linux') { const helper = createHash('sha256').update(readFileSync(join(ready, 'chrome-sandbox'))).digest('hex');
    writeFileSync(join(ready, 'start.sh'), readFileSync(join(out, 'start.sh'), 'utf8').replace('@HELPER_SHA256@', helper)); chmodSync(join(ready, 'start.sh'), 0o755); }
  // No certificate. This signature only says that nothing in the app was changed since; without it an Apple chip does not start it.
  if (system === 'mac') signMac(app);
  if (args.includes('--zip')) {
    const zip = join(out, `king-of-marcos-${target}.zip`), tmp = zip + '.part.zip'; rmSync(tmp, { force: true });
    // Level 1: nearly everything in it is packed already. The .bin beside the packs are not: three of them go from 110 MB to 50.
    execFileSync('zip', ['-r', '-q', '-y', '-1', '-n', '.pack:.mp4:.webp', tmp, '.'], { cwd: ready });
    renameSync(tmp, zip);
  }
  console.log(`${target}: ${ready}`);
}
rmSync(join(out, 'work'), { recursive: true, force: true });
