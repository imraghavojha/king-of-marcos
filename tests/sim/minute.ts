// An ordinary one-minute fight. The player uses only input frames and gets
// no health or magazine top-ups. Count transitions, not automatic shots.
import { Game } from '../../src/sim/index.ts';
import { Button as B } from '../../src/shared/types.ts';
import { arena, config } from './arenas.ts';
const g = new Game(config(23), {
  capacity: 96,
  mission: arena({
    weapons: ['carbine', 'pistol', 'knife'],
    director: {
      entries: [
        [-22, 0, 0],
        [0, 0, 22],
        [22, 0, 0],
        [0, 0, -22],
      ],
      quiet: [7, 12],
      initialDelay: 2,
    },
  }),
});
const cues: { x: number; z: number; tick: number }[] = [];
let choices = 0,
  calm = 0,
  dry = 0,
  hits = 0,
  rear = 0,
  blind = 0,
  previous = -1,
  last = -30,
  shots = 0,
  threats = 0;
const encounters = new Set<string>();
const p = g.s.players[0],
  a = g.s.army,
  v = a.view;
let ammo = p.ammo;
for (let t = 0; t < 1800; t++) {
  if (t % 6 === 0) {
    let near = Infinity,
      target = -1;
    for (let i = 0; i < v.count; i++) {
      const d = (v.x[i] - p.position[0]) ** 2 + (v.z[i] - p.position[2]) ** 2;
      if (a.hp[i] && d < near) {
        near = d;
        target = i;
      }
    }
    const f = { seq: t, yaw: p.yaw, pitch: 0, moveX: 0, moveY: 0, buttons: 0, weaponSlot: 0 };
    if (target >= 0) {
      const d = Math.sqrt(near);
      f.yaw = Math.atan2(p.position[0] - v.x[target], p.position[2] - v.z[target]) + 0.015 * Math.sin(t);
      f.pitch = Math.atan2(0.12, d);
      f.buttons = B.aim | B.fire;
      f.moveX = Math.sin(t / 35) * 0.6;
      if (d < 5) f.moveY = -0.7;
      if (
        p.weapon === 'pistol' ||
        (g.s.kit[0].slot !== 0 && !g.s.kit[0].clips[0] && !g.s.kit[0].spare[0]) ||
        (!p.ammo && !p.reserve)
      )
        f.weaponSlot = 1;
      if (p.netTicks) f.weaponSlot = 2;
    } else {
      f.moveY = Math.hypot(p.position[0], p.position[2]) > 3 ? 1 : 0;
      if (f.moveY) f.yaw = Math.atan2(p.position[0], p.position[2]);
      if (p.ammo < 15) f.buttons = B.reload;
    }
    if (!p.health) f.buttons = B.use;
    if ((target !== previous || p.ammo > ammo || f.weaponSlot !== g.s.kit[0].slot) && t - last >= 24) {
      choices++;
      last = t;
    }
    previous = target;
    ammo = p.ammo;
    g.input(0, f);
  }
  const { events } = g.tick();
  if (Math.hypot(...p.velocity) < 0.2) calm++;
  if (!p.ammo && !p.reserve) dry++;
  for (let i = 0; i < v.count; i++)
    if (a.wind[i] && v.phase[i] === 0) {
      threats++;
      if ((v.x[i] - p.position[0]) * Math.sin(p.yaw) + (v.z[i] - p.position[2]) * Math.cos(p.yaw) <= 0)
        cues.push({ x: v.x[i], z: v.z[i], tick: t });
    }
  for (const e of events) {
    if (e.type === 'mission' && e.phase.startsWith('encounter/')) encounters.add(e.phase);
    if (e.type === 'shot') shots++;
    if (e.type === 'rangedWarning') cues.push({ x: e.position[0], z: e.position[2], tick: t });
    if (e.type === 'playerHurt') {
      hits++;
      if ((e.from[0] - p.position[0]) * Math.sin(p.yaw) + (e.from[2] - p.position[2]) * Math.cos(p.yaw) > 0) {
        if (process.argv.includes('trace'))
          console.log(
            'rear',
            t,
            e,
            p.position,
            p.yaw,
            events.map((e) => e.type),
          );
        rear++;
        if (!cues.some((c) => t - c.tick < 90 && (c.x - e.from[0]) ** 2 + (c.z - e.from[2]) ** 2 < 2.25)) blind++;
      }
    }
  }
}
console.log({
  threats,
  choices,
  secondsPerChoice: 60 / choices,
  shots,
  kills: g.s.kills,
  encounters: [...encounters],
  hits,
  rear,
  blind,
  still: calm / 30,
  dry: dry / 30,
  health: p.health,
});
