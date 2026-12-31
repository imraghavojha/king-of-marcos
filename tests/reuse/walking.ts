import { emptyView } from '../../src/client/core/net-playout.ts';
import { trials } from '../../src/physics/trials.ts';
import { Space } from '../../src/physics/space.ts';
import RAPIER from '../../src/physics/rapier.ts';
import { newMotion, stepMovement } from '../../src/shared/movement.ts';
import { Course } from '../../src/shared/course.ts';
import { Button, type PlayerState, type Vec3 } from '../../src/shared/types.ts';
import { World } from '../../src/sim/world.ts';
import { building, wall } from '../sim/arenas.ts';

const person = (id = 0, position: Vec3 = [0, 0, 0]): PlayerState => ({
  id, character: 'raghav', position, velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'pistol', ammo: 15, reserve: 30,
  reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion(),
});
const step = (height: number) => wall([0, height / 2, -6], [4, height / 2, 5], { kind: 'floor' });
const door = (width: number) => [-1, 1].map(sign => wall([sign * (2 + width / 2), 1.5, -1.5], [2, 1.5, 0.12]));
const ramp = (deg: number) => {
  const pitch = deg * Math.PI / 180;
  return wall([0, 5 * Math.sin(pitch) - .1 * Math.cos(pitch), -1 - 5 * Math.cos(pitch) - .1 * Math.sin(pitch)],
    [4, .1, 5], { pitch, kind: 'stair' });
};
const scenes = {
  flat: [], diagonal: [], wall: [wall([0, 1.5, -1.5], [10, 1.5, .05])], corner: [wall([-1, 1.5, -1.5], [3, 1.5, .05])],
  retreat: [wall([0, 1.5, -1.5])], open: door(.85), shut: door(.55), kerb: [step(.15)], limit: [step(.40)], high: [step(.45)],
  stairs: Array.from({ length: 8 }, (_, i) => wall([0, .18 * (i + 1) - .09, -1.2 - i * .4], [3, .09, .2], { kind: 'stair' })),
  gentle: [ramp(20)], steep: [ramp(55)], friend: [], jump: [step(.45)], ride: [], crowd: [],
};
type Scene = keyof typeof scenes;
const keys = (seq: number, s: Scene) => ({
  seq, moveX: ['diagonal', 'wall', 'corner'].includes(s) ? 1 : 0,
  moveY: s === 'ride' || (s === 'flat' && seq > 45) ? 0 : s === 'retreat' && seq > 35 ? -1 : 1,
  yaw: 0, pitch: 0, weaponSlot: 0, buttons: s === 'jump' && seq === 4 ? Button.jump : 0,
});
function town(s: Scene) {
  const w = new World([building(...scenes[s])]);
  if (s === 'friend') { w.steerCrew = true; w.crew = [person(1, [0, 0, -1.6])]; }
  if (s === 'crowd') {
    const b = w.soldiers = emptyView(1500);
    b.count = 1500;
    for (let i = 0; i < b.count; i++) { b.x[i] = (i % 30 - 14.5) * .85; b.z[i] = -1.8 - Math.floor(i / 30) * .95; }
  }
  if (s === 'ride') {
    w.course = new Course({ pieces: [{ id: 'raft', at: [0, 20, 0], blocks: [{ at: [0, -.2, 0], half: [5, .2, 8] }], keys: [{ t: 2, move: [3, 1, 0] }] }] });
    w.course.state.starts[0] = 1;
  }
  return w;
}
function run(s: Scene, state = person(0, [0, s === 'ride' ? 20 : 0, 0]), start = 0) {
  const w = town(s), path = [];
  try {
    for (let t = start + 1; t <= 60; t++) {
      state = stepMovement(state, keys(t, s), w);
      path.push(structuredClone(state));
    }
    return path;
  } finally { w.rest(); }
}
export function walking(mode: string) {
  trials.walker = mode;
  return Object.fromEntries((Object.keys(scenes) as Scene[]).map(s => {
    const path = run(s);
    return [s, { path, repeat: run(s), restored: run(s, structuredClone(path[19]), 20) }];
  }));
}

// Also ask KCC to take the entire step, including Y, on exactly the same panels.
// The usual height map isn't a collider, so test with and without explicit ground.
export function native(s: Scene, floor: boolean, width: number) {
  const space = new Space(new World([building(...scenes[s], ...(floor ? [wall([0, -.1, 0], [12, .1, 12], { kind: 'floor' })] : []))]));
  const { engine } = space;
  space.near(0, 0, 0, 10, 8);
  const c = engine.createCollider(RAPIER.ColliderDesc.capsule(.515, .36).setTranslation(0, .885, 0));
  space.fresh();
  const k = engine.createCharacterController(.01);
  k.enableAutostep(.41, width, false); k.enableSnapToGround(.39);
  k.setMaxSlopeClimbAngle(Math.PI / 4); k.setMinSlopeSlideAngle(Math.PI / 4);
  let y = 0, z = 0, peak = 0;
  for (let i = 0; i < 60; i++) {
    k.computeColliderMovement(c, { x: 0, y: -.011, z: -3.2 / 30 });
    const d = k.computedMovement();
    y = Math.max(0, y + d.y); z += d.z;
    c.setTranslation({ x: 0, y: .885 + y, z });
    peak = Math.max(peak, y);
  }
  space.free();
  return [z, peak];
}

export function walkBatch(mode: string, crowd: boolean) {
  trials.walker = mode;
  const w = town(crowd ? 'crowd' : 'wall'), crew = [-3, -1, 1, 3].map((x, i) => person(i, [x, 0, 0]));
  w.crew = crew; w.steerCrew = true;
  return { states: crew, step(t: number) {
    for (const p of crew) stepMovement(p, { ...keys(t, 'wall'), moveY: t % 60 < 36 ? 1 : -1, moveX: 0 }, w, p);
  }, free: () => w.rest() };
}
