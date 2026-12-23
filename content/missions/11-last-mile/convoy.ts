import type { MissionContext, Objective } from '../../../src/sim/mission.ts';
import { host, mark } from '../06-home-court/host.ts';
import { lines } from './lines.ts';

// Passengers can jump out and do the work while the driver stays with
// the load. The bare frame never restores the lost car or its rewards.
export function convoy(o: Objective): Objective {
  return { ...o, update(c: MissionContext) {
    const g = host(c), sedan = g.s.vehicles[0];
    if (sedan.health < 230 && mark(c, 'glass')) c.act({ signal: 'car/cracked-glass' });
    if (sedan.health < 90 && mark(c, 'door')) c.act({ signal: 'car/door-hanging' });
    if (!sedan.health && mark(c, 'wreck')) {
      c.act(lines.wreck);
      c.act({ signal: 'car/lost' });
    }
    // Orsola's relay only gets the road ahead if a bird actually finds
    // somebody. Shooting the lure or remounting a little later can prevent it.
    if (c.players.some(p => p.health && p.markedTicks)) {
      if (c.id === 'Reach the Square' && mark(c, 'relay/square')) {
        c.act({ signal: 'hunt/whistle' });
        c.act({ spawn: { at: 'eastGate', unit: 'cavalry', count: 2 } });
      }
      if (c.id === 'Run for the bus loop' && mark(c, 'relay/loop')) {
        c.act({ signal: 'hunt/whistle' });
        c.act({ spawn: { at: 'loop', unit: 'hookman', contingent: 'redBoar', fixed: true } });
      }
    }
    // A live but stranded blue car should not oblige the party to go back
    // across the map. Arriving with the backup counts as a transfer.
    if (o.kind === 'chase' && o.area && o.next) {
      const goal = g.mission.areas[o.area];
      const substitute = c.players.some(p => p.health && p.vehicle !== null && p.vehicle !== sedan.id &&
        Math.hypot(p.position[0] - goal.center[0], p.position[2] - goal.center[2]) < goal.radius);
      if (substitute && !sedan.occupants.length) {
        if (mark(c, 'wreck')) c.act({ signal: 'car/lost' });
        c.act({ goto: o.next });
        return;
      }
    }
    o.update?.(c);
  } };
}
