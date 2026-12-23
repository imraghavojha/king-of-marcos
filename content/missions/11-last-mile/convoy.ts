import { spurs } from './places.ts';
import { anim } from '../../../src/sim/state.ts';
import { Button } from '../../../src/shared/types.ts';
import { launch } from '../../../src/sim/combat.ts';
import { pose } from '../../../src/sim/roles.ts';
import type { MissionContext, Objective } from '../../../src/sim/mission.ts';
import { host, mark } from '../06-home-court/host.ts';
import { lines } from './lines.ts';

// Passengers can jump out and do the work while the driver stays with
// the load. The bare frame never restores the lost car or its rewards.
export function convoy(o: Objective): Objective {
  return {
    ...o,
    update(c: MissionContext) {
      const g = host(c),
        sedan = g.s.vehicles[0];
      // The courthouse trial is over. Its bolted traffic barrier is still
      // in the shared tile. Clear only the wooden panels over the east lane,
      // before the convoy arrives. Use geometry, never unstable tile ids.
      if (c.tick === 1) {
        const gaps = new Map<number, number[]>();
        for (const j of g.world.around(-133, 678, 13)) {
          const { b, id, panel } = g.world.boxes[j];
          const [x, y, z] = panel.center;
          if (
            panel.kind !== 'partition' ||
            panel.surface !== 'wood' ||
            x < -137 ||
            x > -129 ||
            y < -28 ||
            y > -24 ||
            z < 669 ||
            z > 689
          )
            continue;
          if (!gaps.has(b)) gaps.set(b, []);
          gaps.get(b)!.push(id);
        }
        for (const [collapse, panels] of gaps) c.act({ collapse, panels });
      }
      const car = g.s.vehicles.find((v) => v.occupants.length && v.health);
      if (car && c.id === 'Cross Hopkins under fire') {
        if (c.inside('springboard') && car.speed > 10 && mark(c, 'road/jump')) {
          car.velocity[1] = 6.4;
          car.health = Math.max(1, car.health - 46);
          c.act({ signal: 'road/jump' });
          c.act({ signal: 'car/bumper' });
        }
        const [x, y, z] = car.position;
        if (
          x > 110 &&
          x < 520 &&
          c.tick % 120 === 0 &&
          g.s.army.hp[g.s.army.group.indexOf(g.s.army.groups.indexOf('battery'))] > 0
        ) {
          const [u, h, v] = g.point('engine');
          const t = 3.7;
          const from: [number, number, number] = [u, h + 4, v];
          launch(
            g,
            'boulder',
            from,
            [(x - u) / t + car.velocity[0] * 0.78, (y - h - 4) / t + 4.905 * t, (z - v) / t + car.velocity[2] * 0.78],
            true,
            (108 * 2) / (1 + car.occupants.length),
            9.81,
            'boulder',
            6,
          );
          c.act({ signal: 'road/stone' });
        }
      }
      if (car && (c.id === 'Run for the bus loop' || c.id === 'Carry the cold box')) {
        const medic = c.person('medic');
        if (medic) {
          // The seated passenger is drawn by the vehicle stage. Leaving a
          // following person here made him run on top of the moving car.
          if (medic.mode === 'carry') c.act({ person: 'medic', mode: 'drop' });
          g.s.people.splice(g.s.people.indexOf(medic), 1);
        }
        // One passenger can tend the hose (reload) while another shoots.
        // Solo drivers can feather the throttle to keep the steam down.
        const cooling = c.players.some(
          (p) => p.vehicle === car.id && p.id !== car.occupants[0] && (p.motion?.buttons ?? 0) & Button.reload,
        );
        const mem = g.s.counters;
        mem.heat = Math.max(0, Math.min(600, (mem.heat ?? 0) + (cooling ? -6 : car.speed > 14 ? 1 : -1)));
        if (mem.heat > 450) car.speed = Math.min(car.speed, 12);
        if (cooling && mark(c, 'car/pump')) c.act({ signal: 'car/pump' });
      }
      if (c.id === 'Open the trunk') {
        const latch = g.s.props.find((p) => p.id === 'latch')!,
          [u, , v] = g.point('handoff');
        const delivery = g.s.vehicles.find((p) => p.health && Math.hypot(p.position[0] - u, p.position[2] - v) < 30);
        if (delivery) {
          const [x, y, z] = delivery.position,
            [, q, , w] = delivery.rotation;
          const yaw = 2 * Math.atan2(q, w);
          latch.position = [x + 2.55 * Math.sin(yaw), y + 0.8, z + 2.55 * Math.cos(yaw)];
        } else latch.position = g.point('latch');
        if (g.s.objective) g.s.objective.target = latch.position;
      }
      cutAhead(c);
      // Each relay hunts only its stretch. Once the last car is well
      // clear, riders regroup instead of trying to cross town through walls.
      if (c.tick % 15 === 0) {
        const a = g.s.army,
          v = a.view;
        for (let i = 0; i < v.count; i++) {
          if (!a.hp[i] || v.engine[i] || a.wind[i]) continue;
          const group = a.groups[a.group[i]];
          if (spurs[group] && !c.counters['joined/' + group]) continue;
          // A blocked scout holds his corner once the car is a block
          // away. He can still rejoin if anyone doubles back past it.
          const reach = a.jam[i] > 80 ? 34 : 135;
          const near = c.players.some(
            (p) => p.health && (p.position[0] - v.x[i]) ** 2 + (p.position[2] - v.z[i]) ** 2 < reach ** 2,
          );
          // A bad angle into a wall should make the pack wheel around.
          if (a.jam[i] > 45 && !a.panic[i]) a.panic[i] = 42;
          if (!near && !v.pose[i]) pose(g, i, 'guard');
          else if (near && v.pose[i]) pose(g, i, 'join');
        }
      }
      if (sedan.health < 230 && mark(c, 'glass')) c.act({ signal: 'car/cracked-glass' });
      if (sedan.health < 90 && mark(c, 'door')) c.act({ signal: 'car/door-hanging' });
      if (!sedan.health && mark(c, 'wreck')) {
        c.act(lines.wreck);
        c.act({ signal: 'car/lost' });
      }
      // Orsola's relay only gets the road ahead if a bird actually finds
      // somebody. Shooting the lure or remounting a little later can prevent it.
      if (c.players.some((p) => p.health && p.markedTicks)) {
        if (c.id === 'Reach the Square' && mark(c, 'relay/square')) {
          c.act({ signal: 'hunt/whistle' });
          c.act({ spawn: { at: 'relay', unit: 'cavalry', count: c.players.length > 1 ? 2 : 1, fixed: true } });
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
        const substitute = c.players.some(
          (p) =>
            p.health &&
            p.vehicle !== null &&
            p.vehicle !== sedan.id &&
            Math.hypot(p.position[0] - goal.center[0], p.position[2] - goal.center[2]) < goal.radius,
        );
        if (substitute && !sedan.occupants.length) {
          if (mark(c, 'wreck')) c.act({ signal: 'car/lost' });
          c.act({ goto: o.next });
          return;
        }
      }
      o.update?.(c);
    },
  };
}

// Run the interception on the actual soldier, not a second visual horse.
// The route is finite. Contact, injury, an obstruction or a dismount
// immediately hands the rider back to normal combat and collision.
function cutAhead(c: MissionContext) {
  const g = host(c),
    a = g.s.army,
    v = a.view;
  for (let i = 0; i < v.count; i++) {
    const group = a.groups[a.group[i]];
    const route = spurs[group];
    if (!route || !a.hp[i] || c.counters['joined/' + group]) continue;
    const key = 'spur/' + group;
    const leg = c.counters[key] ?? 1;
    const target = route[leg];
    const x = v.x[i],
      z = v.z[i],
      y = v.y[i];
    const gap = Math.min(
      ...c.players.filter((p) => p.health).map((p) => Math.hypot(x - p.position[0], z - p.position[2])),
    );
    if (!c.counters[key] && gap > 93 && a.hp[i] === a.max[i]) continue;
    c.counters[key] = leg;
    if (target && gap > 16 && a.hp[i] === a.max[i] && v.flags[i] & 8) {
      const dx = target[0] - x,
        dz = target[2] - z,
        d = Math.hypot(dx, dz);
      if (d < 0.6) {
        c.counters[key] = leg + 1;
        continue;
      }
      const u = x + (dx * 0.39) / d,
        w = z + (dz * 0.39) / d,
        h = g.world.groundHeight(u, w, y + 0.42);
      if (Math.abs(h - y) < 0.55 && !g.world.blocked(u, h, w, 0.42, 2.15)) {
        v.x[i] = u;
        v.z[i] = w;
        v.y[i] = h;
        v.yaw[i] = Math.atan2(-dx, -dz);
        v.anim[i] = anim.mountedCharge;
        v.phase[i] = (c.tick % 19) / 19;
        continue;
      }
    }
    c.counters['joined/' + group] = 1;
    pose(g, i, 'join');
  }
}
