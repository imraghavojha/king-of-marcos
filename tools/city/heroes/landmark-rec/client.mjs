// What the hall needs besides its mesh: lamps near the eye, sheets of glass you can see through, and the pools.
// Mounted by ../landmark-kit/client.mjs in every mission and by look.js for pictures.
import * as T from 'three/webgpu';
import { render, surface } from '../../../../src/client/render/api.ts';
import site from './site.json';
import hero from './hero.json';

export async function install(ctx) {
  const root = new T.Group(), low = ctx.params?.get('tier') === 'low' || ctx.tier === 'low', most = low ? 8 : 18;
  root.name = 'landmark-rec'; ctx.scene.add(root);
  const index = await ctx.assets.json('city/buildings/index.json'), id = index.buildings.findIndex((b) => index.heroes?.[b.source] === hero.slug);
  // ---- glass
  const glass = surface(new T.MeshStandardNodeMaterial({ color: 0x7f9fa6, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.17, side: T.DoubleSide, depthWrite: false }), { sheltered: true });
  const flat = new T.PlaneGeometry(1, 1), round = (() => { const s = new T.Shape(); s.moveTo(-0.5, -0.5); s.lineTo(0.5, -0.5); s.lineTo(0.5, 0); s.absellipse(0, 0, 0.5, 0.5, 0, Math.PI, false); s.lineTo(-0.5, -0.5); return new T.ShapeGeometry(s, 14); })();
  const at = new T.Object3D(), broken = new Set(), sheets = [];
  at.rotation.order = 'YXZ';
  const kinds = [[flat, site.panes.filter((p) => !p.arch)], [round, site.panes.filter((p) => p.arch)]];
  for (const [shape, list] of kinds) { const mesh = new T.InstancedMesh(shape, glass, list.length); mesh.renderOrder = 10; mesh.frustumCulled = false; root.add(mesh); sheets.push([mesh, list]); }
  function lay() {
    for (const [mesh, list] of sheets) {
      list.forEach((p, i) => {
        const h = p.arch ? p.h : p.h, k = broken.has(p.panel) ? 0 : 1;
        at.position.fromArray(p.position); at.rotation.set(-(p.pitch ?? 0), p.yaw, 0);
        // The arched sheet is square with a half circle on top; stretch the lower part by moving its middle.
        if (p.arch) { at.position.y += h / 2 - p.w / 2; at.scale.set(p.w * k, p.w * k, 1); } else at.scale.set(p.w * k, h * k, 1);
        at.updateMatrix(); mesh.setMatrixAt(i, at.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  lay();
  // The world the player walks in knows which panels stand. Follow it, so breaks, restarts and late joins all agree.
  const marker = index.sets?.[hero.slug]?.cavalry?.[0]?.[0] ?? -1; // the first panel of the army's set tells whether it is here
  const base = () => ctx.level?.world?.boxes.find((b) => b.b === id)?.base;
  let first, revision = -1;
  function follow() {
    const world = ctx.level?.world;
    if (!world || world.revision === revision) return;
    revision = world.revision; first ??= base();
    if (first === undefined) return;
    if (marker >= 0) camp = forced ?? world.hp[first + marker] > 0;
    let changed = false;
    for (const { panel } of site.panes) { const gone = !(world.hp[first + panel] > 0); if (gone !== broken.has(panel)) { changed = true; if (gone) broken.add(panel); else broken.delete(panel); } }
    if (changed) lay();
  }
  // ---- water
  const { sin, cos, time, positionWorld, vec3, cameraViewMatrix, mix } = await import('three/tsl');
  const wet = surface(new T.MeshStandardNodeMaterial({ color: 0x3fa3b0, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.52, depthWrite: false }), { sheltered: true }), q = positionWorld;
  const wave = (a, b, s, k) => cos(q.x.mul(a).add(q.z.mul(b)).add(time.mul(s))).mul(k);
  wet.normalNode = cameraViewMatrix.transformDirection(vec3(wave(2.1, 1.3, 1.1, 0.03).add(wave(-3.7, 2.9, 1.7, 0.02)), 1, wave(1.2, -2.6, 1.3, 0.03).add(wave(4.3, 3.1, 2.1, 0.016))).normalize());
  void sin; void mix;
  for (const { outline, level } of site.pools) {
    const shape = new T.Shape(outline.map(([x, z]) => new T.Vector2(x, -z))), mesh = new T.Mesh(new T.ShapeGeometry(shape), wet);
    mesh.rotation.x = -Math.PI / 2; mesh.position.y = level; mesh.renderOrder = 9; root.add(mesh);
  }
  // ---- light
  // The hall has 230 lamps and a frame can afford few. Lamps hang in groups of about 20 by 17 m; the groups near the eye burn lamp by
  // lamp, each one further off as a single lamp with the strength of them all, so the far end of a big room is never black.
  const turn = [Math.cos(hero.yaw), Math.sin(hero.yaw)], local = (x, z) => { const u = x - hero.origin[0], v = hero.origin[2] - z; return [turn[0] * u + turn[1] * v, turn[0] * v - turn[1] * u]; };
  const groups = new Map();
  site.lights.forEach((l, i) => {
    const [x, y] = local(l.position[0], l.position[2]), h = l.position[1] - hero.origin[1], floor = [0, 5, 10, 12].filter((v) => h > v).length;
    const key = [Math.floor(x / 20), Math.floor(y / 17.2), floor, l.direction ? 'd' : i, l.set ?? ''].join();
    if (!groups.has(key)) groups.set(key, { key, lamps: [], set: l.set, inside: !!l.direction });
    groups.get(key).lamps.push(l);
  });
  for (const g of groups.values()) {
    const n = g.lamps.length, first = g.lamps[0];
    g.centre = [0, 1, 2].map((k) => g.lamps.reduce((s, l) => s + l.position[k], 0) / n);
    g.whole = { ...first, position: g.centre, candela: g.lamps.reduce((s, l) => s + l.candela, 0), radius: first.radius + (n > 1 ? 7 : 0) };
  }
  const lit = new Map(), eye = new T.Vector3(), ahead = new T.Vector3(), ring = hero.footprints[0];
  const indoors = (x, y, z) => { const [u, v] = local(x, z); let odd = false; for (let i = 0, k = ring.length - 1; i < ring.length; k = i++) if (ring[i][1] > v !== ring[k][1] > v && u < ((ring[k][0] - ring[i][0]) * (v - ring[i][1])) / (ring[k][1] - ring[i][1]) + ring[i][0]) odd = !odd; return odd && y < hero.origin[1] + 17; };
  let on = true, camp = true, forced, last = '', disposed = false;
  function choose() {
    ctx.camera.getWorldPosition(eye); ctx.camera.getWorldDirection(ahead);
    const inside = indoors(eye.x, eye.y, eye.z), key = [eye.x / 3, eye.y / 1.5, eye.z / 3, Math.atan2(ahead.x, ahead.z) * 3].map(Math.round).join() + on + camp + inside + broken.size;
    if (key === last) return; last = key;
    // The army's fires need no current, only the army.
    const near = [...groups.values()].filter((g) => (g.set ? camp : on)).map((g) => {
      const dx = g.centre[0] - eye.x, dy = g.centre[1] - eye.y, dz = g.centre[2] - eye.z, far = Math.hypot(dx, dz), along = dx * ahead.x + dz * ahead.z;
      return { g, far, score: far > 75 || Math.abs(dy) > 14 || along < -g.whole.radius ? 0 : g.whole.candela / (90 + (dx - ahead.x * 8) ** 2 + (dz - ahead.z * 8) ** 2 + 9 * dy * dy) };
    }).filter((v) => v.score > 0).sort((a, b) => b.score - a.score).slice(0, most);
    const want = new Map(); let room = most - near.length;
    // Outdoors the lamps inside are turned down: they have no shadows, and would light the brick from behind.
    for (const { g, far } of near) {
      const split = far < 17 && g.lamps.length - 1 <= room, dim = g.inside && !inside ? 0.3 : 1;
      if (split) room -= g.lamps.length - 1;
      (split ? g.lamps : [g.whole]).forEach((l, i) => want.set(`${g.key}/${split ? i : 'all'}/${dim}`, { ...l, candela: l.candela * dim }));
    }
    for (const [k, l] of lit) if (!want.has(k)) { l.remove(); lit.delete(k); }
    for (const [k, l] of want) if (!lit.has(k)) lit.set(k, render.lights.add(l));
  }
  // No baked volumes: their boxes follow the compass, this hall stands at 45 degrees to it, and they overlapped (see PLACES.md).
  function update() { if (disposed) return; follow(); choose(); }
  update();
  return {
    name: 'landmark-rec', init() {}, update,
    power(value) { on = value; update(); },
    /** For pictures: show the set's fires whatever the world says. */
    cavalry(value) { forced = camp = value; update(); },
    dispose() { disposed = true; for (const l of lit.values()) l.remove(); ctx.scene.remove(root); flat.dispose(); round.dispose(); glass.dispose(); wet.dispose(); },
  };
}
