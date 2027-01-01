import { fetchFile } from '../core/fetch-file.ts';
import { SetState } from './sets.ts';
import { dark } from './film/morning.ts';
import type { TheSquare } from '../../../tools/city/heroes/square-kit/square.mjs';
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
import type { passage } from './missions/06-under.ts';
import { banks } from './missions/04.ts';
import { dark as silenced, schoolWicks } from './missions/12.ts';
import { settle } from '../../../content/missions/06-home-court/solid.ts';

interface Library {
  change(power: boolean, occupied: boolean): void;
  events(events: SimEvent[]): void;
  update(dt: number): void;
  /** Everything broken is whole again. */
  mend(): void;
  dispose(): void;
}
async function library(ctx: ClientContext, building: number) {
  const [{ installFixtures }, { default: info }, { default: fixtures }, probes] = await Promise.all([
    // @ts-expect-error The building owner's JS companion has no declaration.
    import('../../../tools/city/heroes/alkek/fixtures.mjs'),
    import('../../../tools/city/heroes/alkek/hero.json'),
    import('../../../tools/city/heroes/alkek/fixtures.json'),
    fetchFile(new URL('../../../tools/city/heroes/alkek/indirect.bin', import.meta.url), r => r.arrayBuffer()),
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
// Select the local controller's switch. These names never decide when a
// building is cleared. The host supplies the value for every named set.
const occupationSwitch: Record<number, [string, string]> = {
  2: ['strip-tapo', 'toll'],
  3: ['strip-tapo', 'camp'],
  4: ['stadium', 'tournament'],
  6: ['strahan', 'prison'],
  10: ['courthouse', 'trial'],
  12: ['alkek', 'monks'],
  14: ['quad-grounds', 'camp'],
  15: ['old-main', 'occupation'],
};

/** Controllers are imported only for missions which use them. */
export class Venues {
  private readonly sets = new SetState();
  private square: TheSquare[] = [];
  private squareState = '';
  private section?: ReturnType<typeof passage>;
  private venue: Venue | null = null;
  private venueSet = true;
  private mounting = false;
  private mountVenue?: (set: boolean) => Promise<Venue | null>;
  prepare(f: Frame) {
    f.sets = this.sets.applySets(f.s.heroSets);
    f.courtHeight = this.courtHeight;
  }
  private async changeVenue(set: boolean) {
    this.mounting = true;
    this.venue?.dispose();
    this.venue = null;
    try {
      this.venue = await this.mountVenue!(set);
      this.venueSet = set;
      this.last = '';
    } finally {
      this.mounting = false;
    }
  }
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
  private campusLights?: Awaited<ReturnType<typeof import('./campus.ts').campus>>;
  private async resetBus() {
    if (!this.mountBus) return;
    const version = ++this.generation;
    this.bus?.mend();
    const controller = this.bus ?? (await this.mountBus());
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
  /** What the checkpoint says is broken has not been told to the library yet. */
  private rewound = true;
  private campus?: CampusSet;
  private district?: District;
  private occupied?: boolean;
  private zone?: Zone;
  private last = '';
  private powered?: boolean;
  private depth = 0.35;
  private minute = '';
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
    this.sets.reset();
    this.day = Number(m.id.slice(0, 2));
    if (!this.day) return;
    this.ctx = ctx;
    const index = (this.index = await ctx.assets.json<CityIndex>(INDEX_PATH));
    const zone = m.areas.court ?? m.areas.wall ?? m.areas.kitchen ?? m.areas.gauntlet ?? m.areas.desk ?? m.areas.crown;
    if (zone && m.contingent)
      this.zone = { center: zone.center, radius: 115, contingent: m.contingent, level: this.day > 12 ? 3 : 2 };
    if (this.day >= 10 && heroId(index, 'courthouse') >= 0) {
      const { mountSquare, SLUGS } = await import('../../../tools/city/heroes/square-kit/square.mjs');
      // Fires in the forge and the court have independent host switches.
      this.square = await Promise.all(
        [SLUGS.filter((slug) => slug !== 'square-east'), ['square-east']].map((slugs) =>
          mountSquare(ctx, index, { slugs, occupied: false, power: false }),
        ),
      );
    }
    // Early bakes have the trial on the south side. Only use the built
    // awning if its named panels really cover the mission's north dock.
    const dock = m.areas.bench ?? m.areas.dock;
    if (this.day === 10 && dock && index.sets?.courthouse?.awning && ctx.level) {
      const id = heroId(index, 'courthouse'),
        panels = new Set(setPanels(index, 'courthouse', 'awning'));
      const [x, y, z] = dock.center;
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
      if (id >= 0) {
        this.createLibrary = await library(ctx, id);
        this.base = ctx.level?.world.boxes.find(b => b.b === id)?.base;
      }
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
    if (this.day === 16) {
      const { campus } = await import('./campus.ts');
      this.campusLights = await campus(ctx, index, m.id === '16-first-day');
    }
    const slug = this.day === 4 ? 'stadium' : this.day === 6 ? 'strahan' : '';
    if (!slug) return;
    const id = heroId(index, slug);
    if (id < 0) return;
    const { mountVenue } = await import('../../../tools/city/heroes/stadium/client.mjs');
    this.mountVenue = (set) => mountVenue(ctx, slug, id, set);
    await this.changeVenue(this.venueSet);
    if (this.day === 6) {
      const { passage } = await import('./missions/06-under.ts');
      this.section = passage(ctx, id);
      this.section.reset(this.broken);
    }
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
    this.section?.reset(broken);
    this.apartments?.reset(broken);
    this.campus?.reset(broken);
    this.campusLights?.reset();
    this.windows?.reset?.(broken, this.ctx!);
    this.windowsOn = undefined;
    this.district?.reset(broken);
    this.occupied = undefined;
    // A checkpoint does not leave the level, so it has to be said again.
    if (this.powered !== undefined) render.mains(true);
    this.powered = undefined;
    if (this.mountBus)
      void this.resetBus().catch((e) => {
        this.mountBus = undefined;
        console.warn('Bus loop reset', e);
      });
    this.library?.mend();
    this.rewound = true;
    // A reset must not fire the pyrotechnics. Age out the old countdown in darkness.
    if (this.day === 4) {
      this.venue?.events([{ type: 'mission', id: '04-new-year', phase: 'stadium/dark' }]);
      this.venue?.update(12);
    }
    for (const b of this.warm) b.light.candela = 0;
    this.sets.reset();
    this.squareState = '';
    for (const square of this.square) square.reset(broken);
  }
  receive(events: SimEvent[]) {
    if (
      this.square.length ||
      this.apartments ||
      this.mountBus ||
      this.district ||
      this.campus ||
      this.mountVenue ||
      this.createLibrary
    )
      for (const e of events)
        if (e.type === 'mission' || e.type === 'panelBreak' || e.type === 'collapse') this.events.push(e);
  }
  /** The braziers and the forge of the Square. The nearest burn like every fire, the others get the drawn flame of a torch: there is room for only so many real ones. */
  private fires(f: Frame) {
    if (!this.ctx) return;
    const eye = this.ctx.camera.position, near = this.ctx.tier === 'low' ? 3 : 6;
    this.square
      .flatMap((square) => square.fires())
      .map((q) => ({ ...q, far: Math.hypot(q.at[0] - eye.x, q.at[2] - eye.z) }))
      .sort((a, b) => a.far - b.far)
      .forEach((q, i) => {
        if (i < near && q.far < 60) f.put('squareFire' + q.key, 'blaze', [q.at[0], q.at[1] + 0.06, q.at[2]], { size: q.size * 2 });
        else f.put('squareFlame' + q.key, 'torchFire', q.at, { size: q.size * 2.8, far: 200 });
      });
  }
  update(f: Frame, dt: number) {
    const events = this.events;
    const playing = !f.is('complete');
    const local = occupationSwitch[this.day];
    const occupied = local ? f.shown(...local, playing) : playing;
    // In the library the bell puts out the monks’ lights.
    const blackout = !!f.s.lightsOut || (this.day === 12 && silenced(f));
    if (this.day === 12 && this.ctx && !this.ctx.film?.active) {
      // The eye gets used to a dark room, and then it is not dark any more. On floor 5 it must not.
      const y = f.s.players.find((p) => p.id === this.ctx!.transport?.playerId)?.position[1] ?? 0, want = f.is('names', 'complete') ? 0.35 : y > 16.4 && y < 21 ? -2.1 : blackout ? -1.1 : y > 2 ? -0.35 : 0.35;
      this.depth += (want - this.depth) * Math.min(1, dt * 1.4);
      render.setGrade({ stops: this.depth });
    }
    // Nobody has had any power round the Quad for a week. On the first day of class it is back.
    if ((this.day === 12 || this.day === 16) && this.index) {
      const on = f.is('class', 'complete') && this.day === 16;
      if (this.powered !== on) {
        this.powered = on;
        render.mains(true);
        if (!on) render.mains(false, [-170, 10], 500);
        this.index.buildings.forEach((b, id) => {
          const x = (b.min[0] + b.max[0]) / 2, z = (b.min[2] + b.max[2]) / 2;
          if (b.hero && Math.hypot(x + 170, z - 10) < 480) city.light(id, on ? 0.45 : 0);
        });
        city.occupy(f.m.id, { center: [-170, -8, 10], radius: 480, contingent: this.day === 12 ? 'lantern' : 'household', level: on ? 0 : this.day === 12 ? 2 : 3 });
      }
    }
    if (this.square.length) {
      const lit = !blackout && (this.day > 10 || !playing || f.has('freed/square'));
      const fires = f.shown('courthouse', 'braziers', this.day === 10 && playing);
      const forge = f.shown('square-east', 'forge', fires);
      const state = [lit, blackout, fires, forge, f.from('Go in for the rest')].join();
      for (const [i, square] of this.square.entries()) {
        if (this.squareState !== state) {
          square.power({
            shops: lit,
            courthouse: !blackout && (this.day > 10 || f.from('Go in for the rest')),
            street: !blackout,
            string: lit,
          });
          square.occupied(i === 0 ? fires : forge);
        }
        if (events.length) square.events(events);
        square.update(dt);
      }
      this.squareState = state;
      this.fires(f);
    }
    if (this.windows && this.ctx) {
      const lit = !blackout && (this.day !== 10 || f.has('freed/square') || !playing);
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
    for (const light of this.workLights) light.candela = !blackout && f.is('rain', 'queue') && !f.has('found/ballroom') ? 2400 : 0;
    if (this.mountBus) {
      if (!this.bus) return; // Keep any new panel events until the replacement has arrived.
      if (events.length) this.bus.events(events);
      // The student centre is dark. The lamps that burn are the mission's own and stand where somebody has to choose.
      const mains = !blackout && !f.m.acts;
      if (this.last !== String(mains)) {
        this.bus.change(mains);
        this.last = String(mains);
      }
      this.bus.update(dt);
    }
    this.campusLights?.update(f);
    if (this.apartments) {
      if (events.length) this.apartments.events(events);
      const mode = blackout || dark(f.age('moment/power')) ? 'off' : f.from('Help next door') ? 'on' : 'night';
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
      const fell = this.day === 9 && (f.has('kellam/fall/6') || f.is('complete'));
      this.campus.occupied(occupied && !fell);
      // Nobody is in its rooms any more when they look back at it, and the light that was baked for them goes, not only when it falls: it lies over the outer walls as well,
      // and the front changed from black to sand in the picture in which the house began to move.
      const left = fell || (this.day === 9 && f.is('look'));
      this.campus.power(!blackout && !left);
      if (left) render.probes.remove('jc-kellam');
      // The turntable creeps round under the Herald until somebody takes the crank.
      if (this.day === 8) this.campus.revolve(f.recent('rig/turned', 5) ? 4.2 : f.has('play/stops') ? 0.62 : 0.19);
      this.campus.tick(dt, f.s);
    }
    if (this.createLibrary) {
      this.library ??= this.createLibrary();
      if (this.base !== undefined && this.ctx?.level) schoolWicks(f, this.ctx.level.world.hp, this.base);
      if (this.rewound) {
        this.rewound = false;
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
    if (this.mountVenue && this.venueSet !== occupied && !this.mounting) {
      void this.changeVenue(occupied).catch((e) => {
        this.mountVenue = undefined;
        console.warn('Stage venue', e);
      });
    }
    // Cover that a mission puts down later stands in the prediction world only while the host says so.
    if (this.ctx?.level) settle(this.ctx.level.world, f.m.structures, f.s.props);
    if (this.mounting) return;
    const v = this.venue;
    if (v) {
      const stadium = this.day === 4;
      const power =
        !blackout &&
        (stadium
          ? f.from('Keep the relay closed') || f.has('stadium/relay')
          : !f.has('strahan/dark') || f.has('strahan/power'));
      this.section?.update(f, events, power);
      const field = power && stadium && (f.from('Enter the ring') || f.has('stadium/floodlights'));
      const state = [power, field, playing].join();
      if (events.length) v.events(events);
      if (state !== this.last) {
        city.light(stadium ? 'stadium' : 'strahan', power ? (stadium ? 0.04 : 1) : 0);
        // Two of the four masts are dead. The light comes from behind the king.
        if (stadium) v.levels?.([0.42, 0.8, 0, 0]);
        v.power(power);
        v.floodlights(field);
        if (field) {
          if (!this.last && playing) v.update(8);
          v.score(
            0,
            0,
            !playing || f.s.bossPhase === 'midnight' ? '00:00' : '23:59',
            playing ? undefined : 'HAPPY NEW YEAR',
          );
        }
        this.last = state;
      }
      for (const [i, b] of this.warm.entries()) {
        const ok = this.base === undefined || !!this.ctx?.level?.world.hp[this.base + b.panel];
        b.light.candela =
          ok && power && !field && f.is('Watch the west stand') ? 440000 * clamp(f.age('bank/' + banks[i])) : 0;
      }
      if (stadium && field && playing && !f.has('stadium/countdown')) {
        const minutes = Math.floor(((f.s.hour ?? 23.7) % 24) * 60),
          time = String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
        if (time !== this.minute) v.score(0, 0, (this.minute = time));
      }
      if (f.house) v.house?.(f.house);
      v.update(dt);
    }
    events.length = 0;
  }
}
