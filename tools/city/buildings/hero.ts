// Hero buildings: authored models that replace real footprints. The contract is in HERO.md.
//   node --experimental-strip-types tools/city/buildings/hero.ts new <slug> <building id> [more ids]
//   node --experimental-strip-types tools/city/buildings/hero.ts build [slug ...]
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { NodeIO, type Material, type Node } from '@gltf-transform/core';
import { MeshoptSimplifier } from 'meshoptimizer';
import { BUILDS, PANEL_KINDS, isFlat, type BuildId, type CompiledBuilding, type GroundCut, type Panel, type PanelKind } from '../../../src/shared/city.ts';
import { Structure } from '../../../src/shared/city-load.ts';
import { SURFACES } from '../../../src/shared/constants.ts';
import type { SurfaceId, Vec3 } from '../../../src/shared/types.ts';
import { Frame, MeshSink, hex, layerOf, type Look, type MeshData } from '../../../src/client/world/buildings/mesh.ts';
import { writeMeshes } from '../../../src/client/world/buildings/mesh-file.ts';
import { makePanel } from './builds.ts';
import overrides from './overrides.json' with { type: 'json' };
import { checkBuilding } from './pack.ts';
import { furnitureFor } from './furniture.ts';
import { inferSupports } from './support.ts';

const root = new URL('../../../', import.meta.url);
export const HEROES = fileURLToPath(new URL('tools/city/heroes/', root));

export interface HeroInfo {
  slug: string;
  name: string | null;
  /** Building ids from data/geo. The first one gives the hero its place in the city index; the rest disappear. */
  replaces: string[];
  /** World position of the model's origin, and the turn from model to world. */
  origin: Vec3;
  yaw: number;
  /** Real outlines in Blender axes, for tracing. */
  footprints: [number, number][][];
  groundMin: number; eave: number; ridge: number; storeys: number;
  /** Ground to lower, outlines in Blender axes, `top` in world height. */
  cuts?: { outline: [number, number][]; top: number }[];
  /** True for the worked example, which never ships. */
  example?: boolean;
}

interface Source { id: string; name: string | null; footprint: [number, number][][]; groundMin: number; groundY: number; eave: number; ridge: number; storeys: number }

const readJson = async <T>(path: string | URL) => JSON.parse(await readFile(path, 'utf8')) as T;
const round = (n: number) => Math.round(n * 1000) / 1000;

export async function newHero(slug: string, ids: string[]): Promise<HeroInfo> {
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error('Use a slug such as old-main');
  const all = new Map((await readJson<Source[]>(new URL('data/geo/buildings.json', root))).map((b) => [b.id, b]));
  const chosen = ids.map((id) => all.get(id) ?? (() => { throw new Error(`No building ${id}`); })());
  if (!chosen.length) throw new Error('Name at least one building id');
  const main = chosen[0], ring = main.footprint[0];
  const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
  const x = (Math.min(...xs) + Math.max(...xs)) / 2, z = (Math.min(...zs) + Math.max(...zs)) / 2;
  let longest = 0, along = 0;
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length], length = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (length > longest) { longest = length; along = Math.atan2(-(q[1] - p[1]), q[0] - p[0]); }
  });
  // Of the four square turns, face the nearest street.
  const { roads } = await readJson<{ roads: { class: string; points: Vec3[] }[] }>(new URL('data/geo/roads.json', root));
  let near = Infinity, toRoad = [0, -1];
  for (const r of roads) {
    if (['footway', 'steps', 'cycleway', 'path', 'rail', 'service', 'track'].includes(r.class)) continue;
    for (const p of r.points) { const d = Math.hypot(p[0] - x, p[2] - z); if (d < near) { near = d; toRoad = [(p[0] - x) / d, (p[2] - z) / d]; } }
  }
  const yaw = [0, 1, 2, 3].map((k) => along + (k * Math.PI) / 2)
    .map((y) => ({ y, facing: -Math.sin(y) * toRoad[0] - Math.cos(y) * toRoad[1] })).sort((a, b) => b.facing - a.facing)[0].y;
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  const info: HeroInfo = {
    slug, name: main.name, replaces: ids, origin: [round(x), main.groundY, round(z)], yaw: Math.atan2(sin, cos),
    footprints: chosen.map((b) => b.footprint[0].map(([px, pz]) => {
      const dx = px - x, dz = pz - z;
      return [round(dx * cos - dz * sin), round(-(dx * sin + dz * cos))];
    })),
    groundMin: Math.min(...chosen.map((b) => b.groundMin)), eave: main.eave, ridge: main.ridge, storeys: main.storeys,
  };
  const folder = `${HEROES}${slug}/`;
  if (existsSync(`${folder}hero.json`)) throw new Error(`${slug} already exists`);
  await mkdir(folder, { recursive: true });
  await writeFile(`${folder}hero.json`, `${JSON.stringify(info, null, 1)}\n`);
  return info;
}

interface Props {
  panel?: PanelKind; build?: BuildId; surface?: SurfaceId; storey?: number; health?: number; mass?: number; need?: number;
  supports?: string; set?: string; size?: number[]; opening?: number[]; outline?: number[]; inside?: number;
}

/** "ashlar#c9b896@0.4!0.2": palette material, colour, dirt, glow. */
export function parseMaterial(material: Material | null, seed: number): { look: Look; glass: boolean } {
  const name = (material?.getName() ?? 'paint').replace(/\.\d{3}$/, '');
  const m = /^(\w+?)(?:#([0-9a-fA-F]{6}))?(?:@([\d.]+))?(?:!([\d.]+))?$/.exec(name);
  if (!m) throw new Error(`Cannot read material name "${name}"`);
  const glass = m[1] === 'glass';
  return { glass, look: { layer: glass ? 0 : layerOf(m[1]), tint: hex(`#${m[2] ?? (glass ? 'ffffff' : 'b4b0a8')}`), dirt: m[3] ? Number(m[3]) : 0.3, glow: m[4] ? Number(m[4]) : 0, seed } };
}

function readPanel(node: Node, props: Props, info: HeroInfo): Panel {
  const at = `${info.slug}/${node.getName()}`;
  if (!PANEL_KINDS.includes(props.panel!)) throw new Error(`${at}: unknown kind "${props.panel}"`);
  if (!props.build || !BUILDS.includes(props.build)) throw new Error(`${at}: unknown build "${props.build}"`);
  if (props.surface && !SURFACES.includes(props.surface)) throw new Error(`${at}: unknown surface "${props.surface}"`);
  const m = node.getWorldMatrix(), axis = (i: number): Vec3 => [m[i * 4], m[i * 4 + 1], m[i * 4 + 2]];
  const [x, y, z] = [axis(0), axis(1), axis(2)];
  if ([x, y, z].some((v) => Math.abs(Math.hypot(...v) - 1) > 1e-3)) throw new Error(`${at}: apply the scale first`);
  if (Math.abs(x[1]) > 1e-3) throw new Error(`${at}: only turn it about the vertical and tilt it about its own x`);
  let half: Vec3;
  if (props.size) half = [props.size[0] / 2, props.size[1] / 2, props.size[2] / 2];
  else {
    const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
    for (const p of node.getMesh()?.listPrimitives() ?? []) {
      const a = p.getAttribute('POSITION')!;
      a.getMinNormalized([]).forEach((v, i) => { low[i] = Math.min(low[i], v); });
      a.getMaxNormalized([]).forEach((v, i) => { high[i] = Math.max(high[i], v); });
    }
    if (!Number.isFinite(low[0])) throw new Error(`${at}: has no mesh and no size`);
    if (low.some((v, i) => Math.abs(v + high[i]) > 0.02)) throw new Error(`${at}: put the origin in the middle of the panel`);
    const s = high.map((v, i) => (v - low[i]) / 2);
    half = isFlat(props.panel!) ? [s[0], s[2], s[1]] : [s[0], s[1], s[2]];
  }
  // Blender's y is minus our z, so flat panels flip their second axis.
  const flat = isFlat(props.panel!), o = props.opening;
  if (flat) half = [half[0], half[2], half[1]];
  const world = new Frame(info.origin, info.yaw);
  return makePanel({
    kind: props.panel!, build: props.build, ...(props.surface && { surface: props.surface }),
    center: world.point(m[12], m[13], m[14]), half,
    yaw: info.yaw + Math.atan2(-x[2], x[0]), pitch: Math.atan2(-z[1], y[1]), storey: props.storey ?? 0,
    health: props.health, mass: props.mass, need: props.need,
    outline: props.outline ? props.outline.map((v, i) => (flat && i % 2 ? -v : v)) : null,
    opening: o ? (flat ? [o[0], -o[3], o[2], -o[1]] : [o[0], o[1], o[2], o[3]]) : null,
  });
}

/** Adds a node's triangles in world axes relative to the hero's origin, with textures at true size. */
function addMesh(node: Node, info: HeroInfo, sinks: { solid: MeshSink; glass: MeshSink }, seed: number) {
  const m = node.getWorldMatrix(), turn = new Frame([0, 0, 0], info.yaw);
  for (const prim of node.getMesh()?.listPrimitives() ?? []) {
    const { look, glass } = parseMaterial(prim.getMaterial(), seed), sink = glass ? sinks.glass : sinks.solid;
    const position = prim.getAttribute('POSITION')!, normal = prim.getAttribute('NORMAL')!, index = prim.getIndices();
    const made: number[] = [], p = [0, 0, 0], n = [0, 0, 0];
    for (let i = 0; i < position.getCount(); i++) {
      position.getElement(i, p); normal.getElement(i, n);
      const [ax, ay, az] = n.map(Math.abs);
      const [u, v] = ay > ax && ay > az ? [p[0], -p[2]] : az >= ax ? [p[0] * -Math.sign(n[2] || 1), p[1]] : [p[2] * -Math.sign(n[0]), p[1]];
      const apply = (a: number[], w: number): Vec3 => turn.point(m[0] * a[0] + m[4] * a[1] + m[8] * a[2] + m[12] * w, m[1] * a[0] + m[5] * a[1] + m[9] * a[2] + m[13] * w, m[2] * a[0] + m[6] * a[1] + m[10] * a[2] + m[14] * w);
      made.push(sink.vertex(apply(p, 1), apply(n, 0), 128 + u, 128 + v, look));
    }
    const count = index ? index.getCount() : position.getCount(), get = (i: number) => made[index ? index.getScalar(i) : i];
    for (let i = 0; i < count; i += 3) sink.triangle(get(i), get(i + 1), get(i + 2));
  }
}

/** Puts each panel's large pieces first and counts them, so the middle level is a prefix of the near mesh. */
function sortBySize(mesh: MeshData, least: number): MeshData {
  const index = new Uint32Array(mesh.index.length), panels = mesh.ranges.length / 2, coarse = new Uint32Array(panels), parent = new Uint32Array(mesh.position.length / 3).map((_, i) => i);
  const root = (i: number) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  // Corners of one box are separate vertices in the same place, so join by position within a panel.
  for (let p = 0; p < panels; p++) {
    const from = mesh.ranges[p * 2], count = mesh.ranges[p * 2 + 1], at = new Map<string, number>();
    for (let i = from; i < from + count; i++) { const v = mesh.index[i], key = `${Math.round(mesh.position[v * 3] * 500)},${Math.round(mesh.position[v * 3 + 1] * 500)},${Math.round(mesh.position[v * 3 + 2] * 500)}`, seen = at.get(key); if (seen === undefined) at.set(key, v); else parent[root(v)] = root(seen); }
    for (let i = from; i < from + count; i += 3) { parent[root(mesh.index[i + 1])] = root(mesh.index[i]); parent[root(mesh.index[i + 2])] = root(mesh.index[i]); }
    const boxes = new Map<number, number[]>();
    for (let i = from; i < from + count; i++) { const v = mesh.index[i], k = root(v), b = boxes.get(k) ?? boxes.set(k, [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]).get(k)!; for (let a = 0; a < 3; a++) { b[a] = Math.min(b[a], mesh.position[v * 3 + a]); b[a + 3] = Math.max(b[a + 3], mesh.position[v * 3 + a]); } }
    // A long thin bar vanishes at a distance too, so the second largest side decides.
    const big = (i: number) => { const b = boxes.get(root(mesh.index[i]))!; return [b[3] - b[0], b[4] - b[1], b[5] - b[2]].sort((x, y) => y - x)[1] >= least; };
    let to = from;
    for (const want of [true, false]) { for (let i = from; i < from + count; i += 3) if (big(i) === want) for (let k = 0; k < 3; k++) index[to++] = mesh.index[i + k]; if (want) coarse[p] = to - from; }
  }
  return { ...mesh, index, coarse };
}

/** Whole numbers of 1/1024 m zip far better than raw floats and no one can see the difference. */
export const tidy = (n: number) => Math.round(n * 1024) / 1024 + 0; // + 0 turns -0 into 0

/** A rough shape for the skyline, when the model has none of its own. */
async function outline(near: MeshData): Promise<MeshData> {
  await MeshoptSimplifier.ready;
  const index: number[] = [];
  for (let p = 0; p < near.coarse!.length; p++) for (let i = near.ranges[p * 2]; i < near.ranges[p * 2] + near.coarse![p]; i++) index.push(near.index[i]);
  if (!index.length) return { ...near, ranges: new Uint32Array() };
  const [kept] = MeshoptSimplifier.simplifySloppy(Uint32Array.from(index), near.position, 3, null, 4500, 0.02), map = new Map<number, number>(), to = new Uint32Array(kept.length);
  kept.forEach((v, i) => { let n = map.get(v); if (n === undefined) map.set(v, (n = map.size)); to[i] = n; });
  const pick = <T extends Float32Array | Int8Array | Uint16Array | Uint8Array>(a: T, n: number): T => { const b = new (a.constructor as new (n: number) => T)(map.size * n); for (const [from, at] of map) for (let k = 0; k < n; k++) b[at * n + k] = a[from * n + k]; return b; };
  return { position: pick(near.position, 3), normal: pick(near.normal, 4), uv: pick(near.uv, 2), tint: pick(near.tint, 4), info: pick(near.info, 4), index: to, ranges: new Uint32Array() };
}

export interface BuiltHero { info: HeroInfo; building: CompiledBuilding; meshes: Record<string, MeshData>; notes: string[]; sets: Record<string, [number, number][]>; cuts: GroundCut[] }

export async function buildHero(slug: string, id: number): Promise<BuiltHero> {
  const info = await readJson<HeroInfo>(`${HEROES}${slug}/hero.json`);
  const scene = (await new NodeIO().read(`${HEROES}${slug}/model.glb`)).getRoot().listScenes()[0];
  const found: { node: Node; props: Props; parts: { node: Node; inside: boolean }[] }[] = [];
  const far: Node[] = [];
  const walk = (node: Node, owner: (typeof found)[number] | null, inside: boolean) => {
    const props = node.getExtras() as Props;
    if (node.getName() === 'far') { node.traverse((n) => { if (n.getMesh()) far.push(n); }); return; }
    const hidden = inside || Boolean(props.inside);
    if (props.panel) found.push(owner = { node, props, parts: [] });
    if (node.getMesh()) {
      if (!owner) throw new Error(`${slug}/${node.getName()}: has no panel above it. Parent it to the panel it hangs on`);
      owner.parts.push({ node, inside: hidden });
    }
    for (const child of node.listChildren()) walk(child, owner, hidden);
  };
  for (const node of scene.listChildren()) walk(node, null, false);
  if (!found.length) throw new Error(`${slug}: no object has a "panel" property`);

  const panels = found.map((f) => readPanel(f.node, f.props, info)), names = new Map(found.map((f, i) => [f.node.getName(), i]));
  found.forEach((f, i) => {
    if (!f.props.supports) return;
    panels[i].supports = f.props.supports.split(',').map((s) => names.get(s.trim()) ?? (() => { throw new Error(`${slug}/${f.node.getName()}: no panel "${s.trim()}"`); })());
  });
  const label = (i: number) => found[i].node.getName();
  const floating = inferSupports(panels, info.origin[1]);
  if (floating.length) throw new Error(`${slug}: these panels touch nothing below them: ${floating.map(label).join(', ')}`);

  const local = new Frame(info.origin,info.yaw);
  for (const [i,f] of found.entries()) {
    furnitureFor(f.node,f.parts,panels[i],local);
    // The eight reading desks under the static monks in the Alkek stacks.
    if(slug==='alkek'&&f.props.storey===4&&/^Table[.]/.test(label(i))){
      const m=f.node.getWorldMatrix();
      if((Math.abs(m[12]+14)<.05||Math.abs(m[12]-11.5)<.05)&&[21,26,32,37].some(z=>Math.abs(m[14]-z)<.05)&&!f.props.set)
        f.node.setExtras({...f.props,set:'monks'});
    }
  }
  const solid = { solid: new MeshSink(), glass: new MeshSink() }, inner = { solid: new MeshSink(), glass: solid.glass };
  found.forEach((f, i) => {
    solid.solid.panel(i); solid.glass.panel(i); inner.solid.panel(i);
    for (const part of f.parts) addMesh(part.node, info, part.inside ? inner : solid, i);
  });
  const near = sortBySize(solid.solid.finish(panels.length), 0.28), distant = { solid: new MeshSink(), glass: new MeshSink() };
  for (const node of far) addMesh(node, info, distant, 0);
  const meshes = {
    near, glass: solid.glass.finish(panels.length), inside: inner.solid.finish(panels.length),
    far: far.length ? distant.solid.finish() : await outline(near),
  };
  for (const m of Object.values(meshes)) for (let i = 0; i < m.position.length; i++) m.position[i] = tidy(m.position[i]);
  const sets: Record<string, [number, number][]> = {};
  found.forEach((f, i) => { let up: Node | null = f.node, set: string | undefined; while (up && !set) { set = (up.getExtras() as Props).set; up = up.getParentNode(); } if (!set) return; const runs = (sets[set] ??= []), last = runs[runs.length - 1]; if (last && last[0] + last[1] === i) last[1]++; else runs.push([i, 1]); });
  for (const [name, runs] of Object.entries((overrides.heroSets as unknown as Record<string, Record<string, [number, number][]>>)[slug] ?? {})) sets[name] ??= runs;
  const setOf = new Map(Object.entries(sets).flatMap(([name, runs]) => runs.flatMap(([a, n]) => Array.from({ length: n }, (_, i) => [a + i, name] as const))));
  panels.forEach((p, i) => { const on = p.supports.map((q) => setOf.get(q)).find((n) => n && n !== setOf.get(i)); if (on && p.supports.every((q) => setOf.get(q) === on)) throw new Error(`${slug}/${label(i)} rests only on the set "${on}", so hiding that set would leave it floating`); });
  const cuts = [...(info.cuts ?? []), ...((overrides.heroCuts as unknown as Record<string, HeroInfo['cuts']>)[slug] ?? [])].map((cut) => ({ top: cut.top, outline: cut.outline.map(([x, y]): [number, number] => { const w = new Frame(info.origin, info.yaw).point(x, 0, -y); return [round(w[0]), round(w[2])]; }) }));

  const min: Vec3 = [Infinity, Infinity, Infinity], max: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (const { position } of [meshes.near, meshes.glass]) for (let i = 0; i < position.length; i++) {
    const k = i % 3, v = position[i] + info.origin[k];
    min[k] = Math.min(min[k], v); max[k] = Math.max(max[k], v);
  }
  const building: CompiledBuilding = { id, name: info.name, hero: true, enterable: true, min, max, panels };

  const notes: string[] = [], top = max[1] - info.origin[1];
  if (Math.abs(top - info.ridge) > 1) notes.push(`height is ${top.toFixed(1)} m, the survey says ${info.ridge.toFixed(1)} m`);
  if (min[1] > info.groundMin + 0.05) notes.push(`foundations stop ${(min[1] - info.groundMin).toFixed(2)} m above the lowest ground`);
  const ground = panels.flatMap((p, i) => (p.supports.length ? [] : [i])), test = new Structure(building);
  test.remove(ground.filter((i) => panels[i].kind !== 'floor' && panels[i].kind !== 'stair'));
  const left = panels.flatMap((p, i) => (test.standing[i] && p.center[1] > info.origin[1] + 1.5 ? [label(i)] : []));
  if (left.length) notes.push(`${left.length} panels still stand with the ground storey gone: ${left.slice(0, 5).join(', ')}`);
  return { info, building, meshes, notes, sets, cuts };
}

export async function heroSlugs(): Promise<string[]> {
  const entries = await readdir(HEROES, { withFileTypes: true }).catch(() => []);
  return entries.filter((e) => e.isDirectory() && existsSync(`${HEROES}${e.name}/model.glb`)).map((e) => e.name).sort();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [command, ...rest] = process.argv.slice(2);
  if (command === 'new') {
    const info = await newHero(rest[0] ?? '', rest.slice(1));
    console.log(`tools/city/heroes/${info.slug}/hero.json: ${info.name ?? 'unnamed'}, eave ${info.eave} m, ridge ${info.ridge} m`);
  } else if (command === 'build') {
    const slugs = rest.length ? rest : await heroSlugs(), ship: string[] = [];
    for (const slug of slugs) {
      const { info, building, meshes, notes } = await buildHero(slug, 0), file = writeMeshes(meshes);
      checkBuilding(building);
      if (!info.example) ship.push(slug);
      const count = Object.entries(meshes).map(([k, m]) => `${k} ${m.index.length / 3}`).join(', ');
      console.log(`${slug}: ${building.panels.length} panels, triangles ${count}, ${(file.length / 1e6).toFixed(2)} MB`);
      for (const note of notes) console.log(`  check: ${note}`);
    }
    // Mesh, panels, tile and index change together, so what people see and what they bump into always agree.
    if (ship.length) process.exitCode = spawnSync(process.execPath, ['--experimental-strip-types', '--disable-warning=ExperimentalWarning', fileURLToPath(new URL('./compile.ts', import.meta.url)), '--heroes', ship.join(',')], { stdio: 'inherit' }).status ?? 1;
  } else { console.error('Use: hero.ts new <slug> <id ...> | hero.ts build [slug ...]'); process.exit(1); }
}
