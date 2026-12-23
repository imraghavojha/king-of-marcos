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
  function setPower(on) {
    for (const [id, { lamps, site, broken, slug, power }] of places) {
      city.light(id, +on);
      lamps.forEach((lamp, i) => {
        const l = site.lights[i];
        lamp.set({ candela: broken.has(l.panel) || (!on && l.grid) ? 0 : l.candela });
      });
      if (live !== on && power.length === 2) render.probes.add(slug, power[+on]);
    }
    live = on;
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
      fittings.dispose();
      clearSeam?.();
    },
  };
}
