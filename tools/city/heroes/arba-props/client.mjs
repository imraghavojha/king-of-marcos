// The small and soft things of Arba: scans and simulated cloth from library.bin, placed by the props.json of each block.
// Pieces are merged per room, so a furnished flat costs two or three draws. Each room comes in three depths:
// The textures are BC7 blocks. Their files end in .bin because the lab and the release copy files by their endings.
//   0 furniture, seen from far     1 what makes it a home     2 small things, only close by and never on Low
// const props = await installProps(ctx, { arba: panels }); props.update(dt); props.power(small, lamps); props.break(slug, panel); props.show(set, on); props.dispose();
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { nits, surface, surfaceNoise, markStatic, render } from '../../../../src/client/render/api.ts';
import { locate, reachOf, seen as visible } from './see.mjs';
import { fogDepth } from '../../../../src/client/render/fog.ts';
import { expand512 } from '../../../../src/client/world/terrain/fallback.ts';
import { lived, peel } from '../../../../src/client/world/buildings/paint.ts';

// Globs, so that a checkout in which the library has not been built yet still runs, only without its props.
const library = Object.values(import.meta.glob('./library.json', { eager: true, import: 'default' }))[0];
const files = import.meta.glob('./*.bin', { eager: true, query: '?url', import: 'default' });
// props.json is the newest build of a block, props.live.json the one that was published with the city. The one that fits the city is used.
const built = import.meta.glob(['../arba*/props.json', '../arba*/props.live.json'], { eager: true, import: 'default' });
const STRIDE = 32;

/** Low takes the half-size textures out of the same file. */
function array(bytes, colour, tier, compressed) {
  const { size, layers } = library, skip = tier === 'low' && compressed ? 1 : 0;
  let map;
  if (compressed) {
    const levels = [];
    let at = 0;
    for (let n = size, i = 0; n >= 1; n >>= 1, i++) {
      const length = Math.max(n, 4) ** 2 * layers;
      if (i >= skip) levels.push({ width: n, height: n, depth: layers, data: new Uint8Array(bytes, at, length) });
      at += length;
    }
    map = new THREE.CompressedArrayTexture(levels, size >> skip, size >> skip, layers, THREE.RGBA_BPTC_Format);
  } else { map = new THREE.DataArrayTexture(expand512(bytes, layers, size), size, size, layers); map.generateMipmaps = true; }
  map.minFilter = THREE.LinearMipmapLinearFilter; map.magFilter = THREE.LinearFilter;
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = tier === 'low' ? 2 : 8;
  map.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; map.needsUpdate = true;
  return map;
}

function materials(maps, small, lamps) {
  const { Discard, Fn, If, cameraPosition, smoothstep, attribute, cameraViewMatrix, dFdx, dFdy, faceDirection, float, int, max, mix, mod, floor, normalWorldGeometry, positionWorld, select, texture, uv, varying } = TSL;
  const flat = (node) => { const v = varying(node); v.setInterpolation?.('flat'); return v; };
  const tint = varying(attribute('tint', 'vec4')), info = attribute('info', 'vec4').mul(255).add(0.5).floor(), layer = flat(info.x), metal = varying(info.y.div(255)), open = varying(info.z.div(255)), flags = flat(info.w);
  const has = (bit) => mod(floor(flags.add(0.5).div(bit)), 2).greaterThan(0.5);
  const make = (cut) => {
    const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide }), at = uv(), depth = int(layer.add(0.5));
    const a = texture(maps[0], at).depth(depth), b = texture(maps[1], at).depth(depth), base = a.rgb.mul(tint.rgb.mul(tint.rgb)).mul(4);
    // Painted walls are what everybody stands in front of. Their coordinates are metres along the wall and above the floor, 0.6 to one repeat.
    const painted = layer.sub(library.painted ?? -9).abs().lessThan(0.5).and(normalWorldGeometry.y.abs().lessThan(0.3)), away = positionWorld.sub(cameraPosition).length();
    m.colorNode = Fn(() => {
      if (cut) Discard(a.a.lessThan(0.42));
      const color = base.mul(mix(0.5, 1, open)).toVar();
      if (!cut) {
        const metres = at.mul(0.6).toConst();
        const width = dFdx(metres.y).abs().add(dFdy(metres.y).abs()).mul(0.5).clamp(0.003, 0.06).toConst();
        If(painted.and(away.lessThan(16)), () => {
          const broad = surfaceNoise(metres.mul(0.11)).toConst(), fine = surfaceNoise(metres.mul(0.9)).toConst();
          const wear = lived(metres.x, metres.y, width, broad, fine);
          color.mulAssign(mix(TSL.vec3(1), wear, smoothstep(16, 11, away)));
        });
      }
      return color.clamp(0.012, 0.86);
    })();
    m.roughnessNode = b.b; m.metalnessNode = metal; m.aoNode = b.a.mul(open);
    // From the lie of the texture on the surface, so no tangents are stored.
    m.normalNode = Fn(() => {
      const n = normalWorldGeometry.normalize().mul(faceDirection).toConst(), px = dFdx(positionWorld).toConst(), py = dFdy(positionWorld).toConst(), ux = dFdx(at).toConst(), uy = dFdy(at).toConst();
      const p = py.cross(n).toConst(), q = n.cross(px).toConst(), t = p.mul(ux.x).add(q.mul(uy.x)).toConst(), s = p.mul(ux.y).add(q.mul(uy.y)).toConst();
      const scale = max(t.dot(t), s.dot(s)).max(1e-14).inverseSqrt(), tilt = b.rg.mul(2).sub(1).toVar();
      if (!cut) If(painted.and(away.lessThan(3)), () => { tilt.addAssign(peel(at.mul(0.6)).mul(0.17).mul(smoothstep(3, 1.2, away))); });
      return cameraViewMatrix.transformDirection(t.mul(tilt.x.mul(scale)).add(s.mul(tilt.y.mul(scale))).add(n.mul(tilt.dot(tilt).oneMinus().max(0.05).sqrt())).normalize());
    })();
    m.emissiveNode = nits(base, tint.a.mul(tint.a).mul(1200).mul(select(has(1), small, float(0)).add(select(has(2), lamps, float(0))).add(select(has(32), float(1), float(0)))));
    m.userData.lean = { kind: 'prop', layers: maps[0], cut: cut ? 0.42 : 0, power: [small, lamps] };
    return surface(m, { porosity: 0.6 });
  };
  // Soft marks on the ground: stains, paint, tyre tracks. Blended over the paving, and wet like it.
  const mark = make(false);
  mark.transparent = true; mark.depthWrite = false; mark.side = THREE.FrontSide; mark.polygonOffset = true; mark.polygonOffsetFactor = -2; mark.polygonOffsetUnits = -4;
  // The round grey clouds in the paint (`mark_dirt_wall`) look like a dirty lens. They lie in the mesh, so they are left out here.
  const [page = -9, x = 0, y = 0, w = 0, h = 0] = library.clouds ?? [], spot = uv().mul(library.size).sub(TSL.vec2(x, y)), shown = select(layer.sub(page).abs().lessThan(0.5).and(spot.x.greaterThan(0)).and(spot.y.greaterThan(0)).and(spot.x.lessThan(w)).and(spot.y.lessThan(h)), 0, 1);
  mark.opacityNode = texture(maps[0], uv()).depth(int(layer.add(0.5))).a.mul(shown);
  // Stains take light away and give none back. Lit like a surface they would mirror the sky when wet and come out lighter than the paving.
  const stain = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  // Its own colour does not count either, or mist would turn it into a pale patch. As with the shade under cars it fades with the mist in front of it.
  stain.colorNode = TSL.vec3(0); stain.blending = THREE.CustomBlending; stain.blendSrc = stain.blendSrcAlpha = THREE.ZeroFactor; stain.blendDst = THREE.OneMinusSrcAlphaFactor; stain.blendDstAlpha = THREE.OneFactor;
  stain.opacityNode = Fn(() => {
    const ray = positionWorld.sub(TSL.cameraPosition).toConst(), away = ray.length().max(0.001).toConst();
    return texture(maps[0], uv()).depth(int(layer.add(0.5))).a.mul(shown).mul(fogDepth(ray.div(away), away).mul(-2).exp());
  })();
  for (const m of [mark, stain]) m.userData.lean = { skip: true };
  return [make(false), make(true), mark, stain];
}

const nothing = { cells: [], settled: true, update() {}, power() {}, show() {}, break() {}, reset() {}, dispose() {}, count: () => ({ rooms: 0, draws: 0, triangles: 0, textureMB: 0 }) };

/** `panels` has the number of panels each block has in the running city. Props made for another build of a block are left out. */
export async function installProps(ctx, panels) {
  const sites = {};
  // A trial build often has as many panels as the published one. `trial` in the address asks for the newest list.
  const trial = new URLSearchParams(globalThis.location?.search ?? '').has('trial') ? -1 : 1;
  for (const [path, s] of Object.entries(built).sort(([a], [b]) => trial * (Number(b.includes('.live.')) - Number(a.includes('.live.'))))) if (!s.into && (s.panels === undefined || panels[s.slug] === s.panels) && !sites[s.slug]) sites[s.slug] = s;  // without `panels`: things in the open that belong to no building
  // A list with `into` has no place of its own: its rows join the rooms of a block, if that is the build they were made for.
  for (const list of Object.values(built)) for (const [slug, more] of Object.entries(list.into ?? {})) if (sites[slug]?.panels === more.panels) sites[slug] = { ...sites[slug], props: [...sites[slug].props.filter((r) => !more.without.some(([name, cell]) => r[0] === name && r[10] === cell)), ...more.props] };
  const slugs = Object.keys(sites);
  // Never silently: without this the rooms stand empty, and a film of them looks as if nobody had furnished them.
  const missing = !library ? 'library.json' : Object.keys(files).length < 3 ? 'library.bin, colour.bin or surface.bin' : '';
  if (missing) { console.error(`Arba is empty: ${missing} is missing from this build`); return nothing; }
  for (const [slug, n] of Object.entries(panels)) if (!sites[slug]) console.error(`${slug} is empty: no props.json fits its ${n} panels in this build`);
  if (!slugs.length) return nothing;
  const get = (url) => fetch(url).then((r) => { if (!r.ok) throw Error(`${url}: ${r.status}`); return r.arrayBuffer(); });
  const [mesh, colour, relief] = await Promise.all(['./library.bin', './colour.bin', './surface.bin'].map((f) => get(files[f]))), bc = ctx.renderer.hasFeature('texture-compression-bc');
  const maps = [array(colour, true, ctx.tier, bc), array(relief, false, ctx.tier, bc)], small = TSL.uniform(1), lamps = TSL.uniform(1), looks = materials(maps, small, lamps);
  const floats = new Float32Array(mesh, 0, library.vertices * STRIDE / 4), bytes = new Uint8Array(mesh, 0, library.vertices * STRIDE), signed = new Int8Array(mesh, 0, library.vertices * STRIDE), indices = new Uint16Array(mesh, library.vertices * STRIDE);
  const reach = reachOf(ctx.renderer.isStandIn ? 'lean' : ctx.tier), cells = [], hidden = new Set(), broken = new Set();
  for (const [path, site] of Object.entries(sites)) {
    if (!slugs.includes(site.slug)) continue;
    const rooms = new Map();
    for (const [as, x, foot, z, turn, rx, ry, scale, tone, panel, cell, depth, set] of site.props) {
      // An oval frame with nothing in it was a black ring on the wall. A framed picture hangs there instead; its foot is the floor.
      const empty = as === 'hanging_picture_frame_03', name = empty ? 'framed_plants' : as, y = empty ? foot - 1.4 : foot;
      if (!reach[depth]) continue;
      const soft = library.models[name]?.mark, key = `${site.slug}/${cell}/${depth}/${set ?? ''}${soft ? '/marks' : ''}`;
      if (!rooms.has(key)) rooms.set(key, { key, slug: site.slug, depth, set, soft, items: [], box: new THREE.Box3(), room: site.rooms?.[cell], mesh: null, near: false });
      const r = rooms.get(key), piece = library.models[name];
      if (!piece) continue;
      const size = Math.max(...piece.high.map(Math.abs), ...piece.low.map(Math.abs)) * scale;
      r.items.push({ name, piece, pose: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, turn, -ry, 'YXZ')), new THREE.Vector3(scale, scale, scale)), tone, panel });
      r.box.expandByPoint(new THREE.Vector3(x - size, y - size, z - size)).expandByPoint(new THREE.Vector3(x + size, y + size, z + size));
    }
    cells.push(...rooms.values());
  }

  /** Merges a room. Around 5 ms for a full flat, so at most one a frame. */
  function build(c) {
    const lod = ctx.tier === 'low' ? 1 : 0;
    // On Low small things keep enough shape to be looked at from close by. The lean renderer's machines have to be thriftier: a furnished flat has 40,000 triangles.
    const whole = ctx.renderer.isStandIn ? 900 : 2700, pick = (i) => i.piece.lods[lod && i.piece.lods[0][3] < whole ? 0 : lod];
    let nv = 0, ni = 0, nc = 0;
    for (const i of c.items) { const [, v, , n, solid] = pick(i); nv += v; ni += solid; nc += n - solid; }
    const position = new Float32Array(nv * 3), normal = new Int8Array(nv * 4), at = new Float32Array(nv * 2), tint = new Uint8Array(nv * 4), info = new Uint8Array(nv * 4), index = new Uint32Array(ni + nc);
    let v0 = 0, a0 = 0, b0 = ni;
    for (const i of c.items) {
      const [from, count, first, total, solid] = pick(i), e = i.pose.elements, k = 1 / Math.hypot(e[0], e[1], e[2]), tone = i.tone;
      for (let v = 0; v < count; v++) {
        const f = (from + v) * (STRIDE / 4), o = (from + v) * STRIDE, d = v0 + v, x = floats[f], y = floats[f + 1], z = floats[f + 2], p = signed[o + 12] * k, q = signed[o + 13] * k, r = signed[o + 14] * k;
        position[d * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; position[d * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; position[d * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        normal[d * 4] = e[0] * p + e[4] * q + e[8] * r; normal[d * 4 + 1] = e[1] * p + e[5] * q + e[9] * r; normal[d * 4 + 2] = e[2] * p + e[6] * q + e[10] * r;
        at[d * 2] = floats[f + 4]; at[d * 2 + 1] = floats[f + 5];
        const takes = tone && bytes[o + 31] & 8;
        for (let n = 0; n < 3; n++) tint[d * 4 + n] = takes ? Math.min(255, bytes[o + 24 + n] * tone[n]) : bytes[o + 24 + n];
        tint[d * 4 + 3] = bytes[o + 27];
        for (let n = 0; n < 4; n++) info[d * 4 + n] = bytes[o + 28 + n];
      }
      i.ranges = [[a0, solid], [b0, total - solid]];
      for (let n = 0; n < solid; n++) index[a0++] = v0 + indices[first + n];
      for (let n = solid; n < total; n++) index[b0++] = v0 + indices[first + n];
      if (broken.has(`${c.slug}:${i.panel}`)) for (const [s, n] of i.ranges) index.fill(0, s, s + n);
      v0 += count;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(normal, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(at, 2));
    g.setAttribute('tint', new THREE.BufferAttribute(tint, 4, true)); g.setAttribute('info', new THREE.BufferAttribute(info, 4, true)); g.setIndex(new THREE.BufferAttribute(index, 1));
    if (nc) { g.addGroup(0, ni, 0); g.addGroup(ni, nc, 1); }
    c.mesh = new THREE.Mesh(g, c.soft ? (nc ? looks.slice(2, 4) : looks[2]) : nc ? looks.slice(0, 2) : looks[0]); c.mesh.name = `arba ${c.key}`;
    if (c.soft) c.mesh.renderOrder = -1;
    c.mesh.castShadow = !c.soft && c.depth < (ctx.tier === 'low' ? 1 : 2); c.mesh.receiveShadow = true; c.mesh.matrixAutoUpdate = false;
    ctx.scene.add(c.mesh);
    markStatic(c.mesh);
  }

  // Rooms are merged when somebody comes near, and a set of the mission only when its signal is given. The title card shows one point of
  // every kind first, or its shaders are written in the middle of the run.
  const speck = (groups) => {
    const g = new THREE.BufferGeometry(), four = () => new THREE.BufferAttribute(new Uint8Array(12), 4, true);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(12), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(6), 2));
    g.setAttribute('tint', four()); g.setAttribute('info', four()); g.setIndex(new THREE.BufferAttribute(new Uint32Array(groups ? 6 : 3), 1));
    if (groups) { g.addGroup(0, 3, 0); g.addGroup(3, 3, 1); }
    return g;
  };
  const kinds = new Set(cells.map((c) => `${c.soft ? 'soft' : c.depth < (ctx.tier === 'low' ? 1 : 2) ? 'cast' : 'plain'}`));
  for (const kind of kinds) for (const two of [false, true]) {
    const first = kind === 'soft' ? 2 : 0, m = new THREE.Mesh(speck(two), two ? looks.slice(first, first + 2) : looks[first]);
    m.castShadow = kind === 'cast'; m.receiveShadow = true; markStatic(m); render.prepare(m);
  }

  const opened = new Set();
  // A site may say which signal of the mission its sets wait for: "shows": { "run": "run/dressed" }. The snapshot keeps every signal
  // that was given, so this holds for whoever joins late, and after a restart the set is gone again.
  const awaits = Object.assign({}, ...Object.values(sites).map((s) => s.shows ?? {}));
  const told = new Set();
  const shown = (c, eye, spots) => {
    if (c.set && (hidden.has(c.set) || (awaits[c.set] && !told.has(awaits[c.set])))) return false;
    const d = c.box.distanceToPoint(eye);
    // What a broken wall has laid open
    if (opened.has(c.key)) return d < reach[c.depth] * (c.room?.near ?? 1) && Math.abs(eye.y - 1.6 - c.room.floor) < 14;
    return visible(c, d, eye.y, spots, reach);
  };
  const size = new THREE.Vector3();
  let started = false;
  const api = {
    cells, library,
    /** True once everything in reach is standing. */
    settled: false,
    update() {
      const eye = ctx.camera.position, spots = locate(sites, eye);
      told.clear(); for (const t of ctx.snapshot?.told ?? []) told.add(t.id);
      const waiting = [];
      for (const c of cells) {
        c.near = shown(c, eye, spots);
        if (c.mesh) c.mesh.visible = c.near;
        else if (c.near) waiting.push(c);
      }
      api.settled = !waiting.length;
      if (!waiting.length) return;
      // The room one is in before the one next door: among those that reach the eye the smallest comes first.
      const rank = (c) => c.box.distanceToPoint(eye) + c.depth * 3 + Math.min(c.box.getSize(size).x * size.z, 2000) / 1000;
      waiting.sort((a, b) => rank(a) - rank(b));
      // At the start everything around the camera at once, while the picture still loads: missions open with a close look at a room.
      const until = performance.now() + (started ? 0 : 700);
      started = true;
      do build(waiting.shift()); while (waiting.length && performance.now() < until);
    },
    power(a, b) { small.value = a; lamps.value = b; },
    show(set, on) { if (on) hidden.delete(set); else hidden.add(set); render.staticChanged(); },
    /** Whatever stood on a panel or hung from it goes with the panel. */
    break(slug, panel) {
      broken.add(`${slug}:${panel}`);
      // What stood behind a broken wall, door or window can be seen from now on.
      const at = new THREE.Vector3();
      for (const c of cells) if (c.slug === slug) for (const i of c.items) if (i.panel === panel) {
        at.setFromMatrixPosition(i.pose);
        for (const o of cells) if (o.slug === slug && o.room && Math.abs(o.room.floor - c.room.floor) < 1 && o.box.distanceToPoint(at) < 0.6) opened.add(o.key);
      }
      for (const c of cells) if (c.slug === slug && c.mesh) for (const i of c.items) if (i.panel === panel) {
        const index = c.mesh.geometry.index;
        for (const [s, n] of i.ranges) if (n) { index.array.fill(0, s, s + n); index.addUpdateRange(s, n); index.needsUpdate = true; }
      }
    },
    reset() { if (!broken.size) return; broken.clear(); opened.clear(); for (const c of cells) if (c.mesh) { ctx.scene.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh = null; } },
    /** What is standing now, for reports. */
    count() { const on = cells.filter((c) => c.mesh?.visible); return { rooms: on.length, draws: on.reduce((n, c) => n + Math.max(1, c.mesh.geometry.groups.length), 0), triangles: on.reduce((n, c) => n + c.mesh.geometry.index.count / 3, 0), textureMB: Math.round(maps.reduce((n, m) => n + (m.mipmaps?.length ? m.mipmaps.reduce((s, l) => s + (l.data?.byteLength ?? 0), 0) : 0), 0) / 1e5) / 10 }; },
    dispose() { for (const c of cells) if (c.mesh) { ctx.scene.remove(c.mesh); c.mesh.geometry.dispose(); } for (const m of [...maps, ...looks]) m.dispose(); },
  };
  return api;
}
