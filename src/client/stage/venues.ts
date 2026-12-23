import * as T from 'three/webgpu';
import type { ClientContext } from '../core/context.ts';
import type { CityIndex } from '../../shared/city.ts';
import { INDEX_PATH, heroId, setPanels } from '../../shared/city-load.ts';
import type { SimEvent, Vec3 } from '../../shared/types.ts';
import { city, type Zone } from '../world/buildings/api.ts';
import type { BusLoop } from '../../../tools/city/heroes/lbj-center/client.mjs';
import type { District } from '../../../tools/city/heroes/strip-kit/districts.js';
import type { CampusSet } from '../../../tools/city/heroes/theatre-center/show.mjs';
import type { Venue } from '../../../tools/city/heroes/stadium/client.mjs';
import { render, type LocalLight } from '../render/api.ts';
import { clamp, type Frame } from './score.ts';
import { banks } from './missions/04.ts';

interface Library {
  change(power: boolean, occupied: boolean): void;
  events(events: SimEvent[]): void;
  update(dt: number): void;
  dispose(): void;
}
async function library(ctx: ClientContext, building: number) {
  const [{ installFixtures }, { default: info }, { default: fixtures }, probes] = await Promise.all([
    // @ts-expect-error The building owner's JS companion has no declaration.
    import('../../../tools/city/heroes/alkek/fixtures.mjs'),
    import('../../../tools/city/heroes/alkek/hero.json'),
    import('../../../tools/city/heroes/alkek/fixtures.json'),
    fetch(new URL('../../../tools/city/heroes/alkek/indirect.bin', import.meta.url)).then((r) => r.arrayBuffer()),
  ]);
  return (): Library => {
    const start = ctx.scene.children.length;
    const lib: Library = installFixtures(ctx, { info, fixtures, building, probes, power: false, occupied: true });
    // The library owner batches stationary monks into the furniture.
    // Use the cloth colours within the eight seats and the upright quill.
    // Keep the horizontal pages, cushions, lamp oil and mattresses intact.
    const robe = new Set([0x453932, 0x574939, 0x655341, 0x302d2a, 0x95684b, 0x594939, 0xb27c54]);
    const tint = new T.Color();
    for (const root of ctx.scene.children.slice(start)) {
      if (root.position.x !== info.origin[0] || root.position.z !== info.origin[2]) continue;
      const g = (root.children[0] as T.Mesh)?.geometry;
      if (!g || g.index || !g.hasAttribute('color')) continue;
      const pos = g.getAttribute('position'),
        color = g.getAttribute('color');
      const keep: number[] = [];
      for (let i = 0; i < pos.count; i += 3) {
        const x = pos.getX(i),
          y = pos.getY(i),
          z = pos.getZ(i);
        // Replace the small static bell under its own beam with the swinging casting.
        if (Math.abs(x - 14.6) < 0.61 && Math.abs(z + 26) < 0.61 && y < 15.4 && y > 14.47) continue;
        const near =
          (Math.abs(x + 14.55) < 0.55 || Math.abs(x - 10.95) < 0.55) &&
          y > 17.7 &&
          [21, 26, 32, 37].some((r) => z > r && z < r + 1.45);
        if (near) {
          const c = tint.setRGB(color.getX(i), color.getY(i), color.getZ(i)).getHex();
          if (robe.has(c) || (c === 0xeee4c6 && Math.max(y, pos.getY(i + 1), pos.getY(i + 2)) > 18.23)) continue;
        }
        keep.push(i, i + 1, i + 2);
      }
      if (keep.length < pos.count) g.setIndex(keep);
    }
    return lib;
  };
}
const sets: [string, string, number][] = [
  ['river-center', 'span-1', 7],
  ['river-center', 'span-2', 7],
  ['river-center', 'span-3', 7],
  ['river-center', 'ramps', 7],
  ['strip-tapo', 'toll', 2],
  ['strip-tapo', 'camp', 3],
  ['stadium', 'tournament', 4],
  ['strahan', 'prison', 6],
  ...['trial', 'awning', 'banners', 'market', 'braziers', 'barricades'].map((set): [string, string, number] => [
    'courthouse',
    set,
    10,
  ]),
  ['square-east', 'forge', 10],
];
/** city.hideSet also changes prediction. Never remove a live collision panel
 * until the host has taken it out. Unloaded sets are visual only. */
export function applySets(ctx: ClientContext, index: CityIndex, day: number) {
  for (const [slug, set, last] of sets) {
    if (day <= last || !index.sets?.[slug]?.[set]) continue;
    const id = heroId(index, slug),
      world = ctx.level?.world;
    const base = world?.boxes.find((b) => b.b === id)?.base;
    if (world && base !== undefined && setPanels(index, slug, set).some((i) => world.hp[base + i] > 0)) continue;
    city.hideSet(slug, set);
  }
}

/** Controllers are imported only for missions which use them. */
export class Venues {
  private venue: Venue | null = null;
  private windows?: ReturnType<typeof import('../../../tools/city/heroes/landmark-kit/client.mjs').install>;
  private windowsOn?: boolean;
  private apartments?: {
    change(mode: 'night' | 'on' | 'off'): void;
    events(events: SimEvent[]): void;
    reset(broken: Record<number, number[]>): void;
    update(dt: number): void;
  };
  private bus?: BusLoop;
  private workLights: LocalLight[] = [];
  private mountBus?: () => Promise<BusLoop>;
  private generation = 0;
  private oldMain: { light: LocalLight; cd: number }[] = [];
  private async resetBus() {
    if (!this.mountBus) return;
    const version = ++this.generation;
    this.bus?.dispose();
    this.bus = undefined;
    const controller = await this.mountBus();
    if (version !== this.generation) {
      controller.dispose();
      return;
    }
    this.bus = controller;
    const damage: SimEvent[] = [];
    for (const slug of ['lbj-center', 'lbj-garage']) {
      const building = heroId(this.index!, slug),
        panels = this.broken[building];
      if (panels?.length) damage.push({ type: 'collapse', building, panels, seed: 0 });
    }
    controller.events(damage);
  }
  private createLibrary?: () => Library;
  private library?: Library;
  private campus?: CampusSet;
  private district?: District;
  private occupied?: boolean;
  private zone?: Zone;
  private last = '';
  private events: SimEvent[] = [];
  private index?: CityIndex;
  private ctx?: ClientContext;
  private warm: { light: LocalLight; panel: number }[] = [];
  private base?: number;
  private day = 0;
  courtHeight?: number;
  private broken: Record<number, number[]> = {};
  async init(ctx: ClientContext) {
    const m = ctx.level?.mission;
    if (!m) return;
    this.day = Number(m.id.slice(0, 2));
    if (!this.day) return;
    this.ctx = ctx;
    const index = (this.index = await ctx.assets.json<CityIndex>(INDEX_PATH));
    const zone = m.areas.court ?? m.areas.wall ?? m.areas.kitchen ?? m.areas.gauntlet ?? m.areas.desk ?? m.areas.crown;
    if (zone && m.contingent)
      this.zone = { center: zone.center, radius: 115, contingent: m.contingent, level: this.day > 12 ? 3 : 2 };
    applySets(ctx, index, this.day);
    // Early bakes have the trial on the south side. Only use the built
    // awning if its named panels really cover the mission's north dock.
    if (this.day === 10 && index.sets?.courthouse?.awning && ctx.level) {
      const id = heroId(index, 'courthouse'),
        panels = new Set(setPanels(index, 'courthouse', 'awning'));
      const [x, y, z] = m.areas.bench.center;
      if (
        ctx.level.world.boxes.some(
          (b) => b.b === id && panels.has(b.id) && Math.hypot(b.panel.center[0] - x, b.panel.center[2] - z) < 8,
        )
      )
        this.courtHeight = ctx.level.world.groundHeight(x, z, y + 0.55);
    }
    const { install: storefronts } = await import('../../../tools/city/heroes/landmark-kit/client.mjs');
    this.windows = storefronts(ctx);
    if (this.day === 1 && heroId(index, 'arba') >= 0) {
      // @ts-expect-error The Arba venue controller is authored in JavaScript.
      const { install } = await import('../../../tools/city/heroes/arba/client.mjs');
      this.apartments = await install(ctx, city);
    }
    if (this.day === 2 || this.day === 3 || this.day === 5 || this.day === 7) {
      const { install } = await import('../../../tools/city/heroes/strip-kit/districts.js');
      this.district = await install(ctx, city, this.day <= 3 ? 'strip-' : this.day === 5 ? 'lake-' : 'river-');
    }
    if (this.day === 8 || this.day === 9) {
      const { install } = await import('../../../tools/city/heroes/theatre-center/show.mjs');
      // The companion applies lean to the passed panel centres. Give it a
      // visual copy of Kellam only. Never lean the prediction World here.
      const id = heroId(index, 'jc-kellam');
      const boxes =
        this.day === 9
          ? ctx
              .level!.world.boxes.filter((b) => b.b === id)
              .map((b) => ({ ...b, panel: { ...b.panel, center: [...b.panel.center] as Vec3 } }))
          : [];
      const visual = {
        ...ctx,
        level: { ...ctx.level!, world: { boxes, revision: 0 } as unknown as import('../../sim/world.ts').World },
      };
      const initialChildren = ctx.scene.children.length;
      this.campus = await install(visual, this.day === 8 ? 'theatre-center' : 'jc-kellam', city);
      if (this.day === 8) {
        // The five overlapping additive shells sit between the player and
        // the actors on the gallery route. Keep haze below the face light.
        for (const root of ctx.scene.children.slice(initialChildren))
          root.traverse((o) => {
            const mesh = o as T.Mesh<T.BufferGeometry, T.Material>;
            if (mesh.isMesh && mesh.renderOrder === 30 && mesh.material.blending === T.AdditiveBlending)
              mesh.material.opacity = 0.014;
          });
      }
    }
    if (this.day === 12) {
      const id = heroId(index, 'alkek');
      if (id >= 0) this.createLibrary = await library(ctx, id);
    }
    if (this.day === 13) {
      // Register the portable lamps ahead of the ceiling banks. Only the
      // first 48 lights in any one clustered cell are shaded.
      const [x, y, z] = m.areas.ballroom.center;
      for (const s of [-1, 1])
        this.workLights.push(
          render.lights.add({ position: [x + s * 1.86, y + 1.53, z + 0.69], color: 0xffdbab, candela: 0, radius: 4.8 }),
        );
      const { mountBusLoop } = await import('../../../tools/city/heroes/lbj-center/client.mjs');
      this.mountBus = () => mountBusLoop(ctx, index);
      await this.resetBus();
    }
    if (this.day === 15 && heroId(index, 'old-main') >= 0) {
      const { default: fixtures } = await import('../../../tools/city/heroes/old-main/lights.json');
      for (const lamp of fixtures.lights) {
        if (lamp.circuit !== 'north10' && lamp.circuit !== 'foyer' && lamp.circuit !== 'hall1') continue;
        this.oldMain.push({
          light: render.lights.add({ ...lamp, position: lamp.position as Vec3, candela: 0 }),
          cd: lamp.candela,
        });
      }
    }
    const slug = this.day === 4 ? 'stadium' : this.day === 6 ? 'strahan' : '';
    if (!slug) return;
    const id = heroId(index, slug);
    if (id < 0) return;
    const { mountVenue } = await import('../../../tools/city/heroes/stadium/client.mjs');
    this.venue = await mountVenue(ctx, slug, id, true);
    if (this.day === 4) {
      const { default: data } = await import('../../../tools/city/heroes/stadium/venue.json');
      this.base = ctx.level?.world.boxes.find((b) => b.b === id)?.base;
      this.warm = data.banks.map((b) => ({
        panel: b.panel,
        light: render.lights.floodlight({
          position: b.position as Vec3,
          target: b.target as Vec3,
          angle: 0.64,
          candela: 0,
        }),
      }));
    }
  }
  reset(broken: Record<number, number[]>) {
    this.last = '';
    this.events = [];
    this.broken = broken;
    this.apartments?.reset(broken);
    this.campus?.reset(broken);
    this.windows?.reset?.(broken, this.ctx!);
    this.windowsOn = undefined;
    this.district?.reset(broken);
    this.occupied = undefined;
    if (this.mountBus)
      void this.resetBus().catch((e) => {
        this.mountBus = undefined;
        console.warn('Bus loop reset', e);
      });
    this.library?.dispose();
    this.library = undefined;
    // A reset must not fire the pyrotechnics. Age out the old countdown in darkness.
    if (this.day === 4) {
      this.venue?.events([{ type: 'mission', id: '04-new-year', phase: 'stadium/dark' }]);
      this.venue?.update(12);
    }
    for (const b of this.warm) b.light.candela = 0;
    if (this.ctx && this.index) applySets(this.ctx, this.index, this.day);
  }
  receive(events: SimEvent[]) {
    if (this.apartments || this.mountBus || this.district || this.campus || this.venue || this.createLibrary)
      for (const e of events)
        if (e.type === 'mission' || e.type === 'panelBreak' || e.type === 'collapse') this.events.push(e);
  }
  update(f: Frame, dt: number) {
    const events = this.events;
    const occupied = !f.is('complete'),
      blackout = !!f.s.lightsOut;
    if (this.windows && this.ctx) {
      const lit = !blackout && (this.day !== 10 || f.has('freed/square') || !occupied);
      if (lit !== this.windowsOn) {
        this.windows.power(lit);
        this.windowsOn = lit;
      }
      this.windows.update?.(dt, this.ctx);
    }
    if (this.occupied !== occupied) {
      this.occupied = occupied;
      this.campus?.occupied(occupied);
      if (this.zone) city.occupy(f.m.id, occupied ? this.zone : { ...this.zone, level: 0 });
    }
    for (const light of this.workLights) light.candela = !blackout && f.is('Release the ballroom doors') ? 2400 : 0;
    if (this.mountBus) {
      if (!this.bus) return; // Keep any new panel events until the replacement has arrived.
      if (events.length) this.bus.events(events);
      const mains = !blackout && !f.is('Release the ballroom doors');
      if (this.last !== String(mains)) {
        this.bus.change(mains);
        this.last = String(mains);
      }
      this.bus.update(dt);
    }
    if (this.oldMain.length) {
      const lit = f.from('Go back downstairs') && !blackout,
        age = f.age('class/fluorescents');
      for (let i = 0; i < this.oldMain.length; i++) {
        const { light, cd } = this.oldMain[i];
        light.candela = lit && (age < 0 || age > 0.084 * (i >> 1)) ? cd : 0;
      }
    }
    if (this.apartments) {
      if (events.length) this.apartments.events(events);
      const mode = blackout ? 'off' : f.from('Help next door') ? 'on' : 'night';
      if (this.last !== mode) {
        this.apartments.change(mode);
        this.last = mode;
      }
      this.apartments.update(dt);
    }
    if (this.district) {
      if (events.length) this.district.events(events);
      const power = !blackout && !f.has('sign/blackout');
      if (String(power) !== this.last) {
        this.district.setPower(power);
        this.last = String(power);
      }
    }
    if (this.campus) {
      if (events.length) this.campus.events(events);
      const fell = this.day === 9 && (f.has('kellam/fall/6') || f.is('Look back', 'complete'));
      this.campus.occupied(occupied && !fell);
      this.campus.power(!blackout && !fell);
      // The turntable carries the Herald in his second act until a weight jams it.
      if (this.day === 8) this.campus.revolve(f.has('deck/jam1') ? 0 : f.s.bossPhase === 'act/two' ? 0.62 : 0.19);
      this.campus.tick(dt, f.s);
    }
    if (this.createLibrary) {
      if (!this.library) {
        this.library = this.createLibrary();
        const building = heroId(this.index!, 'alkek');
        for (const panel of this.broken[building] ?? [])
          events.push({ type: 'panelBreak', building, panel, point: [0, 0, 0], impulse: [0, 0, 0], seed: 0 });
        for (const [prop, phase] of [
          ['wick/desk', 'alkek/dark-north'],
          ['wick/lab', 'alkek/dark-south'],
          ['silence', 'alkek/clapper'],
        ]) {
          if (f.s.props?.some((p) => p.id === prop && !p.active)) events.push({ type: 'mission', id: f.m.id, phase });
        }
      }
      const state = [occupied, blackout].join();
      if (state !== this.last) {
        this.library.change(!occupied && !blackout, occupied && !blackout);
        this.last = state;
      }
      if (events.length) this.library.events(events);
      this.library.update(dt);
    }
    const v = this.venue;
    if (v) {
      const stadium = this.day === 4;
      const power =
        !blackout &&
        (stadium
          ? f.from('Keep the relay closed') || f.has('stadium/relay')
          : !f.has('strahan/dark') || f.has('strahan/power'));
      const field = power && stadium && (f.from('Enter the ring') || f.has('stadium/floodlights'));
      const state = [power, field, occupied].join();
      if (events.length) v.events(events);
      if (state !== this.last) {
        city.light(stadium ? 'stadium' : 'strahan', power ? 1 : 0);
        v.power(power);
        v.floodlights(field);
        if (field) {
          if (!this.last && occupied) v.update(8);
          v.score(
            0,
            0,
            !occupied || f.s.bossPhase === 'midnight' ? '00:00' : '23:59',
            occupied ? undefined : 'HAPPY NEW YEAR',
          );
        }
        this.last = state;
      }
      for (const [i, b] of this.warm.entries()) {
        const ok = this.base === undefined || !!this.ctx?.level?.world.hp[this.base + b.panel];
        b.light.candela =
          ok && power && !field && f.is('Watch the west stand') ? 440000 * clamp(f.age('bank/' + banks[i])) : 0;
      }
      v.update(dt);
    }
    events.length = 0;
  }
}
