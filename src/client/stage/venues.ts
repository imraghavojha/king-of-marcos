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
  return (): Library => installFixtures(ctx, { info, fixtures, building, probes, power: false, occupied: true });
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
    if (this.day === 3 || this.day === 5 || this.day === 7) {
      const { install } = await import('../../../tools/city/heroes/strip-kit/districts.js');
      this.district = await install(ctx, city, this.day === 3 ? 'strip-' : this.day === 5 ? 'lake-' : 'river-');
    }
    if (this.day === 8 || this.day === 9) {
      const { install } = await import('../../../tools/city/heroes/theatre-center/show.mjs');
      // The companion can also lean colliders for local previews. Only supply the visual half here.
      this.campus = await install({ ...ctx, level: null }, this.day === 8 ? 'theatre-center' : 'jc-kellam', city);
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
    this.campus?.reset(broken);
    this.district?.reset(broken);
    this.occupied = undefined;
    if (this.mountBus)
      void this.resetBus().catch((e) => {
        this.mountBus = undefined;
        console.warn('Bus loop reset', e);
      });
    this.library?.dispose();
    this.library = undefined;
    // Clear a running countdown before rebuilding the restored scoreboard.
    if (this.day === 4)
      this.venue?.events([
        { type: 'mission', id: '04-new-year', phase: 'stadium/salvo' },
        { type: 'mission', id: '04-new-year', phase: 'stadium/dark' },
      ]);
    for (const b of this.warm) b.light.candela = 0;
    if (this.ctx && this.index) applySets(this.ctx, this.index, this.day);
  }
  receive(events: SimEvent[]) {
    if (this.mountBus || this.district || this.campus || this.venue || this.createLibrary)
      for (const e of events)
        if (e.type === 'mission' || e.type === 'panelBreak' || e.type === 'collapse') this.events.push(e);
  }
  update(f: Frame, dt: number) {
    const events = this.events;
    const occupied = !f.is('complete'),
      blackout = !!f.s.lightsOut;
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
      this.campus.power(!blackout);
      this.campus.tick(dt);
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
          v.update(8);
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
