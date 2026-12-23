import fs from 'node:fs';
import { loadCity } from '../../buildings/compile.ts';
import { list } from './catalog.mjs';
const city = await loadCity();
const stamp = (x) => +x.toFixed(3);
export const survey = list(city.buildings).map((item) => {
  const i = city.buildings.findIndex((b) => b.id === item.id);
  if (i < 0) throw Error(item.id);
  const b = city.buildings[i],
    [x, z] = city.middles[i],
    road = city.site(i).road;
  const ring = b.footprint[0];
  const angle = ring
    .map(([u, v], j) => {
      const [X, Z] = ring[(j + 1) % ring.length];
      return [Math.hypot(X - u, Z - v), Math.atan2(v - Z, X - u)];
    })
    .sort((a, b) => b[0] - a[0])[0][1];
  const yaw = [0, 1, 2, 3]
    .map((k) => angle + (k * Math.PI) / 2)
    .sort((a, b) => (Math.sin(a) - Math.sin(b)) * (road[0] - x) + (Math.cos(a) - Math.cos(b)) * (road[1] - z))[0];
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const local = ([u, v]) => [stamp((u - x) * c - (v - z) * s), stamp((x - u) * s + (z - v) * c)];
  const info = {
    slug: item.slug,
    name: b.name ?? item.key,
    replaces: [b.id],
    origin: [x, b.groundY, z].map(stamp),
    yaw: Math.atan2(s, c),
    footprints: b.footprint.map((r) => r.map(local)),
    groundMin: b.groundMin,
    eave: b.eave,
    ridge: b.ridge,
    storeys: b.storeys,
  };
  return { ...item, info, b, i, local, road: local(road) };
});
if (process.argv[1]?.endsWith('/survey.mjs')) {
  const out = 'refs/shots/landmarks/';
  fs.writeFileSync(out + 'survey.json', JSON.stringify(survey));
  for (const { key, info, road } of survey)
    if (!key.includes('-c') || key.endsWith('26652') || key.endsWith('35178')) {
      const r = info.footprints[0];
      console.log(
        key,
        info.origin.map(Math.round).join(','),
        info.eave,
        info.ridge,
        info.storeys,
        info.footprints.length,
        r.length,
        'road',
        road.map(Math.round).join(','),
        r
          .map(([x, y], i) => {
            let [u, v] = r[(i + 1) % r.length];
            return Math.hypot(x - u, y - v) > 12 ? i + ':' + [x, y, u, v].map(Math.round).join(',') : '';
          })
          .filter(Boolean)
          .join(' '),
      );
    }
}
