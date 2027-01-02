import { guardPost } from '../../../../content/missions/04-new-year/gear.ts';
import * as T from 'three/webgpu';
import type { ClientContext } from '../../core/context.ts';
import { render, surfaceNoise, type LocalLight } from '../../render/api.ts';
import { tsl, type Node } from '../../render/tsl.ts';
import { frame } from '../../render/uniforms.ts';
import { bowl, east, local, west, yaw } from '../../../../content/missions/04-new-year/places.ts';
import { RISE } from '../../../../content/missions/04-new-year/camp.ts';
import type { Frame } from '../score.ts';
import { Beam } from './air.ts';

const { uv, vec2, vec3, float, smoothstep, attribute, positionWorld, cameraViewMatrix } = tsl;
/** Prisoners and soldiers run through here after midnight. Everything below is for the eye only, and the lane from x 56.5 to 58.6 stays empty. */
const LAMP = [54.7, 43.2, 3.7] as const, AIM = [59.6, 22, 0.2] as const, TORCH = [55.75, 21.2] as const;
/** Water that has come down through the stand. It lies where the light can find it. */
const WET: [x: number, z: number, long: number, wide: number, turn: number][] = [[58.6, 38.6, 3.6, 1.5, 0.3], [57.4, 34.2, 2.6, 1.7, 1.1], [59.3, 30.6, 3.2, 1.2, -0.2], [57.2, 27.4, 2.2, 1.4, 0.7], [58.9, 23.6, 3, 1.5, 0.1], [57.6, 19.6, 2.4, 1.3, -0.6], [56.1, 41.2, 2.2, 1.6, 0.4], [58.4, 43.6, 2.6, 1.6, 0.9]];

/** From the turn round the end of the tunnel's wall (x 58) to the boards, on the south side of its free middle, at a walk. Position, heading and how far he has come.
 * It begins 40 cm east of where it did: seen from the escort's post he stood behind the steel plate at the end of the counter. */
const LEAD: [x: number, z: number][] = [[59.9, 43.2], [59, 44.6], [57.4, 45.6], [44, 45.6], [43.6, 45.9]];
/** The floor of the tunnel climbs towards its inner end. */
function rises(x: number): number {
  const i = RISE.findIndex(([at]) => at >= x);
  if (i < 0) return RISE.at(-1)![1] / 100;
  if (i === 0) return RISE[0][1] / 100;
  const [a, b] = [RISE[i - 1], RISE[i]];
  return (a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])) / 100;
}
function ahead(age: number): [at: [number, number], heading: number, gone: number] {
  const legs = LEAD.slice(1).map((b, i) => Math.hypot(b[0] - LEAD[i][0], b[1] - LEAD[i][1])), all = legs.reduce((a, b) => a + b);
  if (!(age > 0) || age === Infinity) return [LEAD[0], west + 0.15, 0];
  let left = Math.min(all, Math.max(0, age - 0.8) * 1.6);
  const gone = left / all;
  for (let i = 0; i < legs.length; i++) {
    const [a, b] = [LEAD[i], LEAD[i + 1]];
    if (left <= legs[i] || i === legs.length - 1) {
      const u = left / legs[i], p = bowl(a[0], a[1]), q = bowl(b[0], b[1]);
      return [[a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], gone >= 1 ? west : Math.atan2(p[0] - q[0], p[2] - q[2]), gone];
    }
    left -= legs[i];
  }
  return [LEAD[0], west, 0];
}

/** Where he stands in the way by the boards, the place at the wall that he steps back to, and how near somebody has to come for a look and for that step, in metres. */
const POST = LEAD[LEAD.length - 1], NICHE: [x: number, z: number] = [43.3, 44.92], LOOKS = 4.5, ROOM = 2.1, STEP = 1.1;
/** The inside of the tunnel's south wall. */
const HUNG = 44.68;
/** How far he has stepped back, and which way he faces. A run that begins again has new cues and forgets it. */
const posts = new WeakMap<object, { tick: number; aside: number; to: number; yaw: number }>();
/** By the boards he is a man with somebody beside him: he turns to whoever comes near, speaks to them, makes room, and goes back when they have gone. */
function post(f: Frame, rest: number) {
  const tick = f.s.tick, old = posts.get(f.cues), dt = old && tick >= old.tick ? Math.min(0.2, (tick - old.tick) / 30) : 0;
  const is = old && tick >= old.tick ? old : { tick, aside: 0, to: 0, yaw: rest }, wide = Math.hypot(NICHE[0] - POST[0], NICHE[1] - POST[1]);
  const x = POST[0] + (NICHE[0] - POST[0]) * is.aside, z = POST[1] + (NICHE[1] - POST[1]) * is.aside, here = bowl(x, z);
  let near = Infinity, who: readonly number[] | undefined;
  for (const p of f.s.players) if (p.health > 0) { const d = Math.hypot(p.position[0] - here[0], p.position[2] - here[2]); if (d < near && Math.abs(p.position[1] - here[1]) < 2) [near, who] = [d, p.position]; }
  const to = near < ROOM ? 1 : near > LOOKS + 1.5 ? 0 : is.to, aside = is.aside + Math.max(-1, Math.min(1, (to - is.aside) / Math.max(1e-6, (STEP * dt) / wide))) * ((STEP * dt) / wide), moves = Math.abs(to - aside) > 0.02;
  const goal = who && near < LOOKS ? Math.atan2(here[0] - who[0], here[2] - who[2]) : rest, turn = Math.atan2(Math.sin(goal - is.yaw), Math.cos(goal - is.yaw)), most = 3.6 * dt;
  const heading = is.yaw + Math.max(-most, Math.min(most, turn));
  posts.set(f.cues, { tick, aside, to, yaw: heading });
  return { at: [x, z] as [number, number], heading, moves, looks: near < LOOKS };
}
/** The people and things on the way from the cells to the tunnel. Called from the end of `under`. */
export function concourse(f: Frame) {
  const calm = !f.has('evening/breaks') && !f.has('stadium/salvo') && !f.is('Out');
  // A guard post: a cart with what they took from the prisoners, a torch, and men who have been told to wait.
  for (const {key,model,position,yaw,size} of guardPost) f.put(key,model,position,{yaw,size});
  f.put('way/bucket', 'bucket', bowl(55.9, 23.1, 0.2), { ground: true });
  for (const [i, [x, z, a]] of ([[55, 28.9, 0.3], [54.4, 30.4, 1.4], [55.5, 31.4, 0.8], [54.9, 25.4, 0.2], [54.9, 22, 2], [59.6, 27.4, 0.6]] as const).entries()) f.put('way/straw' + i, 'straw', bowl(x, z, 0.2), { yaw: a });
  f.put('way/torch', 'torchPole', bowl(TORCH[0], TORCH[1], 1.127), { yaw: 0, size: 1.84 });
  // Nobody is left in there once they are on the road, and it would only call people back in.
  if (f.is('The road', 'complete')) return;
  f.put('way/flame', 'torchFire', bowl(TORCH[0], TORCH[1], 2.28), { size: 1 });
  // As the escort reaches his post, let the cold spill at the turn
  // overtake his torch. Leave it behind once the last walker turns west.
  const age = f.age('gate/opens');
  const lead = f.is('Below') && !f.has('stadium/dark') && f.s.players.some(p => p.health > 0 && local(p.position)[0] > 54)
    ? Math.min(1, Math.max(0, (age - 10) / 3)) : 0;
  // Off the end of the wall, not in front of it: from the passage one sees lit floor beyond it, and somebody's shadow comes round it. On the blank side it drew people to the wall.
  f.light('way/turn', bowl(60.4, 45.2, 2.9), 490 * lead, 11, 0xdbe6f5);
  f.light('way/glow', bowl(TORCH[0] + 0.1, TORCH[1], 2.45), (210 - 155 * lead) * (0.86 + 0.09 * Math.sin(f.t * 11.3) + 0.05 * Math.sin(f.t * 23.7)), 9, 0xff8f3c);
  if (!calm) return;
  // Five seconds after the bars open the escort calls through the
  // doorway. Walk to its sightline, send the queue south and walk back
  // to the torch. Stay against the west wall, clear of the lane.
  const walk = (t: number) => {
    const u = Math.min(4, Math.max(0, t));
    // Spread the first and last step over a quarter second.
    return (u < 0.25 ? 2 * u * u : u > 3.75 ? 3.75 - 2 * (4 - u) ** 2 : u - 0.125) / 3.75;
  };
  const out = walk(age - 0.65), back = walk(age - 9);
  const turn = (start: number) => Math.min(1, Math.max(0, (age - start) / 0.7));
  const facing = yaw + Math.PI * (0.92 * (1 - turn(0)) - 0.5 * turn(4.35) - 0.5 * turn(6.7) + 0.035 * turn(13) - 0.115 * turn(17));
  const moving = (out > 0 && out < 1) || (back > 0 && back < 1);
  const pose = moving ? 'walk' : (age >= 7.25 && age <= 9) || (age >= 13.7 && age < 17) ? 'point' : age >= 4.9 && age < 6.7 ? 'beckon' : 'wait';
  f.actor('way/guard0', 'soldier', bowl(55.1, 20.2 - 6 * (out - back), 0.2), pose, facing, { ground: true });
  // The second sentry waits at the turn. Once somebody comes up to him he
  // goes ahead with his lantern, west to the boards, and stays there.
  const send = lead > 0 && age % 8 < 3;
  const [way, course, gone] = ahead(f.age('way/leads'));
  const there = gone >= 1, by = there ? post(f, f.active('mouth') ? east : west) : undefined, at = by?.at ?? way, heading = by?.heading ?? course;
  f.actor('way/guard1', 'soldier', bowl(at[0], at[1], 0.2), gone > 0 && !there ? 'walk' : there ? (by!.moves ? 'walk' : f.recent('guard/speaks', 2.6) ? 'talk' : by!.looks ? 'wait' : f.active('mouth') ? 'beckon' : f.t % 6 < 3.5 ? 'point' : 'wait') : send ? 'point' : 'wait',
    heading, { ground: true });
  // Weaker than on the way once he stands: a metre from the wall it burnt that out to white and left everybody else a black shape. Two more hang on the
  // wall at head height, so that whoever waits here has a face and hands.
  f.lamp('way/lantern', bowl(at[0], at[1] - 0.38, 0.75 + rises(at[0])), true, there ? 42 : 90);
  for (const [k, x] of [46.6, 53].entries()) if (gone > 0) f.lamp('way/hung' + k, bowl(x, HUNG, 1.75 + rises(x)), true, 30);
  f.actor('way/sleeper', 'sleeper', bowl(54.9, 29, 0.24), 'sit', east);
  f.actor('way/held0', 'held5', bowl(54.6, 35.4, 0.2), 'sit', east + 0.3);
  f.actor('way/held1', 'held2', bowl(54.5, 36.7, 0.2), 'hide', east - 0.2);
}

/** What has to exist before the mission starts: the one lamp, the air in front of it, and the wet floor. */
export class Concourse {
  private readonly lamp: LocalLight; private readonly beam: Beam; private readonly water: T.Mesh;
  constructor(ctx: ClientContext) {
    const from = bowl(...([LAMP[0], LAMP[1], LAMP[2]] as const)), to = bowl(AIM[0], AIM[1], AIM[2]);
    this.lamp = render.lights.add({ position: from, direction: [to[0] - from[0], to[1] - from[1], to[2] - from[2]], angle: 0.34, softness: 0.55, color: 0xdbe6f5, candela: 0, radius: 32, shadow: true });
    this.beam = new Beam(ctx, from, to, 0.35, 4.4);
    const position: number[] = [], st: number[] = [], seed: number[] = [], index: number[] = [], world = ctx.level!.world;
    WET.forEach(([x, z, long, wide, turn], i) => {
      const y = world.groundHeight(...([bowl(x, z)[0], bowl(x, z)[2], bowl(x, z, 1.4)[1]] as const)), c = Math.cos(turn), s = Math.sin(turn), n = position.length / 3;
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const dx = (v * wide) / 2, dz = (u * long) / 2, p = bowl(x + dx * c + dz * s, z - dx * s + dz * c); position.push(p[0], y + 0.012, p[2]); st.push((u + 1) / 2, (v + 1) / 2); seed.push(i * 3.7 + 1); }
      index.push(n, n + 1, n + 2, n, n + 2, n + 3, n, n + 2, n + 1, n, n + 3, n + 2);
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(position, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(st, 2)); g.setAttribute('seed', new T.Float32BufferAttribute(seed, 1)); g.setAttribute('normal', new T.Float32BufferAttribute(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(index);
    const m = new T.MeshStandardNodeMaterial({ transparent: true, depthWrite: false }); m.userData.lean = { skip: true }; const q: Node = uv(), k: Node = attribute('seed', 'float'), p: Node = positionWorld.xz;
    const shore: Node = surfaceNoise(p.mul(0.33).add(k)), grit: Node = surfaceNoise(p.mul(1.7)), body: Node = q.sub(0.5).length().mul(2).add(shore.r.sub(0.5).mul(1.1)).add(grit.g.sub(0.5).mul(0.24));
    // Every stamp overhead runs through it.
    const beat: Node = frame.time.mul(1.7).fract(), wave: Node = surfaceNoise(p.mul(0.9).add(vec2(frame.time.mul(0.02), 0))).rg.sub(0.5).add(q.sub(0.5).normalize().mul(q.sub(0.5).length().mul(60).sub(beat.mul(26)).sin()).mul(beat.mul(-5).exp()).mul(0.35));
    m.colorNode = vec3(0.011, 0.01, 0.009); m.roughnessNode = float(0.05); m.metalnessNode = float(0); m.opacityNode = smoothstep(0.86, 0.66, body).mul(0.93); m.normalNode = cameraViewMatrix.transformDirection(vec3(wave.x.mul(0.045), 1, wave.y.mul(0.045)).normalize());
    this.water = new T.Mesh(g, m); this.water.name = 'Wet concourse'; this.water.receiveShadow = true; this.water.renderOrder = 2; this.water.frustumCulled = false; ctx.scene.add(this.water);
  }
  update(f: Frame, near: boolean) {
    // It hums and dips a little, like everything on this wiring. With the breaker it goes out.
    const on = near && !f.has('stadium/dark'), dip = Math.sin(f.t * 1.3) > 0.985 ? 0.35 : 1; this.lamp.candela = on ? 2900 * dip : 0; this.beam.set(on ? 52 * dip : 0); this.water.visible = near;
  }
  dispose() { this.lamp.remove(); this.beam.dispose(); this.water.removeFromParent(); this.water.geometry.dispose(); (this.water.material as T.Material).dispose(); }
}
