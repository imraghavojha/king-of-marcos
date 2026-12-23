// node --experimental-strip-types tests/sim/variety.ts [seeds]
import { UNITS } from '../../src/shared/constants.ts';
import { Button as B, type UnitId, type Vec3 } from '../../src/shared/types.ts';
import { Game, type Mission, type Action } from '../../src/sim/index.ts';
import { unit as U } from '../../src/sim/state.ts';
import { arena, building, config, wall } from './arenas.ts';
import { wound } from '../../src/sim/combat.ts';

const runs = Number(process.argv[2] ?? 24);
const counters: Record<string, number> = {};
function tally(g: Game) {
  for (const [id, n] of Object.entries(g.s.counters)) counters[id] = (counters[id] ?? 0) + n;
}
function tour(seed: number) {
  const g = new Game(config(seed), {
    mission: arena({
      weapons: ['battleRifle'],
      director: {
        entries: [
          [0, 0, -22],
          [22, 0, 0],
          [0, 0, 22],
          [-22, 0, 0],
        ],
        waves: 12,
        initialDelay: 1,
        quiet: [6, 10],
        limit: 8,
      },
    }),
  });
  const ids: string[] = [],
    s = g.s,
    p = s.players[0],
    a = s.army,
    v = a.view,
    f = s.kit[0].frame;
  let repeat = 0;
  for (let tick = 0; tick < 5400 && ids.length < 12; tick++) {
    // Keep the same observer for 12 encounters. The trials below use ordinary health.
    p.health = 100;
    p.stance = 'stand';
    p.reserve = 500;
    if (tick % 3 === 0) {
      let best = Infinity,
        j = -1;
      for (let i = 0; i < v.count; i++)
        if (a.hp[i] > 0) {
          const r = (p.position[0] - v.x[i]) ** 2 + (p.position[2] - v.z[i]) ** 2;
          if (r < best) {
            best = r;
            j = i;
          }
        }
      if (j >= 0) {
        f.yaw = Math.atan2(p.position[0] - v.x[j], p.position[2] - v.z[j]);
        f.pitch = Math.atan2(v.y[j] - p.position[1] + (v.unit[j] === U.dog ? -1 : 0.12), Math.sqrt(best));
        f.buttons = B.aim | B.fire;
        f.moveX = 0.38;
      } else {
        f.buttons = p.ammo < 10 ? B.reload : 0;
        f.moveX = 0;
      }
    }
    for (const event of g.tick().events)
      if (event.type === 'mission' && event.phase.startsWith('encounter/')) {
        if (ids.slice(-3).includes(event.phase)) repeat++;
        ids.push(event.phase);
      }
  }
  return [ids.length, new Set(ids).size, repeat];
}

function fixture(unit: UnitId, seed: number) {
  const d = unit === 'climber' || unit === 'pavise' ? 2 : unit === 'duelist' ? 4 : unit === 'hookman' ? 8 : 6;
  const setup: Action[] = [{ spawn: { unit, at: [0, 0, -d], fixed: true, yaw: Math.PI } }];
  if (unit === 'surgeon') setup.push({ spawn: { unit: 'porter', at: [1, 0, -d], yaw: Math.PI } });
  if (unit === 'duelist' || unit === 'censer')
    setup.push({ spawn: { unit: 'manAtArms', at: [1, 0, -d - 2], yaw: Math.PI } });
  if (unit === 'looter') setup.push({ reward: 'carbine', at: [0, 0, -d] });
  if (unit === 'falconer') setup.push({ spawn: { unit: 'crossbowman', passive: true, at: [4, 0, -16] } });
  const mission: Mission = arena({
    start: unit === 'climber' ? [0, 3, 0] : [0, 0, 0],
    day: 10,
    setup,
    weapons: ['pistol', 'poleaxe', 'huntingRifle'],
  });
  const g = new Game(config(seed, unit === 'netter' && seed % 3 === 1 ? 2 : 1), {
    capacity: 24,
    mission,
    buildings: unit === 'climber' ? [building(wall([0, 2.9, 1], [3, 0.1, 2], { kind: 'floor' }))] : [],
  });
  if (unit === 'surgeon') wound(g, 1, 53, [0, 0, 0], 'bullet');
  return g;
}
function trial(unit: UnitId, seed: number, respond: boolean) {
  const g = fixture(unit, seed),
    s = g.s,
    a = s.army,
    v = a.view,
    p = s.players[0],
    f = s.kit[0].frame;
  const mode = seed % 3;
  let control = 0,
    displaced = 0,
    ability = false;
  const origin: Vec3 = [...p.position];
  for (let t = 0; t < 210 && p.health; t++) {
    f.buttons = 0;
    f.moveX = f.moveY = 0;
    const aim = (x: number, y: number, z: number) => {
      f.yaw = Math.atan2(p.position[0] - x, p.position[2] - z);
      f.pitch = Math.atan2(y - p.position[1] - 1.5, Math.hypot(x - p.position[0], z - p.position[2]));
    };
    aim(v.x[0], v.y[0] + 1.17, v.z[0]);
    const wind = a.wind[0] || a.special[0];
    if (respond && a.hp[0]) {
      if (unit === 'netter' && seed % 6 === 3) {
        if (p.netTicks) {
          f.weaponSlot = 1;
          f.buttons = B.fire;
        }
      } else if (unit === 'netter' && mode !== 2) {
        if (p.netTicks) {
          if (mode === 1) s.kit[1].frame.buttons = B.use;
          else f.buttons = B.fire;
        }
      } else if (unit === 'duelist') {
        if (mode !== 2) {
          f.weaponSlot = 1;
          if (s.duel?.accepted) f.buttons = B.fire;
        } else if (s.duel) {
          f.buttons = B.fire;
          f.weaponSlot = 2;
        }
      } else if (unit === 'pavise' && v.shield[0]) {
        if (mode === 0) f.buttons = B.melee | B.sprint;
        else if (mode === 1) {
          f.moveX = 1;
          if (t > 60) f.buttons = B.fire | B.aim;
        } else {
          f.pitch -= 0.22;
          f.buttons = B.throwItem;
        }
      } else if (unit === 'climber' && a.climb[0] && a.climb[0] < 9) {
        f.buttons = B.aim | B.fire;
      } else if (unit === 'falconer' && mode === 0 && s.birds.length) {
        aim(...s.birds[0].position);
        f.buttons = B.aim | B.fire;
      } else if (unit === 'falconer' && mode === 1 && wind) {
        aim(v.x[0] + 0.31, v.y[0] + 1.27, v.z[0]);
        f.buttons = B.aim | B.fire;
      } else if (unit === 'siphoneer' && wind && mode !== 2) {
        aim(v.x[0] + 0.31, v.y[0] + 1.25, v.z[0]);
        f.buttons = B.aim | B.fire;
      } else if (unit === 'lantern' && wind && mode === 0) {
        f.yaw = Math.PI;
      } else if (unit === 'lantern' && wind && mode === 1) {
        aim(v.x[0] + 0.31, v.y[0] + 1.2, v.z[0]);
        f.buttons = B.aim | B.fire;
      } else if (unit === 'censer' && mode === 0 && s.smoke.length) {
        aim(...s.smoke[0].position);
        f.pitch -= 0.22;
        f.buttons = B.throwItem;
      } else if (unit === 'looter' && a.loot[0]) f.buttons = B.fire | B.aim;
      else if ((unit === 'hookman' || unit === 'netter' || unit === 'porter') && mode !== 1 && wind > 0) {
        f.moveX = 1;
        if (wind === 9) f.buttons = B.dive;
      } else if (unit === 'porter' && mode === 1 && wind > 0) {
        f.pitch -= 0.22;
        f.buttons = B.throwItem;
      } else if (
        (unit !== 'pavise' &&
          wind &&
          wind < 15 &&
          !(unit === 'falconer' && mode === 0) &&
          !(unit === 'censer' && mode === 0) &&
          unit !== 'looter') ||
        t > 100
      ) {
        f.weaponSlot = 2;
        f.buttons = B.fire | B.aim;
      }
    }
    g.tick();
    if (p.blindTicks || p.markedTicks || p.netTicks) control++;
    displaced = Math.max(displaced, Math.abs(origin[2] - p.position[2]));
    if (s.abilities[U[unit]]) ability = true;
  }
  if (respond) tally(g);
  return [
    Number(ability) * 100,
    100 - p.health,
    Number(!p.health) * 100,
    control / 30,
    displaced,
    s.counters.reinforcements ?? 0,
  ];
}

const tours = Array.from({ length: runs }, (_, i) => tour(i + 1));
console.log({
  runs,
  encounters: tours.reduce((n, t) => n + t[0], 0),
  meanDistinct: tours.reduce((n, t) => n + t[1], 0) / runs,
  recentRepeats: tours.reduce((n, t) => n + t[2], 0),
});
console.log(
  'unit, then ignore and counter columns [ability %, HP lost, down %, impaired sec, displacement z, reinforcements]',
);
for (const unit of UNITS.slice(U.pavise)) {
  const columns = [];
  for (const respond of [false, true]) {
    const totals = [0, 0, 0, 0, 0, 0];
    for (let i = 1; i <= runs; i++) trial(unit, i, respond).forEach((x, j) => (totals[j] += x));
    columns.push(totals.map((x) => +(x / runs).toFixed(2)));
  }
  const [ignore, react] = columns;
  const flag =
    react[2] > 20 || react[3] > 2
      ? 'high pressure even when countered'
      : ignore[0] < 25 && ignore[1] < 10 && ignore[3] < 0.25 && ignore[4] < 1
        ? 'low impact'
        : ignore[3] > 3
          ? 'long control without intervention'
          : ignore[2] >= 80
            ? 'lethal if ignored'
            : '';
  console.log(unit, ...columns, flag);
}
console.log('Counters observed', counters);
