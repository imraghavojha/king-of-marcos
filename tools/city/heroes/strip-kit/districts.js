import { fixtures } from './fixtures.js';
// Stage adapter. Static JSON and probe URLs are resolved at build time by Vite.
import { render } from '../../../../src/client/render/api.ts';
import { spring } from '../lake-landing/seam.js';
const sites = import.meta.glob(['../strip-*/site.json', '../lake-*/site.json', '../river-*/site.json'], {
  eager: true,
  import: 'default',
});
const volumes = import.meta.glob(['../lake-hall/*.bin', '../strip-tapo/*.bin'], {
  query: '?url&inline',
  eager: true,
  import: 'default',
});

export async function install(ctx, city, area = '') {
  const index = await ctx.assets.json('city/buildings/index.json');
  const places = new Map(),
    fittings = fixtures(ctx);
  let clearSeam;
  for (const [id, b] of index.buildings.entries()) {
    const slug = index.heroes?.[b.source];
    if (!slug || !slug.startsWith(area)) continue;
    const site = sites['../' + slug + '/site.json'];
    if (!site) continue;
    const lamps = site.lights.map((l) => render.lights.add(l));
    if (slug === 'lake-landing')
      clearSeam = spring(
        ctx,
        Object.entries(site.places)
          .filter(([n]) => n.startsWith('Vent'))
          .map(([, v]) => v),
      );
    const power = [];
    for (const state of ['off', 'on']) {
      const url = volumes['../' + slug + '/' + state + '.bin'];
      if (url) power.push(await (await fetch(url)).arrayBuffer());
    }
    const refresh = fittings.add(site),
      broken = new Set();
    refresh(broken);
    places.set(id, { slug, site, lamps, power, broken, refresh });
  }
  let live;
  // The time arrives in the first simulation snapshot and can change on
  // checkpoint restore. An out-of-season bake blocks the brighter sky.
  const rooms = [...places.values()].filter((p) => p.power.length === 2);
  const syncRooms = () => {
    const h = ctx.environment.hour;
    for (const p of rooms) {
      const active = p.slug === 'strip-tapo' ? h > 17.8 || h < 6.5 : h >= 6.5 && h < 8.6;
      const state = active ? Number(live) : -1;
      if (p.state === state) continue;
      if (active) render.probes.add(p.slug, p.power[state]);
      else render.probes.remove(p.slug);
      p.state = state;
    }
  };
  const stop = rooms.length
    ? render.addPass({ name: 'District probes', stage: 'beforeOpaque', render: syncRooms })
    : null;
  function setPower(on) {
    for (const [id, { lamps, site, broken }] of places) {
      city.light(id, +on);
      lamps.forEach((lamp, i) => {
        const l = site.lights[i];
        lamp.set({ candela: broken.has(l.panel) || (!on && l.grid) ? 0 : l.candela });
      });
    }
    live = on;
    syncRooms();
  }
  setPower(true);
  return {
    setPower,
    events(events) {
      for (const e of events) {
        const p = places.get(e.building);
        if (!p || !['panelBreak', 'collapse'].includes(e.type)) continue;
        for (const i of e.type === 'panelBreak' ? [e.panel] : e.panels) p.broken.add(i);
        p.refresh(p.broken);
        p.lamps.forEach((l, i) => {
          if (p.broken.has(p.site.lights[i].panel)) l.set({ candela: 0 });
        });
      }
    },
    reset(broken) {
      for (const [id, p] of places) {
        p.broken = new Set(broken[id] ?? []);
        p.refresh(p.broken);
      }
      setPower(live);
    },
    dispose() {
      for (const p of places.values()) {
        p.lamps.forEach((l) => l.remove());
        if (p.power.length) render.probes.remove(p.slug);
      }
      stop?.();
      fittings.dispose();
      clearSeam?.();
    },
  };
}
