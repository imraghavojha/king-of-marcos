import type { Area, Mission } from '../../src/sim/mission.ts';
import type { Vec3, WeatherId } from '../../src/shared/types.ts';
import { WEATHERS } from '../../src/shared/constants.ts';
import { polygon } from '../../src/sim/region.ts';

/**
 * Walking about without a goal. `explore:<area>,<hour>,<weather>`, for example
 * `explore:hill,14.5,fog`. Hour and weather may be left out. Everybody who joins
 * uses the same id.
 */
export interface Place {
  id: string;
  /** What the menu calls it. */
  name: string;
  /** What is there, for the line below. */
  about: string;
}
type Strip = [west: number, east: number, north: number, south: number];
/** x runs east and z south, in metres. Several strips let an area follow a street or a shore. */
const areas: Record<string, { name: string; about: string; start: Vec3; day: number; strips: Strip[] }> = {
  arba: { name: 'Arba', about: 'Home and the river road', start: [3500, -32.5, -313], day: 0, strips: [[3230, 3500, -520, -120], [3500, 3770, -520, -120]] },
  strip: { name: 'The strip', about: 'Interstate 35 and Aquarena Springs', start: [2650, -32.3, -400], day: 1, strips: [[2300, 2560, -600, -220], [2560, 2840, -600, -220]] },
  lake: { name: 'Spring Lake', about: 'The stadium and the lake', start: [1130, -36, -200], day: 3, strips: [[620, 1000, -620, -380], [1000, 1420, -380, -200], [1000, 1420, -200, 0]] },
  river: { name: 'The river', about: 'Sewell, Strahan and Jowers', start: [560, -36.8, 60], day: 4, strips: [[330, 560, -60, 380], [560, 780, -60, 380]] },
  square: { name: 'The Square', about: 'The courthouse and downtown', start: [-185, -28.2, 760], day: 8, strips: [[-420, -180, 480, 900], [-180, 60, 480, 900]] },
  hill: { name: 'The hill', about: 'Old Main, the Quad and Alkek', start: [-200, -10.3, 30], day: 15, strips: [[-460, -160, -110, 190], [-160, 130, -110, 190]] },
  west: { name: 'West campus', about: 'LBJ, Ingram, Mitte and McCoy', start: [-600, 10.8, 90], day: 12, strips: [[-930, -690, -110, 330], [-690, -450, -110, 330]] },
  far: { name: 'Far west', about: 'The Rec Center, Blanco, Harris and Holland', start: [-1080, 21.1, 130], day: 13, strips: [[-1370, -1120, -40, 400], [-1120, -870, -40, 400]] },
};
export const PLACES: Place[] = Object.entries(areas).map(([id, { name, about }]) => ({ id, name, about }));

const PATTERN = /^explore:([a-z]+)(?:,(\d{1,2}(?:\.\d{1,3})?))?(?:,([a-zA-Z]+))?$/;
export interface Exploration {
  area: string;
  hour: number;
  weather: WeatherId;
}
/** What an id says, or null if it says nothing. The server uses this to decide whom to let in. */
export function readExplore(id: string): Exploration | null {
  const [, area, hour = '10', weather = 'clear'] = PATTERN.exec(id) ?? [];
  if (!area || !Object.hasOwn(areas, area) || Number(hour) >= 24 || !WEATHERS.includes(weather as WeatherId)) return null;
  return { area, hour: Number(hour), weather: weather as WeatherId };
}
export const exploreId = ({ area, hour, weather }: Exploration) => `explore:${area},${+hour.toFixed(2)},${weather}`;

/** One day in 40 minutes. */
const CLOCK = 24 / 40;

export function explore(id: string): Mission {
  const read = readExplore(id);
  if (!read) throw new Error('No such place to explore: ' + id);
  const { start, day, strips } = areas[read.area];
  const named: Record<string, Area> = {};
  strips.forEach(([w, e, n, s], i) => {
    named['ground' + i] = polygon([[w, n], [e, n], [e, s], [w, s]], 0, 80);
  });
  return {
    id,
    day,
    start,
    // The ground there may still be rebuilt a little.
    startOnGround: true,
    yaw: 0,
    areas: named,
    objectives: [],
    setup: [{ weather: read.weather, hour: read.hour }],
    clock: CLOCK,
    acts: [
      {
        id: 'explore',
        region: Object.keys(named),
        beacon: () => null,
        refill: true,
        cars: ['pickup', 'golfCart', 'sedan', 'dirtBike', 'suburban', 'pickup'],
        // Now and then a few men who have heard something. No crowds, no horns.
        pressure: { limit: 6, mobs: false, specials: false, every: [50, 110] },
        done: () => false,
      },
    ],
  };
}
