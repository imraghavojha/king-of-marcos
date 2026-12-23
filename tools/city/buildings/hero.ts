// Hero buildings: authored models that replace real footprints. The contract is in HERO.md.
//   node --experimental-strip-types tools/city/buildings/hero.ts new <slug> <building id> [more ids]
//   node --experimental-strip-types tools/city/buildings/hero.ts build [slug ...]
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { NodeIO, type Material, type Node } from '@gltf-transform/core';
import { MeshoptSimplifier } from 'meshoptimizer';
import { BUILDS, PANEL_KINDS, isFlat, type BuildId, type CompiledBuilding, type Panel, type PanelKind } from '../../../src/shared/city.ts';
import { Structure } from '../../../src/shared/city-load.ts';
import { SURFACES } from '../../../src/shared/constants.ts';
import type { SurfaceId, Vec3 } from '../../../src/shared/types.ts';
import { Frame, MeshSink, hex, layerOf, type Look, type MeshData } from '../../../src/client/world/buildings/mesh.ts';
import { writeMeshes } from '../../../src/client/world/buildings/mesh-file.ts';
import { makePanel } from './builds.ts';
import { packTile } from './pack.ts';
import { inferSupports } from './support.ts';

const root = new URL('../../../', import.meta.url);
export const HEROES = fileURLToPath(new URL('tools/city/heroes/', root));
const OUT = fileURLToPath(new URL('assets/built/city/buildings/heroes/', root));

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
  supports?: string; size?: number[]; opening?: number[]; outline?: number[]; inside?: number;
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

/** A lighter mesh within `error` metres of the original. Small loose parts vanish first. */
async function simplify(mesh: MeshData, error: number): Promise<MeshData> {
  await MeshoptSimplifier.ready;
  if (!mesh.index.length) return { ...mesh, ranges: new Uint32Array() };
  const [kept] = MeshoptSimplifier.simplify(mesh.index, mesh.position, 3, 0, error, ['Prune', 'ErrorAbsolute']);
  const map = new Map<number, number>(), index = new Uint32Array(kept.length);
  kept.forEach((v, i) => { let to = map.get(v); if (to === undefined) map.set(v, to = map.size); index[i] = to; });
  const pick = <T extends Float32Array | Int8Array | Uint16Array | Uint8Array>(a: T, n: number): T => {
    const b = new (a.constructor as new (n: number) => T)(map.size * n);
    for (const [from, to] of map) for (let k = 0; k < n; k++) b[to * n + k] = a[from * n + k];
    return b;
  };
  return { position: pick(mesh.position, 3), normal: pick(mesh.normal, 4), uv: pick(mesh.uv, 2), tint: pick(mesh.tint, 4), info: pick(mesh.info, 4), index, ranges: new Uint32Array() };
}

export interface BuiltHero { info: HeroInfo; building: CompiledBuilding; meshes: Record<string, MeshData>; notes: string[] }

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

  const solid = { solid: new MeshSink(), glass: new MeshSink() }, inner = { solid: new MeshSink(), glass: solid.glass };
  found.forEach((f, i) => {
    solid.solid.panel(i); solid.glass.panel(i); inner.solid.panel(i);
    for (const part of f.parts) addMesh(part.node, info, part.inside ? inner : solid, i);
  });
  const near = solid.solid.finish(panels.length), distant = { solid: new MeshSink(), glass: new MeshSink() };
  for (const node of far) addMesh(node, info, distant, 0);
  const meshes = {
    near, glass: solid.glass.finish(panels.length), inside: inner.solid.finish(panels.length),
    mid: await simplify(near, 0.06), far: far.length ? distant.solid.finish() : await simplify(near, 0.45),
  };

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
  return { info, building, meshes, notes };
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
    await mkdir(OUT, { recursive: true });
    for (const slug of rest.length ? rest : await heroSlugs()) {
      const { building, meshes, notes } = await buildHero(slug, 0), file = writeMeshes(meshes);
      await writeFile(`${OUT}${slug}.mesh`, file);
      await writeFile(`${OUT}${slug}.panels`, new Uint8Array(packTile([building])));
      const count = Object.entries(meshes).map(([k, m]) => `${k} ${m.index.length / 3}`).join(', ');
      console.log(`${slug}: ${building.panels.length} panels, triangles ${count}, ${(file.length / 1e6).toFixed(2)} MB`);
      for (const note of notes) console.log(`  check: ${note}`);
    }
  } else { console.error('Use: hero.ts new <slug> <id ...> | hero.ts build [slug ...]'); process.exit(1); }
}
