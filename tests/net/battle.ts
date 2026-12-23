import { ANIMS, TICK_DT, UNITS } from '../../src/shared/constants.ts';
import { Button, type InputFrame, type PlayerState, type SessionConfig, type SimEvent, type Snapshot, type SoldierView, type Vec3 } from '../../src/shared/types.ts';
import type { HostedSim, SessionPlayer } from '../../server/sim-contract.ts';

/**
 * A synthetic battle for network tests: columns, a shield wall, a mob, archers and cavalry, about as busy as the real game
 * should ever get. The mission name sets the size: "battle-1500". Add "-nolag" to ignore rewinding, "-cross" to have everyone
 * run sideways across the players' view.
 */
const A = Object.fromEntries(ANIMS.map((a, i) => [a, i])) as Record<(typeof ANIMS)[number], number>;
const CYCLE: Record<number, number> = { [A.walk]: 1.1, [A.run]: 0.7, [A.shieldWall]: 3, [A.attackHigh]: 0.9, [A.shoot]: 1.4, [A.reload]: 3, [A.mountedCharge]: 0.5, [A.brace]: 2.5 };
type Role = 'column' | 'wall' | 'mob' | 'archer' | 'cavalry';
interface Soldier { role: Role; heading: number; speed: number; timer: number; hp: number }

export interface BattleSim extends HostedSim { shots: number; hits: number; soldiers: SoldierView }

export async function createHostedSim(config: SessionConfig): Promise<BattleSim> {
  const size = Number(/battle-(\d+)/.exec(config.mission)?.[1] ?? 1500), useLag = !config.mission.includes('nolag');
  let state = config.seed || 1, tick = 0, shotId = 0;
  const random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 2 ** 32; };
  const view: SoldierView = {
    count: size, id: new Uint16Array(size), unit: new Uint8Array(size), anim: new Uint8Array(size), phase: new Float32Array(size), x: new Float32Array(size),
    y: new Float32Array(size), z: new Float32Array(size), yaw: new Float32Array(size), look: new Uint16Array(size), flags: new Uint8Array(size), shield: new Uint8Array(size),
  };
  const info: Soldier[] = [];
  const players: PlayerState[] = [], inputs = new Map<number, InputFrame>(), wait = new Map<number, number>();
  const ground = (x: number, z: number) => 2 * Math.sin(x / 40) + 1.5 * Math.cos(z / 55);

  const crossing = config.mission.includes('cross');
  const place = (i: number) => {
    if (crossing) {
      const angle = random() * Math.PI * 2, far = 25 + random() * 30;
      view.id[i] = i; view.x[i] = Math.cos(angle) * far; view.z[i] = Math.sin(angle) * far; view.anim[i] = A.run; view.look[i] = random() * 65535;
      info[i] = { role: 'column', heading: angle + Math.PI / 2, speed: 4, timer: 1e9, hp: 2 };
      return;
    }
    const roll = (i * 0.6180339) % 1;
    const role: Role = roll < 0.4 ? 'column' : roll < 0.58 ? 'wall' : roll < 0.8 ? 'mob' : roll < 0.95 ? 'archer' : 'cavalry';
    const far = role === 'mob' ? 8 + random() * 50 : role === 'wall' ? 45 + random() * 6 : role === 'archer' ? 110 + random() * 40 : 60 + random() * 260;
    const angle = random() * Math.PI * 2;
    view.id[i] = i; view.unit[i] = role === 'cavalry' ? UNITS.indexOf('cavalry') : i % 6; view.look[i] = random() * 65535; view.flags[i] = i % 3; view.shield![i] = 15;
    view.x[i] = Math.cos(angle) * far; view.z[i] = Math.sin(angle) * far; view.phase[i] = random();
    view.anim[i] = { column: A.walk, wall: A.shieldWall, mob: A.run, archer: A.shoot, cavalry: A.mountedCharge }[role];
    info[i] = { role, heading: angle + Math.PI, speed: { column: 1.4, wall: 0, mob: 3, archer: 0, cavalry: 9 }[role], timer: random() * 60, hp: 2 };
    if (role === 'column') info[i].heading = Math.floor(i / 60) * 1.3;
  };
  for (let i = 0; i < size; i++) place(i);
  for (const p of config.players) add(p);

  function add(p: SessionPlayer) {
    players.push({
      id: p.id, character: p.character, position: [p.id * 2, ground(p.id * 2, 0), 0], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine',
      ammo: 30, reserve: 90, reloading: false, aiming: false, vehicle: null, ackSeq: 0,
    });
  }

  const seen = new Float32Array(4);
  const sim: BattleSim = {
    shots: 0, hits: 0, lag: null, soldiers: view,
    join(p) { add(p); return true; },
    leave(id) { const i = players.findIndex((p) => p.id === id); if (i >= 0) players.splice(i, 1); inputs.delete(id); },
    input(id, frame) { inputs.set(id, frame); },
    tick() {
      tick++;
      const events: SimEvent[] = [];
      for (const p of players) {
        const f = inputs.get(p.id);
        if (!f) continue;
        const sin = Math.sin(f.yaw), cos = Math.cos(f.yaw);
        p.velocity = [(f.moveX * cos - f.moveY * sin) * 4.5, 0, (-f.moveX * sin - f.moveY * cos) * 4.5];
        const x = p.position[0] + p.velocity[0] * TICK_DT, z = p.position[2] + p.velocity[2] * TICK_DT;
        p.position = [x, ground(x, z), z];
        p.yaw = f.yaw; p.pitch = f.pitch; p.ackSeq = f.seq; p.aiming = (f.buttons & Button.aim) !== 0;
        const cooldown = (wait.get(p.id) ?? 0) - 1;
        wait.set(p.id, cooldown);
        if (f.buttons & Button.fire && cooldown <= 0) { wait.set(p.id, 4); fire(p, events); }
      }
      for (let i = 0; i < size; i++) move(i, events);
      const snapshot: Snapshot = {
        tick, players: structuredClone(players), soldiers: view, objective: { id: 'hold', target: [0, 0, -40], progress: (tick % 3000) / 3000 },
        vehicles: [0, 1, 2].map((id) => ({
          id: 5000 + id, kind: 'pickup', position: [Math.cos(tick / 90 + id) * 40, 0, Math.sin(tick / 90 + id) * 40], rotation: [0, Math.sin(tick / 180), 0, Math.cos(tick / 180)],
          velocity: [-Math.sin(tick / 90 + id) * 13.3, 0, Math.cos(tick / 90 + id) * 13.3], steer: 0.2, wheelSpin: tick, health: 400, occupants: [],
        })),
      };
      return { snapshot, events };
    },
  };

  function fire(p: PlayerState, events: SimEvent[]) {
    const c = Math.cos(p.pitch), d: Vec3 = [-Math.sin(p.yaw) * c, Math.sin(p.pitch), -Math.cos(p.yaw) * c], o: Vec3 = [p.position[0], p.position[1] + 1.6, p.position[2]];
    sim.shots++;
    events.push({ type: 'shot', shooter: p.id, weapon: 'carbine', origin: o, direction: d, seed: ++shotId });
    let best = -1, near = 200;
    for (let i = 0; i < size; i++) {
      if (!useLag || !sim.lag?.rewind(p.id, view.id[i], seen)) { seen[0] = view.x[i]; seen[1] = view.y[i]; seen[2] = view.z[i]; }
      const x = seen[0] - o[0], y = seen[1] + 1.2 - o[1], z = seen[2] - o[2], t = x * d[0] + y * d[1] + z * d[2];
      if (t > 0 && t < near && Math.hypot(x - d[0] * t, z - d[2] * t) < 0.3 && Math.abs(y - d[1] * t) < 0.7) { near = t; best = i; }
    }
    const at: Vec3 = [o[0] + d[0] * near, o[1] + d[1] * near, o[2] + d[2] * near];
    if (best < 0) { events.push({ type: 'impact', position: at, normal: [0, 1, 0], surface: 'dirt', energy: 1500, seed: shotId }); return; }
    sim.hits++;
    const impulse: Vec3 = [d[0] * 8, 0, d[2] * 8];
    events.push({ type: 'soldierHit', soldier: best, position: at, impulse, part: 'torso', armor: 'pierce' });
    if (--info[best].hp <= 0) { events.push({ type: 'soldierDeath', soldier: best, unit: 'levy', look: view.look[best], position: at, yaw: view.yaw[best], impulse, cause: 'bullet' }); place(best); }
  }

  function move(i: number, events: SimEvent[]) {
    const s = info[i];
    if (--s.timer <= 0) {
      if (s.role === 'mob') {
        const target = players[i % Math.max(1, players.length)], tx = (target?.position[0] ?? 0) - view.x[i], tz = (target?.position[2] ?? 0) - view.z[i], close = Math.hypot(tx, tz) < 3;
        s.heading = Math.atan2(tz, tx) + (random() - 0.5) * 1.6; s.speed = close ? 0.2 : 2 + random() * 2; s.timer = 10 + random() * 25;
        view.anim[i] = close ? A.attackHigh : A.run; view.phase[i] = 0;
      } else if (s.role === 'column') { s.heading += (random() - 0.5) * 0.3; s.timer = 60 + random() * 90; }
      else if (s.role === 'archer') {
        const shooting = view.anim[i] === A.reload;
        view.anim[i] = shooting ? A.shoot : A.reload; view.phase[i] = 0; s.timer = (shooting ? 1.4 : 3) * 30;
        if (!shooting && random() < 0.5) events.push({ type: 'projectile', kind: 'arrow', id: ++shotId, origin: [view.x[i], view.y[i] + 1.6, view.z[i]], velocity: [-view.x[i] / 3, 14, -view.z[i] / 3] });
      } else if (s.role === 'cavalry') { s.heading = Math.atan2(-view.z[i], -view.x[i]) + (random() - 0.5); s.timer = 90 + random() * 90; }
      else s.timer = 100;
      if (s.role === 'wall' && random() < 0.1) view.shield![i] &= ~(1 << (i & 3));
    }
    if (crossing) s.heading = Math.atan2(view.z[i], view.x[i]) + Math.PI / 2;
    const wobble = s.speed ? Math.sin(tick / 5 + i) * 0.15 : 0;
    view.x[i] += Math.cos(s.heading) * (s.speed + wobble) * TICK_DT; view.z[i] += Math.sin(s.heading) * (s.speed + wobble) * TICK_DT;
    view.y[i] = ground(view.x[i], view.z[i]);
    view.yaw[i] = s.speed ? Math.atan2(-Math.cos(s.heading), -Math.sin(s.heading)) : Math.atan2(view.x[i], view.z[i]);
    const next = view.phase[i] + TICK_DT / (CYCLE[view.anim[i]] ?? 2);
    view.phase[i] = view.anim[i] === A.attackHigh || view.anim[i] === A.shoot || view.anim[i] === A.reload ? Math.min(1, next) : next % 1;
  }
  return sim;
}
