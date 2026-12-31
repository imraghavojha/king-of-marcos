import { Game } from '../../src/sim/index.ts';
import { arena, building, config, wall } from '../../tests/sim/arenas.ts';
import { polygon } from '../../src/sim/region.ts';
import { experiment, offer, grasp } from '../../src/sim/offers.ts';
import { spawn } from '../../src/sim/army.ts';
import { hull } from '../../src/shared/vehicle.ts';
import { eyeHeight } from '../../src/shared/movement.ts';
import { Button, type Vec3 } from '../../src/shared/types.ts';
import { hands } from './hand.ts';

export function yard() {
  return new Game(config(3, 2), {
    mission: arena({
      areas: { yard: polygon([[-40,-40],[40,-40],[40,40],[-40,40]], 1.5, 3) },
      acts: [{ id: 'yard', region: ['yard'], beacon: null, population: [], quiet: true, done: () => false }],
      weapons: ['pistol'],
      props: [
        { id: 'door', via: 'use', says: 'Open door', at: [-1,1,-1.4], radius: 2.4, actions: [] },
        { id: 'crate', via: 'use', says: 'Push crate', at: [0.65,0.55,-1.35], work: 1, actions: [] },
      ],
      setup: [{ reward: 'carbine', at: [-0.15,0,-1.25] }, { vehicle: 'sedan', at: [2.55,0,0] }],
    }),
    buildings: [building(wall([38,1.5,0]))],
  });
}

export function tick(g: Game, at: Vec3, down = false, both = false) {
  for (const p of g.s.players.slice(0,both ? 2 : 1)) {
    const x = p.position[0] - at[0], z = p.position[2] - at[2];
    g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: Math.atan2(x,z),
      pitch: Math.atan2(at[1] - p.position[1] - eyeHeight(p) + 0.09, Math.hypot(x,z)),
      buttons: down ? Button.use : 0, weaponSlot: 0 });
  }
  g.tick();
}
function us(run: () => void) {
  const samples = [];
  for (let b = 0; b < 25; b++) {
    const start = performance.now();
    for (let i = 0; i < 100; i++) run();
    if (b >= 4) samples.push((performance.now() - start) * 10);
  }
  return +samples.sort((a,b) => a-b)[10].toFixed(2);
}
export function course(bench = false) {
  const prior = { ...experiment };
  const g = yard(), base = g.save(), out = [];
  const crate: Vec3 = [0.65,0.55,-1.35], door: Vec3 = [-1,1,-1.4];
  for (const mode of ['ours','area','ray','state','tree','ray-state']) {
    Object.assign(experiment, hands(mode));
    const looks = [];
    for (const rescue of [true,false]) for (const name of ['door','gun','friend','car','crate']) {
      if (!rescue && name === 'friend') continue;
      g.restore(base);
      const [p,q] = g.s.players;
      q.position = rescue ? [-1.15,0,-0.28] : [-7,0,0];
      if (rescue) { q.health = 0; q.stance = 'downed'; g.s.kit[1].bleed = 600; }
      const at = ({ door, crate, gun: g.s.pickups[0].position, friend: q.position, car: hull(g.s.vehicles[0], p.position) })[name]!;
      tick(g, at);
      const on = p.on?.join('/');
      tick(g, at, true);
      looks.push([name,on, g.s.used[0] ?? (p.boards || p.vehicle !== null ? 'car' : !g.s.pickups.length ? 'gun' : g.s.kit[0].grip)]);
    }
    g.restore(base);
    g.s.players[1].position = [1.05,0,-0.2];
    const run = (count: number) => Array.from({ length: count }, () => {
      tick(g, crate, true, true);
      return g.s.players.map(p => [p.done,p.on,p.use]);
    });
    const progress = run(6), mid = g.save(), first = run(6);
    g.restore(mid);
    const replay = JSON.stringify(first) === JSON.stringify(run(6));
    tick(g,crate,false,true);
    const release = g.s.players.map(p => p.done ?? 0);
    g.restore(base);
    g.s.players[1].position = [-7,0,0];
    tick(g,crate,true);
    const before = g.s.kit[0].grip;
    g.s.props[1].active = false;
    g.s.pickups.length = 0;
    g.s.props[0].position = [0.3,0.4,-1.2];
    // A second hold target comes into reach while the first is gone.
    g.mission.props![0].work = 1; g.s.props[0].active = true;
    tick(g,g.s.props[0].position,true);
    const after = g.s.kit[0].grip;
    delete g.mission.props![0].work;
    const times = [];
    if (bench) {
      g.restore(base);
      const p = g.s.players[0], k = g.s.kit[0];
      k.frame.buttons = Button.use;
      for (const count of [0,1500]) {
        if (count) spawn(g,{unit:'levy',count,fixed:true,at:[22,0,22]});
        times.push([g.s.army.view.count, us(() => offer(g,p,k)), us(() => { delete k.grip; grasp(g,p,k,true); })]);
      }
    }
    out.push({ mode, looks, progress, replay, release, before, after, times });
  }
  g.world.rest();
  Object.assign(experiment, { pointer: prior.pointer, advance: prior.advance });
  return out;
}
