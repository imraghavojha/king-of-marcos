// Experiment D: runs in Node and in the page alike. Everything it answers is a fingerprint of the bits.
export async function run({ core, gen, navcat, blocks, meshes, pairs }) {
  const out = {}, hash = (h, f) => { const b = new Uint8Array(Float64Array.from(f).buffer); for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 16777619) >>> 0; return h; }, H0 = 2166136261;
  await core.init();
  const cfg = { cs: 0.1, ch: 0.05, tileSize: 64, walkableRadius: 3, walkableHeight: 34, walkableClimb: 8, walkableSlopeAngle: 50, maxSimplificationError: 1.1, maxEdgeLen: 120 };
  for (const [name, m] of Object.entries(meshes)) {
    const list = pairs[name], v = (p) => ({ x: p[0], y: p[1], z: p[2] }), he = { halfExtents: { x: 1, y: 1, z: 1 } };
    const r = gen.generateTiledNavMesh(m.positions, m.indices, cfg), q = new core.NavMeshQuery(r.navMesh, { maxNodes: 4096 });
    out[name + ' recast, map'] = hash(H0, core.exportNavMesh(r.navMesh));
    out[name + ' recast, memory of the library'] = core.Raw.Module.HEAPU8 ? core.Raw.Module.HEAPU8.length / 1e6 + ' MB, can be read' : 'cannot be read';
    let h = H0; for (const [a, b] of list) h = hash(h, q.computePath(v(a), v(b), he).path.flatMap((p) => [p.x, p.y, p.z])); out[name + ' recast, ways'] = h;
    const crowd = () => new core.Crowd(r.navMesh, { maxAgents: 256, maxAgentRadius: 0.5 }), par = { radius: 0.31, height: 1.7, maxAcceleration: 12, maxSpeed: 3.5, collisionQueryRange: 4, pathOptimizationRange: 9, separationWeight: 2 };
    const A = crowd(), men = list.slice(0, 100).map(([a, b]) => { const g = A.addAgent(q.findClosestPoint(v(a), he).point, par); g.requestMoveTarget(q.findClosestPoint(v(b), he).point); return g; }), spots = (l) => l.flatMap((g) => { const p = g.position(), w = g.velocity(); return [p.x, p.y, p.z, w.x, w.y, w.z]; });
    h = H0; let B, copies;
    for (let t = 0; t < 300; t++) {
      A.update(1 / 30); h = hash(h, spots(men));
      // A copy in the middle, with everything the wrapper lets one read and set: place, speed, goal.
      if (t === 150) { B = crowd(); copies = men.map((g, i) => { const c = B.addAgent(g.position(), par), w = g.velocity(); c.raw.set_vel(0, w.x); c.raw.set_vel(1, w.y); c.raw.set_vel(2, w.z); c.requestMoveTarget(q.findClosestPoint(v(list[i][1]), he).point); return c; }); }
      else if (t > 150) B.update(1 / 30);
    }
    out[name + ' recast, crowd'] = h;
    const s = spots(men), c = spots(copies); let far = 0, apart = 0; for (let i = 0; i < s.length; i += 6) { const d = Math.hypot(s[i] - c[i], s[i + 2] - c[i + 2]); far = Math.max(far, d); if (d > 0) apart++; }
    out[name + ' recast, a copy in the middle'] = `${apart} of ${men.length} elsewhere after 5 s, up to ${far.toFixed(2)} m`;
    // The same with navcat.
    const n = blocks.generateTiledNavMesh({ positions: m.positions, indices: m.indices }, { cellSize: 0.1, cellHeight: 0.05, tileSizeVoxels: 64, tileSizeWorld: 6.4, walkableRadiusVoxels: 3, walkableRadiusWorld: 0.3, walkableClimbVoxels: 8, walkableClimbWorld: 0.4, walkableHeightVoxels: 34, walkableHeightWorld: 1.7, walkableSlopeAngleDegrees: 50, borderSize: 6, minRegionArea: 8, mergeRegionArea: 20, maxSimplificationError: 1.1, maxEdgeLength: 120, maxVerticesPerPoly: 6, detailSampleDistance: 0.6, detailSampleMaxError: 0.05 }).navMesh;
    const T = JSON.stringify(n.tiles); h = H0; for (let i = 0; i < T.length; i++) h = Math.imul(h ^ T.charCodeAt(i), 16777619) >>> 0; out[name + ' navcat, map'] = h;
    h = H0; for (const [a, b] of list) h = hash(h, navcat.findPath(n, a, b, [1, 1, 1], navcat.DEFAULT_QUERY_FILTER).path.flatMap((p) => [...p.position])); out[name + ' navcat, ways'] = h;
    const { crowd: K } = blocks, F = navcat.DEFAULT_QUERY_FILTER, C = K.create(0.5), near = (p) => navcat.findNearestPoly(navcat.createFindNearestPolyResult(), n, p, [1, 1, 1], F);
    for (const [a, b] of list.slice(0, 100)) { const g = K.addAgent(C, n, [...near(a).position], { ...par, updateFlags: 31, queryFilter: F }), e = near(b); K.requestMoveTarget(C, g, e.nodeRef, [...e.position]); }
    const all = (k) => Object.values(k.agents).flatMap((g) => [...g.position, ...g.velocity]), copy = (k) => { const p = new Map(); return structuredCloneButFunctions(k, p); };
    let D, d = H0; h = H0;
    for (let t = 0; t < 300; t++) { K.update(C, n, 1 / 30); h = hash(h, all(C)); if (t === 150) D = copy(C); else if (t > 150) K.update(D, n, 1 / 30); }
    out[name + ' navcat, crowd'] = h; const x = all(C), y = all(D); out[name + ' navcat, a copy in the middle'] = x.every((e, i) => e === y[i]) ? 'the same to the bit' : 'not the same';
  }
  return out;
}
/** Everything is a plain object or array; only the filters are functions, and those are shared. */
function structuredCloneButFunctions(o, seen) {
  if (o === null || typeof o !== 'object') return o;
  if (seen.has(o)) return seen.get(o);
  if (ArrayBuffer.isView(o)) return o.slice();
  const c = Array.isArray(o) ? [] : Object.create(Object.getPrototypeOf(o)); seen.set(o, c);
  for (const k of Object.keys(o)) c[k] = structuredCloneButFunctions(o[k], seen);
  return c;
}
