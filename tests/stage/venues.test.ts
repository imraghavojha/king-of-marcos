// Every mission asks for its houses by the names of its places. Once a place in mission 10 was renamed, and the square, the courthouse and the
// shop windows were gone, on every machine, and only a laptop told. So: the venues of all sixteen on their real levels, with their real places.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import test from 'node:test';
import * as T from 'three/webgpu';
import type { ClientContext } from '../../src/client/core/context.ts';

// What Vite does for the browser: an imported picture is its address, and a glob is a list of files. Here nobody looks at either.
registerHooks({
  load(url, context, next) {
    // The houses themselves are somebody else's and need a browser. Here each of them only says that it stands, whatever it is asked.
    if (url.includes('/tools/city/heroes/')) {
      const text = readFileSync(new URL(url), 'utf8');
      if (/\.json$/.test(url)) return { format: 'module', source: `export default ${text}`, shortCircuit: true };
      const names = new Set([...text.matchAll(/export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+(\w+)/g)].map((m) => m[1])), slugs = /export[^;]*\bSLUGS\b/.test(text) && (names.delete('SLUGS'), true);
      return { format: 'module', shortCircuit: true, source: `const n = new Proxy(function () {}, { get: (_, k) => (k === 'then' ? undefined : k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : n), apply: () => n, set: () => true });
        ${[...names].map((k) => `export const ${k} = n;`).join(' ')} ${slugs ? "export const SLUGS = ['courthouse', 'square-east'];" : ''} export default n;` };
    }
    if (/\.(png|webp|jpg|glb|bin|gz|wasm|css|ktx2|mp3|ogg)(\?|$)|\?(url|raw|worker)/.test(url)) return { format: 'module', source: 'export default ""', shortCircuit: true };
    const file = next(url, context), text = url.includes('/src/client/') ? String(file.source ?? '') : '';
    return text.includes('import.meta.') ? { ...file, source: text.replaceAll('import.meta.glob', '((..._: unknown[]) => ({}))').replaceAll('import.meta.env', '({} as Record<string, string>)').replaceAll('import.meta.hot', '(undefined as undefined | Record<string, () => void>)') } : file;
  },
});
const skip = existsSync('assets/built/city/buildings/index.json') ? false : 'the city is not built here';
test('the houses of all sixteen missions find the places they are asked for', { skip }, async () => {
  class Canvas {
    width: number;
    height: number;
    constructor(w: number, h: number) { this.width = w; this.height = h; }
    getContext() { return { canvas: this, drawImage() {}, getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) }; }
  }
  const world = globalThis as unknown as Record<string, unknown>;
  /** Answers to everything and does nothing: a page nobody sees. */
  const nothing: unknown = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k === 'width' || k === 'height' ? 64 : nothing), apply: () => nothing, set: () => true });
  world.document = { head: nothing, documentElement: nothing, querySelector: () => null, createElement: () => Object.assign(new Canvas(64, 64), { getContext: () => nothing, style: {}, append() {}, remove() {}, classList: nothing, setAttribute() {} }), addEventListener() {}, body: nothing };
  world.window = globalThis;
  world.addEventListener ??= () => {};
  world.removeEventListener ??= () => {};
  world.requestAnimationFrame ??= () => 0;
  world.matchMedia ??= () => ({ matches: false, addEventListener() {} });
  world.OffscreenCanvas = Canvas;
  world.createImageBitmap = async (b: { width?: number; height?: number }, o?: { resizeWidth?: number; resizeHeight?: number }) => ({ width: o?.resizeWidth ?? b.width ?? 64, height: o?.resizeHeight ?? b.height ?? 256, close() {} });
  const [{ Venues }, { levelFor }, { Game }] = await Promise.all([import('../../src/client/stage/venues.ts'), import('../../tools/lab/level.ts'), import('../../src/sim/index.ts')]);
  const { CAMPAIGN } = await import('../../content/missions/index.ts'), ids = CAMPAIGN;
  assert.equal(ids.length, 16);
  world.fetch = async () => new Response(new ArrayBuffer(0));
  const file = async (path: string) => Uint8Array.from(readFileSync(new URL('../../assets/built/' + path, import.meta.url))).buffer;
  const warn = console.warn; console.warn = () => {};
  for (const id of ids) {
    const options = (await levelFor(id))(), { mission } = options, missed = new Set<string>();
    // Whoever asks for a place that is not there gets nothing, as in the game, and is written down.
    const areas = new Proxy(mission.areas, { get: (all, name: string) => { if (typeof name === 'string' && !(name in all)) missed.add(name); return all[name as keyof typeof all]; } });
    const { world } = new Game({ seed: 1, players: [{ id: 0, character: 'aadin' }], difficulty: 'easy' } as never, options), scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1.7, 0.1, 500);
    const ctx = { tier: 'high', scene, camera, local: null, params: new URLSearchParams('play'), ui: nothing, renderer: { backend: { isWebGPUBackend: true, get: () => ({}) } }, environment: { hour: 7, wetness: 0.3 }, level: { mission: { ...mission, areas }, world }, snapshot: null, previous: null, alpha: 1, assets: { ensure: async () => {}, buffer: file, json: async (p: string) => JSON.parse(new TextDecoder().decode(await file(p))) } } as unknown as ClientContext;
    const error = await new Venues().init(ctx).then(() => null, (e: Error) => e);
    assert.equal(error, null, `${id}: ${error?.message} ${error?.stack?.split('\n').find((l) => l.includes(' at '))?.trim()}. Places it asked for that are not there: ${[...missed].join(', ') || 'none'}`);
  }
  console.warn = warn;
});
