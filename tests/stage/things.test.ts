// The things missions play with, measured without a graphics chip: how big they are, what they cost, whether anything on
// them hangs in the air or is inside out. Whether they look like what they are is for the pictures from the Mac to say.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as T from 'three/webgpu';
import { arena } from '../../src/client/stage/arena.ts';
import { business } from '../../src/client/stage/business.ts';
import { crossing } from '../../src/client/stage/crossing.ts';
import { effects } from '../../src/client/stage/effects.ts';
import { models } from '../../src/client/stage/props.ts';
import { river } from '../../src/client/stage/river.ts';
import { street } from '../../src/client/stage/street.ts';
import { supplies } from '../../src/client/stage/supplies.ts';
import { workshops } from '../../src/client/stage/workshops.ts';
import { build, things, type ThingName } from '../../src/client/stage/things/index.ts';
import { Make, type Thing } from '../../src/client/stage/things/make.ts';
import { canvas, material } from '../../src/client/stage/things/material.ts';

const names = Object.keys(things) as ThingName[], LIMIT = { hand: 1500, stand: 4000 };
const made = new Map(names.map((n) => { const m = new Make(); (things[n] as Thing).draw(m); return [n, m] as const; }));
const each = (check: (name: ThingName, m: Make, t: Thing) => string | undefined | false): void => { const wrong = names.flatMap((n) => { const s = check(n, made.get(n)!, things[n]); return s ? [`${n}: ${s}`] : []; }); assert.deepEqual(wrong, []); };
const extent = (p: number[]): { low: number[]; high: number[] } => { const low = [1e9, 1e9, 1e9], high = [-1e9, -1e9, -1e9]; p.forEach((x, i) => { low[i % 3] = Math.min(low[i % 3], x); high[i % 3] = Math.max(high[i % 3], x); }); return { low, high }; };

test('no thing has the name of an older one', () => {
  const old = { ...models, ...supplies, ...street, ...effects, ...business, ...crossing, ...arena, ...river, ...workshops };
  // Once the coordinator has taken them into the catalogue, the same drawing under the same name is no clash.
  assert.deepEqual(names.filter((n) => n in old), []);
});
test('each costs less than it may', () => each((_, m, t) => m.triangles >= LIMIT[t.held] && `${m.triangles} triangles, ${LIMIT[t.held]} allowed`));
test('each has the size it says', () => each((_, m, t) => { const { low, high } = extent(m.out.position), size = high.map((h, i) => h - low[i]); return size.some((s, i) => Math.abs(s - t.size[i]) > 0.012 + t.size[i] * 0.05) && `is ${size.map((s) => s.toFixed(3))}, says ${t.size}`; }));
test('every number is a number, and every normal is one long', () => each((_, { out: o }) => {
  const n = o.position.length / 3;
  if (Object.values(o).some((a: number[]) => a.some((x) => !Number.isFinite(x)))) return 'not finite';
  if (o.index.some((i) => i >= n)) return 'index out of range';
  for (let i = 0; i < n; i++) if (Math.abs(Math.hypot(o.normal[i * 3], o.normal[i * 3 + 1], o.normal[i * 3 + 2]) - 1) > 1e-3) return 'normal ' + i;
}));
test('drawn twice it is the same', () => each((n, m) => { const again = new Make(); (things[n] as Thing).draw(again); return JSON.stringify(again.out) !== JSON.stringify(m.out) && 'differs'; }));
/** Not things but what is written on one: lit figures and the print on a belt. They have one colour and many parts. */
const WRITTEN = new Set<ThingName>(['treadMarks', 'treadFigures', 'treadFiguresDone']);
test('none is of one colour', () => each((name, { out: o }) => { const seen = new Set<string>(); for (let i = 0; i < o.color.length; i += 3) seen.add(o.color.slice(i, i + 3).map((x) => x.toFixed(3)).join()); return !WRITTEN.has(name) && seen.size < 2 && 'one colour'; }));

test('nothing is inside out', () => each((_, { out: o, starts }) => {
  const at = (a: number[], i: number) => new T.Vector3().fromArray(a, i * 3), bad = new Map<number, number>();
  for (let i = 0; i < o.index.length; i += 3) {
    const [a, b, c] = o.index.slice(i, i + 3), n = at(o.position, b).sub(at(o.position, a)).cross(at(o.position, c).sub(at(o.position, a)));
    if (n.length() < 1e-9) continue;
    if (n.normalize().dot(at(o.normal, a).add(at(o.normal, b)).add(at(o.normal, c)).normalize()) < -0.05) { const s = starts.findLastIndex((x) => x <= a); bad.set(s, (bad.get(s) ?? 0) + 1); }
  }
  return bad.size > 0 && `shapes ${[...bad].map(([s, n]) => `${s} (${n})`).slice(0, 8).join(', ')} of ${starts.length}`;
}));

// ---- Tents
const cloths = names.filter((n) => made.get(n)!.air.length > 0), far = (n: ThingName) => n.endsWith('Far'), standing = cloths.filter((n) => /^tent(Toll|Soaked|Patched|Officer|Low|Bell|Lean|LeanStriped)$/.test(n));
test('a tent costs 2,500 triangles near by and under 300 from afar, and every one that stands or lies has both', () => {
  assert.equal(standing.length, 8);
  assert.deepEqual(cloths.filter((n) => made.get(n)!.triangles > (far(n) ? 299 : 2500)).map((n) => `${n} ${made.get(n)!.triangles}`), []);
  assert.deepEqual([...standing, ...cloths.filter((n) => n.endsWith('Flat') || n.endsWith('Out'))].filter((n) => !((n + 'Far') in things)), []);
});
test('from afar it stands where it stood: the same ridge, the same foot, the same length', () => {
  for (const n of cloths.filter(far)) {
    const own = (name: ThingName) => { const m = made.get(name)!, p: number[] = []; for (let i = 0; i < m.air.length / 4; i++) if (m.air[i * 4 + 3] > 0) p.push(...m.out.position.slice(i * 3, i * 3 + 3)); return extent(p); };
    const a = own(n), b = own(n.slice(0, -3) as ThingName);
    for (const k of [0, 1, 2]) assert.ok(Math.abs(a.low[k] - b.low[k]) < 0.17 && Math.abs(a.high[k] - b.high[k]) < 0.17, `${n}: ${a.low} ${a.high}, near ${b.low} ${b.high}`);
  }
});
test('no slope of a tent is a board: it hangs, and it hangs differently from place to place', () => {
  const depth = (n: ThingName): number[] => {
    // The first shape is one slope. How far every point of it lies under the plane through its ridge and its foot.
    const { out: o, starts } = made.get(n)!, count = starts[1], p = Array.from({ length: count }, (_, i) => new T.Vector3().fromArray(o.position, i * 3)), top = Math.max(...p.map((q) => q.y));
    const plane = new T.Plane().setFromCoplanarPoints(p.find((q) => q.y > top - 0.004)!, p.reduce((a, q) => (q.y < 0.03 && q.z < a.z ? q : a), new T.Vector3(0, 0, 99)), p.reduce((a, q) => (q.y < 0.03 && q.z > a.z ? q : a), new T.Vector3(0, 0, -99)));
    return p.map((q) => Math.abs(plane.distanceToPoint(q)));
  };
  for (const n of ['tentToll', 'tentSoaked', 'tentPatched', 'tentLow'] as const) { const d = depth(n), deep = Math.max(...d); assert.ok(deep > 0.1 && deep < 0.5, `${n} hangs ${deep.toFixed(2)} m`); assert.ok(new Set(d.map((x) => x.toFixed(2))).size > 12, n + ' is even'); }
  const [dry, wet] = [depth('tentToll'), depth('tentSoaked')].map((d) => Math.max(...d)); assert.ok(wet > dry * 1.25, `the wet one hangs ${wet.toFixed(2)}, the dry one ${dry.toFixed(2)}`);
});
test('no two of them are the same, and all of them are walk-in where the mission walks in', () => {
  assert.equal(new Set(standing.map((n) => things[n].size.join())).size, standing.length);
  // Mission 2 leads through three of them. A person is 0.6 wide; nothing but loose cloth and straw may be in the way.
  for (const n of ['tentToll', 'tentSoaked', 'tentPatched'] as const) { const { out: o } = made.get(n)!; for (let i = 0; i < o.position.length; i += 3) { const [x, y, z] = o.position.slice(i, i + 3); assert.ok(!(Math.abs(x) < 0.3 && y > 0.3 && y < 1.55 && z < 1.4), `${n}: something at ${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}`); } }
});
test('the wind moves cloth by less than a hand, and nothing that is held', () => {
  for (const n of cloths) {
    const m = made.get(n)!; let most = 0;
    for (let i = 0; i < m.air.length / 4; i++) { const [sway, , , wet] = m.air.slice(i * 4, i * 4 + 4), y = m.out.position[i * 3 + 1]; most = Math.max(most, sway); if (wet === 0) assert.equal(sway, 0, n + ': wood sways'); if (standing.includes(n) && (y < 0.02 || y > things[n].size[1] - 0.3)) assert.ok(sway < 0.004, `${n}: held at ${y.toFixed(2)} and moves ${sway}`); }
    assert.ok(most < 0.09, n + ' ' + most); if (standing.includes(n)) assert.ok(most > 0.008, n + ' stands still');
  }
});
test('it changes to its far version by the eye, and not by the camera of the sun', () => {
  const o = build('tentToll') as T.LOD, eye = new T.PerspectiveCamera(), sun = new T.OrthographicCamera(), seen = () => o.levels.map((l) => l.object.visible).join();
  o.updateMatrixWorld(true); for (const c of [eye, sun]) { c.position.set(0, 1, c === eye ? 5 : 200); c.updateMatrixWorld(true); }
  o.update(eye); assert.equal(seen(), 'true,false'); o.update(sun); assert.equal(seen(), 'true,false');
  eye.position.z = 40; eye.updateMatrixWorld(true); o.update(eye); assert.equal(seen(), 'false,true');
});

/** Groups of shapes that touch each other within `gap`. */
function apart(m: Make, gap: number): number[][] {
  const { position: p, index } = m.out, n = m.starts.length, end = (s: number) => m.starts[s + 1] ?? p.length / 3, box = m.starts.map((a, s) => { const { low, high } = extent(p.slice(a * 3, end(s) * 3)); return new T.Box3(new T.Vector3(...(low as [number, number, number])), new T.Vector3(...(high as [number, number, number]))); });
  const faces: T.Triangle[][] = m.starts.map(() => []), v = (i: number) => new T.Vector3().fromArray(p, i * 3);
  let s = 0; for (let i = 0; i < index.length; i += 3) { while (index[i] >= end(s)) s++; while (index[i] < m.starts[s]) s--; faces[s].push(new T.Triangle(v(index[i]), v(index[i + 1]), v(index[i + 2]))); }
  const root = m.starts.map((_, i) => i), find = (i: number): number => (root[i] === i ? i : (root[i] = find(root[i]))), q = new T.Vector3(), d = new T.Vector3();
  const touches = (a: number, b: number): boolean => {
    const wide = box[b].clone().expandByScalar(gap);
    for (const f of faces[a]) for (const c of [f.a, f.b, f.c, d.copy(f.a).add(f.b).add(f.c).divideScalar(3), q.copy(f.a).add(f.b).multiplyScalar(0.5)]) if (wide.containsPoint(c)) { const k = c.clone(); for (const g of faces[b]) if (g.closestPointToPoint(k, new T.Vector3()).distanceTo(k) < gap) return true; }
    // A rod that goes through a board has all its corners outside of it.
    const ray = new T.Ray(), hit = new T.Vector3();
    for (const f of faces[a]) for (const [x, y] of [[f.a, f.b], [f.b, f.c], [f.c, f.a]]) { const l = x.distanceTo(y); if (l < 1e-6) continue; ray.origin.copy(x); ray.direction.copy(y).sub(x).divideScalar(l); if (!ray.intersectsBox(wide)) continue; for (const g of faces[b]) if (ray.intersectTriangle(g.a, g.b, g.c, false, hit) && hit.distanceTo(x) <= l) return true; }
    return false;
  };
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (find(a) !== find(b) && box[a].clone().expandByScalar(gap).intersectsBox(box[b]) && (touches(a, b) || touches(b, a))) root[find(b)] = find(a);
  const groups = new Map<number, number[]>(); for (let i = 0; i < n; i++) groups.set(find(i), [...(groups.get(find(i)) ?? []), i]);
  return [...groups.values()].sort((a, b) => b.length - a.length);
}
/** What is worn or lies about in several pieces. The tree is a hat and two boards, the ropes are two, and the ashes lie under the pot. Five signs of chalk are five, and a card stands beside the bell. A hammer leans at the wedge, and the pot that was kicked over lies away from its stand. */
const PIECES: Partial<Record<ThingName, number>> = {
  // A tent, what lies in it on the straw, and what stands in front of it.
  ...Object.fromEntries(names.flatMap((n) => { const k = /^tent(Toll|Soaked|Patched|Officer|Low)(Out)?Far$/.test(n) || /^tentBell(Out)?$/.test(n) ? 2 : /^tent(Soaked|Officer|Low)(Out)?$/.test(n) ? 3 : 0; return k ? [[n, k]] : []; })),
  treeCostume: 2, cradleRopes: 2, stewPot: 2, chalkBlessing: 5, ticketBell: 2, cutCable: 2, oakWedge: 2, stewPotSpilt: 3, partPosts: 4, partBearings: 21, partSprings: 21, partNuts: 21, starLit: 12, meterFlag: 2, crossingMan: 2, halyardLine: 2, laidArmour: 7 };
test('nothing on them hangs in the air', () => each((n, m) => { if (WRITTEN.has(n)) return; const g = apart(m, 0.005); return g.length !== (PIECES[n] ?? 1) && `${g.length} pieces that do not touch: ${g.slice(1, 6).map((x) => { const { low, high } = extent(m.out.position.slice(m.starts[x[0]] * 3, (m.starts[x[0] + 1] ?? 1e9) * 3)); return `${x} at ${low.map((l, i) => ((l + high[i]) / 2).toFixed(2))}`; }).join('; ')}`; }));

test('the README has a row for each, with its real numbers', () => {
  const text = readFileSync(new URL('../../src/client/stage/things/README.md', import.meta.url), 'utf8');
  each((n, m) => { const row = text.split('\n').find((l) => l.startsWith('| `' + n + '` |')); return !row ? 'no row' : !row.includes(`| ${m.triangles} |`) && `has ${m.triangles} triangles, README: ${row.slice(0, 90)}`; });
});

/** The shader as text: finds nodes that do not fit together, not how it looks. As in vehicles/wgsl.test.ts. */
function shader(mesh: T.Mesh): string {
  const canvas = { width: 8, height: 8, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => null } as unknown as HTMLCanvasElement;
  const renderer = new T.WebGPURenderer({ canvas }) as unknown as { backend: { renderer: unknown; createNodeBuilder(o: T.Object3D, r: unknown): Record<string, unknown> & { build(): void; vertexShader: string; fragmentShader: string } }; hasFeature(n: string): boolean };
  renderer.backend.renderer = renderer; renderer.hasFeature = () => true;
  const scene = new T.Scene(), builder = renderer.backend.createNodeBuilder(mesh, renderer), groups = new Map<string, unknown>();
  Object.assign(builder, { scene, camera: new T.PerspectiveCamera(), material: mesh.material, lightsNode: new (T as unknown as { LightsNode: new () => { setLights(l: T.Light[]): unknown } }).LightsNode().setLights([]) });
  builder.nodeManager = { getSharedBindGroup: (k: string) => groups.get(k), setSharedBindGroup: (k: string, g: unknown) => groups.set(k, g) };
  (builder as unknown as { sortBindingGroups(): void }).sortBindingGroups = () => {};
  builder.build(); return builder.vertexShader + builder.fragmentShader;
}
const meshes = (n: ThingName): T.Mesh[] => { const o = build(n), all: T.Mesh[] = []; o.traverse((x) => { if ((x as T.Mesh).isMesh) all.push(x as T.Mesh); }); return all; };
test('all share one material, all tents one for cloth, and both shaders build', () => {
  const said: string[] = [], old = console.error; console.error = (...a: unknown[]) => { said.push(a.join(' ')); };
  const all = names.flatMap(meshes), sewn = all.filter((m) => m.geometry.hasAttribute('air')), rest = all.filter((m) => !m.geometry.hasAttribute('air'));
  const texts = [rest[0], sewn[0]].map(shader); console.error = old;
  assert.deepEqual(said, []); assert.ok(sewn.length > 30);
  assert.ok(rest.every((m) => m.material === material()) && sewn.every((m) => m.material === canvas()));
  // WebGPU promises eight vertex buffers and no more.
  assert.ok(all.every((m) => Object.keys(m.geometry.attributes).length <= 8));
  for (const text of texts) { assert.ok(text.length > 2000); for (const a of ['under', 'finish', 'grain', 'feel']) assert.match(text, new RegExp(`\\b${a} : vec`)); }
  assert.match(texts[1], /\bair : vec4/);
});
