import type { Vec3 } from '../../shared/types.ts';
import type { ClientContext } from '../core/context.ts';
import type { CityIndex } from '../../shared/city.ts';
import { heroId } from '../../shared/city-load.ts';
import { render, type LocalLight } from '../render/api.ts';
import type { Frame } from './score.ts';

/**
 * Lux outside from which on a house has all the daylight that was baked for it. The bakes are of a clear morning, thousands of lux, and
 * their boxes reach out over the yard. Before dawn they burned it white in every picture in which the lens touched a house's plan.
 */
const DAY = 20_000;

interface Bulb {
  circuit: string;
  position: Vec3;
  radius: number;
  color: string;
  candela: number;
}
interface Building {
  origin: Vec3;
  yaw: number;
  footprints: number[][][];
  probes?: { name?: string; box: number[] }[];
}
interface Volume {
  key: string;
  room: Building;
  low: number;
  high: number;
  on: ArrayBuffer;
  off: ArrayBuffer;
  current?: boolean;
}
const rooms = import.meta.glob<Building>(
  [
    '../../../tools/city/heroes/quad-*/hero.json',
    '../../../tools/city/heroes/old-main/hero.json',
    '../../../tools/city/heroes/north-*/hero.json',
    '../../../tools/city/heroes/west-*/hero.json',
    '../../../tools/city/heroes/south-*/hero.json',
    '../../../tools/city/heroes/river-*/hero.json',
    '../../../tools/city/heroes/sima-hall/hero.json',
    '../../../tools/city/heroes/dorm-*/hero.json',
    '../../../tools/city/heroes/landmark-*/hero.json',
  ],
  { import: 'default' },
);
const fixtures = import.meta.glob<{ lights: Bulb[] }>(
  [
    '../../../tools/city/heroes/quad-*/lights.json',
    '../../../tools/city/heroes/old-main/lights.json',
    '../../../tools/city/heroes/north-*/lights.json',
    '../../../tools/city/heroes/west-*/lights.json',
    '../../../tools/city/heroes/south-*/lights.json',
    '../../../tools/city/heroes/river-*/lights.json',
    '../../../tools/city/heroes/sima-hall/lights.json',
    '../../../tools/city/heroes/dorm-*/lights.json',
    '../../../tools/city/heroes/landmark-*/lights.json',
  ],
  { import: 'default' },
);

// The probe texture covers an axis-aligned box wider than the room.
// Register it only while the eye is inside the surveyed plan and storey.
function inside(room: Building, dx: number, dz: number) {
  const cos = Math.cos(room.yaw),
    sin = Math.sin(room.yaw);
  const x = dx * cos - dz * sin,
    y = -dx * sin - dz * cos;
  for (const ring of room.footprints) {
    let odd = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [a, b] = ring[i],
        [c, d] = ring[j];
      if (b > y !== d > y && x < a + ((y - b) * (c - a)) / (d - b)) odd = !odd;
    }
    if (odd) return true;
  }
  return false;
}

export async function campus(ctx: ClientContext, index: CityIndex, hill: boolean) {
  const volumes: Volume[] = [];
  const bulbs: Array<{ slug: string; spec: Bulb; light?: LocalLight; delay: number }> = [];
  await Promise.all(
    Object.entries(fixtures).map(async ([path, load]) => {
      const slug = path.split('/').at(-2)!;
      if ((!hill && slug === 'old-main') || heroId(index, slug) < 0) return;
      const [building, lamps] = await Promise.all([rooms[path.replace('lights.json', 'hero.json')](), load()]);
      lamps.lights.forEach((spec, i) => bulbs.push({ slug, spec, delay: (i % 8) * 0.084 }));
      for (const group of building.probes ?? []) {
        const key = slug + (group.name ? '-' + group.name : '');
        try {
          const [on, off] = await Promise.all(
            ['on', 'off'].map((state) => ctx.assets.buffer('probes/' + key + '-' + state + '.bin')),
          );
          volumes.push({ key, room: building, low: group.box[2], high: group.box[5], on, off });
        } catch (error) {
          console.warn('Stage probe', key, error);
        }
      }
    }),
  );
  let px = Infinity,
    py = Infinity,
    pz = Infinity;
  const nearby: typeof bulbs = [];
  function reset() {
    render.probes.power.value = 1;
    for (const v of volumes) {
      if (v.current !== undefined) render.probes.remove(v.key);
      v.current = undefined;
    }
    for (const b of nearby) {
      b.light?.remove();
      b.light = undefined;
    }
    nearby.length = 0;
    px = Infinity;
  }
  return {
    reset,
    update(f: Frame) {
      const { x, y, z } = ctx.camera.position;
      // First Day begins without any power, and ends with it.
      const power = !f.s.lightsOut && (!hill || (f.is('class', 'complete') && f.has('class/fluorescents')));
      const age = f.age('class/fluorescents');
      render.probes.power.value = Math.min(1, render.lights.sky / DAY);
      for (const v of volumes) {
        const [a, b, c] = v.room.origin;
        const enabled = y - b >= v.low && y - b <= v.high && inside(v.room, x - a, z - c) ? power : undefined;
        if (enabled === v.current) continue;
        if (enabled === undefined) render.probes.remove(v.key);
        else render.probes.add(v.key, enabled ? v.on : v.off);
        v.current = enabled;
      }
      if ((x - px) ** 2 + (y - py) ** 2 + (z - pz) ** 2 > 3 ** 2) {
        px = x;
        py = y;
        pz = z;
        nearby.length = 0;
        for (const b of bulbs) {
          const {
            position: [a, h, c],
            radius,
          } = b.spec;
          if ((x - a) ** 2 + (z - c) ** 2 + (y - h) ** 2 > (radius + 19) ** 2) {
            b.light?.remove();
            b.light = undefined;
            continue;
          }
          b.light ??= render.lights.add({ ...b.spec, candela: 0 });
          nearby.push(b);
        }
      }
      for (const b of nearby) {
        const { circuit, candela } = b.spec;
        const on =
          circuit === 'braziers'
            ? f.shown(b.slug, 'occupation')
            : index.sets?.[b.slug]?.[circuit]
              ? // Lamps that belong to a set are there when it is.
                f.shown(b.slug, circuit)
              : circuit === 'walk'
                ? !f.s.lightsOut && (!hill || power)
                : power && (age < 0 || age >= b.delay);
        b.light!.candela = on ? candela : 0;
      }
    },
  };
}
