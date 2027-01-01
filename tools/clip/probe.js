// Runs inside the page, after the game has started: tools/clip/capture.mjs imports it by its address on the dev server. The game does not know it.
// After every drawn picture it writes down where everything solid was DRAWN: skinning matrices of people, soldiers and horses (soldiers' are read back from the
// graphics chip, where they are made), the matrix of every rigid thing, and once each shape. Nothing is judged here, tools/clip/judge.mjs does that without the chip.
import { onStage } from '/src/client/stage/people.ts';
import { Army } from '/src/client/characters/army/index.ts';
import { Arena } from '/src/client/world/arena.ts';
import { bodies as players } from '/src/client/characters/players/api.ts';

const g = window.__game, { ctx, modules, THREE } = g;
const REACH = 45, BONES = 76, MEN = 40, MOST = 90;
const module = (name) => modules.find((m) => m.name === name);

// ---- To the disk: a line of JSON, then the numbers it names ----
let parts = [], line = Promise.resolve(), port = 0;
export function open(p) { port = p; }
function record(meta, arrays = {}) {
  const list = Object.entries(arrays), raw = list.map(([, a]) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength));
  meta.arrays = list.map(([name, a]) => [name, a.constructor.name, a.length]);
  const head = new TextEncoder().encode(JSON.stringify(meta)), size = new Uint32Array([head.length, raw.reduce((n, r) => n + r.length + ((4 - (r.length % 4)) % 4), 0)]), pad = (n) => new Uint8Array((4 - (n % 4)) % 4);
  parts.push(new Uint8Array(size.buffer), head, pad(head.length)); for (const r of raw) parts.push(r.slice(), pad(r.length));
}
export async function flush() {
  if (!parts.length) return; const blob = new Blob(parts); parts = [];
  line = line.then(() => fetch(`http://127.0.0.1:${port}/`, { method: 'POST', body: blob, mode: 'no-cors' })); await line;
}

// ---- Back from the graphics chip ----
const backend = ctx.renderer.backend, device = backend.device;
const stored = (a) => (backend.has(a) ? backend.get(a).buffer : undefined);
async function read(asks) {
  // Each: { buffer, at, size } in bytes. One buffer for all of them, or the page waits for each.
  const total = asks.reduce((n, a) => n + Math.ceil(a.size / 4) * 4, 0); if (!total) return [];
  const to = device.createBuffer({ size: total, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ }), encoder = device.createCommandEncoder(); let at = 0;
  for (const a of asks) { const n = Math.ceil(a.size / 4) * 4; encoder.copyBufferToBuffer(a.buffer, a.at, to, at, n); at += n; }
  device.queue.submit([encoder.finish()]); await to.mapAsync(GPUMapMode.READ); const all = to.getMappedRange().slice(0); to.destroy(); at = 0;
  return asks.map((a) => { const from = at; at += Math.ceil(a.size / 4) * 4; return all.slice(from, from + a.size); });
}

// ---- Shapes ----
let shapes = 0; const known = new WeakMap(), rigs = new Map();
/** Only the corners that some triangle uses, renumbered. */
function compact(index, from, count, keep) {
  const map = new Map(), out = new Uint32Array(count), used = [];
  for (let i = 0; i < count; i++) { const v = index[from + i]; let to = map.get(v); if (to === undefined) { map.set(v, (to = used.length)); used.push(v); } out[i] = to; }
  return keep(used, out);
}
function shape(name, position, index, more = {}, arrays = {}) { const id = ++shapes; record({ kind: 'shape', id, name, ...more }, { position, index, ...arrays }); return id; }

// ---- The town and the ground: many meshes in one buffer ----
const arenas = new Set(), pieces = new Map();
{ const update = Arena.prototype.update; Arena.prototype.update = function () { arenas.add(this); return update.call(this); };
  const blank = Arena.prototype.blank; Arena.prototype.blank = function (piece, at, n) { if (piece) { const p = pieces.get(piece); if (p) p.stale = true; } return blank.call(this, piece, at, n); }; }
const eye = new THREE.Vector3(), box = new THREE.Box3(), m4 = new THREE.Matrix4();
async function town(n) {
  const wanted = [], now = new Set();
  for (const arena of arenas) for (const region of arena.regions.values()) for (const page of region.pages) for (const [lane, strip] of page.lanes) {
    if (!strip.mesh.visible) continue; const name = lane.options.name ?? 'ground'; if (lane.options.material.transparent && !/indow/.test(name)) continue;
    for (const piece of strip.pieces) {
      if (!piece.visible) continue; box.copy(piece.box).translate(region.origin); if (box.distanceToPoint(eye) > REACH) continue;
      now.add(piece); const p = pieces.get(piece); if (p && !p.stale) { if (p.gone) { p.gone = false; record({ kind: 'town', n, id: p.id, on: true }); } continue; }
      wanted.push({ piece, page, region, name, was: p?.id });
    }
  }
  for (const [piece, p] of pieces) if (!now.has(piece) && !p.gone) { p.gone = true; record({ kind: 'town', n, id: p.id, on: false }); }
  for (const w of wanted) {
    const { piece, page, region } = w, geometry = page.geometry, position = geometry.getAttribute('position'), slot = geometry.getAttribute('slot'), index = geometry.index, asks = [], own = {};
    const get = (key, a, at, count) => { const b = a.array.length ? null : stored(a); if (b) asks.push({ key, buffer: b, at: at * a.array.BYTES_PER_ELEMENT, size: count * a.array.BYTES_PER_ELEMENT, type: a.array.constructor }); else own[key] = a.array.slice(at, at + count); };
    get('position', position, piece.vertex * 3, piece.vertices * 3); get('index', index, piece.first, piece.count); if (slot) get('slot', slot, piece.vertex * 2, piece.vertices * 2);
    const got = await read(asks); asks.forEach((a, i) => { own[a.key] = new a.type(got[i]); });
    if (own.position.length < piece.vertices * 3 || own.index.length < piece.count) { record({ kind: 'lost', n, what: `a piece of ${w.name} could not be read` }); continue; }
    // Far from the camera a tile is large: only what can come near is kept.
    const p = own.position, near = [], c = [eye.x - region.origin.x, eye.y - region.origin.y, eye.z - region.origin.z], far = REACH + 60;
    for (let i = 0; i < own.index.length; i += 3) { const a = own.index[i] - piece.vertex, b = own.index[i + 1] - piece.vertex, d = own.index[i + 2] - piece.vertex; if (a === b || b === d || a === d) continue; const x = p[a * 3], z = p[a * 3 + 2], y = p[a * 3 + 1]; if (Math.max(Math.min(Math.abs(x - c[0]), Math.abs(p[b * 3] - c[0]), Math.abs(p[d * 3] - c[0])), Math.min(Math.abs(z - c[2]), Math.abs(p[b * 3 + 2] - c[2]), Math.abs(p[d * 3 + 2] - c[2]))) > far && !(Math.min(x, p[b * 3], p[d * 3]) <= c[0] && Math.max(x, p[b * 3], p[d * 3]) >= c[0])) continue; void y; near.push(a, b, d); }
    if (!near.length) { pieces.set(piece, { id: w.was ?? 0, gone: true, stale: false }); continue; }
    const id = compact(near, 0, near.length, (used, out) => {
      const at = new Float32Array(used.length * 3), slots = own.slot && new Uint16Array(used.length * 2); used.forEach((v, i) => { at.set(p.subarray(v * 3, v * 3 + 3), i * 3); slots?.set(own.slot.subarray(v * 2, v * 2 + 2), i * 2); });
      return shape(w.name, at, out, { world: 'town', origin: region.origin.toArray(), n, from: eye.toArray(), glass: /indow/.test(w.name) }, slots ? { slot: slots } : {});
    });
    if (w.was) record({ kind: 'town', n, id: w.was, on: false }); pieces.set(piece, { id, gone: false, stale: false });
  }
}
/** Which houses show which level of detail: a level that has faded out is still in the buffer. */
let states = null, told = '';
function levels(n) {
  const b = module('buildings'); states ??= b?.materials?.states; if (!states) return; const out = [];
  const seen = b.index.buildings; for (const t of b.nearby ?? []) for (const id of t.ids) { const s = seen[id]; if (Math.hypot(Math.max(s.min[0] - eye.x, 0, eye.x - s.max[0]), Math.max(s.min[2] - eye.z, 0, eye.z - s.max[2])) > REACH) continue; out.push([id, +(b.spots.get(id)?.fade ?? 0).toFixed(2), +t.fade.toFixed(2), s.source]); }
  const text = JSON.stringify(out); if (text !== told) { told = text; record({ kind: 'levels', n, houses: out }); }
}


// ---- Things: everything with a mesh of its own ----
const SKIP = /^(Springs|Distribution wires|Ground scars|vegetation|Smoke|Far fires|Flames|Fire in dust|Distant ranks|Army|People|breath|Shade under|Bullet holes|Vehicle smoke|Tyre marks|Skyline|Far windows|Walls|Windows|Rooms|haze|burst|pall|Lanterns|Far ground|Phone screens|player |glow|Street names|spray|cord|Snow|Rain)/;
const names = new WeakMap(), ids = new Map(); let things = 0;
function called(o) { let s = names.get(o); if (s) return s; const path = []; for (let p = o; p && p !== ctx.scene; p = p.parent) if (p.name) path.unshift(p.name); s = path.join(' > '); if (!o.name) { const geo = o.geometry; if (!geo.boundingBox) geo.computeBoundingBox(); const d = geo.boundingBox.getSize(new THREE.Vector3()).toArray().map((v) => v.toFixed(2)).join(' x '); s = `${s ? `${s} > ` : ''}nameless ${(geo.type ?? 'shape').replace('BufferGeometry', 'shape').replace('Geometry', '').toLowerCase()} ${d} m`; } names.set(o, s); return s; }
function solid(o) {
  const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m || !o.geometry?.attributes.position) return false;
  if (m.isMeshBasicNodeMaterial && (m.transparent || m.positionNode) || m.isSpriteNodeMaterial) return false;
  if (m.transparent && !m.depthWrite && !m.isMeshPhysicalNodeMaterial) return false; if ((o.layers.mask & ~4) === 0 || m.colorWrite === false) return false;
  return !SKIP.test(o.name);
}
/** Shapes whose numbers are let go once they are on the chip, the ground among them: asked for in one walk, there in the next. */
const wanted = new Map(), fetched = new WeakMap();
async function fetchShapes() {
  if (!wanted.size) return false; const list = [...wanted.keys()], asks = []; wanted.clear();
  for (const geo of list) { const p = geo.attributes.position, i = geo.index; asks.push({ buffer: stored(p), at: 0, size: p.count * 12 }); if (i) asks.push({ buffer: stored(i), at: 0, size: i.count * i.array.BYTES_PER_ELEMENT }); }
  const got = await read(asks); let k = 0; for (const geo of list) { const position = new Float32Array(got[k++]), i = geo.index; fetched.set(geo, { position, index: i ? new i.array.constructor(got[k++]) : Uint32Array.from({ length: geo.attributes.position.count }, (_, j) => j) }); } return true;
}
function base(o, name) {
  const geo = o.geometry, at = `${geo.drawRange.start}+${Math.min(geo.drawRange.count, geo.index?.count ?? geo.attributes.position.count)}`; let k = known.get(geo); if (k && k.at === at && k.version === geo.attributes.position.version) return k.id;
  const p = geo.attributes.position, back = fetched.get(geo); if (!back && (!p.array?.length || !p.getX || (geo.index && !geo.index.array.length))) { if (p.isInterleavedBufferAttribute || p.itemSize !== 3 || !stored(p) || (geo.index && !stored(geo.index))) { known.set(geo, { at, version: p.version, id: 0 }); record({ kind: 'lost', what: `the shape of ${name} is only on the chip` }); } else wanted.set(geo, p); return 0; }
  if (back) return known.set(geo, { at, version: p.version, id: compact(back.index, 0, back.index.length, (used, out) => { const to = new Float32Array(used.length * 3); used.forEach((v, i) => to.set(back.position.subarray(v * 3, v * 3 + 3), i * 3)); return shape(name, to, out); }) }).get(geo).id;
  let index = geo.index?.array; const start = geo.drawRange.start, count = Math.min(geo.drawRange.count, (index?.length ?? p.count) - start); if (!index) index = Uint32Array.from({ length: p.count }, (_, i) => i);
  const id = count < 3 || count > 6e6 ? 0 : compact(index, start, count - (count % 3), (used, out) => { const at = new Float32Array(used.length * 3); used.forEach((v, i) => { at[i * 3] = p.getX(v); at[i * 3 + 1] = p.getY(v); at[i * 3 + 2] = p.getZ(v); }); return shape(name, at, out); });
  known.set(geo, { at, version: p.version, id }); return id;
}
const last = new Map(); let shown = new Set();
const mounts = /^weapon(Mount)?:(\d+)/;
function thing(key, name, id, m, more) {
  if (!id) return; shown.add(key); const was = last.get(key), e = m.elements; if (was && was.id === id) { let same = true; for (let i = 0; i < 16 && same; i++) same = Math.abs(was.m[i] - e[i]) < 1e-6; if (same) return; }
  last.set(key, { id, m: Float64Array.from(e) }); moves.push([key, id, name, ...(was && was.id === id ? [] : [more ?? null])]); places.push(...e);
}
let moves = [], places = [];
const sphere = new THREE.Sphere();
function walk(o, held) {
  if (!o.visible || o.isLight) return; if (o.name === 'People') { for (const c of o.children) if (/^(Phones|Bags|Suitcases|Scripts|Bread)$/.test(c.name)) walk(c, held); return; } const mount = mounts.exec(o.name); if (mount) held = +mount[2];
  if (o.isMesh && !o.isSkinnedMesh && !o.isBatchedMesh && solid(o)) {
    const geo = o.geometry, name = called(o);
    if (geo.isInstancedBufferGeometry) { if (geo.instanceCount && !geo.attributes.slot) odd.set(name, (odd.get(name) ?? 0) + 1); }
    else {
      if (!geo.boundingSphere) geo.computeBoundingSphere();
      const key = `t${o.id}`;
      if (o.isInstancedMesh) { const n = Math.min(o.count, 4000); for (let i = 0; i < n; i++) { o.getMatrixAt(i, m4); m4.premultiply(o.matrixWorld); sphere.copy(geo.boundingSphere).applyMatrix4(m4); if (!(sphere.radius > 1e-3) || sphere.distanceToPoint(eye) > 30) continue; const id = base(o, name); thing(`${key}.${i}`, name, id, m4, { held, each: true, uuid: o.id }); } }
      else { sphere.copy(geo.boundingSphere).applyMatrix4(o.matrixWorld); if (sphere.distanceToPoint(eye) < REACH) { const id = base(o, name); thing(key, name, id, o.matrixWorld, { held, piece: o.userData.piece, cloth: !!geo.attributes.flex }); } }
    }
  }
  for (const c of o.children) walk(c, held);
}
const odd = new Map();

/** Cars are drawn from a table: each part of a car has its matrix there. */
const partShapes = new Map(), pools = new Set();
{ const Pool = (await import('/src/client/vehicles/pool.ts')).Pool, cull = Pool.prototype.cull; Pool.prototype.cull = function (c) { pools.add(this); return cull.call(this, c); }; }
function split(model) {
  let s = partShapes.get(model); if (s) return s; const { position, info } = model.attributes, index = model.index32.array, lists = model.parts.map(() => []), scale = 16, lod = model.lods[0];
  for (const [start, count] of lod) for (let i = start; i < start + count; i += 3) lists[info.array[index[i] * 4 + 3]]?.push(index[i], index[i + 1], index[i + 2]);
  s = lists.map((list, i) => (list.length ? compact(list, 0, list.length, (used, out) => { const at = new Float32Array(used.length * 3); used.forEach((v, k) => { for (let j = 0; j < 3; j++) at[k * 3 + j] = (position.array[v * 4 + j] / 32767) * scale; }); return shape(`${model.name} ${model.parts[i].name}`, at, out, { glass: model.parts[i].kind === 'glass' }); }) : 0));
  partShapes.set(model, s); return s;
}
const axis = new THREE.Vector3(), q4 = new THREE.Quaternion(), swing = new THREE.Matrix4(), back = new THREE.Matrix4();
function garage() {
  for (const pool of pools) for (let row = 0; row < pool.models.length; row++) {
    const model = pool.models[row]; if (!model) continue; const s = pool.spheres; if (Math.hypot(s[row * 4] - eye.x, s[row * 4 + 1] - eye.y, s[row * 4 + 2] - eye.z) - s[row * 4 + 3] > REACH) continue;
    const d = pool.data, o = row * pool.width * 4, own = split(model); let car = `${pool.live ? 'driven' : 'parked'} ${model.name} ${row}`; if (pool.live) for (const [id, c] of module('vehicles').cars) if (c.row === row) car = `vehicle ${id} ${model.name}`;
    const rows = (at) => m4.set(d[at], d[at + 1], d[at + 2], d[at + 3], d[at + 4], d[at + 5], d[at + 6], d[at + 7], d[at + 8], d[at + 9], d[at + 10], d[at + 11], 0, 0, 0, 1);
    model.parts.forEach((p, i) => {
      if (!own[i]) return;
      if (pool.live) { const at = o + (16 + i * 7) * 4; if (d[at + 24] >= 100) return; rows(at); }
      else {
        const four = (k) => d[o + (12 + (k >> 2)) * 4 + (k & 3)], leader = model.parent[i], turn = leader >= 0 ? four(leader) : p.kind === 'glass' ? 0 : four(i), which = leader >= 0 ? model.parts[leader] : p; if (four(i) >= 100 || turn >= 100) return;
        rows(o + 20); if (Math.abs(turn) > 1e-3) { swing.makeRotationFromQuaternion(q4.setFromAxisAngle(axis.fromArray(which.axis), turn)); m4.multiply(back.makeTranslation(...which.pivot)).multiply(swing).multiply(back.makeTranslation(-which.pivot[0], -which.pivot[1], -which.pivot[2])); }
      }
      if (Math.abs(m4.determinant()) < 1e-9) return; thing(`c${pool.live ? 'l' : 'p'}${row}.${i}`, `${car} ${p.name}`, own[i], m4, { car, live: pool.live });
    });
  }
}

// ---- Trees are drawn in one go for all: their trunks as round pillars, as thick as the drawn one at the height of a man. Boughs and leaves are left out. ----
const batches = new Set(), pillar = new THREE.CylinderGeometry(1, 1, 1, 10, 1); let pillarId = 0;
{ const { PlantBatch } = await import('/src/client/world/vegetation/batch.ts'), from = PlantBatch.prototype.trunksNear; PlantBatch.prototype.trunksNear = function (...a) { batches.add(this); return from.apply(this, a); }; }
function trees() {
  for (const b of batches) b.trunksNear(eye.x, eye.z, 40, (row) => { if ((b.gone.get(row) ?? 0) > 0.3) return; const d = b.instances.data, r = row * 8, v = b.plants.variants[d[r + 7]], size = d[r + 4], thick = v.trunk * size, high = Math.min(3, v.height * size * 0.4); if (!(thick > 0.03) || /crepe|juniper/.test(v.name)) return; pillarId ||= shape('tree', pillar.attributes.position.array, new Uint32Array(pillar.index.array)); thing(`tree${row}`, `tree ${v.name} ${row}`, pillarId, m4.makeScale(thick * 0.9, high, thick * 0.9).setPosition(d[r], d[r + 1] + high / 2, d[r + 2])); });
}

// ---- Everybody ----
/** Shape on the resting body with four bones for each corner. `list`: [{ name, position(v,k), bone(v,k), weight(v,k), index, from, count }]. */
function rig(key, name, rest, parents, list) {
  let id = rigs.get(key); if (id) return id; const at = [], bone = [], weight = [], index = [], groups = [];
  for (const s of list) compact(s.index, s.from, s.count, (used, out) => { const first = at.length / 3; groups.push([s.name, first, used.length, index.length, out.length]); for (const v of used) { for (let k = 0; k < 3; k++) at.push(s.position(v, k)); for (let k = 0; k < 4; k++) { bone.push(s.bone(v, k)); weight.push(s.weight(v, k)); } } for (const i of out) index.push(i + first); });
  id = ++shapes; rigs.set(key, id); record({ kind: 'rig', id, name, groups, parents: [...parents] }, { position: Float32Array.from(at), bone: Uint8Array.from(bone), weight: Float32Array.from(weight), index: Uint32Array.from(index), rest: Float32Array.from(rest) }); return id;
}
const ofGeometry = (name, geo, index = geo.index.array) => { const { position: p, skinIndex: b, skinWeight: w } = geo.attributes; return { name, index, from: 0, count: index.length, position: (v, k) => p.array[v * 3 + k], bone: (v, k) => b.array[v * 4 + k], weight: (v, k) => w.getComponent(v, k) }; };
let everybody = [], poses = [];
const near = (x, y, z, more = 0) => Math.hypot(x - eye.x, y - eye.y, z - eye.z) < 40 + more;
const frustum = new THREE.Frustum(), projection = new THREE.Matrix4();
const inPicture = (x, y, z, r = 1.3) => { sphere.center.set(x, y + 0.9, z); sphere.radius = r; return frustum.intersectsSphere(sphere); };

function gang() {
  for (const p of ctx.snapshot?.players ?? []) {
    const b = players.get(p.id); if (!b?.meshes?.length || !b.group.visible) continue; const { x, y, z } = b.group.position; if (!near(x, y, z)) continue;
    const fade = b.materials?.state?.fade?.value ?? 1; b.group.updateMatrixWorld();
    const meshes = b.meshes.map((m, i) => [m, b.shapes[i][2]]).filter(([m, s]) => m.visible && s?.index?.count && !/glass|brow/.test(m.name)), worn = b.worn?.mesh?.visible && b.worn.mesh.geometry.index?.count ? b.worn.mesh : null;
    const id = rig(`player ${p.id} ${b.character} ${b.look} ${meshes.map(([m, s]) => s.id).join()} ${worn?.geometry.id ?? ''}`, `player ${b.character}`, b.rig.rest, b.rig.parent, [...meshes.map(([m, s]) => ofGeometry(m.name.slice(7), s)), ...(worn ? [ofGeometry('worn', worn.geometry)] : [])]);
    const m = b.skeleton.boneMatrices, w = b.group.matrixWorld, rows = new Float32Array(BONES * 12);
    for (let i = 0; i < BONES; i++) { back.fromArray(m, i * 16).premultiply(w); const e = back.elements; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) rows[i * 12 + r * 4 + c] = e[c * 4 + r]; }
    everybody.push({ who: `player ${b.character}`, sort: 'player', id: p.id, rig: id, in: inPicture(x, y, z), thin: fade < 0.6 || undefined, at: [x, y, z], state: { stance: p.stance, vehicle: p.vehicle, stunt: p.stunt?.kind, floored: !!p.floored, falls: !!b.flesh?.falls, swims: !!p.swimming, health: p.health, weapon: p.weapon, unarmed: !!p.unarmed, filmed: !!b.filmed, holds: p.holding, carries: p.carrying, dragged: p.draggedBy ?? undefined, seat: b.shown?.seat?.pose, away: !b.mount.visible || !!b.mount.userData.empty || !!b.mount.userData.hidden, stowed: b.animator?.armed === false || !!b.shown?.lowered || undefined } }); poses.push(rows);
  }
}
function folk() {
  for (const seen of onStage()) {
    const e = seen.world.elements; if (!near(e[12], e[13], e[14]) || !seen.folk) continue; const all = [[seen.key, seen]], actor = ctx.scene.getObjectByName(`stage/${seen.key}`); if (actor?.kid) all.push([`${seen.key}'s child`, actor.kid]);
    if (actor && !visible(actor)) continue;
    for (const [key, s] of all) {
      if (s !== seen && !s.folk) continue; const f = s.folk, id = rig(`folk ${f.who.id}`, `${f.who.id}`, s.body.motion.rest, s.body.motion.parent, [ofGeometry('body', f.body[1])]), rows = new Float32Array(BONES * 12), w = s.world.elements; s.body.put(rows, 0, s.world, [0, 0, 0]);
      everybody.push({ who: key, sort: 'person', id: key, rig: id, in: inPicture(w[12], w[13], w[14]), at: [w[12], w[13], w[14]], floor: s.floor ?? undefined, state: { pose: s === seen ? actor?.pose : 'child', clip: s.body.clip?.name, role: f.who.id, carried: !!actor?.carried, fall: actor?.fall, holds: s.body.holds, tipped: Math.abs(actor?.rotation.x ?? 0) + Math.abs(actor?.rotation.z ?? 0) > 0.35 } }); poses.push(rows);
    }
  }
}
const visible = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
const armies = new Set(); { const update = Army.prototype.update; Army.prototype.update = function (...a) { armies.add(this); return update.apply(this, a); }; }
const soft = /^(hair|beard|crest)/;
function dressed(crowd, slot) {
  const o = crowd.outfits[slot], d = crowd.data; if (!o) return 0; const on = o.parts.map((p, i) => [p, i]).filter(([p, i]) => !(o.dress[i] & 0x80000000) && !soft.test(p.name)); if (!on.length) return 0;
  const key = `army ${on.map(([p]) => p.id).join()}`; if (rigs.has(key)) return rigs.get(key);
  const vertices = d.vertices, indices = new Uint16Array(d.indices.buffer, d.indices.byteOffset, d.indices.length * 2), horse = on.some(([p]) => /^horse_/.test(p.name)), dog = on.some(([p]) => /^dog_/.test(p.name)), sk = d.skeletons[horse ? 1 : dog ? 2 : 0];
  return rig(key, horse ? 'horse' : dog ? 'dog' : 'soldier', sk.rest, sk.parents, on.map(([p]) => { const l = [2, 1, 0].find((i) => p.lods[i]?.[1] > 2) ?? 0, word = (v, k) => vertices[(p.vertexBase + v) * 6 + k];
    return { name: p.name, index: indices, from: p.lods[l][0], count: p.lods[l][1], position: (v, k) => ((k === 2 ? word(v, 1) & 65535 : k ? word(v, 0) >>> 16 : word(v, 0) & 65535) / 65535 * 2 - 1) * d.range, bone: (v, k) => (word(v, 3) >>> (k * 8)) & 255, weight: (v, k) => ((word(v, 4) >>> (k * 8)) & 255) / 255 }; }));
}
let skipped = 0;
async function host() {
  for (const army of armies) {
    const c = army.crowd; if (!c || !c.group.visible) continue; const drawn = new Set(); for (const list of [c.solid, c.rear, c.cards]) for (let i = 0; i < list.count; i++) drawn.add(list.entries[i * 2] & 4095);
    const owner = new Map(), v = ctx.snapshot?.soldiers, view = new Map(); for (let i = 0; i < (v?.count ?? 0); i++) view.set(v.id[i], i);
    for (const m of army.men) if (m && m.slot >= 0) owner.set(m.slot, m);
    const asks = [], who = [], buffer = stored(c.buffers.bones), half = c.parity * c.budget.slots; if (!buffer) continue;
    const list = [...drawn].map((slot) => ({ slot, man: owner.get(slot) })).filter(({ man }) => !man || near(...man.position)).sort((a, b) => (a.man?.distance ?? 0) - (b.man?.distance ?? 0));
    skipped += Math.max(0, list.length - 160); list.splice(160);
    for (const s of list) { who.push(s); asks.push({ buffer, at: (half + s.slot) * MEN * 48, size: MEN * 48 }); }
    const got = await read(asks), main = army === module('characters')?.army; let count = 0;
    who.forEach(({ slot, man }, i) => {
      const rows = new Float32Array(got[i]), id = dressed(c, slot); if (!id || count >= MOST) { if (id) skipped++; return; } const x = rows[3], y = rows[7], z = rows[11]; const o = c.outfits[slot], horse = o.parts.some((p) => /^horse_/.test(p.name)), dog = o.parts.some((p) => /^dog_/.test(p.name));
      // The place of the hips: matrix of bone 0 times its rest.
      const sk = c.data.skeletons[horse ? 1 : dog ? 2 : 0].rest, px = rows[0] * sk[0] + rows[1] * sk[1] + rows[2] * sk[2] + x, py = rows[4] * sk[0] + rows[5] * sk[1] + rows[6] * sk[2] + y, pz = rows[8] * sk[0] + rows[9] * sk[1] + rows[10] * sk[2] + z; if (!near(px, py, pz)) return;
      const seen = inPicture(px, py - 0.9, pz, 1.8); if (!seen && !inPicture(px, py - 0.9, pz, 5)) return; count++; const k = man && main ? view.get(man.id) : undefined, tag = main ? '' : 'staged ';
      everybody.push({ who: `${tag}${horse ? 'horse' : dog ? 'dog' : 'soldier'} ${man ? man.id : `slot ${slot}`}${man && o !== man.outfit ? ' (mount)' : ''}`, sort: horse ? 'horse' : dog ? 'dog' : man ? 'soldier' : 'loose', id: slot, rig: id, in: seen, thin: (man?.veil ?? 0) > 0.4 || undefined, at: [px, py, pz], state: { unit: man?.unit, alive: man?.alive, anim: k !== undefined ? v.anim[k] : man?.anim, pose: k !== undefined ? v.pose?.[k] : undefined, clip: man?.clip?.name, physics: !!man?.physics, dying: !!man?.dying, speed: man?.speed, flags: man?.flags, distance: man?.distance } }); poses.push(rows);
    });
  }
}

// ---- One picture ----
let first = true;
export async function picture(n, info) {
  const cam = ctx.camera; cam.updateMatrixWorld(); eye.setFromMatrixPosition(cam.matrixWorld); projection.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frustum.setFromProjectionMatrix(projection, cam.coordinateSystem, cam.reversedDepth);
  moves = []; places = []; everybody = []; poses = []; shown = new Set(); odd.clear(); skipped = 0;
  await town(n); levels(n); walk(ctx.scene, undefined); if (await fetchShapes()) walk(ctx.scene, undefined); garage(); trees(); gang(); folk(); await host();
  const gone = []; for (const key of last.keys()) if (!shown.has(key)) { gone.push(key); last.delete(key); }
  const rows = new Float32Array(poses.reduce((s, p) => s + p.length, 0)); let at = 0; for (const p of poses) { rows.set(p, at); at += p.length; }
  everybody.forEach((b, i) => { b.bones = poses[i].length / 12; });
  const s = ctx.snapshot;
  record({ kind: 'frame', n, tick: s?.tick, act: s?.objective?.id, ...info, eye: eye.toArray(), film: ctx.film?.active ? +(ctx.film.time ?? 0).toFixed(3) : null, camera: { projection: cam.projectionMatrix.toArray(), inverse: cam.matrixWorldInverse.toArray(), near: cam.near, fov: cam.fov, reversed: !!cam.reversedDepth }, bodies: everybody, moves, gone, skipped, odd: first ? [...odd] : undefined, vehicles: (s?.vehicles ?? []).map((v) => [v.id, v.kind, v.position, v.velocity]) }, { rows, places: Float64Array.from(places) });
  first = false; await flush(); return { bodies: everybody.length, moves: moves.length, shapes, skipped };
}
