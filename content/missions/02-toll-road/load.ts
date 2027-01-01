import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { laden } from '../../../src/sim/truck.ts';
import { handling } from '../../../src/shared/vehicle.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { lines } from './lines.ts';

// What a truck can carry. Beside the scale lies what the toll has taken from everybody else, sorted. There is room for one of three:
//   doors    steel doors in front of the grille. A third of the damage, all the way to the end.
//   chest    everybody's medicine and ammunition. Opens by itself for whoever needs it, wherever the truck stands.
//   gas      two bottles in the bed. A gate, a wall or a ramp full of men, once, and the truck with it.
// And a truck that has been through a wall boils when it is asked to pull. Somebody has to get out and see to it.
type C = MissionContext;
export const LOADS = ['doors', 'chest', 'gas'] as const;
export type Load = (typeof LOADS)[number];
export const stacks: Record<Load, Vec3> = { doors: [2397.95, -28.6, -380.4], chest: [2403.2, -28.75, -377.2], gas: [2404.8, -28.8, -378] };
const LOT = stacks.chest;
export const props = [
  ...LOADS.map((id) => ({ id: 'load/' + id, at: stacks[id], via: 'use' as const, radius: 2, says: { doors: 'Armour the car', chest: 'Load the medicine', gas: 'Load the propane' }[id], work: 0.8, actions: [] as Action[] })),
  { id: 'hood', at: LOT, via: 'use' as const, radius: 2.6, says: 'Hold: cool the engine', work: 2.5, repeat: true, actions: [] as Action[] },
];
export const closed: Action[] = props.map(({ id }) => ({ setProp: id, active: false }));
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** What it carries, and which. */
export const loadOf = (c: C): { load: Load; car: number } | null => (c.counters.load === undefined ? null : { load: LOADS[c.counters.load], car: c.counters['load/car'] });

const CHEST = 5;
export function load(c: C) {
  const g = host(c), { counters } = c, has = loadOf(c);
  if (!has) {
    // Nobody loads a truck in front of a man who counts.
    if (c.id === 'fare' && counters['fare/come'] !== undefined) { for (const id of LOADS) if (c.prop('load/' + id)?.active) c.act({ setProp: 'load/' + id, active: false }); return; }
    // Offered as soon as something with a bed stands beside it, until they are through the gate.
    const car = ['strip', 'ines', 'batteries', 'fare', 'gate'].includes(c.id) ? g.s.vehicles.find((v) => v.health > 0 && (v.kind === 'pickup' || v.kind === 'suburban') && flat(v.position, LOT) < 15 && Math.abs(v.speed) < 3) : undefined;
    const taken = LOADS.findIndex((id) => c.used('load/' + id));
    if (taken >= 0 && car) {
      counters.load = taken;
      counters['load/car'] = car.id;
      for (const id of LOADS) c.act({ setProp: 'load/' + id, active: false });
      if (LOADS[taken] === 'gas') {
        for (let i = 0; i < 2; i++) g.s.tanks.push({ position: [...car.position], velocity: [0, 0, 0], on: car.id });
        laden(g);
      }
      if (LOADS[taken] === 'doors') { car.health = Math.max(car.health, handling[car.kind].hp * 0.8); counters['load/health'] = car.health; }
      c.act(lines[LOADS[taken]]);
      return;
    }
    for (const id of LOADS) if (c.prop('load/' + id) && c.prop('load/' + id)!.active !== !!car) c.act({ setProp: 'load/' + id, active: !!car });
    if (car && c.id !== 'gate' && c.near(LOT, 9) && mark(c, 'said/load')) c.act(lines.load);
    return;
  }
  const v = g.s.vehicles[has.car], lies = c.prop('load/' + has.load);
  // Where it is, for everybody's picture, also for somebody who joins later.
  if (lies) lies.position = [...v.position];
  if (has.load === 'doors' && v.held === undefined) {
    const was = counters['load/health'];
    if (v.health > 0 && v.health < was) v.health = was - (was - v.health) / 3;
    counters['load/health'] = v.health;
  }
  if (has.load !== 'chest' || (counters['load/given'] ?? 0) >= CHEST || c.big) return;
  // On the tailgate, for whoever stands there and is short of something.
  const spill = !v.health;
  if (!spill && (Math.abs(v.speed) > 1 || (since(c, 'load/open') >= 0 && since(c, 'load/open') < 16))) return;
  const who = c.players.find((p) => p.health > 0 && p.vehicle === null && flat(p.position, v.position) < 7 && Math.abs(p.position[1] - v.position[1]) < 2.5 && (p.health < 55 || p.reserve < 20));
  if (!who) return;
  counters['load/open'] = c.tick;
  counters['load/given'] = (counters['load/given'] ?? 0) + 1;
  const at: Vec3 = [v.position[0] + Math.sin(v.yaw) * 3.1, v.position[1] + 0.1, v.position[2] + Math.cos(v.yaw) * 3.1];
  c.act({ reward: who.health < 55 ? 'heal' : 'ammo', at });
  c.act({ signal: 'load/opened' });
}

/** Below this it boils when it pulls. */
export const BOILS = 330;
/** True while it boils and cannot pull. */
export function boils(c: C, car: number) {
  const { counters } = c, v = host(c).s.vehicles[car], hood = c.prop('hood');
  if (!hood || counters.cooled !== undefined) return false;
  if (counters.steam === undefined) {
    // A grille that has been through a wall of shields has holes in it, however well the rest of the truck has got away.
    if (v.health >= BOILS && !(counters['truck/holed'] !== undefined && v.tag === 'truck')) return false;
    counters.steam = c.tick;
    c.act({ signal: 'truck/steam' });
    c.act(lines.steam);
  }
  const front: Vec3 = [v.position[0] - Math.sin(v.yaw) * 2.7, v.position[1] + 0.8, v.position[2] - Math.cos(v.yaw) * 2.7];
  hood.position = front;
  if (!hood.active && !c.used('hood')) c.act({ setProp: 'hood', active: true });
  // Nobody has to. After a while the man who has waited two days for this does it himself.
  const alone = since(c, 'steam') > (c.work('hood') === 0 ? 9 : 30);
  if (!c.used('hood') && !alone) return true;
  counters.cooled = c.tick;
  v.health = Math.min(handling[v.kind].hp, v.health + (alone ? 60 : 200));
  c.act({ setProp: 'hood', active: false });
  c.act({ signal: 'truck/cool' });
  if (alone) c.act(lines.waltFixes);
  return false;
}
/** The gate is down, or the truck is gone: nobody needs to look under it any more. */
export function dropHood(c: C) {
  if (c.prop('hood')?.active) c.act({ setProp: 'hood', active: false });
}
