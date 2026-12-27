// The square's lamps, string lights, fires and baked rooms. The stage mounts this for mission 10 and any later day on the square.
import * as T from 'three/webgpu';
import { environment, nits, render } from '../../../../src/client/render/api.ts';
import { tsl } from '../../../../src/client/render/tsl.ts';
import { heroId } from '../../../../src/shared/city-load.ts';

import { SLUGS } from './slugs.mjs';
export { SLUGS };
/** What the army brought. Every one is a set of panels: city.showSet(slug, name) and city.hideSet(slug, name). */
export const OCCUPATION = { courthouse: ['trial', 'awning', 'banners', 'market', 'braziers', 'barricades'], 'square-east': ['forge'] };
const infos = import.meta.glob(['../courthouse/hero.json', '../square-*/hero.json'], { eager: true, import: 'default' });
const lists = import.meta.glob(['../courthouse/fixtures.json', '../square-*/fixtures.json'], { eager: true, import: 'default' });
const volumes = import.meta.glob(['../courthouse/*.bin', '../square-*/*.bin'], { query: '?url', eager: true, import: 'default' });

/** What glows under an open fire: a low uneven heap. The fire itself is no lamp and no solid thing, the stage burns it (`fires` below). */
function coals(s) {
  const g = new T.SphereGeometry(s, 13, 6), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = .8 + .28 * Math.sin(x * 61 + 1) * Math.cos(z * 47); p.setXYZ(i, x * (.9 + k * .1), p.getY(i) * .34 * k, z * (.9 + k * .1)); }
  g.computeVertexNormals(); return g;
}
/** So far below its lamp lie the coals of a fire: in the bowl of a brazier, on the hearth of the forge. */
const BED = { courthouse: .34, 'square-east': .2 };
const shapes = {
  globe: (s) => new T.SphereGeometry(s, 14, 10), acorn: (s) => new T.SphereGeometry(s, 12, 10).scale(1, 1.35, 1), bulb: (s) => new T.SphereGeometry(s, 8, 6),
  tube: (s) => new T.CylinderGeometry(.019, .019, s, 6).rotateZ(Math.PI / 2), panel: (s) => new T.BoxGeometry(s, .02, s * .5), flame: coals,
  spot: (s) => new T.CylinderGeometry(s, s, .02, 12), strip: (s) => new T.BoxGeometry(s, .03, .05),
};
/** Indoor fittings stay below about a thousand nits: brighter ones draw rings on the ceiling beside them in the bounce light. */
const NITS = { globe: 620, acorn: 6000, bulb: 2600, tube: 950, panel: 900, flame: 1500, spot: 1100, strip: 1200 };
const alive = (circuit, power) => circuit === 'fire' || (typeof power === 'object' ? power[circuit] ?? true : power);

const pictures = import.meta.glob('./captures/*.jpg', { query: '?url', eager: true, import: 'default' }), captures = import.meta.glob('./captures/captures.json', { eager: true, import: 'default' })['./captures/captures.json'] ?? {};
const { Fn, uniform, vec2, vec3, float, mix, smoothstep, positionWorld, cameraPosition, normalWorldGeometry, texture } = tsl;
const lamplit = uniform(1), FACING = { 'square-nw': 'north', 'square-ne': 'north', 'square-east': 'east', 'square-sw': 'south', 'square-se': 'south', 'square-west': 'west' };
/** How bright the street is now, against which the pictures were taken in full daylight. */
const daylight = () => environment.groundRadiance.dot(vec3(.2126, .7152, .0722));
async function picture(name) {
  const url = pictures[`./captures/${name}.jpg`], about = captures[name]; if (!url || !about) return null;
  const map = await new T.TextureLoader().loadAsync(url); map.colorSpace = T.SRGBColorSpace; map.wrapS = map.wrapT = T.ClampToEdgeWrapping; map.generateMipmaps = true; map.minFilter = T.LinearMipmapLinearFilter; map.anisotropy = 4;
  return { map, ...about };
}
/** Looks a direction or a point up in a picture taken at `position` along `forward`. */
const lookUp = (shot, d) => {
  const f = vec3(...shot.forward), side = vec3(...shot.right), deep = d.dot(f).max(.05).toConst();
  const uv = vec2(d.dot(side).div(deep.mul(shot.tan[0])).mul(.5).add(.5), d.y.sub(f.y.mul(deep)).div(deep.mul(shot.tan[1])).mul(.5).add(.5)).toConst();
  const edge = uv.sub(.5).abs().mul(2), seen = smoothstep(1, .86, edge.x).mul(smoothstep(1.02, .9, edge.y)).mul(smoothstep(.02, .12, d.normalize().dot(f)));
  return { color: texture(shot.map, uv.clamp(.004, .996)).rgb, seen, uv };
};
/** Shop and house glass. Clear face on; at a slant, or against a dark room, it shows the other side of the square. */
function glass(shot) {
  const m = new T.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, roughness: shot ? 1 : .05, metalness: 0, color: 0x050706 });
  const parts = () => {
    const n = normalWorldGeometry.normalize().toConst(), look = positionWorld.sub(cameraPosition).toConst(), far = look.length().toConst(), v = look.div(far).toConst(), facing = v.dot(n).abs().toConst();
    const fresnel = facing.oneMinus().pow(5).mul(.92).add(.055).toConst(), away = smoothstep(26, 38, far).toConst(); let mirror = vec3(0);
    if (shot) {
      // Old panes are never quite flat, so each one bends its picture a little.
      const wave = positionWorld.mul(vec3(2.1, 1.3, 2.1)); const ripple = vec3(wave.x.add(wave.y).sin(), wave.y.mul(1.7).add(wave.z).sin().mul(.6), wave.z.sub(wave.x).sin()).mul(.012);
      const q = lookUp(shot, v.reflect(n.add(ripple).normalize())); mirror = mix(vec3(.5, .56, .62), q.color, q.seen).mul(daylight()).mul(3.1);
    }
    return { fresnel, away, mirror };
  };
  m.opacityNode = Fn(() => { const p = parts(); return mix(p.fresnel.mul(1.5).add(.07).min(.95), .9, p.away.mul(lamplit)); })();
  m.emissiveNode = Fn(() => { const p = parts(), a = p.fresnel.mul(1.5).add(.07).min(.95), warm = nits(0xffc887, 95).mul(p.away).mul(lamplit); return p.mirror.mul(p.fresnel.mul(1.5)).div(mix(a, .9, p.away.mul(lamplit))).add(warm); })();
  return m;
}
/** A looking-glass: finds where the reflected ray meets the opposite wall and shows that spot of the captured room. */
function looking(shot, depth, on) {
  const m = new T.MeshStandardNodeMaterial({ roughness: .6, metalness: 0, color: 0x0c0f0e });
  if (!shot) { m.roughness = .08; m.metalness = 1; m.color.set(0xb8bdba); return m; }
  m.emissiveNode = Fn(() => {
    const n = normalWorldGeometry.normalize().toConst(), v = positionWorld.sub(cameraPosition).normalize().toConst(), d = v.reflect(n).toConst();
    const side = vec3(...shot.right), from = positionWorld.sub(vec3(...shot.position)).toConst(), along = d.dot(side).toConst(), span = shot.span ?? [-9, 9];
    // Whichever comes first: the wall across, the shop front or the back wall.
    const reach = float(depth).div(d.dot(n).max(.03)).min(tsl.select(along.greaterThan(0), float(span[1]), float(span[0])).sub(from.dot(side)).div(tsl.select(along.abs().lessThan(1e-3), float(1e-3), along)).max(.2));
    const q = lookUp(shot, from.add(d.mul(reach)));
    // The rooms were photographed with their lamps on.
    return mix(vec3(.18), q.color, q.seen.mul(.9).add(.1)).mul(vec3(.94, .98, .96)).mul(on.mul(180).add(daylight().mul(1.3)).add(.03));
  })();
  return m;
}

/** The renderer's light grid is finite, so only the lamps that matter from here are lit: nearest first, this many of each kind. */
const MOST = { shops: [12, 30], courthouse: [10, 30], street: [12, 75], string: [6, 30], fire: [6, 60] };

export async function mountSquare(ctx, index, { power = true, occupied = true, slugs = SLUGS, volumes: baked = false } = {}) {
  const zero = new T.Matrix4().makeScale(0, 0, 0), place = new T.Object3D();
  function setPanes(unit) {
    for (const mesh of [...unit.shades ?? [], ...unit.mirrors ?? []]) {
      mesh.userData.items.forEach((p, i) => { place.position.set(...p.position); place.rotation.set(0, p.turn + Math.PI, 0); place.scale.set(...p.size, 1); place.updateMatrix(); mesh.setMatrixAt(i, unit.broken.has(p.panel) ? zero : place.matrix); });
      mesh.instanceMatrix.needsUpdate = true; if (mesh.userData.on) mesh.visible = alive(mesh.userData.circuit, now);
    }
    unit.panes?.userData.items.forEach((p, i) => { place.position.set(...p.position); place.rotation.set(0, p.turn + Math.PI, 0); place.scale.set(...p.size, 1); place.updateMatrix(); unit.panes.setMatrixAt(i, unit.broken.has(p.panel) ? zero : place.matrix); });
    if (unit.panes) unit.panes.instanceMatrix.needsUpdate = true;
  }
  const dark = new T.MeshStandardNodeMaterial({ color: 0xcfc8b8, roughness: .35 }), facing = new Map(), curtains = new Map();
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
      // In our list `room` is the name of the shop. For a light it would be a box.
      unit.lamps.push({ l, now: 0, want: 0, light: render.lights.add({ ...l, room: undefined, radius: l.circuit === 'shops' || l.circuit === 'courthouse' ? Math.min(l.radius, 7.6) : l.radius, candela: 0 }) });
      if (!shapes[l.shape]) continue;
      const key = `${l.shape}|${l.circuit}|${l.size}|${l.color}`; if (!byShape.has(key)) byShape.set(key, []);
      byShape.get(key).push(l.shape === 'flame' ? { ...l, position: [l.position[0], l.position[1] - (BED[slug] ?? .3), l.position[2]] } : l);
    }
    for (const line of list.bulbs) {
      const key = `bulb|${line.circuit}|0.028|${0xffc27a}`; if (!byShape.has(key)) byShape.set(key, []);
      for (const p of line.points) byShape.get(key).push({ position: p });
      for (let i = 4; i < line.points.length; i += 9) unit.lamps.push({ l: { circuit: line.circuit, candela: 55, position: line.points[i] }, now: 0, want: 0, light: render.lights.add({ position: line.points[i], color: 0xffc27a, candela: 0, radius: 5.5 }) });
    }
    for (const [key, items] of byShape) {
      const [shape, circuit, size, color] = key.split('|'), // Plain values, not nodes: lamps of every colour then share one shader. A node each cost 94 shaders and a second of standstill.
        mat = new T.MeshStandardNodeMaterial({ roughness: .5, color: 0xd8d2c4, emissive: shape === 'flame' ? 0xff4a12 : +color, emissiveIntensity: NITS[shape] });
      const mesh = new T.InstancedMesh(shapes[shape](+size), mat, items.length);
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
      const mesh = unit.panes = new T.InstancedMesh(new T.PlaneGeometry(1, 1), facing.get(FACING[slug]) ?? facing.set(FACING[slug], glass(await picture(FACING[slug] ?? ''))).get(FACING[slug]), list.panes.length);
      mesh.userData.items = list.panes; mesh.renderOrder = 10; mesh.castShadow = false; root.add(mesh); setPanes(unit);
      mesh.computeBoundingSphere();
    }
    // After dark some rooms are lit. The light stands behind the curtains and steps aside for anyone close enough to see in.
    const court = slug === 'courthouse', rooms = list.shades ?? [];
    unit.shades = rooms.length ? [rooms.filter((q) => q.lit < (court ? 88 : 46))].map((items) => {
      const known = curtains.get(court), on = known?.on ?? new T.MeshStandardNodeMaterial({ color: 0x0b0a08, roughness: .95 }), off = known?.off ?? on.clone();
      if (!known) curtains.set(court, { on, off });
      if (!known) on.emissiveNode = nits(court ? 0xffc268 : 0xffcf90, court ? 210 : 140); on.alphaTest = .5; if (!known) on.opacityNode = smoothstep(13, 15, positionWorld.sub(cameraPosition).length());
      const mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1), on, Math.max(1, items.length)); mesh.count = items.length; mesh.castShadow = false;
      mesh.userData = { items, on, off, lit: true, circuit: court ? 'courthouse' : 'shops' }; root.add(mesh); return mesh;
    }) : [];
    for (const room of new Set((list.mirrors ?? []).map((q) => q.room))) {
      const items = list.mirrors.filter((q) => q.room === room);
      const shot = await picture(room), mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1), looking(shot, items[0].depth, lamplit), items.length);
      mesh.castShadow = false; mesh.userData = { items }; root.add(mesh); (unit.mirrors ??= []).push(mesh);
    }
    setPanes(unit); for (const mesh of [...unit.shades, ...unit.mirrors ?? []]) mesh.computeBoundingSphere();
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
    // The room somebody stands in comes first, whatever burns next door or upstairs.
    const kinds = {}; let here = '', close = 5.5;
    for (const u of units) for (const { l } of u.lamps) if (l.room) { const p = l.position, d = Math.hypot(p[0] - eye.x, (p[1] - eye.y - 1.2) * 1.8, p[2] - eye.z); if (d < close) { close = d; here = u.slug + l.room; } }
    for (const u of units) for (const lamp of u.lamps) {
      lamp.want = 0; if (!lamp.can) continue;
      const p = lamp.l.position, up = (p[1] - eye.y) * 2.2;            // the floor above matters less than the next room
      lamp.far = Math.hypot(p[0] - eye.x, up, p[2] - eye.z) * (here && here === u.slug + lamp.l.room ? .3 : 1); (kinds[lamp.l.circuit] ??= []).push(lamp);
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
  // Off for now: inside any volume, even a perfectly even one, walls come out blotched and lamps draw rings, while the
  // renderer's own lamp bounce lights these rooms well. `volumes: true` brings the baked rooms back for a test.
  function rooms(eye) {
    if (!baked) return;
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
    /** The open fires that burn now, where their coals lie. */
    fires() { return units.flatMap((u) => u.lamps.filter((q) => q.can && q.l.shape === 'flame').map(({ l }) => ({ key: `${u.slug}${l.panel}`, size: l.size, at: [l.position[0], l.position[1] - (BED[u.slug] ?? .3), l.position[2]] }))); },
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
