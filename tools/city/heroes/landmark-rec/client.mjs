// What the hall needs besides its mesh: lamps near the eye, baked light, sheets of glass you can see through, and the pools.
// Mounted by ../landmark-kit/client.mjs in every mission and by look.js for pictures.
import * as T from 'three/webgpu';
import { render, surface } from '../../../../src/client/render/api.ts';
import site from './site.json';
import hero from './hero.json';
const files = import.meta.glob('./*.probes', { eager: true, query: '?url', import: 'default' });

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
  const lit = new Map(), eye = new T.Vector3(), ahead = new T.Vector3();
  let on = true, camp = true, forced, last = '', night = null, disposed = false;
  function choose() {
    ctx.camera.getWorldPosition(eye); ctx.camera.getWorldDirection(ahead);
    const key = [eye.x / 3, eye.y / 1.5, eye.z / 3, Math.atan2(ahead.x, ahead.z) * 3].map(Math.round).join() + on + camp + broken.size;
    if (key === last) return; last = key;
    const want = site.lights.map((l, i) => {
      // The army's fires need no current, only the army.
      if (l.set ? !camp : !on) return [i, 0];
      const [x, y, z] = l.position, dx = x - eye.x, dy = y - eye.y, dz = z - eye.z, far = Math.hypot(dx, dz), along = dx * ahead.x + dz * ahead.z;
      return [i, far > 52 || Math.abs(dy) > 14 || along < -l.radius ? 0 : l.candela / (30 + (dx - ahead.x * 7) ** 2 + (dz - ahead.z * 7) ** 2 + 9 * dy * dy)];
    }).filter((v) => v[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, most);
    const keep = new Set(want.map((v) => v[0]));
    for (const [i, l] of lit) if (!keep.has(i)) { l.remove(); lit.delete(i); }
    for (const [i] of want) if (!lit.has(i)) lit.set(i, render.lights.add(site.lights[i]));
  }
  const bakes = {};
  await Promise.all(Object.entries(files).map(async ([path, url]) => { bakes[path.slice(2, -7)] = await (await fetch(url)).arrayBuffer(); }));
  // Baked light keeps the hall's shape in a blackout. Without it the sky would shine through the roof.
  const dark = Object.fromEntries(Object.entries(bakes).filter(([k]) => k.endsWith('-day')).map(([k, b]) => { const c = b.slice(0); new Uint8Array(c).fill(0, 44); return [k.slice(0, -4), c]; }));
  function baked() {
    const hour = ctx.environment?.hour ?? 12, state = (hour < 6.8 || hour > 17.9 ? 'night' : 'day') + on;
    if (state === night) return; night = state;
    for (const name of Object.keys(dark)) render.probes.add('rec-' + name, on ? bakes[`${name}-${state.startsWith('night') ? 'night' : 'day'}`] ?? bakes[`${name}-day`] : dark[name]);
  }
  function update() { if (disposed) return; follow(); choose(); baked(); }
  update();
  return {
    name: 'landmark-rec', init() {}, update,
    power(value) { on = value; update(); },
    /** For pictures: show the set's fires whatever the world says. */
    cavalry(value) { forced = camp = value; update(); },
    dispose() { disposed = true; for (const l of lit.values()) l.remove(); for (const name of Object.keys(dark)) render.probes.remove('rec-' + name); ctx.scene.remove(root); flat.dispose(); round.dispose(); glass.dispose(); wet.dispose(); },
  };
}
