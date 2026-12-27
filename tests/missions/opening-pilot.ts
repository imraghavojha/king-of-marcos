import { ANIMS, UNITS } from '../../src/shared/constants.ts';
import { Button as B, type InputFrame, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import { stops } from '../../src/shared/vehicle.ts';
import type { Mission } from '../../src/sim/mission.ts';

import { route } from './b-path.ts';
// Foot routes through real furnishings. Re-plan only if the path is
// obstructed, a doorway is breached or a rescue rewinds the objective.
const navigate = new Set([
  'Make room for the litter',
  'Find the missing neighbours',
  'Get them off the windows',
  'Pull them through',
  'Lead them by the pool',
  'Follow the wet footprints',
  'Slip behind the display',
  'Take the dock keys',
  'Follow the lamp downstairs',
  'Stay below the lights',
  'Take the parcel outside',
  'Walk past the spears',
  'Give back his share',
  'Head home',
  'Pass it down the line',
  'Save one for the cook',
  'Walk with the escort',
]);

const distance = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const bearing = (a: Vec3, b: Vec3) => Math.atan2(a[0] - b[0], a[2] - b[2]);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (n: number) => Math.max(-1, Math.min(1, n));
const death = ANIMS.indexOf('death');

// Uses the same input frames in the worker and the Node trials. No health,
// ammunition, pose, RNG or simulation clock writes.
export function pilot(m: Mission, skill: number, seed: number, world?: import('../../src/sim/world.ts').World) {
  const paths = new Map<number, { step: string; points: Vec3[]; k: number; tick: number }>();
  const progressByPlayer = [0, 0, 0, 0];
  const routes: Record<string, string[]> = {
    'Catch her hand': ['sofaGap', 'couchEnd'],
    'Back away from the window': ['couchEnd', 'sofaGap', 'threshold'],
    'Help next door': ['hall', 'mat'],
    'Use the covered walk': ['carportIn', 'carportAcross', 'carportTurn'],

    'Take the stairs': ['mat', 'stairDoor'],
    'Open the pool gate': ['gateApproach'],
    'Draw them off': ['gateApproach', 'gateIn'],
    'Carry him to cover': ['gateOut', 'gateDeck', 'deck'],
    'Get them across': ['dryBank', 'dryTurn', 'clinic', 'deck', 'gateDeck', 'gateOut'],
    'Get everyone inside': ['gateOut', 'gateDeck', 'deck'],
    'Tie off': ['dock', 'ledge'],
    'Make for the bank': ['dock', 'ledge'],
    'Reach the electrical room': ['relay'],
    'Fight up the stand': ['turf', 'approach'],
    'Take the firing box': ['aisle', 'top'],
    'Run the firing wire': ['top', 'aisle'],
    'Reach the fireworks': ['turf'],
    'Walk with the escort': ['queue'],
    'Pass under the neon': ['escort'],
    'Walk in': ['turn', 'throat'],
    'Cross the dining room': [],
    'Get past the guards': [],
    'Free the cook': ['prep', 'aisle', 'hinge'],
    'Force the loading door': ['fall'],
    'Climb out through prep': ['hinge', 'aisle', 'hatchTurn'],
    'Cover the loading door': ['roofTurn'],
    'Take the side door': ['turn', 'eastTurn'],
    'Return to the booth': [],
    'Pack the food': ['prep'],
  };
  const number = Number(m.id.slice(0, 2));
  const risk = seed % 2 === 0;
  const delay = [9, 5, 2][skill];
  const angles: number[] = [];
  const dry = Array.from({ length: 4 }, () => new Set<string>());
  let previousTick = 0;
  let last = '',
    since = 0;
  const at = (key: string) => m.areas[key].center;
  return (s: Snapshot, i = 0): InputFrame => {
    const player = s.players[i],
      pos = player.position,
      id = s.objective?.id ?? '';
    if (previousTick > s.tick) for (const guns of dry) guns.clear();
    previousTick = s.tick;
    if (player.ammo || player.reserve) dry[i].delete(player.weapon);
    else dry[i].add(player.weapon);
    const obj = m.objectives.find((o) => o.id === id);
    if (last !== id || s.tick < since) {
      since = s.tick;
      last = id;
      if (id !== 'Watch the balconies') progressByPlayer.fill(0);
    }
    const age = s.tick - since;
    const pulse = (s.tick + i) % 5 === 0 ? B.use : 0;
    const f = { seq: s.tick + 1, moveX: 0, moveY: 0, yaw: player.yaw, pitch: 0, buttons: 0, weaponSlot: 0 };
    if (!obj || !player.health) {
      f.buttons = B.use;
      return f;
    }
    // The nearest standing roommate gives up the shot to help. Leave
    // the other two on cover and never pull a driver out of a vehicle.
    // During a lure keep one player on the trap even when an ally falls.
    if (player.vehicle === null && s.players.length > 1 && !(i === 0 && obj.kind === 'boss')) {
      for (const hurt of s.players) {
        if (hurt.stance !== 'downed' || hurt.vehicle !== null) continue;
        const d = distance(pos, hurt.position);
        if (
          d > 7 ||
          Math.abs(pos[1] - hurt.position[1]) > 1.3 ||
          world?.covered(pos[0], pos[1] + 1, pos[2], hurt.position[0], hurt.position[1] + 0.52, hurt.position[2])
        )
          continue;
        if (
          s.players.some(
            (q) =>
              q.health && q.id !== player.id && q.vehicle === null && distance(q.position, hurt.position) + 0.35 < d,
          )
        )
          continue;
        f.yaw = bearing(pos, hurt.position);
        if (d > 1.6) f.moveY = 1;
        else f.buttons = B.use;
        return f;
      }
    }
    const boat = number === 5;
    const car = s.vehicles[0];
    const boarding = ['Take the pickup', 'Bring out the truck', 'Cast off'].includes(id);
    const driving =
      (boat && !!obj.vehicle && !boarding) ||
      obj.kind === 'chase' ||
      id === 'Break the toll line' ||
      id === 'Look through the glass';
    let target = s.objective?.target ?? pos;
    if (boarding || (driving && player.vehicle === null && car?.health)) target = car.position;
    if (id === 'Clear the propeller' && !risk && i === 0) {
      f.buttons = player.vehicle !== null ? pulse : age > 650 && pulse ? B.melee : 0;
      f.weaponSlot = 3;
      f.pitch = -1.1;
      return f;
    }
    if (player.vehicle !== null) {
      if (!driving && !boarding) {
        f.buttons = boat && Math.hypot(car.velocity[0], car.velocity[2]) > 0.5 ? B.crouch : pulse;
        return f;
      }
      if (car.occupants[0] !== player.id || boarding) return f;
      if (
        ['Ride the lists', 'Drive onto the bridge', 'Pass the reeds'].includes(id) &&
        age < 60 &&
        s.players.some((p) => p.health && p.vehicle === null)
      )
        return f;
      const yaw = 2 * Math.atan2(car.rotation[1], car.rotation[3]);
      const error = wrap(yaw - bearing(car.position, target));
      const speed = Math.hypot(car.velocity[0], car.velocity[2]);
      f.yaw = yaw;
      if (id === 'Look through the glass') {
        f.buttons = B.crouch;
        f.pitch = -0.94;
        return f;
      }
      if (
        boat &&
        obj.kind === 'script' &&
        obj.area &&
        distance(car.position, target) < m.areas[obj.area].radius * 0.7
      ) {
        f.buttons = B.crouch;
        f.pitch = -0.68;
        return f;
      }
      const cruise = boat ? (risk && id !== 'Beach the boat' ? 10 : 3.2) : number === 4 ? 15 : 23;
      const limit = Math.abs(error) > 0.45 ? 4 : Math.min(cruise, distance(car.position, target) * 0.8 + 2);
      f.moveX = clamp(error * 3);
      if (number === 4 && id !== 'Ride the lists') {
        // Both end zones open toward the east sideline. Turn away
        // from the centre rail until the bonnet points downfield.
        const south = id === 'Take his pennant';
        if (Math.cos(yaw - (m.yaw ?? 0)) * (south ? -1 : 1) < 0.1) f.moveX = south ? 1 : -1;
      }
      f.moveY = speed < limit ? 1 : 0;
      if (speed > limit + 1) stops(f, car);
      if (number === 2 && !risk && id === 'Break the toll line') f.buttons |= pulse;
      return f;
    }

    if (number === 1) {
      if (id === 'Get out') return f;
      if (id === 'Catch her hand' && age < 40) {
        f.yaw = bearing(pos, at('sill'));
        return f;
      }
      if (id === 'Back away from the window' && age < 68) {
        f.yaw = bearing(pos, at('sill'));
        f.pitch = -0.12;
        return f;
      }
      if (id === 'Brace the frame') target = at('mat');
      const down = ['Get downstairs', 'Watch the balconies'].includes(id);
      const path = down
        ? [
            'stair',
            'upperTurn',
            'upperReturn',
            'landing',
            'middle',
            'lowerTurn',
            'lowerReturn',
            'bottom',
            'corridor',
            'passage',
          ]
        : (routes[id] ?? []);
      if (progressByPlayer[i] < path.length && distance(pos, at(path[progressByPlayer[i]])) < 0.22)
        progressByPlayer[i]++;
      if (progressByPlayer[i] < path.length) target = at(path[progressByPlayer[i]]);
    }
    if (id === 'Open the pool gate' && !risk) {
      target = at('gateApproach');
      if (distance(pos, target) < 0.45) f.buttons |= pulse;
      if (!s.props?.find((p) => p.id === 'gateLatch')?.active) target = at('gateIn');
    }
    if (id === 'Help next door' && risk && progressByPlayer[i]) target = at('stairDoor');
    if (id === 'Help next door' && risk && age > 145) target = at('stair');
    const winding = s.props?.some((p) => p.id === 'rack/swing' && p.active);
    if (id === 'Bury him under supplies' && s.bossPhase === 'rack' && !winding && progressByPlayer[i] < 6)
      progressByPlayer[i] = 6;
    if (id === 'Bury him under supplies')
      target = at(s.bossPhase === 'cases' ? 'bait' : winding ? 'hoist' : 'rackBait');
    if (id === 'Lure him over fireworks') target = at('plunger');
    if (id === 'Flank the shields') target = at('flag');
    if (id === 'Lure him over fireworks' && age < 14) {
      target = at('bench');
      f.buttons |= pulse;
    }
    if ((number === 4 || number === 5) && routes[id]) {
      const path = routes[id];
      if (progressByPlayer[i] < path.length && distance(pos, at(path[progressByPlayer[i]])) < 0.48)
        progressByPlayer[i]++;
      if (progressByPlayer[i] < path.length) target = at(path[progressByPlayer[i]]);
    }
    if (number === 2 && id === 'Pick a way through' && risk) target = at('lane');
    if (number === 1 && id === 'Choose a crossing' && risk) target = at('breezeway');
    if (number === 4 && id === 'Light the field' && distance(pos, at('bank')) > 19) target = at('tunnel');
    if (id === 'Light the field' && distance(pos, at('breaker')) < 1.8) target = at('relay');
    if (boat && (id === 'Tie off' || id === 'Make for the bank') && pos[0] < 574 && age % 22 === 0) f.buttons |= B.jump;
    if (number === 5 && boarding && distance(pos, at('boat')) > 29) target = at('passage');
    if (number === 3) {
      if (id === 'Stay for supper') target = at('booth');
      if (id === 'Get on the roof' && pos[1] < at('roof')[1] - 0.25) {
        f.moveY = 1;
        f.yaw = bearing(pos, at('hatch'));
        return f;
      }
      let path = routes[id] ?? [];
      if (id === 'Return to the booth') path = risk ? ['turn', 'throat'] : ['center'];
      if (id === 'Bury him under supplies')
        path =
          s.bossPhase === 'cases'
            ? ['center']
            : winding
              ? ['center', 'center', 'pass', 'prep', 'aisle', 'hinge']
              : ['center', 'center', 'pass', 'prep', 'aisle', 'hinge', 'aisle', 'prep'];
      const k = progressByPlayer[i];
      if (k < path.length && distance(pos, at(path[k])) < 0.36) progressByPlayer[i]++;
      if (progressByPlayer[i] < path.length) target = at(path[progressByPlayer[i]]);
      if (id === 'Drop into the lane' && pos[1] > -30 && age % 23 === 2) f.buttons |= B.jump;
      if (
        ['Walk with the escort', 'Free the cook'].includes(id) &&
        !risk &&
        distance(pos, at(id === 'Free the cook' ? 'ice' : 'cobbler')) < 1.6
      )
        f.buttons |= pulse;
    }
    if (world && navigate.has(id)) {
      let path = paths.get(i);
      if (!path || path.step !== id || s.tick < path.tick || s.tick - path.tick > 90) {
        const grid = route(world, pos, target, 0.6, 16000);
        path = { step: id, points: grid.points, k: 1, tick: s.tick };
        paths.set(i, path);
      }
      while (path.k < path.points.length && distance(pos, path.points[path.k]) < 0.48) path.k++;
      if (path.k < path.points.length) target = path.points[path.k];
      if (
        age > 45 &&
        age % 24 === 4 &&
        distance(pos, target) > 0.34 &&
        Math.hypot(player.velocity[0], player.velocity[2]) < 0.85
      )
        f.buttons |= B.jump;
      if (
        boat &&
        !risk &&
        id !== 'Follow the lamp downstairs' &&
        (id === 'Slip behind the display' || distance(pos, at(obj.area!)) > 10)
      )
        f.buttons |= B.crouch;
    }
    const d = distance(pos, target);
    const truce = [
      'Follow the soup cart',
      'Take the empty tray',
      'Pass it down the line',
      'Save one for the cook',
      'Take the parcel outside',
      'Walk past the spears',
      'Give back his share',
      'Head home',
      'Walk with the escort',
      'Pass under the neon',
      'Walk in',
      'Stay for supper',
    ].includes(id);
    const quiet =
      truce ||
      id === 'Slip through the concourse' ||
      (boat && !risk) ||
      (number === 4 && !risk && ['Restore power', 'Light the field', 'Bring out the truck'].includes(id));
    if (risk && ((id === 'Stay for supper' && age > 180) || id === 'Slip through the concourse'))
      f.buttons = B.aim | (number === 4 ? B.fire : 0);
    const progress =
      d > (number === 1 ? 0.1 : number >= 3 || id === 'Take the stairs' || id === 'Help next door' ? 0.2 : 0.8) ? 1 : 0;
    f.yaw = bearing(pos, target);
    f.moveY = progress;
    if (d < 1.65 && !risk && id === 'Hook the tow line') f.buttons |= pulse;
    if (id === 'Get them across' && d < 2 && s.props?.some((q) => q.id === 'evacuation/carry' && q.active))
      f.buttons |= pulse;
    if (d < 1.65 && !risk && id === 'Silence the car alarm') f.buttons |= pulse;
    if (d < 1.65 && !player.carrying && ['Take the firing box', 'Get him clear', 'Free the axles'].includes(id))
      f.buttons |= pulse;
    if (
      d < 1.65 &&
      (boarding ||
        driving ||
        obj.kind === 'interact' ||
        obj.kind === 'boss' ||
        id === 'Stay for supper' ||
        id === 'Help next door' ||
        id === 'Reach the fireworks')
    )
      f.buttons |= pulse;

    const v = s.soldiers;
    let best = Infinity,
      foe = -1;
    for (let j = 0; j < v.count && !quiet; j++) {
      if (v.pose?.[j] || v.anim[j] === death || UNITS[v.unit[j]] === 'boss') continue;
      const dist = Math.hypot(pos[0] - v.x[j], pos[2] - v.z[j]);
      if ((number === 1 && pos[1] - v.y[j] > 2) || (number === 3 && Math.abs(pos[1] - v.y[j]) > 2)) continue;
      if (number === 4 && Math.abs(pos[1] - v.y[j]) > 6) continue;
      if (
        dist < best &&
        dist < [20, 27, 38][skill] &&
        !world?.covered(
          pos[0],
          pos[1] + 1.42,
          pos[2],
          v.x[j],
          v.y[j] + (UNITS[v.unit[j]] === 'dog' ? 0.47 : 1.12),
          v.z[j],
        )
      ) {
        best = dist;
        foe = j;
      }
    }
    if (
      id === 'Bury him under supplies' &&
      s.bossPhase === 'cases' &&
      age > 65 &&
      distance(pos, at('band')) < 2.55 &&
      i === 0
    ) {
      const strap = at('stack');
      f.yaw = bearing(pos, strap);
      f.pitch = Math.atan2(strap[1] - pos[1] - 1.46, distance(pos, strap));
      f.buttons = B.aim | B.fire | pulse;
      f.moveY = f.moveX = 0;
      return f;
    }
    if (foe >= 0 && !boarding && !(number === 4 && best > 5 && !risk && id === 'Bring out the truck')) {
      const j = foe;
      if (s.tick % delay === 0 || angles[i] === undefined) {
        angles[i] =
          Math.atan2(pos[0] - v.x[j], pos[2] - v.z[j]) +
          Math.sin(seed * 13 + s.tick * 2.4 + i) * [0.032, 0.014, 0.004][skill];
      }
      const heading = f.yaw;
      f.yaw = angles[i];
      f.pitch = Math.atan2(v.y[j] - pos[1] - (UNITS[v.unit[j]] === 'dog' ? 1.08 : 0.35), best);
      const armor = v.shield?.[j] || v.engine?.[j];
      const choices = armor || best > 23 ? [2, 0, 1] : best < 8 ? [1, 0, 2] : [0, 2, 1];
      f.weaponSlot = choices.find((slot) => !dry[i].has(['pistol', 'pumpShotgun', 'huntingRifle'][slot])) ?? 3;
      if (f.weaponSlot !== 3 || best <= 1.85) f.buttons |= B.fire | B.aim;
      const hold = (obj.kind === 'clear' && id !== 'Flank the shields') || (obj.kind === 'defend' && d < 1.7);
      f.moveY = hold ? (best < 4 && d < 9 ? -0.55 : 0) : Math.cos(f.yaw - heading) * progress;
      if (hold && f.weaponSlot === 3 && best > 1.8 && obj.kind === 'clear') f.moveY = 1;
      f.moveX = hold ? 0 : Math.sin(f.yaw - heading) * progress;
    }
    return f;
  };
}
