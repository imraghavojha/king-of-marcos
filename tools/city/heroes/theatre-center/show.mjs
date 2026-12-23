import { dressHouse, beam } from './house.mjs';
import { floorVisibility, failureEffects, banquetGlazing } from '../jc-kellam/effects.mjs';
import { city } from '../../../../src/client/world/buildings/api.ts';
// Optional client dressing for all five sites. Install once on mission entry.
// The mission owns World.collapse and passes panel events to events(). No independent game timer.
import * as T from 'three/webgpu';
import { leanWorld, stageLean } from '../jc-kellam/lean.mjs';
import { render, surface } from '../../../../src/client/render/api.ts';
import { readMeshes } from '../../../../src/client/world/buildings/mesh-file.ts';

// Bundled with the importing mission. No dependence on a dev server or files under /tools at runtime.
const sites = import.meta.glob('../{theatre-center,jc-kellam,dorm-tower,dorm-jackson,dorm-san-jacinto}/site.json', {
  eager: true,
  import: 'default',
});
const probes = import.meta.glob('../{theatre-center,jc-kellam,dorm-tower,dorm-jackson,dorm-san-jacinto}/probes.bin', {
  eager: true,
  query: '?url&inline',
  import: 'default',
});
import theatre from './hero.json';

export async function install(ctx, slug, buildings = city) {
  const site =
    sites['../' + slug + '/site.json'] ??
    sites['./' + slug + '/site.json'] ??
    (slug === 'theatre-center' ? sites['./site.json'] : null);
  const probeFile =
    probes['../' + slug + '/probes.bin'] ??
    probes['./' + slug + '/probes.bin'] ??
    (slug === 'theatre-center' ? probes['./probes.bin'] : null);
  if (!site || !probeFile) throw Error('No set for ' + slug);

  const index = await ctx.assets.json('city/buildings/index.json');
  const id = index.buildings.findIndex((b) => index.heroes?.[b.source] === slug);
  const hero = theatre;
  const bytes = await (await fetch(probeFile)).arrayBuffer();
  // Keep the volume active during a blackout so the outdoor sky cannot replace the lost lamp light.
  const blackout = bytes.slice(0);
  new Uint16Array(blackout, 44).fill(0);
  const root = new T.Group(),
    banners = new T.Group(),
    materials = new Map(),
    lights = [];
  let on = false,
    time = 0,
    rotation = 0,
    speed = 0.19,
    lean = 0,
    deck;
  const scenery = [],
    drops = [],
    spots = [],
    posed = new Map(),
    broken = new Set();
  const visibility = site.stages ? floorVisibility(ctx, id, site, broken) : null;
  const effects = site.stages ? failureEffects(root, site, ctx.level?.world, id, ctx.camera) : null;
  // Cull by floor and proximity before binning. Keeping every lamp live can exhaust
  // the renderer's cell list before the back of the stage is reached.
  const cells = site.lights,
    active = new Map(),
    chosen = new Set();
  const forward = new T.Vector3();
  let lastYaw = Infinity;
  let lastCellX = Infinity,
    lastCellY = Infinity,
    lastCellZ = Infinity,
    lastOn = null,
    lastCount = -1,
    resetting = false;
  function selectLights() {
    if (!cells.length) return;
    const e = ctx.camera.position;
    ctx.camera.getWorldDirection(forward);
    const heading = Math.round(Math.atan2(forward.x, forward.z) * 3);
    const xCell = Math.round(e.x / 3),
      yCell = Math.round(e.y),
      zCell = Math.round(e.z / 3);
    if (
      heading === lastYaw &&
      xCell === lastCellX &&
      yCell === lastCellY &&
      zCell === lastCellZ &&
      lastOn === on &&
      lastCount === broken.size
    )
      return;
    lastYaw = heading;
    lastCellX = xCell;
    lastCellY = yCell;
    lastCellZ = zCell;
    lastOn = on;
    lastCount = broken.size;
    chosen.clear();
    if (on) {
      const available = [];
      for (const l of cells) {
        const [x, y, z] = l.position,
          dy = y - e.y;
        if (broken.has(l.panel) || Math.abs(dy) > 5 || (l.floor !== undefined && (e.y < l.floor - 0.3 || dy < -0.55))) continue;
        const dx = x - e.x,
          dz = z - e.z,
          depth = dx * forward.x + dz * forward.z;
        if (depth < -l.radius || dx * dx + dz * dz > 21 ** 2) continue;
        const dist = (dx - forward.x * 4.7) ** 2 + (dz - forward.z * 4.7) ** 2 + dy * dy;
        available.push({ l, score: l.candela / (11 + dist) + (dx * dx + dy * dy + dz * dz < 9 ? 150 : 0) });
      }
      available.sort((a, b) => b.score - a.score);
      for (const { l } of available.slice(0, site.fly ? 6 : 16)) chosen.add(l);
    }
    for (const [l, lamp] of active)
      if (!chosen.has(l)) {
        lamp.remove();
        active.delete(l);
      }
    for (const l of chosen)
      if (!active.has(l)) {
        const [x, y, z] = l.position;
        const room =
          l.floor === undefined
            ? undefined
            : new T.Box3(new T.Vector3(x - 6, l.floor - 0.12, z - 6), new T.Vector3(x + 6, y + 0.24, z + 6));
        active.set(l, render.lights.add({ ...l, room }));
      }
  }
  const obj = (parent, geo, m, x, y, z) => {
    if (!materials.has(m))
      materials.set(m, surface(new T.MeshStandardNodeMaterial({ color: m, roughness: 0.68 }), { sheltered: true }));
    const ob = new T.Mesh(geo, materials.get(m));
    ob.position.set(x, y, z);
    parent.add(ob);
    return ob;
  };
  const box = (q, x, y, z, w, h, d, c) => obj(q, new T.BoxGeometry(w, h, d), c, x, y, z);
  root.add(banners);
  ctx.scene.add(root);
  const glass = site.glazing ? banquetGlazing(root, site, broken) : null;
  for (const { position, yaw } of site.flags) {
    const f = new T.Group();
    f.position.fromArray(position);
    f.rotation.y = yaw;
    banners.add(f);
    box(f, 0, 0, 0, 1.86, 0.06, 0.06, 0x65492e);
    box(f, 0, -1.31, 0, 1.42, 2.61, 0.04, 0x802b28);
    for (const k of [-1, 1]) {
      box(f, k * 0.65, -1.31, 0, 0.065, 2.59, 0.052, 0xbc9145);
      box(f, k * 0.29, -2.57, 0, 0.47, 0.47, 0.045, 0x802b28).rotation.z = 0.785;
    }
    box(f, 0, -1.13, 0, 0.21, 1.65, 0.065, 0xe1d9bc);
    box(f, 0, -0.91, 0, 0.99, 0.21, 0.065, 0xe1d9bc);
  }

  const house = site.fly ? await dressHouse(root, hero) : null;
  if (site.fly) {
    const [x, y, z] = site.places.Revolve;
    deck = new T.Group();
    root.add(deck);
    deck.position.set(x, y, z);
    obj(deck, new T.CylinderGeometry(2.51, 2.57, 0.099, 48), 0x956039, 0, 0.052, 0);
    obj(deck, new T.CylinderGeometry(2.25, 2.25, 0.017, 48), 0x4c7574, 0, 0.109, 0);
    for (let i = 0; i < 24; i++) {
      const p = new T.Group();
      deck.add(p);
      p.rotation.y = (i * Math.PI) / 12;
      box(p, 0, 0.122, 1.43, 0.048, 0.01, 1.48, i % 2 ? 0xb77c44 : 0xc7ad74);
    }
    for (let i = 0; i < site.spots.length; i++) {
      const position = site.spots[i],
        color = i ? 0x83ceff : 0xffd699;
      const lamp = render.lights.add({
        position,
        candela: 34500,
        color,
        radius: 13.6,
        direction: [0, -1, 0],
        angle: 0.217,
        softness: 0.38,
      });
      lights.push([lamp, 34500]);
      const can = obj(root, new T.CylinderGeometry(0.22, 0.31, 0.63, 16), 0x312f2e, ...position);
      const lens = obj(can, new T.CylinderGeometry(0.24, 0.24, 0.041, 16), color, 0, -0.324, 0);
      spots.push({ lamp, can, lens, position, ...beam(can, color) });
    }
    const mesh = readMeshes(await ctx.assets.buffer('city/buildings/heroes/' + slug + '.mesh')).inside;
    for (const item of site.fly) {
      const start = mesh.ranges[item.flat * 2],
        n = mesh.ranges[item.flat * 2 + 1],
        geo = new T.BufferGeometry();
      const p = [],
        c = [];
      for (const i of mesh.index.subarray(start, start + n))
        for (let j = 0; j < 3; j++) {
          p.push(mesh.position[3 * i + j]);
          c.push((mesh.tint[4 * i + j] / 255) ** 2);
        }
      geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      geo.setAttribute('color', new T.Float32BufferAttribute(c, 3));
      geo.computeVertexNormals();
      geo.computeBoundingBox();
      const ob = new T.Mesh(geo, surface(new T.MeshStandardNodeMaterial({ vertexColors: true })));
      ob.position.fromArray(hero.origin);
      ob.visible = false;
      root.add(ob);
      scenery.push({ ...item, ob, fall: geo.boundingBox.min.y + hero.origin[1] - item.position[1] });
    }
  }
  function power(value) {
    if (on === value) return;
    for (const spot of spots) spot.cone.visible = value;
    on = value;
    selectLights();
    render.probes.add(slug, on ? bytes : blackout);
    if (id >= 0) buildings?.light(id, on ? 1 : 0);
    for (const [l, candela] of lights) l.set({ candela: on ? candela : 0 });
  }
  function events(list) {
    const fallen = [];
    for (const e of list) {
      if (site.stages && e.type === 'mission' && /^kellam\/warn\/[0-6]$/.test(e.phase)) effects.warn(Number(e.phase.at(-1)));
      if (e.building !== id) continue;
      const ids = e.type === 'panelBreak' ? [e.panel] : e.type === 'collapse' ? e.panels : [];
      for (const f of scenery)
        if (!f.dropped && ids.includes(f.flat)) {
          f.ob.visible = true;
          f.dropped = true;
          drops.push({ ...f, start: time });
        }
      if (site.stages)
        for (const panel of ids) {
          if (!broken.has(panel)) fallen.push(panel);
          broken.add(panel);
        }
    }
    if (site.stages) {
      if (fallen.length && !resetting) effects.breach(fallen);
      let next = 0;
      while (next < 6 && site.stages[next].ids.every((i) => broken.has(i))) next++;
      if (next > 0 && lean < stageLean(next - 1)) {
        lean = stageLean(next - 1);
        leanWorld(ctx.level?.world, id, site, lean);
      }
    }
  }
  // Only the upper part above the break line sways. The two core ranges remain fixed.
  // Apply to the near meshes' panel ranges, never to the full city tile.
  const fixed = new Set(site.protected),
    live = new Set();
  function pose(amount) {
    if (!site.pivot || id < 0) return;
    live.clear();
    ctx.scene.traverse((o) => {
      const g = o.geometry,
        range = g?.userData?.ranges;
      if (!range || g.getAttribute('slot')?.array[0] !== id || range.length < 2 * site.protected.length) return;
      const p = g.getAttribute('position');
      live.add(g);
      if (!posed.has(g)) posed.set(g, { initial: p.array.slice(), value: 0 });
      const state = posed.get(g);
      if (state.value === amount && state.ranges === range) return;
      state.ranges = range;
      state.value = amount;
      for (let j = 0; j < range.length / 2; j++) {
        if (fixed.has(j)) continue;
        for (let k = range[2 * j]; k < range[2 * j] + range[2 * j + 1]; k++) {
          const i = g.index.array[k] * 3;
          const height = Math.max(0, state.initial[i + 1] + o.position.y - site.pivot[1]);
          p.array[i] = state.initial[i] + height * amount;
        }
      }
      p.needsUpdate = true;
      render.staticChanged();
    });
    for (const [g] of posed) if (!live.has(g)) posed.delete(g);
  }
  const down = new T.Vector3(0, -1, 0),
    direction = new T.Vector3(),
    origin = new T.Vector3();
  const vector = [0, 0, 0],
    aim = { direction: vector };
  function tick(dt, snapshot = ctx.snapshot) {
    house?.tick(snapshot, on);
    glass?.update(ctx.camera.position, lean);
    time += dt;
    selectLights();
    visibility?.update(dt);
    effects?.update(dt);
    if (deck && on) {
      deck.rotation.y = rotation += dt * speed;
      // In the Herald's second act both lamps hunt whoever the mission says has the light.
      const hunted = snapshot?.props?.find((p) => p.id === 'spot' && p.active)?.position;
      spots.forEach(({ lamp, can, position, cone }, i) => {
        const [x, y, z] = site.places.Revolve;
        const d = direction
          .set(
            hunted ? hunted[0] : x + 4 * Math.sin(time * 0.74 + Math.PI * i),
            y,
            hunted ? hunted[2] : z + 2 * Math.cos(time * 0.6),
          )
          .sub(origin.fromArray(position))
          .normalize();
        cone.scale.y = Math.min(14, (y - position[1]) / d.y);
        d.toArray(vector);
        lamp.set(aim);
        can.quaternion.setFromUnitVectors(down, d);
      });
    }
    for (const f of drops) f.ob.position.y = hero.origin[1] - Math.min(f.fall, 4.905 * (time - f.start) ** 2);
    if (lean) pose(lean);
  }
  power(true);
  return {
    name: slug,
    init() {},
    update: (dt) => tick(dt),
    tick,
    events,
    warn: (step) => effects?.warn(step),
    reset(mask) {
      effects?.reset();
      resetting = true;
      broken.clear();
      drops.length = 0;
      lean = 0;
      pose(0);
      leanWorld(ctx.level?.world, id, site, 0);
      for (const f of scenery) {
        f.ob.visible = f.dropped = false;
        f.ob.position.y = hero.origin[1];
      }
      events([{ type: 'collapse', building: id, panels: mask[id] ?? [] }]);
      resetting = false;
      for (const f of drops) f.start = time - 5;
    },
    power,
    occupied: (value) => {
      banners.visible = value;
    },
    revolve: (value) => {
      speed = value;
    },
    lean: (value) => {
      lean = Math.max(0, Math.min(0.055, value));
      pose(lean);
    },
    dispose() {
      house?.dispose();
      glass?.dispose();
      for (const spot of spots) spot.material.dispose();
      power(false);
      visibility?.dispose();
      effects?.dispose();
      render.probes.remove(slug);
      pose(0);
      leanWorld(ctx.level?.world, id, site, 0);
      posed.clear();
      for (const [lamp] of lights) lamp.remove();
      root.removeFromParent();
      root.traverse((o) => o.geometry?.dispose());
      for (const m of materials.values()) m.dispose();
      for (const f of scenery) f.ob.material.dispose();
    },
  };
}
