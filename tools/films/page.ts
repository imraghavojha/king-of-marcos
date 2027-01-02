// A page nobody sees: enough of a browser for the game's own stage, players and camera to run in Node. Nothing is drawn, but everything stands where it
// would be drawn. Import this before anything of src/client.
import { registerHooks } from 'node:module';
import { Blob } from 'node:buffer';
import { readFileSync } from 'node:fs';

// What Vite does for the browser: an imported picture is its address, and a glob is a list of files. Here nobody looks at either.
registerHooks({
  load(url, context, next) {
    if (/\.(png|webp|jpg|glb|bin|gz|wasm|css|ktx2|mp3|ogg)(\?|$)|\?(url|raw|worker)/.test(url)) return { format: 'module', source: 'export default ""', shortCircuit: true };
    if (/\.json(\?|$)/.test(url)) return { format: 'module', source: `export default ${readFileSync(new URL(url), 'utf8')}`, shortCircuit: true };
    const file = next(url, context), plain = url.includes('.mjs'), text = /\/src\/client\/|\/tools\/city\//.test(url) ? String(file.source ?? '') : '';
    return text.includes('import.meta.') ? { ...file, source: (plain ? text.replaceAll('import.meta.glob(', 'globalThis.filesLike(') : text.replaceAll('import.meta.glob', '((..._: unknown[]) => ({}))')).replaceAll('import.meta.env', plain ? '({})' : '({} as Record<string, string>)').replaceAll('import.meta.hot', plain ? 'undefined' : '(undefined as undefined | { accept(): void; dispose(f: () => void): void; data: any })') } : file;
  },
});

/** The heroes of the city find no files and stay away: drawing a whole interior takes a minute, and the simulation knows their walls and furniture anyway. */
(globalThis as unknown as Record<string, unknown>).filesLike = () => ({});

class Canvas {
  width: number; height: number;
  constructor(w = 64, h = 64) { this.width = w; this.height = h; }
  getContext(): any { const own: Record<string | symbol, unknown> = { canvas: this, getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) }; return new Proxy(own, { get: (_, k) => own[k] ?? nothing, set: (_, k, v) => ((own[k] = v), true) }); }
}
/** Answers to everything and does nothing. */
export const nothing: any = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k === 'width' || k === 'height' ? 64 : nothing), apply: () => nothing, set: () => true });

/** An element that remembers what was written on it: the film says there how dark it is and what is being said. */
export class Element {
  className = ''; textContent = ''; style: Record<string, string> = {}; children: Element[] = []; names = new Set<string>();
  classList = {
    add: (n: string) => void this.names.add(n), remove: (n: string) => void this.names.delete(n), contains: (n: string) => this.names.has(n),
    toggle: (n: string, on = !this.names.has(n)) => (on ? this.names.add(n) : this.names.delete(n), on),
  };
  width = 64; height = 64;
  getContext() { return nothing; }
  append(...all: Element[]) { this.children.push(...all); }
  appendChild(one: Element) { this.children.push(one); return one; }
  remove() {} setAttribute() {} addEventListener(..._: [string?, (() => void)?]) {} removeEventListener() {}
  querySelector() { return null; }
  /** The first one of this name below it. */
  find(name: string): Element | undefined { for (const c of this.children) { if (c.className === name) return c; const f = c.find?.(name); if (f) return f; } return undefined; }
}
/** A picture file is there as soon as somebody asks for it. */
class Picture extends Element {
  private heard: (() => void) | null = null;
  override addEventListener(...[what, then]: [string?, (() => void)?]) { if (what === 'load' && then) this.heard = then; }
  set src(_: string) { setImmediate(() => this.heard?.call(this)); }
}
const world = globalThis as unknown as Record<string, unknown>;
world.document = { head: new Element(), documentElement: nothing, body: nothing, querySelector: () => null, createElement: () => new Element(), createElementNS: () => new Picture(), addEventListener() {}, removeEventListener() {} };
world.window = globalThis;
world.addEventListener ??= () => {}; world.removeEventListener ??= () => {};
world.requestAnimationFrame ??= () => 0;
world.matchMedia ??= () => ({ matches: false, addEventListener() {} });
world.OffscreenCanvas = Canvas; world.Blob ??= Blob;
world.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
world.createImageBitmap = async (b: { width?: number; height?: number }, o?: { resizeWidth?: number; resizeHeight?: number }) => ({ width: o?.resizeWidth ?? b.width ?? 64, height: o?.resizeHeight ?? b.height ?? 256, close() {} });

// A file beside the code is read from the disk.
const net = globalThis.fetch;
world.fetch = async (u: string | URL, ...rest: [RequestInit?]) => (String(u).startsWith('file:') ? new Response(Uint8Array.from(readFileSync(new URL(u)))) : net(u, ...rest));
