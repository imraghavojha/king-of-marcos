// Somebody of the story pulls a player over an edge, with the real mission, the real stage and the real body of the player. Once he stood beside it
// upright and looked on while the other one rose by himself.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import test from 'node:test';
import * as T from 'three/webgpu';
import type { ClientContext } from '../../src/client/core/context.ts';

// What Vite does for the browser: an imported picture is its address, and a glob is a list of files. Here nobody looks at either.
registerHooks({
  load(url, context, next) {
    if (/\.(png|webp|jpg|glb|bin|gz|wasm|css|ktx2|mp3|ogg)(\?|$)|\?(url|raw|worker)/.test(url)) return { format: 'module', source: 'export default ""', shortCircuit: true };
    const file = next(url, context), text = url.includes('/src/client/') ? String(file.source ?? '') : '';
    return text.includes('import.meta.') ? { ...file, source: text.replaceAll('import.meta.glob', '((..._: unknown[]) => ({}))').replaceAll('import.meta.env', '({} as Record<string, string>)').replaceAll('import.meta.hot', '(undefined as undefined | Record<string, () => void>)') } : file;
  },
});


const skip = existsSync('assets/built/characters/people/people.json') && existsSync('assets/built/characters/players/motion.json') ? false : 'the people are not built here';
const LIMIT = 0.04, CATCH = 8;
for (const [mission, who, edge] of [['13-bus-loop', 'lee', 'lip'], ['07-high-water', 'ranger', 'ramp']] as const) test(`${mission}: hand and wrist stay together from the grip until he is up`, { skip }, async () => {
  // Pictures without pixels: this is about who is there, not how they look.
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
  const [{ Session }, { levelFor }, { create }, { onStage }, { Animator }, { Rig }, data, { DirectSkeleton }, { HANG, OFF }] = await Promise.all([import('../../src/lab/session.ts'), import('../../tools/lab/level.ts'), import('../../src/client/stage/index.ts'), import('../../src/client/stage/people.ts'), import('../../src/client/characters/players/animator.ts'), import('../../src/client/characters/players/skeleton.ts'), import('../../src/client/characters/players/data.ts'), import('../../src/client/characters/players/skeleton.ts'), import('../../src/shared/stunts.ts')]);
  const level = (await levelFor(mission))(), session = new Session({ mission, seed: 6, players: [{ id: 0, character: 'raghav' }], difficulty: 'easy' } as never, level), idle = { seq: 0, moveX: 0, moveZ: 0, yaw: 0, pitch: 0, buttons: 0 } as never;
  const g = session.game, course = g.world.course!, on = course.def.edges!.findIndex((e) => e.id === edge), read = async (path: string) => Uint8Array.from(readFileSync(new URL('../../assets/built/' + path, import.meta.url))).buffer, scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1.7, 0.1, 500);
  let snapshot = session.step([idle]).snapshot;
  // He hangs at the middle of the edge, and the helper stands beside it.
  let e = course.edge(on); const u = e.length / 2, at = (off: number, down: number) => [e.a[0] + e.tx * u + e.ox * off, e.a[1] + e.ty * u - down, e.a[2] + e.tz * u + e.oz * off] as [number, number, number], p = g.s.players[0];
  p.position = at(OFF, HANG); p.velocity = [0, 0, 0]; p.stance = 'air'; p.vehicle = null; p.stunt = { kind: 'hang', on, u, t: 0, n: 0, face: Math.atan2(e.ox, e.oz) };
  let h = g.s.people.find((q) => q.id === who);
  if (!h) g.s.people.push((h = { id: who, kind: 'neighbour', position: at(-1.5, 0), mode: 'wait' } as never));
  h!.position = at(-1.5, 0);
  camera.position.set(...at(3, -1)); camera.lookAt(...at(0, 0));
  const ui = nothing;
  const ctx = { tier: 'high', scene, camera, local: null, params: new URLSearchParams('play'), ui, renderer: { backend: { isWebGPUBackend: true } }, environment: { hour: 7, wetness: 0.3 }, level: { mission: level.mission, world: session.game.world }, snapshot, previous: snapshot, alpha: 1, assets: { ensure: async () => {}, buffer: read, json: async (p: string) => JSON.parse(new TextDecoder().decode(await read(p))) } } as unknown as ClientContext;

  Object.assign(ctx, { world: Object.assign(Object.create(g.world), { raycast: () => null }) });
  const stage = create(); await stage.init(ctx);
  // The player's own body, as the players' module puts it into the scene.
  const info = JSON.parse(readFileSync('assets/built/characters/players/motion.json', 'utf8')), rest = new Float32Array(info.rest.flat()), rig = new Rig({ frames: new Int16Array(await read('characters/players/motion.bin')), clips: Object.fromEntries(info.clips.map((c: { name: string }) => [c.name, c])), parent: info.parents, rest, tips: info.tips } as never, data.grips(JSON.parse(readFileSync('assets/built/characters/players/grips.json', 'utf8'))));
  const a = new Animator(rig), bones = new DirectSkeleton(), mesh = new T.SkinnedMesh(new T.BufferGeometry()), body = new T.Group(); mesh.skeleton = bones; body.name = 'player:0'; body.add(mesh); scene.add(body);
  const s = { state: p, position: [...p.position], yaw: p.yaw, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false };
  let before = snapshot, worst = 0, when = '', pictures = 0, lifted = false, upright = 0, seen = 0, jump = 0, kneels = 0, sinks = 1, bowed = 0, edgeKnee = 0, edgeFoot = 0, back = 0; let raised = -9, under = 9; const gaps: string[] = [], was = new T.Vector3(), hip = new T.Vector3();
  for (let n = 0; n < 200; n++) {
    before = structuredClone(snapshot); snapshot = structuredClone(session.step([idle]).snapshot);
    for (const alpha of [0.5, 1]) {
      const now = snapshot.players[0], old = before.players[0]; s.state = now; s.yaw = now.yaw; for (let i = 0; i < 3; i++) s.position[i] = old.position[i] + (now.position[i] - old.position[i]) * alpha;
      a.update(1 / 60, s as never, g.world as never, null); rig.write(a.pose, bones.boneMatrices as never); body.position.fromArray(s.position); body.rotation.y = a.yaw;
      Object.assign(ctx, { snapshot, previous: before, alpha }); stage.update!(1 / 60, ctx); scene.updateMatrixWorld();
      const held = snapshot.people?.find((q) => q.id === who)?.grip !== undefined, me = onStage().find((o) => 'person:' + who === o.key);
      if (!held || !me) { if (lifted && !held) break; continue; }
      // The edge may be on a piece that moves.
      e = structuredClone(g.world.course!.edge(on));
      const st = now.stunt!, lift = st.kind === 'lift'; lifted ||= lift; seen++;
      if (lift ? st.t / st.n > 0.88 : st.t < CATCH) continue;
      // Worked out here from the two bodies alone: his wrist, and the middle of the fist that holds it.
      const joint = (i: number) => new T.Vector3().fromArray(me.body.p, i * 3).multiplyScalar(me.body.tall).applyMatrix4(me.world), fist = new T.Vector3(...rig.grip.L).applyQuaternion(new T.Quaternion().fromArray(me.body.q, data.B.handL * 4)).add(new T.Vector3().fromArray(me.body.p, data.B.handL * 3)).multiplyScalar(me.body.tall).applyMatrix4(me.world);
      const wrist = new T.Vector3().fromArray(a.pose.p, data.B.handL * 3).applyAxisAngle(new T.Vector3(0, 1, 0), a.yaw).add(new T.Vector3(...s.position as [number, number, number])), d = wrist.distanceTo(fist); pictures++;
      const knee = joint(data.B.calfL), sole = joint(data.B.footR), chest = joint(data.B.upperarmL), pelvis = joint(0), out = (q: T.Vector3) => (q.x - e.a[0]) * e.ox + (q.z - e.a[2]) * e.oz; const floor = me.world.elements[13]; kneels = Math.max(kneels, knee.y - floor); sinks = Math.min(sinks, knee.y - floor); if (!lift) { edgeKnee = Math.max(edgeKnee, -out(knee)); edgeFoot = Math.max(edgeFoot, -out(sole)); } back = out(chest) - out(pelvis); if (!lift) bowed = back; if (d > worst) [worst, when] = [d, `${st.kind} ${st.t}`];
      { const free = joint(data.B.handR); raised = Math.max(raised, free.y - joint(data.B.upperarmR).y); under = Math.min(under, free.y - e.a[1]); }
      if (n % 8 === 0 && alpha === 1) gaps.push(`${st.kind[0]}${st.t}:${(d * 100).toFixed(1)}/${((knee.y - floor) * 100).toFixed(0)}/${(back * 100).toFixed(0)}`);
      hip.fromArray(me.body.p, 0).applyMatrix4(me.world); if (hip.y - e.a[1] > 0.75) upright++; if (pictures > 1) jump = Math.max(jump, hip.distanceTo(was)); was.copy(hip);
    }
  }
  console.log(`${mission}: ${pictures} of ${seen} pictures, worst ${(worst * 100).toFixed(1)} cm at ${when}, hips jump ${(jump * 100).toFixed(1)} cm, upright ${upright}, knee ${(sinks * 100).toFixed(0)} to ${(kneels * 100).toFixed(0)} cm up, knee ${(edgeKnee * 100).toFixed(0)} and foot ${(edgeFoot * 100).toFixed(0)} cm behind the edge, shoulder ${(back * 100).toFixed(0)} cm before the hips at the end; ${gaps.join(' ')}`);
  assert.ok(lifted && pictures > 60, `held and lifted in only ${pictures} pictures`);
  assert.ok(worst <= LIMIT, `hand and wrist ${(worst * 100).toFixed(1)} cm apart at ${when}`);
  assert.ok(kneels < 0.2 && sinks > 0.03 && edgeKnee < 0.6 && edgeFoot < 0.4, 'no knee on the floor at the edge');
  console.log(`free hand at most ${(raised * 100).toFixed(0)} cm over its shoulder, at least ${(under * 100).toFixed(0)} cm over the edge`);
  assert.ok(raised < 0.15 && under > 0, `his free hand is ${(raised * 100).toFixed(0)} cm over its shoulder, ${(under * 100).toFixed(0)} over the edge`);
  assert.ok(back < bowed - 0.15, 'he does not lean back on the pull');
  assert.equal(upright, 0, 'he stands upright while he holds');
  assert.ok(jump < 0.12, `his hips jump ${(jump * 100).toFixed(1)} cm in one picture`);
});
