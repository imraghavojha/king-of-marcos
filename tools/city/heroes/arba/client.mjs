// Lamps, baked light and pool water for the Arba blocks. The stage loads it for mission 1:
//   const { install } = await import('../../../tools/city/heroes/arba/client.mjs');
//   const arba = await install(ctx, city);      // city from world/buildings/api.ts
//   arba.change('night');                       // 'on' every lamp, 'night' only screens, string lights and the fridge, 'off' nothing
// Then forward events(events), reset(broken), update(dt) and dispose(), as for the other venues.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { nits, render } from '../../../../src/client/render/api.ts';
import { sunDirection } from '../../../../src/client/render/astronomy.ts';
import { WEATHER } from '../../../../src/client/render/weather.ts';
import { heroId } from '../../../../src/shared/city-load.ts';
import { installProps } from '../arba-props/client.mjs';
const sites = import.meta.glob('../arba*/fixtures.json', { eager: true, import: 'default' });
const files = import.meta.glob('../arba*/*.bin', { query: '?url', eager: true, import: 'default' });
const HEADER = 44, SHARES = ['sky', 'small', 'lamps'], REACH = 17, BUDGET = 27000, half = THREE.DataUtils.fromHalfFloat, pack = THREE.DataUtils.toHalfFloat;

/** Sky brightness in nits, as render/bake.ts has it. Only for a renderer without render.skyNits, which also knows twilight, moon and mist. */
function skyNits(day, hour, weather) {
  const w = WEATHER[weather] ?? WEATHER.clear, up = Math.max(sunDirection(day, hour)[1], 0), clear = 9000 * up ** 0.6, grey = (11000 * up ** 0.9) / Math.max(w.density, 0.7);
  return [0, 1, 2].map((i) => Math.max([0.02, 0.03, 0.055][i], (([0.62, 0.86, 1.35][i] * clear * (1 - w.cover) + [0.96, 1, 1.06][i] * grey * w.cover) / Math.PI) * 2));
}

/** Clear blue water with a light chop. The bottom is part of the model, so depth is real. */
function water(ctx, list) {
  const { color, cameraPosition, float, mix, positionWorld, sin, time, uniform, vec2, vec3 } = TSL, lit = uniform(1), group = new THREE.Group();
  const material = new THREE.MeshPhysicalNodeMaterial({ transparent: true, roughness: 0.06, metalness: 0, side: THREE.DoubleSide, depthWrite: false });
  const p = positionWorld.xz, wave = (x, z, s, k) => vec2(sin(p.x.mul(x).add(p.y.mul(z)).add(time.mul(s))).mul(k * x), sin(p.x.mul(x).add(p.y.mul(z)).add(time.mul(s))).mul(k * z));
  const slope = wave(2.1, 1.3, 1.1, 0.012).add(wave(-1.4, 2.7, 1.4, 0.01)).add(wave(4.3, -3.1, 1.9, 0.005)).add(wave(-6.1, -4.7, 2.6, 0.003));
  const n = vec3(slope.x, 1, slope.y).normalize();
  material.normalNode = n.transformDirection(TSL.cameraViewMatrix);
  const view = cameraPosition.sub(positionWorld).normalize(), grazing = float(1).sub(view.dot(n).abs()).pow(3);
  material.colorNode = mix(color(0x1fb3bd), color(0x0f8a9c), grazing);
  material.userData.lean = { color: 0x169cab, opacity: 0.72 };
  material.opacityNode = mix(float(0.42), float(0.9), grazing);
  material.emissiveNode = nits(color(0x39d6df), lit.mul(5));
  for (const w of list) {
    const shape = new THREE.Shape(w.kind === 'pool' ? w.outline.map(([x, z]) => new THREE.Vector2(x, -z)) : Array.from({ length: 28 }, (_, i) => new THREE.Vector2(w.centre[0] + w.radius * Math.cos((i / 14) * Math.PI), -w.centre[2] + w.radius * Math.sin((i / 14) * Math.PI))));
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), material);
    mesh.position.y = w.y ?? w.centre[1]; mesh.renderOrder = 0; group.add(mesh);
  }
  ctx.scene.add(group);
  return { lit, dispose() { ctx.scene.remove(group); group.children.forEach((m) => m.geometry.dispose()); material.dispose(); } };
}

export async function install(ctx, city) {
  const index = await ctx.assets.json('city/buildings/index.json'), places = [], volumes = [];
  for (const [path, site] of Object.entries(sites)) {
    const id = heroId(index, site.slug);
    if (id < 0) continue;
    places.push({ id, site, broken: new Set(), live: new Map() });
    for (const name of Object.keys(site.volumes)) {
      const urls = SHARES.map((s) => files[path.replace('fixtures.json', `${name}.${s}.bin`)]);
      if (urls.some((u) => !u)) continue;
      const parts = await Promise.all(urls.map((u) => fetch(u).then((r) => r.arrayBuffer())));
      volumes.push({ name: `${site.slug}-${name}`, out: parts[0].slice(0), shares: parts.map((b) => Float32Array.from(new Uint16Array(b, HEADER), half)) });
    }
  }
  // Lit lamp faces. The model shows them switched off.
  const count = places.reduce((n, p) => n + p.site.lights.filter((l) => l.face).length, 0), pose = new THREE.Object3D(), NIL = new THREE.Matrix4().makeScale(0, 0, 0);
  const glowing = new THREE.MeshStandardNodeMaterial({ color: 0x111111, emissive: 0xffecd0, emissiveIntensity: 3200, side: THREE.DoubleSide });
  const discs = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 16), glowing, Math.max(1, count)), tubes = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), glowing, Math.max(1, count));
  for (const m of [discs, tubes]) { m.frustumCulled = false; m.castShadow = m.receiveShadow = false; for (let i = 0; i < m.count; i++) m.setMatrixAt(i, NIL); ctx.scene.add(m); }
  let face = 0;
  for (const p of places) for (const l of p.site.lights) if (l.face) l.at = face++;
  function shine(p, l, on) {
    if (!l.face) return;
    const [w, drop, d] = l.face, mesh = d ? tubes : discs;
    pose.position.set(l.position[0], l.position[1] + drop - 0.004, l.position[2]);
    pose.rotation.set(Math.PI / 2, 0, -p.site.yaw);
    pose.scale.set(w, d ?? w, 1); pose.updateMatrix();
    mesh.setMatrixAt(l.at, on ? pose.matrix : NIL); mesh.instanceMatrix.needsUpdate = true;
  }
  const pools = water(ctx, places.flatMap((p) => p.site.waters ?? []));
  const props = await installProps(ctx, Object.fromEntries(places.map((p) => [p.site.slug, index.buildings[p.id].panels])));
  let mode = 'on', mixed = '', cell = '', clock = 0;
  const power = () => ({ small: mode === 'off' ? 0 : 1, lamps: mode === 'on' ? 1 : 0 });
  function mix() {
    const e = ctx.environment, sky = [...(render.skyNits ?? skyNits(e.day ?? 363, e.hour, e.weather))].map((v) => Math.max(v, 0.02)), { small, lamps } = power();
    const key = [...sky.map((v) => Math.round(Math.log(v) * 14)), small, lamps].join();
    if (key === mixed) return;
    mixed = key;
    for (const v of volumes) {
      const data = new Uint16Array(v.out, HEADER), [a, b, c] = v.shares;
      // Twelve numbers to a probe, four to a colour.
      for (let i = 0; i < data.length; i++) data[i] = pack(Math.min(60000, Math.max(-60000, (a[i] * sky[((i % 12) / 4) | 0]) / 100 + b[i] * small + c[i] * lamps)));
      render.probes.add(v.name, v.out);
    }
  }
  /** Only lamps near the camera are live, each kept to its own floor. */
  function choose() {
    const eye = ctx.camera.position, key = [Math.round(eye.x / 3), Math.round(eye.y / 1.5), Math.round(eye.z / 3), mode, places.map((p) => p.broken.size)].join();
    if (key === cell) return;
    cell = key;
    const { small, lamps } = power(), want = [];
    for (const p of places) {
      const [ox, oy, oz] = p.site.origin, dx = eye.x - ox, dz = eye.z - oz, c = Math.cos(p.site.yaw), q = Math.sin(p.site.yaw), u = dx * c - dz * q, v = -dx * q - dz * c, h = eye.y - oy;
      const zone = Object.entries(p.site.zones ?? {}).find(([, [a, b, d, e, f, g]]) => u > a && u < d && v > b && v < e && h > f && h < g)?.[0];
      p.site.lights.forEach((l, i) => {
        const [x, y, z] = l.position, power = (l.battery ? 1 : l.grid ? lamps : small) && !p.broken.has(l.panel), away = Math.hypot(x - eye.x, z - eye.z);
        if (l.face && !!l.lit !== !!power) { l.lit = power; shine(p, l, power); }
        // Lamps cast no shadows, so inside a flat only its own count, and outside it only when close.
        if (power && away < (l.far ?? REACH) && (l.far || Math.abs(y - eye.y) < 4.2) && (l.far || (zone ? l.zone === zone : !l.zone || away < 9))) want.push({ p, l, i, away });
      });
    }
    // The renderer sorts lamps into some 8,000 cells with room for 40,960 entries in all, and simply drops the rest, which shows
    // as hard-edged bright and dark blocks. A lamp that reaches the camera takes about 3,400, a distant one less.
    want.sort((a, b) => a.away / (a.l.far ? 6 : 1) - b.away / (b.l.far ? 6 : 1));
    let room = BUDGET;
    want.splice(0, want.length, ...want.filter(({ l, away }) => { const cost = 3400 * Math.min(1, ((l.radius * 1.1) / away) ** 2); if (cost > room) return false; room -= cost; return true; }));
    const keep = new Set(want.map((w) => w.l));
    for (const p of places) for (const [i, lamp] of p.live) if (!keep.has(p.site.lights[i])) { lamp.remove(); p.live.delete(i); }
    for (const { p, l, i } of want) if (!p.live.has(i)) {
      const [x, y, z] = l.position, room = l.far ? undefined : new THREE.Box3(new THREE.Vector3(x - 12, l.floor ?? y - 3.1, z - 12), new THREE.Vector3(x + 12, l.ceiling ?? y + 1.6, z + 12));
      p.live.set(i, render.lights.add({ ...l, ...(room && { room }) }));
    }
  }
  function change(next) {
    mode = next;
    for (const p of places) city?.light(p.id, mode === 'on' ? 1 : mode === 'night' ? 0.16 : 0);
    pools.lit.value = mode === 'on' ? 1 : 0;
    props.power(power().small, power().lamps);
    mix(); choose();
  }
  change(mode);
  let beat = 0; const asked = new THREE.Vector3(1e9, 0, 0);
  return {
    change, props, setPower: (on) => change(on ? 'on' : 'off'),
    update(dt) {
      clock += dt; if (clock > 0.25) { clock = 0; mix(); }
      // Which rooms and lamps are in reach changes slowly. Asked every frame it cost a small laptop a thirtieth of its processor.
      if (++beat % 4 && props.settled && ctx.camera.position.distanceToSquared(asked) < 0.25) return;
      asked.copy(ctx.camera.position); choose(); props.update(dt);
    },
    events(events) {
      for (const e of events) {
        const p = (e.type === 'panelBreak' || e.type === 'collapse') && places.find((q) => q.id === e.building);
        if (p) for (const i of e.type === 'panelBreak' ? [e.panel] : e.panels) { p.broken.add(i); props.break(p.site.slug, i); }
      }
    },
    reset(broken) { props.reset(); for (const p of places) p.broken = new Set(broken[p.id] ?? []); for (const p of places) for (const i of p.broken) props.break(p.site.slug, i); cell = ''; choose(); },
    dispose() { props.dispose(); pools.dispose(); for (const m of [discs, tubes]) { ctx.scene.remove(m); m.geometry.dispose(); } glowing.dispose(); for (const p of places) for (const l of p.live.values()) l.remove(); for (const v of volumes) render.probes.remove(v.name); },
  };
}
