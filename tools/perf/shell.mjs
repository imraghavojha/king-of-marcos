// Builds only the page's own code from a private source folder and joins it with the packs of a finished release, for clean
// comparisons: the same art and missions, only the code differs. Nothing is written to dist/ or to the release.
// node tools/perf/shell.mjs --src refs/perf/pass4/src --packs <release>/dist --out refs/perf/pass4/a
import { createHash } from 'node:crypto';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { join, resolve } from 'node:path';
import { build } from 'vite';
import { arguments_ } from '../bench/page.mjs';
const args = arguments_(), out = resolve(args.out), packs = resolve(args.packs);
if (!out.startsWith(resolve('refs/perf') + '/')) throw Error('Use a folder below refs/perf');
await build({ root: resolve(args.src), configFile: resolve(args.src, 'vite.config.ts'), logLevel: 'error', build: { outDir: out, emptyOutDir: true, sourcemap: 'hidden' } });
await mkdir(join(out, 'packs'), { recursive: true });
// Clones, not copies: they take no space on this disk.
for (const f of await readdir(join(packs, 'packs'))) await cp(join(packs, 'packs', f), join(out, 'packs', f), { mode: constants.COPYFILE_FICLONE });
await cp(join(packs, 'sw.js'), join(out, 'sw.js'));
const manifest = JSON.parse(await readFile(join(out, 'packs/manifest.json'))), hash = (data) => createHash('sha256').update(data).digest('hex').slice(0, 32);
const files = (await readdir(out, { recursive: true, withFileTypes: true })).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name).slice(out.length + 1)).filter((p) => !p.startsWith('packs') && !/\.map$/.test(p) && p !== 'sw.js').sort();
manifest.shell = await Promise.all(files.map(async (p) => ({ path: `/${p}`, hash: hash(await readFile(join(out, p))) })));
manifest.build = hash(JSON.stringify(manifest.shell) + manifest.build).slice(0, 16);
await writeFile(join(out, 'packs/manifest.json'), JSON.stringify(manifest));
console.log(manifest.build, files.length, 'page files');
