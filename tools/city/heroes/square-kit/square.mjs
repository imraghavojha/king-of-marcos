// The square's lamps, string lights, fires and baked rooms. The stage mounts this for mission 10 and any later day on the square.
import * as T from 'three/webgpu';
import { nits, render } from '../../../../src/client/render/api.ts';
import { tsl } from '../../../../src/client/render/tsl.ts';
import { heroId } from '../../../../src/shared/city-load.ts';

import { SLUGS } from './slugs.mjs';
export { SLUGS };
/** What the army brought. Every one is a set of panels: city.showSet(slug, name) and city.hideSet(slug, name). */
export const OCCUPATION = { courthouse: ['trial', 'awning', 'banners', 'market', 'braziers', 'barricades'], 'square-east': ['forge'] };
const infos = import.meta.glob(['../courthouse/hero.json', '../square-*/hero.json'], { eager: true, import: 'default' });
const lists = import.meta.glob(['../courthouse/fixtures.json', '../square-*/fixtures.json'], { eager: true, import: 'default' });
const volumes = import.meta.glob(['../courthouse/*.bin', '../square-*/*.bin'], { query: '?url', eager: true, import: 'default' });

const shapes = {
  globe: (s) => new T.SphereGeometry(s, 14, 10), acorn: (s) => new T.SphereGeometry(s, 12, 10).scale(1, 1.35, 1), bulb: (s) => new T.SphereGeometry(s, 8, 6),
  tube: (s) => new T.CylinderGeometry(.019, .019, s, 6).rotateZ(Math.PI / 2), panel: (s) => new T.BoxGeometry(s, .02, s * .5), flame: (s) => new T.ConeGeometry(s * .8, s * 2, 7),
  spot: (s) => new T.CylinderGeometry(s, s, .02, 12), strip: (s) => new T.BoxGeometry(s, .03, .05),
};
const NITS = { globe: 5200, acorn: 7000, bulb: 9000, tube: 7500, panel: 4200, flame: 9000, spot: 12000, strip: 3200 };
const alive = (circuit, power) => circuit === 'fire' || (typeof power === 'object' ? power[circuit] ?? true : power);

/** Shop glass: nearly clear face on, a mirror of the street at a slant. */
const lamplit = tsl.uniform(1);
function glass() {
  const m = new T.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, roughness: .04, metalness: 0, color: 0x0a1110 });
  const slant = tsl.normalView.dot(tsl.positionViewDirection).abs().oneMinus();
  // Beyond the reach of the lamps that are switched on, the pane shows the light of its shop by itself.
  const away = tsl.smoothstep(20, 30, tsl.positionWorld.sub(tsl.cameraPosition).length());
  m.opacityNode = tsl.mix(slant.pow(4).mul(.72).add(.13), .9, away); m.emissiveNode = nits(0xffc887, 95).mul(away).mul(lamplit); return m;
}

/** The renderer's light grid is finite, so only the lamps that matter from here are lit: nearest first, this many of each kind. */
const MOST = { shops: [14, 26], courthouse: [12, 30], street: [12, 75], string: [6, 30], fire: [6, 60] };

export async function mountSquare(ctx, index, { power = true, occupied = true, slugs = SLUGS } = {}) {
  const zero = new T.Matrix4().makeScale(0, 0, 0), place = new T.Object3D();
  function setPanes(unit) {
    for (const mesh of unit.shades ?? []) {
      mesh.userData.items.forEach((p, i) => { place.position.set(...p.position); place.rotation.set(0, p.turn + Math.PI, 0); place.scale.set(...p.size, 1); place.updateMatrix(); mesh.setMatrixAt(i, unit.broken.has(p.panel) ? zero : place.matrix); });
      mesh.instanceMatrix.needsUpdate = true; mesh.material = mesh.userData.lit && alive(mesh.userData.circuit, now) ? mesh.userData.on : mesh.userData.off;
    }
    unit.panes?.userData.items.forEach((p, i) => { place.position.set(...p.position); place.rotation.set(0, p.turn + Math.PI, 0); place.scale.set(...p.size, 1); place.updateMatrix(); unit.panes.setMatrixAt(i, unit.broken.has(p.panel) ? zero : place.matrix); });
    if (unit.panes) unit.panes.instanceMatrix.needsUpdate = true;
  }
  const root = new T.Group(), units = []; root.name = 'square lights'; ctx.scene.add(root);
  let now = power, army = occupied, wait = 0;
  for (const slug of slugs) {
    const id = heroId(index, slug), info = infos[`../${slug}/hero.json`], list = lists[`../${slug}/fixtures.json`];
    if (id < 0 || !list) continue;
    const bins = {};
    await Promise.all(['on', 'off'].map(async (k) => { const url = volumes[`../${slug}/${k}.bin`]; if (url) bins[k] = await (await fetch(url)).arrayBuffer(); }));
    const c = Math.cos(info.yaw), s = Math.sin(info.yaw), unit = { id, slug, info, bins, c, s, shown: '', broken: new Set(), lamps: [], groups: new Map(), wires: null };
    const byShape = new Map(), at = new T.Object3D();
    for (const l of list.lights) {
      unit.lamps.push({ l, now: 0, want: 0, light: render.lights.add({ ...l, radius: l.circuit === 'shops' || l.circuit === 'courthouse' ? Math.min(l.radius, 6.4) : l.radius, candela: 0 }) });
      if (!shapes[l.shape]) continue;
      const key = `${l.shape}|${l.circuit}|${l.size}|${l.color}`; if (!byShape.has(key)) byShape.set(key, []);
      byShape.get(key).push(l);
    }
    for (const line of list.bulbs) {
      const key = `bulb|${line.circuit}|0.028|${0xffc27a}`; if (!byShape.has(key)) byShape.set(key, []);
      for (const p of line.points) byShape.get(key).push({ position: p });
      for (let i = 4; i < line.points.length; i += 9) unit.lamps.push({ l: { circuit: line.circuit, candela: 55, position: line.points[i] }, now: 0, want: 0, light: render.lights.add({ position: line.points[i], color: 0xffc27a, candela: 0, radius: 5.5 }) });
    }
    for (const [key, items] of byShape) {
      const [shape, circuit, size, color] = key.split('|'), mat = new T.MeshStandardNodeMaterial({ roughness: .5 });
      mat.colorNode = undefined; mat.color.set(0xd8d2c4);
      const glow = nits(+color, NITS[shape]); mat.emissiveNode = glow;
      const dark = new T.MeshStandardNodeMaterial({ color: 0xcfc8b8, roughness: .35 }), mesh = new T.InstancedMesh(shapes[shape](+size), mat, items.length);
      items.forEach((l, i) => { at.position.set(...l.position); at.rotation.set(0, l.turn ?? info.yaw, 0); at.scale.setScalar(1); at.updateMatrix(); mesh.setMatrixAt(i, at.matrix); });
      mesh.castShadow = false; mesh.computeBoundingSphere(); root.add(mesh);
      unit.groups.set(key, { mesh, mat, dark, circuit, items });
    }
    if (list.bulbs.length) {
      const pts = list.bulbs.flatMap(({ points }) => points.slice(1).flatMap((p, i) => [...points[i], ...p])), g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pts.map((v, i) => (i % 3 === 1 ? v + .03 : v)), 3));
      root.add(unit.wires = new T.LineSegments(g, new T.LineBasicNodeMaterial({ color: 0x0b0c0b })));
    }
    if (list.panes?.length) {
      const mesh = unit.panes = new T.InstancedMesh(new T.PlaneGeometry(1, 1), glass(), list.panes.length);
      mesh.userData.items = list.panes; mesh.renderOrder = 10; mesh.castShadow = false; root.add(mesh); setPanes(unit);
      mesh.computeBoundingSphere();
    }
    // Blinds in the upper windows and all over the courthouse. Some rooms are dark, as rooms are.
    const court = slug === 'courthouse', blinds = list.shades ?? [];
    unit.shades = [true, false].map((lit) => blinds.filter((s) => (s.lit < (court ? 88 : 46)) === lit)).map((items, i) => {
      const on = new T.MeshStandardNodeMaterial({ color: 0xcfc3a4, roughness: .9 }), off = new T.MeshStandardNodeMaterial({ color: 0xb9b09a, roughness: .9 });
      on.emissiveNode = nits(court ? 0xffc268 : 0xffcf90, court ? 230 : 150);
      const mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1), on, Math.max(1, items.length)); mesh.count = items.length;
      mesh.castShadow = false; mesh.userData = { items, on, off, lit: !i, circuit: court ? 'courthouse' : 'shops' }; root.add(mesh); return mesh;
    });
    setPanes(unit); for (const mesh of unit.shades) mesh.computeBoundingSphere();
    units.push(unit);
  }
  function light(unit) {
    setPanes(unit);
    for (const lamp of unit.lamps) { const { l } = lamp; lamp.can = alive(l.circuit, now) && !(l.panel >= 0 && unit.broken.has(l.panel)) && !(l.circuit === 'fire' && !army); }
    wait = 0;
    for (const g of unit.groups.values()) {
      g.mesh.material = alive(g.circuit, now) ? g.mat : g.dark; g.mesh.visible = g.circuit !== 'fire' || army;
      g.items.forEach((l, i) => { if (l.panel >= 0 && unit.broken.has(l.panel)) g.mesh.setMatrixAt(i, zero); }); g.mesh.instanceMatrix.needsUpdate = true;
    }
  }
  function choose(eye) {
    const kinds = {};
    for (const u of units) for (const lamp of u.lamps) {
      lamp.want = 0; if (!lamp.can) continue;
      const p = lamp.l.position, up = (p[1] - eye.y) * 2.2;            // the floor above matters less than the next room
      lamp.far = Math.hypot(p[0] - eye.x, up, p[2] - eye.z); (kinds[lamp.l.circuit] ??= []).push(lamp);
    }
    for (const [kind, lamps] of Object.entries(kinds)) { const [most, reach] = MOST[kind] ?? MOST.shops; lamps.filter((q) => q.far < reach).sort((a, b) => a.far - b.far).slice(0, most).forEach((q) => { q.want = q.l.candela; }); }
  }
  function burn(dt) {
    for (const u of units) for (const lamp of u.lamps) {
      if (lamp.now === lamp.want) continue;
      const step = lamp.l.candela * dt * 3.5; lamp.now = !lamp.can ? 0 : Math.abs(lamp.want - lamp.now) <= step ? lamp.want : lamp.now + Math.sign(lamp.want - lamp.now) * step; lamp.light.set({ candela: lamp.now });
    }
  }
  /** A probe box is square to the world and would dim the street, so it is only in use while the camera is inside that block. */
  function rooms(eye) {
    for (const u of units) {
      const dx = eye.x - u.info.origin[0], dz = eye.z - u.info.origin[2], x = dx * u.c - dz * u.s, y = -dx * u.s - dz * u.c;
      let inside = false;
      if (eye.y < u.info.origin[1] + (u.slug === 'courthouse' ? 23 : 10)) for (const ring of u.info.footprints) {
        let odd = false;
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [p, q] = ring[j]; if ((b > y) !== (q > y) && x < a + (p - a) * (y - b) / (q - b)) odd = !odd; }
        if (odd) { inside = true; break; }
      }
      const want = inside ? (alive(u.slug === 'courthouse' ? 'courthouse' : 'shops', now) ? 'on' : 'off') : '';
      if (want === u.shown || (want && !u.bins[want])) continue;
      u.shown = want; if (want) render.probes.add(u.slug, u.bins[want]); else render.probes.remove(u.slug);
    }
  }
  const all = () => units.forEach(light);
  lamplit.value = alive('shops', now) ? 1 : 0; all();
  return {
    /** true, false, or per circuit: { shops, courthouse, street, string }. Fires have their own fuel. */
    power(on) { now = on; lamplit.value = alive('shops', on) ? 1 : 0; all(); },
    occupied(on) { army = on; all(); },
    update(dt = 1 / 60) { const eye = ctx.camera.position; rooms(eye); if ((wait -= dt) <= 0) { wait = .2; choose(eye); } burn(dt); },
    events(events) {
      for (const e of events) {
        const u = units.find((q) => q.id === e.building); if (!u || (e.type !== 'panelBreak' && e.type !== 'collapse')) continue;
        for (const p of e.type === 'panelBreak' ? [e.panel] : e.panels) u.broken.add(p);
        light(u);
      }
    },
    reset(broken = {}) {
      const at = new T.Object3D();
      for (const u of units) {
        u.broken = new Set(broken[u.id] ?? []);
        for (const { mesh, items } of u.groups.values()) items.forEach((l, i) => { at.position.set(...l.position); at.rotation.set(0, l.turn ?? u.info.yaw, 0); at.updateMatrix(); mesh.setMatrixAt(i, at.matrix); });
        light(u);
      }
    },
    dispose() {
      for (const u of units) { u.lamps.forEach(({ light }) => light.remove()); render.probes.remove(u.slug); }
      root.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); ctx.scene.remove(root);
    },
  };
}
