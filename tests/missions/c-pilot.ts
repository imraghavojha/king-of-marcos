import { navigator as makeNavigator } from './c-path.ts';
import { ANIMS, UNITS } from '../../src/shared/constants.ts';
import { Button as B, type InputFrame, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import type { Mission } from '../../src/sim/mission.ts';
import { batteries } from '../../content/missions/16-quad/places.ts';
import { soundSources } from '../../content/missions/12-quiet-floor/places.ts';

const distance = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const toward = (a: Vec3, b: Vec3) => Math.atan2(a[0] - b[0], a[2] - b[2]);
const clamp = (x: number) => Math.max(-1, Math.min(1, x));

// Input only. Listen to the same prop and sound cues as the party.
// Route on compiled floors and step around the edges of the real stairs.
export function pilot(
  m: Mission,
  skill: number,
  seed: number,
  city = false,
  world?: import('../../src/sim/world.ts').World,
  path?: ReturnType<typeof import('./c-path.ts').navigator>,
) {
  const number = m.id === '16-quad' ? 14 : m.id === '16-first-day' ? 15 : Number(m.id.slice(0, 2)),
    at = (key: string) => m.areas[key].center;
  let old = '',
    since = 0,
    route: Vec3[] = [],
    released = false;
  const walls = new Set<string>(),
    aim: number[] = [],
    slots: number[] = [];
  const stuck: { p: Vec3; time: number }[] = [];
  const approach: Record<string, { began: number }> = {};
  const quiet = number === 12 && seed % 2 === 1;
  const paths: Record<string, string[]> = {
    'Drive to the kitchens': ['exit', 'bend', 'creek'],
    'Choose a crossing': [seed % 2 ? 'stands' : 'turn'],
    'Reach the Square': seed % 2 ? ['crest', 'arena', 'river', 'theatre', 'eastGate'] : ['bridge', 'eastGate'],
    'Run for the bus loop': ['turnNorth', 'uphill', 'bendWest', 'hill', 'gate', 'loop'],
    'Drive out of the loop': ['bend', 'west', 'pullout', 'junction'],
    'Take the relief bus': ['west', 'pullout', 'junction'],
  };
  // In city mode follow surveyed centreline bends, brake before sharp turns
  // and use the correct ramp of Loop 82. The car still has full collision.
  const road: Record<string, number[][]> = {
    'Drive to the kitchens': [
      [3421, -389],
      [3364, -341],
      [3281, -259],
      [3228, -204],
      [3199, -178],
      [3166, -162],
      [3133, -157],
      [3098, -165],
      [3032, -196],
      [2965, -230],
      [2900, -269],
      [2843, -312],
      [2786, -362],
      [2757, -382],
      [2724, -396],
    ],
    'Take Thorpe or Aquarena': [
      [2594, -413],
      [2467, -421],
      [2375, -416],
      [2224, -406],
    ],
    'Choose a crossing':
      seed % 2
        ? [
            [1990, -385],
            [1787, -371],
            [1673, -374],
            [1599, -358],
          ]
        : [
            [2003, -382],
            [2001, -350],
            [1989, -327],
            [1958, -295],
            [1890, -227],
            [1736, -73],
          ],
    'Cross the high bridge': [
      [1599, -358],
      [1456, -348],
    ],
    'Cut through the market': [
      [1555, 106],
      [1419, 241],
      [1348, 309],
    ],
    'Reach the Square':
      seed % 2
        ? [
            [1299, -338],
            [1210, -320],
            [1154, -292],
            [1017, -211],
            [912, -152],
            [791, -91],
            [697, -35],
            [652, -10],
            [602, 12],
            [548, 22],
            [442, 32],
            [422, 36],
            [349, 124],
            [282, 219],
            [224, 326],
            [215, 368],
            [98, 386],
            [-25, 405],
            [-158, 424],
            [-139, 546],
            [-120, 674],
          ]
        : [
            [1260, 400],
            [1050, 367],
            [828, 436],
            [608, 563],
            [360, 591],
            [206, 624],
            [-120, 674],
          ],
    'Cross Hopkins under fire': [
      [-120, 674],
      [54, 648],
      [206, 624],
      [293, 606],
      [360, 591],
    ],
    'Find the stalled ambulance': [
      [608, 563],
      [828, 436],
      [1050, 367],
      [1053, 353],
      [1012, 274],
      [938, 203],
      [863, 128],
      [818, 84],
    ],
    'Run for the bus loop': [
      [697, -35],
      [602, 12],
      [519, 25],
      [422, 36],
      [395, -33],
      [333, -84],
      [258, -115],
      [154, -157],
      [31, -204],
      [-51, -255],
      [-142, -224],
      [-236, -238],
      [-372, -303],
      [-521, -335],
      [-621, -311],
      [-659, -280],
      [-683, -251],
      [-726, -191],
      [-804, -134],
      [-849, -112],
      [-789, -32],
      [-736, -53],
      [-683, -76],
      [-636, -102],
      [-603, -62],
      [-591, -42],
    ],
    Comanche: [
      [-246, 693],
      [-370, 710],
      [-478, 709],
      [-508, 485],
      [-544, 239],
      [-551, 201],
      [-622, 128],
      [-789, -32],
      [-736, -53],
      [-683, -76],
      [-636, -102],
      [-603, -62],
      [-591, -42],
    ],
  };
  // The browser prediction world may omit parked vehicles. Give the
  // pilot its own view of the occupied ground, sourced from snapshots.
  // Never assign to the game's collision world.
  const footMap: typeof world = number === 13 && world ? Object.create(world) : undefined;
  if (footMap) path = makeNavigator(footMap);
  return {
    signal(key: string) {
      if (key.startsWith('wall/')) walls.add(key.substring(5));
      if (key === 'restore') {
        old = '';
        walls.clear();
        path = world ? makeNavigator(footMap ?? world) : path;
      }
    },
    input(s: Snapshot, i: number): InputFrame {
      if (footMap) footMap.boats = s.vehicles;
      const p = s.players[i],
        pos = p.position,
        v = s.soldiers;
      const id = s.objective?.id ?? '',
        obj = m.objectives.find((o) => o.id === id);
      const f = { seq: s.tick + 1, moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, buttons: 0, weaponSlot: slots[i] ?? 0 };
      if (!p.health) {
        f.buttons = B.use;
        return f;
      }
      if (old !== id) {
        old = id;
        since = s.tick;
        released = false;
        if (!['Bring fuel downtown', 'Carry the cold box', 'Carry fuel west', 'Borrow the pickup'].includes(id))
          route = (paths[id] ?? []).map(at);
        if (city && road[id]) route = road[id].map(([x, z]) => [x, 0, z]);
      }
      const age = s.tick - since,
        pulse = s.tick % 6 === 0 ? B.use : 0;
      const driving = obj?.kind === 'chase' || (number === 11 && obj?.kind !== 'interact');
      let target = s.objective?.target ?? pos;
      // Aim for the clear half of the narrow west door before turning
      // into the foyer. A swing leaf occupies part of the centreline.
      if (id === 'Enter the west foyer' && pos[0] < -27.5 && age < 240) {
        const approachPoint = at('westThreshold');
        const door = (approach[id + i] ??= { began: 0 });
        if (distance(pos, approachPoint) < 0.14) door.began = 1;
        f.moveY = 1;
        f.yaw = door.began ? -1.438 : toward(pos, approachPoint);
        return f;
      }
      if (number === 15 && ['Cross the display hall', 'Go in together', 'Make room'].includes(id)) {
        const door = (approach[id + i] ??= { began: 0 });
        if (door.began >= 0 && (id !== 'Make room' || pos[2] > 3.95 || door.began > 0)) {
          const origin: Vec3 = at('terrace');
          if (!door.began && distance(pos, origin) < 0.25) door.began = s.tick;
          if (door.began) {
            const n = s.tick - door.began;
            if (n < 43) {
              f.moveY = 1;
              f.yaw = 0.133;
              f.buttons = n === 15 ? B.jump : 0;
              return f;
            }
            door.began = -1;
          } else {
            const via = path?.(pos, origin, id + ' threshold', i, 1.2) ?? origin;
            if (
              id === 'Go in together' &&
              pos[2] > 20 &&
              age > 250 &&
              age % 30 === 0 &&
              Math.hypot(p.velocity[0], p.velocity[2]) < 0.75
            )
              f.buttons |= B.jump;
            f.moveY = 1;
            f.yaw = toward(pos, via);
            return f;
          }
        }
      }
      if ((id === 'Take him down alive' || id === 'Meet the first bus') && pos[2] < 7) {
        const doorway = (approach[id + i] ??= { began: 0 });
        const inside: Vec3 = at('lobby');
        if (!doorway.began && distance(pos, inside) < 0.3) doorway.began = s.tick;
        if (doorway.began) {
          f.moveY = 1;
          f.yaw = toward(pos, at('terrace'));
          if ((s.tick - doorway.began) % 42 === 26) f.buttons |= B.jump;
        } else {
          const via = path?.(pos, inside, id + ' exit', i, 0.6) ?? inside;
          f.moveY = 1;
          f.yaw = toward(pos, via);
        }
        return f;
      }
      const vehicle =
        s.vehicles.find((c) => c.health > 0 && (p.vehicle === c.id || c.id === 0)) ??
        s.vehicles.filter((c) => c.health > 0).sort((a, b) => distance(a.position, pos) - distance(b.position, pos))[0];
      const carryOnFoot = id === 'Bring fuel downtown' && distance(pos, target) < 110 && !s.vehicles[0].health;
      if (driving && vehicle && !carryOnFoot) {
        if (p.vehicle === null) {
          target = vehicle.position;
          if (distance(pos, target) < (vehicle.kind === 'bus' ? 6.1 : 3.3)) f.buttons |= pulse;
        } else {
          if (vehicle.occupants[0] !== p.id || id === 'Get back behind wheels' || id === 'Take the blue sedan')
            return f;
          if (s.players.some((q) => q.health && q.vehicle === null && distance(q.position, pos) < 12) && age < 120)
            return f;
          while (route.length && distance(pos, route[0]) < (city ? 6 : 13)) route.shift();
          if (route.length) target = route[0];
          const error = 2 * Math.atan2(vehicle.rotation[1], vehicle.rotation[3]) - toward(pos, target);
          const angle = Math.atan2(Math.sin(error), Math.cos(error));
          const max = Math.abs(angle) > 0.32 ? 4 : Math.min([13, 19, 26][skill], distance(pos, target) * 0.6 + 3);
          const speed = Math.hypot(vehicle.velocity[0], vehicle.velocity[2]);
          f.moveX = clamp(angle * 3);
          f.moveY = speed < max ? 1 : 0;
          f.yaw = toward(pos, target);
          if (speed > max + 1.3) f.buttons = B.crouch;
          return f;
        }
      } else if (p.vehicle !== null) {
        if (Math.hypot(p.velocity[0], p.velocity[2]) > 1) f.buttons = B.crouch;
        else f.buttons = pulse;
        return f;
      }
      const parley = ['Walk with the standard', 'Pass the drawn bows', 'Finish the climb'].includes(id);
      if (id === 'Walk with the standard' && seed % 2 === 0) target = at('east');
      if (id === 'Enter the library' && seed % 3 === 0) target = at('gallery');
      if (id === 'Open a way upstairs' && seed % 2 === 0) target = at('bowl');
      if (id === 'Flank the siege line' && seed % 2 === 0) target = pos[0] < -265 ? at('trail') : at('dorm');
      if (id === 'Follow the scratching') target = soundSources[s.bossPhase as keyof typeof soundSources] ?? pos;
      const siege = id === 'Turn the trebuchets';
      const b = siege ? batteries.find((_, j) => !walls.has(batteries[(j + seed) % 3].name)) : undefined;
      const cast = b ? batteries[(batteries.indexOf(b) + seed) % 3] : null;
      if (cast) {
        target = at(cast.grip);
        for (let j = 0; j < v.count; j++)
          if (
            v.engine?.[j] === 1 &&
            Math.hypot(v.x[j] - at(cast.cast)[0], v.z[j] - at(cast.cast)[2]) < 4 &&
            v.anim[j] === ANIMS.indexOf('death')
          )
            target = at(cast.wall);
      }
      if (id === 'Break the siege tower') target = at('high');
      // Get out of the engine frame after reaching the medical bag.
      // The upper flags offer a way out even with an empty revolver.
      if (id === 'Face the remaining captains')
        target = at(age > 345 || (!p.ammo && !p.reserve) ? 'upper' : 'eastCast');
      const end =
        number === 15 &&
        [
          'Lower your weapon',
          'Hold the rope',
          'Let go',
          'Go back downstairs',
          'Pick up the papers',
          'Make room',
        ].includes(id);
      if (id === 'Lower your weapon') {
        const n = v.count - 1;
        if (n >= 0) target = [v.x[n], v.y[n], v.z[n]];
      }
      const casualty = s.players.find((q) => q.stance === 'downed' && distance(q.position, pos) < 8);
      const down =
        casualty && !s.players.some((q) => q.health && q.id < p.id && distance(q.position, casualty.position) < 8)
          ? casualty
          : undefined;
      if (down) target = down.position;
      if (id === 'Bring the standard east' && pos[1] < 22) {
        f.moveY = 1;
        f.yaw = toward(pos, at('walk'));
        return f;
      }
      if (id === 'Bring the standard east') {
        f.yaw = toward(pos, target);
        f.moveY = distance(pos, target) > 0.85 ? 0.55 : 0;
        f.buttons = B.use | B.crouch;
        return f;
      }
      if (
        id === 'Loose the southeast line' &&
        age > 640 &&
        pos[1] >= 10.45 &&
        pos[1] < 11.6 &&
        distance(pos, at('guyFoot')) < 3
      ) {
        const anchor = at('guyFoot');
        f.yaw = toward(pos, anchor);
        f.pitch = Math.atan2(anchor[1] - pos[1] - 1.45, Math.max(0.35, distance(pos, anchor)));
        f.buttons = B.aim | B.fire;
        return f;
      }
      const cart = id === 'Wheel the books south' || id === 'Bring the cart through';
      const pushing = cart && distance(pos, target) < 3.2 && Math.abs(pos[1] - target[1]) < 2;
      if (pushing) f.buttons = B.use;
      if (cart && !pushing) target = at(id === 'Wheel the books south' ? 'railNorth' : 'bridge');
      if (id === 'Scale the household ladder') {
        f.moveY = 1;
        f.yaw = toward(pos, at('ladder'));
        return f;
      }
      const moving =
        (parley && target !== at('east')) ||
        [
          'Bring the tower around',
          'Push into the breach',
          'Walk between the armies',
          'Lead the prisoners uphill',
        ].includes(id);
      if (number === 12 && s.bossPhase === 'alkek/cough' && pos[2] < 68) target = at('page');
      const d = distance(pos, target);
      if (moving && d > 6)
        target = [Math.round(target[0] / 4) * 4, Math.round(target[1]), Math.round(target[2] / 4) * 4];
      if (
        id === 'Climb the northwest tower' &&
        age > 730 &&
        pos[1] > 11.2 &&
        pos[1] < 13.1 &&
        distance(pos, at('returnCord')) < 0.92
      ) {
        f.buttons = pulse;
        return f;
      }
      // Follow the three turns above the west door as a route. A foot
      // can briefly touch the wrong height on a rail or during a vault.
      if (id === 'Cross the upper hall' && age > 620 && pos[0] < -18 && pos[1] < 4.85) {
        const turns = ['westFlight', 'westCorner', 'westLanding', 'upper'];
        const route = (approach[id + i] ??= { began: pos[1] > 2.8 ? 2 : pos[1] > 1 ? 1 : 0 });
        const n = route.began;
        const dest = at(turns[n]);
        if (distance(pos, dest) < 0.2 && Math.abs(pos[1] - dest[1]) < 0.6) {
          route.began = (n + 1) % 4;
          return f;
        }
        if (n > 0 && pos[1] < 0.2 && distance(pos, at('westFlight')) > 2) route.began = 0;
        const via = n === 0 ? (path?.(pos, dest, id + ' foot', i, 0.6) ?? dest) : dest;
        f.moveY = Math.min(0.76, 3 * distance(pos, via));
        f.yaw = toward(pos, via);
        return f;
      }
      // If a shove leaves us on the outside of the southwest return,
      // go round the landing before trying to cross the chapel.
      if (
        id === 'Follow the white ribs' &&
        age > 480 &&
        pos[0] < -18 &&
        pos[1] > 7.6 &&
        pos[1] < 10.64 &&
        pos[2] > -3.8 &&
        pos[2] < 2.4
      ) {
        const turn = at('stairReturn');
        f.yaw = toward(pos, pos[2] < turn[2] - 0.38 && pos[0] > -22 ? turn : at('stairHead'));
        f.moveY = 0.8;
        if (age % 48 === 7) f.buttons |= B.jump;
        return f;
      }
      // A half-metre path grid occasionally ends directly below the
      // cleat. Take one flight at a time when that happens in the well.
      if (
        id === 'Climb the northwest tower' &&
        age > 450 &&
        pos[1] >= 10.55 &&
        pos[1] < 14.33 &&
        distance(pos, at('northwest')) < 4.3
      ) {
        const next = at(pos[1] < 11.92 ? 'riserOne' : pos[1] < 13.15 ? 'riserTwo' : 'riserThree');
        const corner = distance(pos, next) < 0.68;
        f.yaw = toward(
          pos,
          corner ? at(pos[1] < 11.92 ? 'riserTwo' : pos[1] < 13.15 ? 'riserThree' : 'outerStep') : next,
        );
        f.moveY = 0.71;
        if (corner && age % 38 === 0) f.buttons |= B.jump;
        if (age % 43 === 0 && pos[1] < 11) f.buttons |= B.jump;
        return f;
      }
      // Aim for the outside tread, past the inside post. A straight
      // line to the cleat is already underneath it on the attic floor.
      if (id === 'Climb the northwest tower' && pos[1] < 14.4) target = at('outerStep');
      if (id === 'Climb to the ridge') {
        f.moveY = 1;
        f.yaw = toward(pos, at(pos[1] < 22 ? 'walk' : 'tile'));
        return f;
      }
      if (id === 'Go back downstairs' && pos[1] > 19) {
        f.moveY = 1;
        f.yaw = toward(pos, at('walk'));
        return f;
      }

      const via =
        !pushing &&
        (!moving || d > 6.8) &&
        path &&
        number !== 11 &&
        !down &&
        (!driving || !vehicle?.occupants.length) &&
        id !== 'Lower your weapon' &&
        (!end || id === 'Go back downstairs' || id === 'Pick up the papers' || id === 'Make room')
          ? path(
              pos,
              target,
              id,
              i,
              obj?.kind === 'reach' ? Math.min(2.1, (m.areas[obj.area!]?.radius ?? 3) - 0.5) : 1.1,
            )
          : target;
      const heading = toward(pos, via);
      f.yaw = heading;
      f.moveY = via !== target ? Math.min(1, distance(pos, via) * 3) : d > 0.95 ? 1 : 0;
      if (!stuck[i] || Math.hypot(pos[0] - stuck[i].p[0], pos[1] - stuck[i].p[1], pos[2] - stuck[i].p[2]) > 1)
        stuck[i] = { p: [...pos], time: s.tick };
      const stall = s.tick - stuck[i].time;
      if (stall > 36 && f.moveY && !pushing && !moving && d > 1.8) {
        if (stall % 30 === 8) f.buttons |= B.jump;
        if (stall % 60 < 22) f.moveX = Math.sin(stall * 0.15);
      }
      if (id === 'Lower their colours' && d > 3 && !down && !p.ammo && !p.reserve) {
        f.buttons |= B.sprint;
        return f;
      }
      if (d < 1.95 && down) {
        f.buttons = B.use;
        return f;
      }
      if (d < 2.2 && (obj?.kind === 'interact' || id === 'Stop the sappers' || id === 'Cut the axle chain'))
        f.buttons |= pulse;
      if (pushing) f.moveY = d > 1.6 ? 0.55 : 0;
      if (id === 'Hold the rope' && d < 2) f.buttons = B.use;
      if (id === 'Let go' && seed % 2 === 0) f.buttons = B.use;
      if (
        parley ||
        end ||
        (moving &&
          d < 6 &&
          !s.soldiers.unit
            .subarray(0, v.count)
            .some(
              (_, j) =>
                !v.pose?.[j] &&
                v.anim[j] !== ANIMS.indexOf('death') &&
                Math.hypot(v.x[j] - pos[0], v.z[j] - pos[2]) < 12,
            ))
      )
        return f;
      if (id === 'Break the siege tower' && s.props?.find((p) => p.id === 'wheel-stop')?.active) {
        const [x, y, z] = at('brakePin');
        f.yaw = toward(pos, at('brakePin'));
        f.pitch = Math.atan2(y - pos[1] - 1.45, Math.hypot(x - pos[0], z - pos[2]));
        f.buttons = B.aim | B.fire;
        return f;
      }
      // Supplies are collected in passing. Only a new gun needs a press.
      if (s.pickups?.some((x) => x.reward === m.weapons?.[0] && distance(pos, x.position) < 1.85)) f.buttons |= pulse;
      if (number === 13 && id === 'Shepherd them past the bays' && d < 1.5 && age < 1750) {
        f.moveX = Math.sin(age / 28);
        f.moveY = Math.cos(age / 28);
      }
      if (quiet && obj?.kind === 'stealth') {
        f.buttons |= B.crouch;
        return f;
      }
      if (cast && d < 2.4 && (i === 0 || !s.players[0].health)) {
        f.yaw = toward(pos, at(cast.wall));
        f.buttons = pulse;
        if (pulse) released = true;
        if (!released || age % 110 < 7 || age < 120) return f;
      }
      if (cast && age > 650 && d < 2.5) {
        f.yaw = toward(pos, at(cast.wall));
        f.buttons = pulse;
        if (d < 2.5) return f;
      }
      let n = -1,
        best = [22, 32, 48][skill];
      for (let j = 0; j < v.count; j++) {
        if (v.pose?.[j] || v.anim[j] === ANIMS.indexOf('death') || v.engine?.[j] === 1) continue;
        if (
          number === 12 &&
          (UNITS[v.unit[j]] === 'boss' || Math.abs(v.y[j] - pos[1]) > 2.2 || (quiet && obj?.kind === 'stealth'))
        )
          continue;
        const r = Math.hypot(v.x[j] - pos[0], v.z[j] - pos[2]);
        if (number === 13 && Math.abs(v.y[j] - pos[1]) > 4) continue;
        if (r < best && (!world || !world.covered(pos[0], pos[1] + 1.4, pos[2], v.x[j], v.y[j] + 1, v.z[j]))) {
          best = r;
          n = j;
        }
      }
      if (n < 0) return f;
      if (best < 5 && p.weapon !== 'poleaxe' && s.tick % 18 === 0) f.buttons |= B.melee;
      const unit = UNITS[v.unit[n]];
      if (s.tick % [9, 5, 2][skill] === 0 || aim[i] === undefined) {
        aim[i] =
          Math.atan2(pos[0] - v.x[n], pos[2] - v.z[n]) +
          Math.sin(23 * seed + s.tick * 1.19 + i * 7) * [0.035, 0.016, 0.005][skill];
      }
      if (!p.ammo && !p.reserve && !p.reloading) slots[i] = number === 12 ? 2 : number === 14 ? 2 : 1;
      if (number === 12 && !quiet && best < 15) slots[i] = 2;
      f.yaw = aim[i];
      const low = unit === 'dog' || unit === 'manAtArms' || unit === 'porter' || unit === 'pavise';
      f.pitch = Math.atan2(v.y[n] - pos[1] + (low ? -1.19 : unit === 'knight' || unit === 'boss' ? 0.06 : -0.35), best);
      const move = f.moveY;
      f.moveX = Math.sin(f.yaw - heading) * move;
      f.moveY = Math.cos(f.yaw - heading) * move;
      f.buttons |= B.aim;
      if (age > [18, 10, 5][skill] && s.tick % 6 < 3 && !(number === 12 && quiet && best > 1.6)) f.buttons |= B.fire;
      return f;
    },
  };
}
