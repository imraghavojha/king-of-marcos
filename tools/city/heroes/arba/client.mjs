// Lamps, baked light and pool water for the Arba blocks. The stage loads it for mission 1:
//   const { install } = await import('../../../tools/city/heroes/arba/client.mjs');
//   const arba = await install(ctx, city);      // city from world/buildings/api.ts
//   arba.change('night');                       // 'on' every lamp, 'night' only screens, string lights and the fridge, 'off' nothing
// Then forward events(events), reset(broken), update(dt) and dispose(), as for the other venues.
import * as THREE from 'three/webgpu';
import { render } from '../../../../src/client/render/api.ts';
import { sunDirection } from '../../../../src/client/render/astronomy.ts';
import { WEATHER } from '../../../../src/client/render/weather.ts';
import { heroId } from '../../../../src/shared/city-load.ts';
const sites = import.meta.glob('../arba*/fixtures.json', { eager: true, import: 'default' });
const files = import.meta.glob('../arba*/*.bin', { query: '?url', eager: true, import: 'default' });
const HEADER = 44, SHARES = ['sky', 'small', 'lamps'], REACH = 26, half = THREE.DataUtils.fromHalfFloat, pack = THREE.DataUtils.toHalfFloat;

/** Sky brightness in nits, as render/bake.ts has it. */
function skyNits(day, hour, weather) {
  const w = WEATHER[weather] ?? WEATHER.clear, up = Math.max(sunDirection(day, hour)[1], 0), clear = 9000 * up ** 0.6, grey = (11000 * up ** 0.9) / Math.max(w.density, 0.7);
  return [0, 1, 2].map((i) => Math.max([0.02, 0.03, 0.055][i], (([0.62, 0.86, 1.35][i] * clear * (1 - w.cover) + [0.96, 1, 1.06][i] * grey * w.cover) / Math.PI) * 2));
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
  let mode = 'on', mixed = '', cell = '', clock = 0;
  const power = () => ({ small: mode === 'off' ? 0 : 1, lamps: mode === 'on' ? 1 : 0 });
  function mix() {
    const e = ctx.environment, sky = skyNits(e.day ?? 363, e.hour, e.weather), { small, lamps } = power();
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
    const { small, lamps } = power();
    for (const p of places) p.site.lights.forEach((l, i) => {
      const [x, y, z] = l.position, on = (l.grid ? lamps : small) && !p.broken.has(l.panel) && Math.hypot(x - eye.x, z - eye.z) < (l.far ?? REACH) && (l.far || Math.abs(y - eye.y) < 5);
      const lamp = p.live.get(i);
      if (on !== !!lamp) shine(p, l, on);
      if (on && !lamp) {
        const room = l.far ? undefined : new THREE.Box3(new THREE.Vector3(x - 12, l.floor ?? y - 3.4, z - 12), new THREE.Vector3(x + 12, l.ceiling ?? y + 1.6, z + 12));
        p.live.set(i, render.lights.add({ ...l, ...(room && { room }) }));
      } else if (!on && lamp) { lamp.remove(); p.live.delete(i); }
    });
  }
  function change(next) {
    mode = next;
    for (const p of places) city?.light(p.id, mode === 'on' ? 1 : mode === 'night' ? 0.16 : 0);
    mix(); choose();
  }
  change(mode);
  return {
    change, setPower: (on) => change(on ? 'on' : 'off'),
    update(dt) { clock += dt; if (clock > 0.25) { clock = 0; mix(); } choose(); },
    events(events) {
      for (const e of events) {
        const p = (e.type === 'panelBreak' || e.type === 'collapse') && places.find((q) => q.id === e.building);
        if (p) for (const i of e.type === 'panelBreak' ? [e.panel] : e.panels) p.broken.add(i);
      }
    },
    reset(broken) { for (const p of places) p.broken = new Set(broken[p.id] ?? []); cell = ''; choose(); },
    dispose() { for (const m of [discs, tubes]) { ctx.scene.remove(m); m.geometry.dispose(); } glowing.dispose(); for (const p of places) for (const l of p.live.values()) l.remove(); for (const v of volumes) render.probes.remove(v.name); },
  };
}
