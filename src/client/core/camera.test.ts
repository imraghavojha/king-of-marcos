import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { ChaseCamera, CLIMBS } from './camera.ts';
import { follow } from './fallen.ts';
import { newMotion } from '../../shared/movement.ts';

for (const aiming of [false,true]) test(`on a tipped climb the head and hips stay in the middle 80 percent, aiming=${aiming}`, async () => {
  const { World } = await import('../../sim/world.ts'), { Course, toWorld } = await import('../../shared/course.ts');
  const { course: flyover } = await import('../../../content/missions/02-toll-road/flyover.ts');
  const world = new World(), course = new Course(flyover);
  world.install(course);
  const span = course.piece('span'), line = flyover.lines!.findIndex(l => l.id === 'slab');
  course.state.starts[span] = 1738;
  course.state.starts[course.piece('truck')] = 1972;
  // Film 02-toll-road 20261227-002519. Tick, feet, look, aim, then the
  // drawn head, chest, left and right shoulders and hips in world coordinates.
  const track = [
    [2199.68,[2622.2214,-22.9778,-428.1152],[-4.2619,-0.542],false,[[2623.1809,-21.7878,-428.048],[2622.8759,-22.2506,-428.0674],[2623.0894,-22.0949,-428.2381],[2623.0501,-22.0775,-427.8617]]],
    [2226,[2623.0847,-22.8767,-428.0525],[-4.2619,-0.542],false,[[2623.9264,-21.5849,-428.0234],[2623.659,-22.0789,-428.0345],[2623.8415,-21.8984,-428.2131],[2623.8268,-21.8936,-427.835]]],
    [2275.61,[2623.1409,-22.8018,-428.094],[-4.2619,-0.6696],false,[[2623.9831,-21.5087,-428.0788],[2623.7147,-22.0021,-428.0812],[2623.8905,-21.8118,-428.2676],[2623.8891,-21.8188,-427.888]]],
    [2339.84,[2623.5586,-22.1362,-428.4409],[-4.823,0.1257],false,[[2624.3891,-20.8215,-428.4165],[2624.1372,-21.3236,-428.4377],[2624.3222,-21.1279,-428.6226],[2624.311,-21.1439,-428.2432]]],
    [2402.75,[2623.231,-22.6953,-428.156],[-4.8226,-0.6666],false,[[2624.0831,-21.3754,-428.1665],[2623.8153,-21.8694,-428.1646],[2623.9936,-21.6688,-428.3597],[2623.9945,-21.6913,-427.9801]]],
    [2470.79,[2623.5339,-22.2139,-428.407],[-4.8226,-0.67],false,[[2624.3619,-20.9221,-428.352],[2624.0974,-21.418,-428.3721],[2624.3096,-21.2296,-428.5469],[2624.3053,-21.2234,-428.1718]]],
    [2534,[2624.4441,-20.7925,-428.2656],[-4.8236,0.071],true,[[2625.2682,-19.4689,-428.2966],[2625.0176,-19.9726,-428.2966],[2625.2704,-19.7354,-428.4779],[2625.0396,-19.7229,-428.3156]]],
  ] as const;
  const chase = new ChaseCamera(), eye = new PerspectiveCamera(56,16/9,0.08,800);
  const player = {id:0, position:[0,0,0], velocity:[0,0,0], health:100, stance:'mantle',
    vehicle:null, aiming:false, weapon:'pistol', motion:newMotion(), yaw:0} as import('../../shared/types.ts').PlayerState;
  for (const [tick,feet,look,aim,points] of track) {
    if (aim !== aiming) continue;
    course.now = Math.ceil(tick);
    player.position = [...feet];
    player.aiming = aim;
    player.stunt = {kind:'climb', on:line, t:60, n:0, u:2, face:look[0]};
    chase.guide = {at:toWorld(course.poseAt(span,tick),[0,0.8,-4.5]), pull:0.9, wider:7, back:0.8};
    [chase.yaw,chase.pitch] = look;
    chase.strikes(course,tick,player.position,1/60);
    chase.update(1/60,player,player.position,world,eye);
    if (aim) {
      const { aimPoint, climbAim, direction } = await import('./aim.ts'), { eyeHeight } = await import('../../shared/movement.ts');
      const hit = aimPoint(world,undefined,0,chase.position,direction(chase.yaw+chase.glance,chase.pitch-chase.tip),
        [feet[0],feet[1]+eyeHeight(player)-0.09,feet[2]]);
      const target = new Vector3(...hit).project(eye);
      assert.deepEqual(climbAim.get(eye),hit);
      assert.ok(Math.max(Math.abs(target.x),Math.abs(target.y)) < 1, 'the crosshair left the frame');
    }
    for (const point of points) {
      const v = new Vector3(...point).project(eye);
      assert.ok(Math.max(Math.abs(v.x),Math.abs(v.y)) <= 0.8 && Math.abs(v.z) <= 1,
        `tick ${tick}: ${v.x},${v.y},${v.z}`);
    }
  }
});

/** Somebody beside a siege tower that stands at the origin with its front towards -z. Where does the lens end up? */
function behind(z: number, yaw: number, anim = 0): number[] {
  const camera = new ChaseCamera(), at = [0.6, 0, z] as [number, number, number];
  camera.army = { count: 1, x: [0], y: [0], z: [0], yaw: [0], anim: [anim], engine: [4], flags: [0] } as never;
  camera.yaw = yaw;
  camera.pitch = 0;
  const lens = { position: { fromArray() {} }, rotation: { set() {} }, fov: 70, updateProjectionMatrix() {}, updateMatrixWorld() {} } as never;
  const player = { id: 0, position: at, velocity: [0, 0, 0], health: 100, stance: 'stand', vehicle: null, aiming: false, weapon: 'knife', motion: newMotion(), yaw } as never;
  for (let k = 0; k < 90; k++) camera.update(1 / 60, player, at, undefined as never, lens, null as never);
  return [...camera.position];
}
test('whoever faces a siege tower is seen from behind, also while he leans against its boards', () => {
  for (const z of [-2.9, -2.5]) {
    const [, , at] = behind(z, Math.PI);
    assert.ok(at < z - 2, `the lens is ${(z - at).toFixed(2)} m behind him at ${z}`);
  }
});
test('the lens does not go through the tower to somebody with his back to it', () => {
  const [, , at] = behind(-3.4, 0);
  assert.ok(at < -2.6, `the lens stands at ${at.toFixed(2)}`);
});
test('a block or a stair he is put on in one step: the lens sets off softly and is up a third of a second later, at any picture rate', () => {
  for (const rate of [60, 30, 15]) {
    const v = { v: 0 }; let y = 0, most = 0, first = 0, t = 0; while (t < 1 / 3 - 1e-6) { const n = follow(y, 0.34, v, CLIMBS, 1 / rate); if (!t) first = n; most = Math.max(most, (n - y) * rate); y = n; t += 1 / rate; }
    assert.ok(most < 2, `${most.toFixed(2)} m/s at ${rate}`); assert.ok(y > 0.34 * 0.94 && y <= 0.34, `${y}`); if (rate === 60) assert.ok(first < 0.01, `${first} m in the first picture`);
  }
});
/** He lies on a plain in front of nobody. What does the lens know, and who has the picture? */
function lying() {
  const camera = new ChaseCamera(), at = [0, 0, 0] as [number, number, number], lens = { position: { fromArray() {} }, rotation: { set() {} }, fov: 70, updateProjectionMatrix() {}, updateMatrixWorld() {} } as never;
  const player = { id: 0, position: at, velocity: [0, 0, 0], health: 100, stance: 'stand', vehicle: null, aiming: false, weapon: 'knife', motion: newMotion(), yaw: 0 } as { aiming: boolean };
  camera.yaw = 0; camera.pitch = 0; camera.others = { vehicles: [{ id: 7, kind: 'sedan', position: [1.5, 0, 0], velocity: [0, 0, 0], rotation: [0, 0, 0, 1] }, { id: 8, kind: 'sedan', position: [4, 0, 0], velocity: [0, 0, 0], rotation: [0, 0, 0, 1] }] } as never;
  camera.army = { count: 2, id: [3, 4], x: [2, -2], y: [0, 0], z: [0, 0], yaw: [0, 0], anim: [0, 0], engine: [0, 0], flags: [8, 0] } as never;
  const run = (secs: number, falls: boolean) => { (player as { floored?: number }).floored = falls ? 60 : 0; camera.down = { hips: [0, falls ? 0.2 : 1, 0], head: [0, falls ? 0.2 : 1.6, falls ? -0.6 : 0], falls }; for (let t = 0; t < secs; t += 1 / 60) camera.update(1 / 60, player as never, at, undefined as never, lens, null as never); };
  return { camera, player, run, much: () => (camera as unknown as { fallen: { much: number } }).fallen.much };
}
test('the lens knows what hit him, the nearest car or the horse with that number, until a little after he is up; a man on foot or a mere stagger from nothing is none', () => {
  const { camera, run } = lying(); run(0.1, false); assert.equal(camera.culprit, null);
  camera.touched({ what: 'fall', cause: 'vehicle' }); assert.deepEqual(camera.culprit, { car: true, id: 7 });
  run(3, true); assert.deepEqual(camera.culprit, { car: true, id: 7, met: true, whole: false }, 'as long as he lies'); run(0.3, false); assert.ok(camera.culprit, 'and half a second longer'); run(0.7, false); assert.equal(camera.culprit, null);
  camera.touched({ what: 'fall', cause: 'body', by: 3 }); assert.deepEqual(camera.culprit, { car: false, id: 3 }); run(1.5, false); camera.touched({ what: 'fall', cause: 'body', by: 4 }); assert.equal(camera.culprit, null, 'a man on foot'); camera.touched({ what: 'fall', cause: 'blast' }); assert.equal(camera.culprit, null);
});
test('he aims while he still gets up: the picture goes back to his gun when his feet carry him, not before', () => {
  const { player, run, much } = lying(); run(1, true); assert.equal(much(), 1); player.aiming = true; run(0.5, true); assert.equal(much(), 1, 'still down'); run(0.45, false); assert.equal(much(), 0, 'up: back within 0.45 s');
});
test('out of a car, aiming at once or not: the lens comes in within a second and never by more than a third of a metre from one picture to the next', () => {
  for (const [name, aims, later] of [['aiming at once', true, 0], ['aiming a third of a second later', true, 20], ['not aiming', false, 0]] as const) {
    const camera = new ChaseCamera(), at = [0, 0, 0] as [number, number, number], lens = { position: { fromArray() {} }, rotation: { set() {} }, fov: 70, updateProjectionMatrix() {}, updateMatrixWorld() {} } as never;
    const player = { id: 0, position: at, velocity: [0, 0, 0], health: 100, stance: 'driving', vehicle: 0 as number | null, aiming: false, weapon: 'pistol', motion: newMotion(), yaw: 0 };
    camera.yaw = 0; camera.pitch = 0; const go = () => camera.update(1 / 60, player as never, at, undefined as never, lens, player.vehicle === null ? null : ('sedan' as never)); for (let k = 0; k < 120; k++) go();
    let last = [...camera.position], most = 0; const far = last[2]; player.vehicle = null; player.stance = 'stand';
    let half = 0; for (let k = 0; k < 60; k++) { player.aiming = aims && k >= later; go(); const d = Math.hypot(...camera.position.map((v, i) => v - last[i])); most = Math.max(most, d); last = [...camera.position]; if (k === 30) half = last[2]; }
    assert.ok(far > 5, `${far.toFixed(2)} m behind the car`); assert.ok(most < 0.34, `${name}: ${most.toFixed(2)} m in one picture`); if (aims) { assert.ok(last[2] < 2.3, `${name}: still ${last[2].toFixed(2)} m away after a second`); if (!later) assert.ok(half < 3.6, `${half.toFixed(2)} m after half a second`); }
  }
});
test('the river has him: the lens stays well above him and looks down on him, wherever the player looks, and he is in the picture', () => {
  for (const pitch of [-0.4, 0, 0.3, 0.6]) {
    const camera = new ChaseCamera(), at = [0, 0, 0] as [number, number, number]; let tilt = 0; const lens = { position: { fromArray() {} }, rotation: { set(x: number) { tilt = x; } }, fov: 60, updateProjectionMatrix() {}, updateMatrixWorld() {} } as never;
    const player = { id: 0, position: at, velocity: [0, 0, -7], health: 100, stance: 'stand', vehicle: null, aiming: false, weapon: 'pistol', motion: newMotion(), yaw: 0 } as Record<string, unknown>;
    camera.yaw = 0; camera.pitch = pitch; const go = (secs: number) => { let most = 0; for (let t = 0; t < secs; t += 1 / 60) { const was = [...camera.position], z = at[2]; at[2] -= 7 / 60; camera.update(1 / 60, player as never, at, undefined as never, lens, null as never); if (t) most = Math.max(most, Math.hypot(camera.position[0] - was[0], camera.position[1] - was[1], camera.position[2] - was[2] - at[2] + z)); } return most; };
    go(1); player.stance = 'dive'; player.stunt = { kind: 'swept', on: 0, u: 0, t: 0, n: 0, face: 0 }; const leap = go(1.5), up = camera.position[1], down = Math.atan2(up - 0.35, camera.position[2] - at[2]);
    assert.ok(leap < 0.2, `${leap.toFixed(2)} m in one picture`); assert.ok(up > 1.4, `looking ${pitch}: ${up.toFixed(2)} m above his feet`); assert.ok(down + tilt < 0.5, `looking ${pitch}: he is ${((down + tilt) * 57.3).toFixed(0)} degrees below the middle`);
  }
});
/** Somebody stands at the origin and looks to -z, his lens is behind him. A rider at 11 m/s or a car at 40 km/h comes from `from` degrees (0: from behind, through the lens) and touches him after `t` = 0, `past` metres beside him. */
function struckBy(car: boolean, from: number, { past = 0, aiming = false, speed = 11, shoved = false } = {}) {
  const camera = new ChaseCamera(), a = (from * Math.PI) / 180, side = [Math.cos(a), -Math.sin(a)], long = car ? 2.35 : 1.3, half = car ? 0.95 : 0.4, rows: { t: number; lens: number[]; turn: number; whole: boolean; near: number; steps: number }[] = []; let turn = 0;
  const lens = { position: { fromArray() {} }, rotation: { set: (_: number, y: number) => { turn = y; } }, fov: 60, near: 0.08, updateProjectionMatrix() {}, updateMatrixWorld() {} } as never, at = [0, 0, 0] as [number, number, number], player = { id: 0, position: at, velocity: [0, 0, 0], health: 100, stance: 'stand', vehicle: null, aiming, weapon: 'knife', motion: newMotion(), yaw: 0 } as never;
  camera.yaw = 0; camera.pitch = shoved ? 0 : -0.12; for (let k = -150; k <= 60; k++) {
    const t = k / 60, d = long + 0.3 - speed * (Math.ceil(k / 2) / 30), x = Math.sin(a) * d + side[0] * past, z = Math.cos(a) * d + side[1] * past, falls = !shoved && past === 0 && t >= 0, tick = 200 + Math.ceil(k / 2);
    camera.others = { tick, vehicles: car && (!shoved || k >= -28) ? [{ id: 7, kind: 'sedan', position: [x, 0, z], velocity: [-Math.sin(a) * speed, 0, -Math.cos(a) * speed], rotation: [0, Math.sin(a / 2), 0, Math.cos(a / 2)] }] : [], players: [] } as never; camera.army = { count: car ? 0 : 1, id: [7], x: [x], y: [0], z: [z], yaw: [a], anim: [0], engine: [0], flags: [8] } as never;
    (player as { floored?: number }).floored = falls ? 90 - Math.ceil(k / 2) : 0;
    if ((falls || shoved) && !k) camera.touched({ what: shoved ? 'stagger' : 'fall', cause: car ? 'vehicle' : 'body', by: 7 }); camera.down = { hips: [0, falls ? 0.4 : 1, 0], head: [0, falls ? 0.5 : 1.6, 0], falls }; camera.update(1 / 60, player, at, undefined as never, lens, null as never);
    const X = camera.position[0] - x, Z = camera.position[2] - z, u = Math.abs(X * Math.cos(a) - Z * Math.sin(a)) - half, w = Math.abs(X * Math.sin(a) + Z * Math.cos(a)) - long, v = camera.position[1] - (car ? 1.45 : 2.3); rows.push({ t, lens: [...camera.position], turn, whole: !!camera.culprit?.whole, near: Math.hypot(Math.max(0, u), Math.max(0, w), Math.max(0, v)), steps: (camera as unknown as { fallen: { much: number } }).fallen.much });
  } return rows;
}
test('a horse or a car that comes at him through the lens: it is known half a second before, stays whole, and the lens is aside before it is there', () => {
  for (const car of [false, true]) for (const from of [0, 10, -10, 20]) {
    const rows = struckBy(car, from), who = `${car ? 'car' : 'horse'} from ${from}`; for (const r of rows) if (r.t > -0.5 && r.t < 0.05) assert.ok(r.whole, `${who}: not known at ${r.t.toFixed(2)}`);
    const near = Math.min(...rows.filter((r) => r.t < 0).map((r) => r.near)); assert.ok(near > 0.15, `${who}: ${near.toFixed(2)} m from the lens; ${rows.filter((r, i) => r.t > -1 && r.t < 0.1 && i % 4 === 0).map((r) => `${r.t.toFixed(2)} [${r.lens.map((v) => v.toFixed(1))}] turn ${r.turn.toFixed(1)} much ${r.steps.toFixed(1)} near ${r.near.toFixed(1)}`).join(' / ')}`);
    for (let i = 1; i < rows.length; i++) { const w = Math.abs(Math.atan2(Math.sin(rows[i].turn - rows[i - 1].turn), Math.cos(rows[i].turn - rows[i - 1].turn))) * 60; assert.ok(w < 6.1, `${who}: turns ${w.toFixed(1)} rad/s`); const m = Math.hypot(...rows[i].lens.map((v, k) => v - rows[i - 1].lens[k])); assert.ok(rows[i].t < -1 || m < 0.35, `${who}: ${m.toFixed(2)} m in a picture at ${rows[i].t.toFixed(2)}`); }
  }
});
test('one that comes from before him: the lens goes aside no sooner than it must. One goes past him, or comes while he aims: it stays where it is', () => {
  for (const from of [180, 150]) for (const r of struckBy(false, from)) if (r.t < -0.62) assert.equal(r.steps, 0, `from ${from} at ${r.t.toFixed(2)}`);
  for (const rows of [struckBy(false, 0, { past: 2.6 }), struckBy(true, 0, { past: 3.4 }), struckBy(false, 0, { aiming: true })]) for (const r of rows) if (r.t < 0) assert.equal(r.steps, 0, `at ${r.t.toFixed(2)}`);
});
test('a horse that only walks into him is no blow: it does not come back solid between the lens and him. One that throws him stays whole', () => {
  for (const what of ['stagger', 'fall']) {
    const camera = new ChaseCamera(), lens = { position: { fromArray() {} }, rotation: { set() {} }, fov: 60, near: 0.08, updateProjectionMatrix() {}, updateMatrixWorld() {} } as never, player = { id: 0, position: [0, 0, 0], velocity: [0, 0, 0], health: 100, stance: 'stand', vehicle: null, aiming: false, weapon: 'knife', motion: newMotion(), yaw: 0 } as never;
    for (let k = 0; k < 40; k++) { const x = 1.2 - Math.min(20, k) * 0.01; camera.others = { tick: 100 + k, vehicles: [], players: [] } as never; camera.army = { count: 1, id: [7], x: [x], y: [0], z: [0], yaw: [Math.PI / 2], anim: [0], engine: [0], flags: [8] } as never; if (k === 20) camera.touched({ what, cause: 'body', by: 7 }); camera.update(1 / 60, player, [0, 0, 0], undefined as never, lens, null as never); if (k > 20 && k < 38) assert.equal(!!camera.culprit?.whole, what === 'fall', `${what} ${k}`); }
  }
});
test('after a fall control returns at once, the lens holds through the physical rise and returns behind him in a second', () => {
  for (const [ticks, looks] of [[45, -0.12], [75, -0.12], [60, -1.1]]) {
    const camera = new ChaseCamera(), walks = new ChaseCamera(), lens = { position: { fromArray() {} }, rotation: { set() {} }, fov: 60, near: 0.08, updateProjectionMatrix() {}, updateMatrixWorld() {} } as never, player = { id: 0, position: [0, 0, 0], velocity: [0, 0, 0], health: 100, stance: 'stand', vehicle: null, aiming: false, weapon: 'knife', motion: newMotion(), yaw: 0, floored: 0 }; let most = 0;
    for (let k = -30; k < ticks * 2 + 96; k++) {
      const left = k < 0 ? 0 : Math.max(0, ticks - Math.floor(k / 2)), body = k >= 0 && k < ticks * 2 + 30; player.floored = left; for (const c of [camera, walks]) { c.yaw = 0; c.pitch = looks; }
      camera.down = { hips: [0, body ? 0.3 : 1, 0], head: [0, body ? 0.3 : 1.6, 0.6], falls: body }; walks.down = { hips: [0, 1, 0], head: [0, 1.6, 0], falls: false }; camera.update(1 / 60, player as never, [0, 0, 0], undefined as never, lens, null as never); walks.update(1 / 60, { ...player, floored: 0 } as never, [0, 0, 0], undefined as never, lens, null as never);
      const f = (camera as unknown as { fallen: { much: number } }).fallen; most = Math.max(most, f.much); if (k > 0 && !left) { assert.equal(f.much, 0, `${ticks} at ${k}`);
        const distance = Math.hypot(...camera.position.map((v,i) => v-walks.position[i]));
        if (body) assert.ok(distance > 0.45, 'the lens stays back until he stands');
        if (k >= ticks * 2 + 90) assert.ok(distance < 0.25, `${ticks} at ${k}: ${camera.position.map((v) => v.toFixed(2))} and ${walks.position.map((v) => v.toFixed(2))}`); }
    } assert.ok(most > 0.99, `${ticks}: it had the picture`);
  }
});

test('a slow car nudges him from behind while he stays on his feet: the lens stays clear of his head', () => {
  // In the filmed row the car first appears 4.33 m behind him, 28 pictures before contact.
  const rows = struckBy(true, 0, { speed: 13 / 3.6, shoved: true });
  const nearest = Math.min(...rows.map(({lens: [x, y, z]}) => Math.hypot(x, y - 1.6, z)));
  for (let i = 1; i < rows.length; i++) {
    assert.ok(rows[i].near > 0.1, 'clear of the car');
    assert.ok(Math.hypot(...rows[i].lens.map((x, j) => x - rows[i - 1].lens[j])) < 0.35, 'no jump');
  }
  assert.ok(nearest >= 1.1, `only ${nearest.toFixed(2)} m from his head`);
});

for (const [kmh, offset, what] of [[13, 0, 'shove'], [18, 1.15, 'stagger']] as const) test(`three seconds of shoves from the same sedan at ${kmh} km/h keep his head in the walking picture`, () => {
  const camera = new ChaseCamera(), lens = new PerspectiveCamera(60, 16 / 9, 0.08, 100);
  const at: [number, number, number] = [0, 0, 0], speed = kmh / 3.6;
  const player = { id: 0, position: at, velocity: [0, 0, 0], health: 100, stance: 'stand', floored: 0, vehicle: null, aiming: false, weapon: 'knife', motion: newMotion(), yaw: 0 };
  camera.yaw = camera.pitch = 0;
  let height = 0, turn = 0, edge = 0, late = 0;
  for (let k = -120; k < 180; k++) {
    // As in the filmed row, the sedan appears 28 frames before contact. It carries him along its bumper.
    at[2] = -speed * Math.max(0, k) / 60;
    const car = { id: 7, kind: 'sedan', position: [offset, 0, 2.65 - speed * k / 60], velocity: [0, 0, -speed], rotation: [0, 0, 0, 1] };
    camera.others = { tick: 100 + Math.floor(k / 2), vehicles: k < -28 ? [] : [car], players: [] } as never;
    if (k >= 0 && k % 30 === 0) camera.touched({ what, cause: 'vehicle', at });
    camera.down = { hips: [0, 1, 0], head: [0, 1.6, 0], falls: false };
    camera.update(1 / 60, player as never, at, null, lens);
    if (k < -28) continue;
    const head = new Vector3(0, 1.6, at[2]).project(lens);
    height = Math.max(height, lens.position.y);
    turn = Math.max(turn, Math.abs(lens.rotation.y));
    assert.ok(Math.abs(head.z) <= 1, `head outside the clipping planes at frame ${k}`);
    edge = Math.max(edge, Math.abs(head.x), Math.abs(head.y));
    if (k >= 36) late = Math.max(late, (camera as unknown as { fallen: { much: number } }).fallen.much);
  }
  assert.ok(height <= 2.6 && turn < Math.PI / 2 && edge <= 1 && late === 0, `height ${height}, turn ${turn}, head ${edge}, fall mix ${late}`);
});

test('restoring after a hit immediately protects the view of an approaching car again', () => {
  const { camera, run } = lying();
  run(0.1, false);
  camera.touched({ what: 'fall', cause: 'vehicle' });
  run(0.05, true);
  camera.resetImpacts();
  camera.others = { tick: 30, vehicles: [{ id: 8, kind: 'sedan', position: [0, 0, 7], velocity: [0, 0, -11], rotation: [0, 0, 0, 1] }] } as never;
  run(0.1, false);
  assert.equal(camera.culprit?.id, 8);
  assert.ok(camera.culprit?.whole);
});

test('turning in hip-deep water keeps the lens clear of the surface on its own side of a slope', async () => {
  const { World } = await import('../../sim/world.ts'), { installUnder } = await import('../../shared/under.ts');
  const world = new World(), at: [number, number, number] = [0, 0, 0];
  world.waterHeight = (_x, z) => 0.95 + Math.min(0.32, Math.max(0, z * 0.12));
  installUnder(world, { under: [{ center: at, radius: 40 }] });
  const player = { id: 0, position: at, velocity: [0, 0, 0], health: 100, stance: 'stand', vehicle: null, aiming: false, weapon: 'knife', motion: newMotion(), yaw: 0 };
  const camera = new ChaseCamera(); let least = Infinity, clearance = Infinity;
  const lens = { position: { fromArray([x, y, z]: number[]) { clearance = y - world.waterHeight(x, z); } }, rotation: { set() {} }, fov: 60, near: 0.08, updateProjectionMatrix() {}, updateMatrixWorld() {} } as never;
  for (let i = 0; i <= 120; i++) {
    camera.yaw = player.yaw = Math.PI * (i / 60 - 1); camera.pitch = 0.14;
    camera.update(1 / 60, player as never, at, world, lens, null as never);
    least = Math.min(least, clearance);
  }
  assert.ok(least >= 0.24, `only ${least.toFixed(3)} m above the surface`);
});

test('an abrupt bank behind a wading player raises the lens over several frames', async () => {
  const { World } = await import('../../sim/world.ts'), { installUnder } = await import('../../shared/under.ts');
  for (const hz of [30, 60, 120]) {
    const world = new World(), at: [number, number, number] = [0, 0, 0];
    let level = 0.95;
    world.waterHeight = (_x, z) => z > 1 ? level : 0.95;
    installUnder(world, { under: [{ center: at, radius: 40 }] });
    const player = { id: 0, position: at, velocity: [0, 0, 0], health: 100, stance: 'stand', vehicle: null, aiming: false, weapon: 'knife', motion: newMotion(), yaw: 0 };
    const camera = new ChaseCamera(), lens = new PerspectiveCamera(60, 16 / 9, 0.08, 100);
    camera.yaw = camera.pitch = 0;
    const frame = () => camera.update(1 / hz, player as never, at, world, lens);
    for (let i = 0; i < hz; i++) frame();
    level = lens.position.y - 0.09;
    for (let i = 0; i < hz / 4; i++) {
      const before = lens.position.y;
      frame();
      const rise = lens.position.y - before;
      assert.ok(rise <= Math.min(0.04, 2.4 / hz) + 1e-6, `${hz} Hz: rose ${rise} m`);
    }
    assert.ok(lens.position.y - level >= 0.24, `${hz} Hz: still too low`);
  }
});

test('crush look beyond 45 degrees cannot carry the shoulder higher', () => {
  const sample = (pitch: number) => {
    const camera = new ChaseCamera(), at: [number, number, number] = [0,0,0], lens = new PerspectiveCamera();
    const player = { id: 0, position: at, velocity: [0,0,0], health: 100, stance: 'stand', vehicle: null, aiming: false, weapon: 'knife', motion: newMotion(), yaw: 0 } as never;
    camera.yaw = 0; camera.pitch = pitch;
    for (let i=0;i<60;i++) camera.update(1/60,player,at,undefined as never,lens,null as never);
    assert.ok(lens.rotation.x >= -Math.PI/4-1e-6);
    return lens.position.y;
  };
  assert.ok(sample(-55.7*Math.PI/180) <= sample(-Math.PI/4)+0.01);
});

for (const mission of [13, 16]) test(`mission ${mission}: the catch keeps the same side through the helper's lift and an unassisted pull`, async () => {
  const { World } = await import('../../sim/world.ts'), { Course } = await import('../../shared/course.ts');
  const { stepStunt } = await import('../../shared/stunts.ts');
  const { course: def } = mission === 13 ? await import('../../../content/missions/13-bus-loop/bridge.ts') :
    await import('../../../content/missions/16-first-day/breach.ts');
  const lip = def.edges![0], [x,y,z] = lip.a;
  for (const lifted of [true, false]) {
    const world = new World(), course = new Course({ ...def, edges: [
      { ...lip, shut: undefined, hand: lifted ? lip.hand : undefined },
    ] });
    world.install(course);
    const e = course.edge(0), normal = Math.atan2(e.ox,e.oz), u = e.length/2;
    const at = (out: number, height: number): [number,number,number] =>
      [x+e.tx*u+out*e.ox,y+height,z+e.tz*u+out*e.oz];
    const p = { id: 0, position: at(0.34,-2), velocity: [0,0,0], health: 100, stance: 'air',
      vehicle: null, aiming: false, weapon: 'knife', motion: newMotion(), yaw: normal } as import('../../shared/types.ts').PlayerState;
    const chase = new ChaseCamera(), cam = new PerspectiveCamera(60,16/9,0.08,100);
    const side = mission === 13 ? 1 : -1;
    chase.yaw = normal + side*0.94;
    chase.pitch = -0.12;
    const draw = () => chase.update(1/60,p,p.position,world,cam);
    for (let i=0;i<20;i++) draw();
    const n = lifted ? 45 : 30;
    let min = Infinity;
    for (let i = -90; i < 2*n; i++) {
      const old = cam.position.clone();
      if (i === -90) p.stunt = { kind:'hang', on:0, u, t:0, n:0, face:normal };
      if (i === -48 && lifted) p.stunt!.kind = 'held';
      if (i === 0) p.stunt = { kind:lifted ? 'lift' : 'pull', on:0, u, t:0, n, face:normal };
      if (i >= 0 && i%2 === 1) stepStunt(p, {} as never, 0, {x:0,z:0,strength:0}, course, () => true);
      if (!p.stunt) break;
      draw();
      const dx = cam.position.x-p.position[0], dz = cam.position.z-p.position[2];
      const range = Math.hypot(dx,dz);
      min = Math.min(range,min);
      assert.ok(range >= 0.8, `${p.stunt.kind} crosses the jacket at ${i}`);
      if (i < -66) continue;
      assert.ok(range >= 2.5 && range <= 3.001, `range ${range} at ${i}`);
      assert.ok(side*(e.oz*dx-e.ox*dz)>0.6, 'changed sides');
      assert.ok(cam.position.y-old.y <= 1.5/60+1e-6, 'rose faster than the lift');
      assert.ok(cam.position.y <= y+0.501, 'above the lip');
      if (i >= 0) for (const pos of [at(-0.4,1),at(0,0),at(0.34,p.position[1]-y+0.5)]) {
        const q = new Vector3(...pos).project(cam);
        assert.ok(Math.abs(q.x)<1 && Math.abs(q.y)<1 && Math.abs(q.z)<1, `helper, hand or knee cropped at ${i}`);
      }
    }
    assert.ok(min >= 0.8 && Math.abs(cam.position.y-y-0.5)<0.02);
  }
});

test('a momentary skid on the edge of a step does not drop the view to the knees', () => {
  for (const hz of [30, 60, 120]) {
    const camera = new ChaseCamera(), at: [number, number, number] = [0, 0, 0], lens = new PerspectiveCamera();
    const player = { id: 0, position: at, velocity: [0, 0, 0], health: 100, stance: 'stand', vehicle: null, aiming: false, weapon: 'knife', motion: newMotion(), yaw: 0 };
    const frame = () => camera.update(1 / hz, player as never, at, null, lens);
    for (let i = 0; i < hz; i++) frame();
    const before = lens.position.y;
    Object.assign(player, { stance: 'slide', stunt: { kind: 'skid', on: 3, t: 0, n: 0, u: 0, face: 0 } });
    for (let i = 0; i < hz / 30; i++) frame();
    assert.ok(before - lens.position.y <= 0.081, `${hz} Hz dipped ${before - lens.position.y} m in one tick`);
    for (let i = 0; i < hz / 2; i++) frame();
    assert.ok(before - lens.position.y > 0.8, 'a sustained skid should lower the view');
  }
});

test('a recorded look turns the view as promptly as the stick before and during impact', () => {
  const at: [number, number, number] = [0, 0, 0], recorded = new ChaseCamera(), live = new ChaseCamera();
  const player = { id: 0, position: at, velocity: [0, 0, 0], health: 100, stance: 'stand', vehicle: null, aiming: false, weapon: 'knife', motion: newMotion(), yaw: 0, floored: 0 };
  const a = new PerspectiveCamera(), b = new PerspectiveCamera();
  for (let i = -60; i < 90; i++) {
    const turn = i >= 0 && i < 40 ? 2.41 / 40 : 0;
    recorded.yaw += turn;
    live.turn(turn, 0);
    player.floored = i > 20 ? 60 : 0;
    recorded.update(1 / 60, player as never, at, null, a);
    live.update(1 / 60, player as never, at, null, b);
    assert.ok(a.position.distanceTo(b.position) < 1e-5 && a.quaternion.angleTo(b.quaternion) < 1e-5);
    if (i === 39) assert.ok(a.rotation.y > 2, 'the recorded turn fell behind the player');
  }
});

for (const state of ['fall', 'lying', 'rise', 'stagger', 'crush']) test(`the hips stay in the middle two thirds through a full turn during ${state}`, () => {
  for (const hz of [30, 60, 120]) for (const step of [-1, 1]) {
    const camera = new ChaseCamera(), lens = new PerspectiveCamera(56, 16/9, 0.08, 100);
    const at: [number, number, number] = [0, 0, 0];
    const player = { id: 0, position: at, velocity: [0, 0, 0], health: 100, stance: 'stand', vehicle: null, aiming: false, weapon: 'knife', motion: newMotion(), yaw: 0, floored: 0 };
    const crowd = state === 'crush';
    if (crowd) camera.guide = { at: [5, 1.2, 0], pull: 0.8, wider: 6, back: -0.6 };
    for (let i = -hz; i <= hz * 2; i++) {
      const t = i / hz;
      const down = state === 'lying' || (state === 'fall' && i >= 0) || (state === 'rise' && t < 0.8);
      const level = !down ? 0.94 : state === 'fall' ? Math.max(0.24, 0.94 - t * 1.8) : state === 'rise' ? 0.24 + Math.max(0, t) * 0.875 : 0.24;
      player.floored = down && state !== 'rise' ? 60 : 0;
      player.stance = down ? 'dive' : 'stand';
      if (i === 0 && state === 'stagger') camera.touched({what: 'stagger', cause: 'body'});
      camera.down = { hips: [0, level, 0], head: [0, level + (down ? 0.15 : 0.65), down ? -0.6 : 0], falls: down };
      if (crowd) {
        camera.yaw = Math.max(0, t) * step * Math.PI;
        camera.pitch = -0.85;
      } else if (i > 0) camera.turn(step * Math.PI / hz, 0);
      else camera.pitch = -0.12;
      camera.update(1/hz, player as never, at, null, lens);
      if (i < 0) continue;
      const hips = new Vector3(0, level, 0).project(lens);
      assert.ok(Math.max(Math.abs(hips.x), Math.abs(hips.y)) <= 2/3 && Math.abs(hips.z) <= 1,
        `${state} ${hz} Hz frame ${i} hips ${hips.x.toFixed(2)},${hips.y.toFixed(2)}`);
    }
  }
});

test('looking down at a target while sliding over a moving rim keeps head and hips in frame', async () => {
  const { World } = await import('../../sim/world.ts'), { Course } = await import('../../shared/course.ts');
  for (const hz of [30, 60, 120]) {
    const world = new World(), chase = new ChaseCamera(), lens = new PerspectiveCamera(56,16/9,0.08,100);
    world.install(new Course({
      pieces: [{ id: 'deck', at: [0,10,0], blocks: [], keys: [] }],
      edges: [{ id: 'rim', on: 'deck', a: [0,0,-2], b: [0,0,2], out: [-1,0], holds: true }],
    }));
    const p = { id: 0, position: [1.2,10,0], velocity: [0,0,0], health: 100, stance: 'stand',
      vehicle: null, aiming: false, weapon: 'pistol', motion: newMotion(), yaw: 0 } as import('../../shared/types.ts').PlayerState;
    for (let i=-hz; i<2*hz; i++) {
      const t = i/hz, sliding = t>=0 && t<0.3, caught = t>=0.75;
      p.stance = sliding ? 'slide' : t>=0 ? 'air' : 'stand';
      p.stunt = sliding || caught ? {kind: sliding ? 'skid' : 'hang', on: 0, u: 2, t: 0, n: 0, face: 0} : undefined;
      p.velocity[0] = sliding ? -4 : 0;
      p.position = [Math.max(-0.34,1.2-4*Math.max(0,t)),10-Math.min(1.7,Math.max(0,t-0.3)*3.8),0];
      p.aiming = t>0.55 && t<1.3;
      chase.yaw = 0.52 + Math.min(1.5,Math.max(0,t-0.55)*7);
      chase.pitch = t<0 ? -0.34 : -0.84;
      chase.update(1/hz,p,p.position,world,lens);
      if (t<0) continue;
      for (const height of sliding ? [0.4,1.05] : [0.95,1.75]) {
        const point = new Vector3(...p.position);
        point.y += height;
        point.project(lens);
        assert.ok(Math.max(Math.abs(point.x),Math.abs(point.y))<=0.8 && Math.abs(point.z)<=1,
          `${hz} Hz at ${t}s: ${point.x},${point.y}`);
      }
    }
  }
});

test('a rider on the truck stays with it from the roof to one second after landing', async () => {
  const { World } = await import('../../sim/world.ts'), { Course, toWorld } = await import('../../shared/course.ts');
  const { garage, at } = await import('../../../content/missions/11-last-mile/garage.ts');
  const world = new World(), course = new Course(garage);
  world.install(course);
  const truck = course.piece('truck'), bed = course.piece('bed');
  course.state.starts[truck] = course.state.starts[bed] = 1;
  const line = garage.lines!.findIndex(l => l.id === 'grip0');
  const player = { id: 0, position: [0,0,0], velocity: [0,0,0], health: 100, stance: 'mantle',
    vehicle: null, aiming: false, weapon: 'pistol', motion: newMotion(), yaw: 0 } as import('../../shared/types.ts').PlayerState;
  const chase = new ChaseCamera(), eye = new PerspectiveCamera(56,16/9,0.08,800);
  chase.own = true;
  let start = 0;
  for (let i = -60; i <= (at.lands-at.lip+1)*60; i++) {
    const t = at.lip+i/60, tick = 1+30*t;
    course.now = Math.ceil(tick);
    const pose = course.poseAt(truck,tick), yaw = Math.atan2(pose.r[6],pose.r[8]);
    const held = t < at.lands+0.35;
    player.position = toWorld(pose,[-0.35,0.73,2.2]);
    player.stance = held ? 'mantle' : 'stand';
    player.stunt = held ? {kind:'climb',on:line,t:i+60,n:0,u:0.3,face:yaw} : undefined;
    chase.others = {tick:course.now, vehicles:[{id:7,kind:'pickup',held:truck,position:pose.p,
      rotation:[0,Math.sin(yaw/2),0,Math.cos(yaw/2)],velocity:course.speedAt(truck,pose.p,tick)}]} as never;
    chase.guide = {at:toWorld(pose,[0,1.3,-0.3]),pull:0.9,wider:9,back:1.4,low:0.55};
    chase.yaw = yaw;
    chase.pitch = -0.12;
    chase.strikes(course,tick,player.position,1/60);
    // A nearby impact is predicted as the truck starts its descent.
    // The warning ends before the truck lands, while the hold would still be active.
    const secs = at.lip + 1.45 - t;
    if (secs > 0 && secs < 0.38) chase.strike = {secs, within: () => true} as never;
    chase.update(1/60,player,player.position,world,eye);
    if (i < 0) continue;
    const height = eye.position.y - player.position[1];
    if (i === 0) start = height;
    if (t <= at.lands) assert.ok(Math.abs(height-start) <= 1.5, `frame ${i}, lag ${height-start} m`);
    for (const v of [new Vector3(...pose.p).add(new Vector3(0,1,0)), ...[0.9,1.65].map(h => new Vector3(...player.position).add(new Vector3(0,h,0)))]) {
      v.project(eye);
      assert.ok(Math.max(Math.abs(v.x),Math.abs(v.y)) <= 0.8 && Math.abs(v.z) <= 1,
        `frame ${i} at ${t}s: ${v.x},${v.y}`);
    }
  }
});

test('a warning holds the walking shot but follows a floor falling under both boots', async () => {
  const { World } = await import('../../sim/world.ts'), { Course } = await import('../../shared/course.ts');
  for (const moving of [false, true]) {
    const world = new World(), lens = new PerspectiveCamera(56,16/9,0.08,100), chase = new ChaseCamera();
    const course = new Course({pieces:[{id:'lift',at:[0,20,0],blocks:[{at:[0,-0.1,0],half:[6,0.1,6]}],
      keys:[{t:1,move:[0,-7,0],ease:'linear'}]}]});
    world.install(course);
    const player = {id:0,position:[0,20,0],velocity:[0,0,0],health:100,stance:'stand',
      vehicle:null,aiming:false,weapon:'pistol',motion:newMotion(),yaw:0} as import('../../shared/types.ts').PlayerState;
    chase.own = true;
    chase.guide = {at:[0,20,-5],pull:0,wider:0,back:0};
    chase.pitch = -0.12;
    let start = 0;
    for (let i=-30;i<=60;i++) {
      course.now = 16 + Math.floor(i/2);
      if (moving) course.state.starts[0] = 16;
      player.position[1] = course.poseAt(0,16+i/2).p[1];
      chase.strikes(course,16+i/2,player.position,1/60);
      if (i>=0) chase.strike = {secs:0.25,within:()=>true} as never;
      chase.update(1/60,player,player.position,world,lens);
      if (i===0) start = lens.position.y;
      if (i>0) {
        const lag = lens.position.y-start + 20-player.position[1];
        assert.ok(Math.abs(lag)<(moving ? 1.5 : 0.01), `moving=${moving}, draw ${i}, lag ${lag}`);
      }
    }
  }
});
test('who sits down between a table and a bench keeps the lens at the height of his eyes, and who crouches takes it down', () => {
  const high = (stance: string, stunt?: object) => {
    const camera = new ChaseCamera(), at = [0, 0, 0] as [number, number, number], lens = { position: { fromArray() {} }, rotation: { set() {} }, fov: 70, updateProjectionMatrix() {}, updateMatrixWorld() {} } as never;
    const player = { id: 0, position: at, velocity: [0, 0, 0], health: 100, stance, stunt, vehicle: null, aiming: false, weapon: 'knife', motion: newMotion(), yaw: 0 } as never;
    Object.assign(camera, { course: { def: { lines: [{ id: 'bench' }, { id: 'seats', on: 'belt' }] } } }); camera.yaw = 0; camera.pitch = 0;
    for (let k = 0; k < 120; k++) camera.update(1 / 60, player, at, undefined as never, lens, null as never); return camera.position[1];
  };
  const stands = high('stand'), sits = high('crouch', { kind: 'squeeze', on: 0, u: 0.5, t: 9 }), low = high('crouch');
  assert.ok(Math.abs(stands - sits) < 0.01, `${stands.toFixed(2)} m standing, ${sits.toFixed(2)} m on the bench`); assert.ok(low < stands - 0.4);
  assert.equal(high('crouch', { kind: 'squeeze', on: 1, u: 0.5, t: 9 }), low, 'in the car of the wash nothing changes');
});

for (const hz of [20,30,60]) test(`the truck carrying a standing player never warns of a collision at ${hz} Hz`, async () => {
  const { World } = await import('../../sim/world.ts'), { Course, toWorld } = await import('../../shared/course.ts');
  const { garage } = await import('../../../content/missions/11-last-mile/garage.ts');
  const world = new World(), course = new Course(garage);
  world.install(course);
  const truck = course.piece('truck'), bed = course.piece('bed');
  course.state.starts[truck] = course.state.starts[bed] = 1;
  const player = { id:0, position:[0,0,0], velocity:[0,0,0], health:100, stance:'stand',
    vehicle:null, aiming:false, weapon:'pistol', motion:newMotion(), yaw:0 } as import('../../shared/types.ts').PlayerState;
  const chase = new ChaseCamera(), eye = new PerspectiveCamera(56,16/9,0.08,800);
  chase.down = { head:[0,1.65,0], hips:[0,0.92,0], falls:false, outer:[] };
  // On the last ramp the simulation advances the bed. He need not walk
  // at all, so the closing speed alone makes it look like a collision.
  for (let frame=0;frame<=hz*3;frame++) {
    const tick = 1+30*(34+frame/hz);
    course.now = Math.ceil(tick);
    const pose = course.poseAt(truck,tick), yaw = Math.atan2(pose.r[6],pose.r[8]);
    player.position = toWorld(pose,[-0.35,0.73,2.2]);
    const carrier = {id:7, kind:'pickup', held:truck, position:pose.p,
      rotation:[0,Math.sin(yaw/2),0,Math.cos(yaw/2)],velocity:course.speedAt(truck,pose.p,tick)};
    chase.others = {tick:course.now, vehicles:[carrier]} as never;
    chase.yaw = yaw;
    chase.pitch = 0.1;
    chase.strikes(course,tick,player.position,1/hz);
    chase.update(1/hz,player,player.position,world,eye);
    assert.equal(chase.culprit,null,`false warning at tick ${tick}`);
    if (frame === hz*3) {
      // An unrelated vehicle following exactly the same route still counts.
      chase.others = {tick:course.now, vehicles:[carrier,{...carrier,id:8,held:undefined}]} as never;
      chase.update(1/hz,player,player.position,world,eye);
      assert.equal((chase as ChaseCamera).culprit?.id,8);
    }
  }
});

for (const hz of [30,60,120]) test(`the final lens travels instead of cutting after clearance at ${hz} Hz`, async () => {
  const { World } = await import('../../sim/world.ts');
  const world = new World(), chase = new ChaseCamera(), lens = new PerspectiveCamera(56,16/9,0.08,800);
  const feet: [number,number,number] = [0,0,0];
  const player = { id:0, position:feet, velocity:[3,0,0], health:100, stance:'stand',
    vehicle:null, aiming:false, weapon:'knife', motion:newMotion(), yaw:0 };
  // Reproduce the instant 6.7 m change in the last clearance pass of
  // the falling mast. The three proposed spots are already free.
  let offset = 3.35;
  chase['clean'] = (_,eye) => {
    eye[0] = feet[0]+offset; eye[1] = 1.4; eye[2] = 5;
    return 0.08;
  };
  const draw = () => chase.update(1/hz,player as never,feet,world,lens);
  draw();
  for (const side of [-3.35,3.35]) {
    offset = side;
    for (let i=0;i<hz;i++) {
      const previous = lens.position.clone();
      feet[0] += 3/hz;
      draw();
      assert.ok(lens.position.distanceTo(previous)<=24/hz+1e-6);
      previous.x += 3/hz;
      assert.ok(lens.position.distanceTo(previous)<=21/hz+1e-6);
      const point = new Vector3(feet[0],1.25,0).project(lens);
      assert.ok(Math.max(Math.abs(point.x),Math.abs(point.y))<0.8);
    }
    assert.ok(Math.abs(lens.position.x-feet[0]-side)<0.01);
  }
  chase.resetImpacts();
  offset = -3.35;
  draw();
  assert.ok(Math.abs(lens.position.x-feet[0]-offset)<0.001);
});

test('a fast orbit round a moving player keeps the head and hips in the picture through a late frame', async () => {
  const { World } = await import('../../sim/world.ts');
  const world = new World(), chase = new ChaseCamera(), lens = new PerspectiveCamera(56,16/9,0.08,800);
  const feet: [number,number,number] = [0,0,0];
  const player = { id:0, position:feet, velocity:[7,0,0], health:100, stance:'stand',
    vehicle:null, aiming:false, weapon:'knife', motion:newMotion(), yaw:0 };
  chase.down = { hips:[0,0.91,0], head:[0,1.62,0], falls:false };
  let angle = 0;
  chase['clean'] = (_,eye) => {
    eye[0] = feet[0]+3.4*Math.sin(angle); eye[1] = 1.4; eye[2] = 3.4*Math.cos(angle);
    return 0.08;
  };
  const draw = (dt: number) => chase.update(dt,player as never,feet,world,lens);
  draw(1/60);
  for (let i=0;i<120;i++) {
    const dt = i === 24 ? 0.1 : i%3 ? 1/60 : 1/30;
    const previous = lens.position.clone();
    feet[0] += 7*dt;
    angle = Math.min(Math.PI,angle+dt*5);
    draw(dt);
    previous.x += 7*dt;
    assert.ok(lens.position.distanceTo(previous) <= 21*dt+1e-6);
    for (const y of [0.91,1.62]) {
      const v = new Vector3(feet[0],y,0).project(lens);
      assert.ok(Math.abs(v.z)<1 && Math.max(Math.abs(v.x),Math.abs(v.y))<0.8);
    }
  }
});

test('a warning ahead of a moving platform cannot leave the lens behind', async () => {
  const { World } = await import('../../sim/world.ts');
  const world = new World(), chase = new ChaseCamera(), lens = new PerspectiveCamera(56, 16/9, 0.08, 800);
  const feet: [number, number, number] = [0, 0, 0];
  // The wall moves with the platform. It is always within the lookahead
  // horizon, never within this step. A stationary lens has no warning.
  world.ray = (x, _y, z, dx, _dy, _dz, limit) => {
    const hit = dx > 0.8 && z > 3 ? (feet[0] + 0.58 - x) / dx : Infinity;
    world.distance = hit > 0 ? Math.min(limit, hit) : limit;
    return world.distance < limit ? 0 : -1;
  };
  chase.down = { hips: [0, 0.91, 0], head: [0, 1.62, 0], falls: false };
  for (const hz of [30, 60, 120]) {
    chase.resetImpacts();
    for (let i = 0; i <= hz; i++) {
      feet[0] = 9*i/hz;
      const eye: [number, number, number] = [feet[0], 1.55, 3.65];
      chase['travel'](world, 1/hz, feet, eye, 0, -0.08, 0, lens, true, 56, [0, 0]);
      assert.ok(Math.abs(eye[0] - feet[0]) < 0.5, `at ${hz} Hz, frame ${i}: ${eye[0]} vs ${feet[0]}`);
    }
  }
});
