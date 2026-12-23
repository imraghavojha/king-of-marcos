// Writes a shot list for tools/bench/shot.mjs: eye-height views on real streets, facing the most buildings.
//   node --experimental-strip-types tools/city/buildings/streets.ts /tmp/list.json [--only hopkins,lbj] [--tag night] [--env "hour=21"]
//   node tools/bench/shot.mjs --query "only=render,terrain,buildings&tier=high" --shots /tmp/list.json
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

type Road = { name: string | null; class: string; points: [number, number, number][] };
const root = new URL('../../../', import.meta.url);
const { roads } = JSON.parse(await readFile(new URL('data/geo/roads.json', root), 'utf8')) as { roads: Road[] };
const buildings = (JSON.parse(await readFile(new URL('data/geo/buildings.json', root), 'utf8')) as { footprint: [number, number][][]; use: string }[])
  .map((b) => ({ ring: b.footprint[0], use: b.use, x: b.footprint[0].reduce((s, p) => s + p[0], 0) / b.footprint[0].length, z: b.footprint[0].reduce((s, p) => s + p[1], 0) / b.footprint[0].length }));

/** Street, what it should show, and roughly where to look for it. */
const VIEWS: Record<string, { street: RegExp; near: [number, number]; reach: number; use?: RegExp }> = {
  hopkins: { street: /Hopkins/, near: [-700, 760], reach: 450, use: /house/ },
  square: { street: /Hopkins|Guadalupe|LBJ/, near: [-190, 530], reach: 120, use: /retail|bar|restaurant|mixed|office/ },
  lbj: { street: /North LBJ/, near: [-900, -500], reach: 700, use: /house|apartment/ },
  guadalupe: { street: /Guadalupe/, near: [-230, 800], reach: 300 },
  aquarena: { street: /Aquarena/, near: [1300, -200], reach: 500, use: /apartment|restaurant|retail/ },
  sessom: { street: /Sessom/, near: [-600, -250], reach: 500 },
  holland: { street: /Holland/, near: [-1200, -500], reach: 600, use: /house/ },
  north: { street: /^North Street/, near: [-690, 600], reach: 400 },
  river: { street: /River Road/, near: [2853, 591], reach: 260, use: /apartment/ },
  strip: { street: /Interstate|I-35|Frontage/, near: [1150, 500], reach: 900, use: /fast_food|motel|fuel|retail/ },
  mill: { street: /Mill Street|Uhland|Post Road/, near: [600, 100], reach: 900, use: /apartment/ },
};

/** Distance from a point to a building's walls. */
const clearance = (ring: [number, number][], x: number, z: number) => ring.reduce((least, a, i) => {
  const b = ring[(i + 1) % ring.length], du = b[0] - a[0], dv = b[1] - a[1], t = Math.min(Math.max(((x - a[0]) * du + (z - a[1]) * dv) / (du * du + dv * dv || 1), 0), 1);
  return Math.min(least, Math.hypot(a[0] + du * t - x, a[1] + dv * t - z));
}, Infinity);
const flag = (name: string) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);
const only = flag('--only')?.split(','), tag = flag('--tag'), folder = fileURLToPath(new URL('refs/shots/buildings/', root));
const environment = (flag('--env') ?? '').split(',').filter(Boolean).map((p) => p.split('=')).map(([k, v]) => `game.ctx.environment.${k} = ${/^[\d.]+$/.test(v) ? v : JSON.stringify(v)};`).join(' ');
await mkdir(folder, { recursive: true });

const shots = Object.entries(VIEWS).filter(([name]) => !only || only.includes(name)).map(([name, view]) => {
  let best = { score: -1, x: 0, y: 0, z: 0, yaw: 0 };
  for (const road of roads) {
    if (!road.name || !view.street.test(road.name) || ['footway', 'cycleway', 'path', 'steps', 'motorway'].includes(road.class)) continue;
    for (let i = 1; i < road.points.length; i++) {
      const [x, y, z] = road.points[i], [px, , pz] = road.points[i - 1], away = Math.hypot(x - view.near[0], z - view.near[1]);
      if (away > view.reach) continue;
      const along = Math.atan2(-(x - px), -(z - pz));
      for (const turn of [0.55, -0.55, Math.PI - 0.55, Math.PI + 0.55]) {
        const yaw = along + turn, dx = -Math.sin(yaw), dz = -Math.cos(yaw);
        let score = 0;
        for (const b of buildings) {
          const bx = b.x - x, bz = b.z - z, d = Math.hypot(bx, bz);
          if (d < 12 || d > 60 || (bx * dx + bz * dz) / d < 0.75) continue;
          score += (1 - d / 80) * (!view.use || view.use.test(b.use) ? 1 : 0.15);
        }
        if (score > best.score && buildings.some((b) => Math.hypot(b.x - x, b.z - z) < 160 && [0, 4, 8, 12].some((d) => clearance(b.ring, x + dx * d, z + dz * d) < 5))) continue;
        score *= 1 - away / view.reach / 2;
        if (score > best.score) best = { score, x, y: y + 1.7, z, yaw };
      }
    }
  }
  if (best.score < 0) throw new Error(`No clear view found for ${name}`);
  return {
    out: `${folder}${name}${tag ? `-${tag}` : ''}.png`, wait: 700,
    eval: `${environment} const c = game.ctx.camera; c.position.set(${best.x}, ${best.y.toFixed(2)}, ${best.z}); c.rotation.set(0.04, ${best.yaw.toFixed(3)}, 0, 'YXZ'); c.updateMatrixWorld();`
      + ` const b = game.modules.find((m) => m.name === 'buildings'); await new Promise((r) => setTimeout(r, 300)); for (let i = 0; i < 60 && !b.settled; i++) await new Promise((r) => setTimeout(r, 200));`,
  };
});
await writeFile(process.argv[2], JSON.stringify(shots, null, 1));
console.log(shots.map((s) => s.out.split('/').pop()).join(' '));
