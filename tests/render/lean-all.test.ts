// Low draws every man the game holds in view, in every act of all sixteen missions. Once, every army replaced the one before it, and in the
// stadium only the stand was drawn and not one of the 73 soldiers, for weeks, because every other test looks at one army alone.
// The real mission runs, the real modules of the page work on it, and the real lean renderer draws, only its chip is a list of what it was told.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import * as T from 'three/webgpu';
import type { ClientContext, ClientModule } from '../../src/client/core/context.ts';
import type { SoldierView, Snapshot, Vec3 } from '../../src/shared/types.ts';

registerHooks({
  load(url, context, next) {
    if (/\.(png|webp|jpg|glb|bin|gz|wasm|css|ktx2|mp3|ogg)(\?|$)|\?(url|raw|worker)/.test(url)) return { format: 'module', source: 'export default ""', shortCircuit: true };
    const file = next(url, context), text = url.includes('/src/client/') ? String(file.source ?? '') : '';
    return text.includes('import.meta.') ? { ...file, source: text.replaceAll('import.meta.glob', '((..._: unknown[]) => ({}))').replaceAll('import.meta.env', '({} as Record<string, string>)').replaceAll('import.meta.hot', '(undefined as undefined | Record<string, () => void>)') } : file;
  },
});
const built = (path: string) => new URL('../../assets/built/' + path, import.meta.url), needs = ['lean/men.json', 'lean/men.bin', 'characters/army/army.json'].filter((f) => !existsSync(built(f)));
const only = process.env.MISSIONS?.split(',');

/** Answers to everything and does nothing: a page nobody sees. */
const nothing: unknown = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k === 'width' || k === 'height' ? 64 : nothing), apply: () => nothing, set: () => true });
class Canvas {
  width: number; height: number; style = {}; classList = nothing;
  constructor(w = 64, h = 64) { this.width = w; this.height = h; }
  getContext(kind: string) { return kind === 'webgl2' ? chip : new Proxy({ canvas: this } as Record<string, unknown>, { get: (own, k) => { if (typeof k !== 'string') return undefined; const pixels = (_x: number, _y: number, w = 4, h = 4) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }); return own[k] ?? (k === 'getImageData' ? pixels : k === 'createImageData' ? (w: number, h: number) => pixels(0, 0, w, h) : k === 'measureText' ? () => ({ width: 8 }) : /Gradient|Pattern/.test(k) ? () => nothing : () => {}); } }); }
  addEventListener() {} append() {} remove() {} setAttribute() {}
}
/** The chip: every name in capitals is a number, everything it makes is a thing, every question has a good answer. What men are drawn is written down. */
const names = new Map<string, number>(); let bound: unknown = null; const drawn: { vao: unknown; first: number; count: number; copies: number }[] = [];
const chip = new Proxy({} as Record<string, unknown>, { get(own, key) {
  if (typeof key !== 'string') return undefined; if (key in own) return own[key];
  if (/^[A-Z][A-Z0-9_]+$/.test(key)) { if (!names.has(key)) names.set(key, 1000 + names.size); return names.get(key); }
  if (key === 'getExtension') return (name: string) => name === 'WEBGL_multi_draw' ? {
    multiDrawElementsWEBGL() {},
    multiDrawElementsInstancedWEBGL(mode: number, counts: Int32Array, at: number, type: number, offsets: Int32Array, start: number, copies: Int32Array, from: number, n: number) {
      for (let i = 0; i < n; i++) chip.drawElementsInstanced(mode, counts[at + i], type, offsets[start + i], copies[from + i]);
    },
  } : new Proxy({}, { get: (_, k) => (/^[A-Z]/.test(String(k)) ? 1 : () => 0) });
  const f = key === 'bindVertexArray' ? (v: unknown) => { bound = v; } : key === 'drawElementsInstanced' ? (_m: number, count: number, _t: number, at: number, copies: number) => { drawn.push({ vao: bound, first: at / 4, count, copies }); }
    : /^create|^fenceSync/.test(key) ? () => ({ key }) : key === 'getProgramParameter' || key === 'getShaderParameter' ? () => true : key === 'getUniformLocation' ? (_p: unknown, name: string) => ({ name }) : key === 'getParameter' ? () => 16384 : key === 'getQueryParameter' ? () => 0 : key === 'checkFramebufferStatus' ? () => names.get('FRAMEBUFFER_COMPLETE') : () => 0;
  return (own[key] = f);
} }) as unknown as WebGL2RenderingContext;

/** Whoever has an army of his own, and what it was given last. Written down where it comes in, before anything decides who is shown. */
const told = new Map<object, { view: SoldierView | null; ctx: ClientContext }>();
const REACH = 250, NEAR = 0.9, /** Hounds are drawn as things, not as men. */ HOUND = 10;

async function page() {
  const world = globalThis as unknown as Record<string, unknown>;
  world.document = { head: nothing, documentElement: nothing, querySelector: () => null, querySelectorAll: () => [], createElement: () => new Canvas(), createElementNS: () => new Canvas(), addEventListener() {}, body: nothing, hidden: false }; world.window = globalThis;
  for (const k of ['addEventListener', 'removeEventListener']) world[k] ??= () => {}; world.requestAnimationFrame ??= () => 0; world.matchMedia ??= () => ({ matches: false, addEventListener() {} }); world.OffscreenCanvas = Canvas; world.devicePixelRatio = 1; world.location ??= { search: '', href: 'http://x/' };
  world.createImageBitmap = async (b: { width?: number; height?: number }, o?: { resizeWidth?: number; resizeHeight?: number }) => ({ width: o?.resizeWidth ?? b.width ?? 64, height: o?.resizeHeight ?? b.height ?? 256, close() {} });
  world.Image ??= class { decode = async () => {}; }; world.HTMLImageElement ??= class {}; world.ImageBitmap ??= class {}; world.Worker ??= class { postMessage() {} terminate() {} addEventListener() {} }; world.HTMLCanvasElement ??= Canvas; world.ImageData ??= class { data; width; height; constructor(d: Uint8ClampedArray, w: number, h: number) { this.data = d; this.width = w; this.height = h; } };
  const [session, { levelFor }, { acts }, lean, characters, stage, { Army }, { StandIn }, { worldQuery }] = await Promise.all([import('../../src/lab/session.ts'), import('../../tools/lab/level.ts'), import('../../src/lab/adapter.ts'), import('../../src/client/lean/module.ts'), import('../../src/client/characters/index.ts'), import('../../src/client/stage/index.ts'), import('../../src/client/characters/army/index.ts'), import('../../src/client/lean/stand-in.ts'), import('../../src/client/core/level.ts')]);
  const plain = Army.prototype.update; Army.prototype.update = function (dt, ctx) { told.set(this, { view: ctx.snapshot?.soldiers ?? null, ctx }); return plain.call(this, dt, ctx); };
  return { ...session, levelFor, acts, lean, characters, stage, StandIn, worldQuery };
}
let loaded: ReturnType<typeof page> | undefined; for (const k of ['error', 'warn'] as const) console[k] = () => {};

const read = async (path: string) => { const d = readFileSync(built(path)); return d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) as ArrayBuffer; };
export interface Missing { act: string; tick: number; look: number; wanted: number; drawn: number; empty: number; first: string }

/** One act: the player stands where it begins and looks around. */
async function look(mission: string, act: string, level: unknown, ticks: number[], said: string[]): Promise<{ missing: Missing[]; most: number; armies: number }> {
  const { Session, lean, characters, stage, StandIn, worldQuery } = await (loaded ??= page()); told.clear();
  const four = ['raghav', 'raghav', 'raghav', 'raghav'].map((character, id) => ({ id, character, name: '' })), session = new Session({ mission, act, seed: 1, players: four, difficulty: 'regular' } as never, level as never), idle = { seq: 0, moveX: 0, moveZ: 0, yaw: 0, pitch: 0, buttons: 0 }, step = () => session.step(four.map(() => idle) as never).snapshot;
  let snapshot: Snapshot = step(); const canvas = new Canvas(1280, 720), renderer = new StandIn(canvas as never), scene = new T.Scene(), camera = new T.PerspectiveCamera(75, 16 / 9, 0.1, 2000); camera.rotation.order = 'YXZ'; const { world } = session.game;
  const ctx = { tier: 'low', scene, camera, local: null, params: new URLSearchParams(`lean&loose&play&share=1&ahead=0&mission=${mission}`), ui: nothing, renderer, transport: { playerId: 0, latencyMs: 0, send() {} }, environment: { weather: 'clear', hour: 9, day: 363, wetness: 0, snow: 0, wind: [1, 0, 0.3] }, level: { mission: session.game.mission, world }, snapshot, previous: snapshot, alpha: 1, draw: null, assets: { ensure: async () => {}, prepare: async () => {}, has: (p: string) => existsSync(built(p)), buffer: read, json: async (p: string) => JSON.parse(new TextDecoder().decode(await read(p))), texture: async () => new T.Texture(), image: async () => ({ width: 4, height: 4, close() {} }), url: async (p: string) => p }, world: worldQuery(world) } as unknown as ClientContext;
  const modules: ClientModule[] = [lean.create(), characters.create(), stage.create()]; for (const m of modules) await m.init(ctx);
  const own = (modules[0] as unknown as { lean: { crowd: { table: Float32Array; live: Float32Array; rows: number; groups: { kind: number; level: number; first: number; count: number }[]; info: { kinds: { levels: [number, number][] }[] } } | null; menVao: unknown } }).lean, missing: Missing[] = []; let most = 0;
  const at = new T.Vector3(), frustum = new T.Frustum(), m = new T.Matrix4(), ball = new T.Sphere(at, 0.3);
  for (const until of ticks) {
    while (snapshot.tick < until) { ctx.previous = snapshot; ctx.snapshot = snapshot = step(); }
    // Where the most men are, seen from the player: straight at them, then a quarter turn at a time.
    const me = snapshot.players[0].position, eye: Vec3 = [me[0], me[1] + 1.7, me[2]], v = snapshot.soldiers; let yaw = snapshot.players[0].yaw, best = Infinity; for (let i = 0; i < v.count; i++) { const d = Math.hypot(v.x[i] - eye[0], v.z[i] - eye[2]); if (d > 4 && d < best) { best = d; yaw = Math.atan2(eye[0] - v.x[i], eye[2] - v.z[i]); } }
    for (let turn = 0; turn < 4; turn++) {
      camera.position.set(eye[0], eye[1] + 6, eye[2]); camera.rotation.set(-0.14, yaw + turn * Math.PI / 2, 0); camera.updateMatrixWorld();
      for (let n = 0; n < 2; n++) { drawn.length = 0; for (const x of modules) x.update?.(1 / 30, ctx); scene.updateMatrixWorld(); ctx.draw?.(); }
      const crowd = own.crowd, places: Vec3[] = []; if (crowd) for (let r = 0; r < crowd.rows; r++) { const [x, y, z, k, c, s, f] = crowd.table.subarray(r * 12); if (f >= 0) places.push([x, y, z]); else { const b = (-1 - f) * 480 + 36, l = crowd.live, q = [0, 1, 2].map((i) => (l[b + i * 4 + 1] * 1.2 + l[b + i * 4 + 3]) * k); places.push([x + q[0] * c + q[2] * s, y + q[1] - 1.2, z + q[2] * c - q[0] * s]); } }
      // Rows whose clothes are a mesh with nothing in it, and rows the chip was not told to draw.
      let empty = 0; if (crowd) for (const g of crowd.groups) { const [first, count] = crowd.info.kinds[g.kind].levels[g.level]; if (!count || !drawn.some((d) => d.vao === own.menVao && d.first === first && d.count === count && d.copies === g.count)) empty += g.count; }
      frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); let wanted = 0, lost = 0, first = '';
      // Each man in view needs a row of his own within his room. Riders, and whoever lies about or works, may be a step away from their place, the crew of an engine stands at its handle.
      const men: { x: number; z: number; far: number; room: number; who: string }[] = [];
      for (const { view } of told.values()) if (view) for (let i = 0; i < view.count; i++) {
        if (view.unit[i] === HOUND) continue; at.set(view.x[i], view.y[i] + 1, view.z[i]); const far = at.distanceTo(camera.position); if (far > REACH || !frustum.intersectsSphere(ball)) continue; wanted++;
        men.push({ x: at.x, z: at.z, far, room: view.engine?.[i] ? 7 : view.anim[i] >= 11 || view.flags[i] & 8 ? 2.6 : NEAR, who: `${view === v ? 'the army' : 'a stage'}, unit ${view.unit[i]}, anim ${view.anim[i]}, flags ${view.flags[i]}` });
      }
      // In a thick crowd a neighbour may have taken the only row that fits: then he moves on to another one, if there is one (Kuhn's pairing).
      const owner = new Int32Array(places.length).fill(-1), fits = men.map((w) => places.map((p, i) => [Math.hypot(p[0] - w.x, p[2] - w.z), i]).filter(([d]) => d < w.room).sort((a, b) => a[0] - b[0]).map(([, i]) => i));
      const seat = (k: number, asked: Set<number>): boolean => { for (const i of fits[k]) if (owner[i] < 0) { owner[i] = k; return true; } for (const i of fits[k]) { if (asked.has(i)) continue; asked.add(i); if (seat(owner[i], asked)) { owner[i] = k; return true; } } return false; };
      men.forEach((w, k) => { if (!seat(k, new Set())) { lost++; first ||= `${w.who} at ${w.x.toFixed(1)} ${w.z.toFixed(1)}, ${w.far.toFixed(0)} m off`; } });
      most = Math.max(most, wanted); if (lost || empty) missing.push({ act, tick: snapshot.tick, look: turn, wanted, drawn: wanted - lost, empty, first });
    }
  }
  const armies = told.size; if (process.env.SAY) said.push(`${mission} ${act}: ${most} men in view at most, ${armies} armies`); return { missing, most, armies };
}

const { CAMPAIGN } = await import('../../content/missions/index.ts');
for (const mission of CAMPAIGN as readonly string[]) test(`Low draws every man in view: ${mission}`, { skip: needs.length ? `not built here: ${needs.join(', ')}` : only && !only.some((o) => mission.startsWith(o)) ? 'not asked for' : false }, async (t) => {
  // A process of its own for each mission: what a page holds stays in memory until the process ends, and after four missions nothing was left.
  if (!only) { const { NODE_TEST_CONTEXT: _, ...env } = process.env, child = spawn(process.execPath, [...process.execArgv.filter((a) => !a.startsWith('--test')), '--test', fileURLToPath(import.meta.url)], { env: { ...env, MISSIONS: mission } }); let text = ''; for (const s of [child.stdout, child.stderr]) s.on('data', (d) => { text += d; }); const code = await new Promise((done) => child.on('exit', done)); assert.equal(code, 0, text.slice(-4000)); return; }
  const { levelFor, acts } = await (loaded ??= page()), make = await levelFor(mission), said: string[] = [], bad: string[] = []; let most = 0;
  for (const { id } of acts(make().mission)) { if (process.env.ACT && process.env.ACT !== id) continue; const r = await look(mission, id, make(), [90, 400], said); most = Math.max(most, r.most); for (const w of r.missing) bad.push(`${w.act} at step ${w.tick}, look ${w.look}: ${w.wanted} in view, ${w.drawn} drawn, ${w.empty} in empty clothes; ${w.first}`); }
  said.forEach((s) => t.diagnostic(s)); assert.ok(most > 0, 'nobody was ever in view, so this proves nothing'); assert.deepEqual(bad, []);
});
