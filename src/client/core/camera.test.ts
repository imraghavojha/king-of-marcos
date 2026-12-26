import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { ChaseCamera, CLIMBS } from './camera.ts';
import { follow } from './fallen.ts';
import { newMotion } from '../../shared/movement.ts';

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
test('after a fall the lens is behind him again when he can walk, though his body is still on its way up', () => {
  for (const [ticks, looks] of [[45, -0.12], [75, -0.12], [60, -1.1]]) {
    const camera = new ChaseCamera(), walks = new ChaseCamera(), lens = { position: { fromArray() {} }, rotation: { set() {} }, fov: 60, near: 0.08, updateProjectionMatrix() {}, updateMatrixWorld() {} } as never, player = { id: 0, position: [0, 0, 0], velocity: [0, 0, 0], health: 100, stance: 'stand', vehicle: null, aiming: false, weapon: 'knife', motion: newMotion(), yaw: 0, floored: 0 }; let most = 0;
    for (let k = -30; k < ticks * 2 + 40; k++) {
      const left = k < 0 ? 0 : Math.max(0, ticks - Math.floor(k / 2)), body = k >= 0 && k < ticks * 2 + 30; player.floored = left; for (const c of [camera, walks]) { c.yaw = 0; c.pitch = looks; }
      camera.down = { hips: [0, body ? 0.3 : 1, 0], head: [0, body ? 0.3 : 1.6, 0.6], falls: body }; walks.down = { hips: [0, 1, 0], head: [0, 1.6, 0], falls: false }; camera.update(1 / 60, player as never, [0, 0, 0], undefined as never, lens, null as never); walks.update(1 / 60, { ...player, floored: 0 } as never, [0, 0, 0], undefined as never, lens, null as never);
      const f = (camera as unknown as { fallen: { much: number } }).fallen; most = Math.max(most, f.much); if (k > 0 && !left) { assert.equal(f.much, 0, `${ticks} at ${k}`); assert.ok(Math.hypot(...camera.position.map((v, i) => v - walks.position[i])) < 0.25, `${ticks} at ${k}: ${camera.position.map((v) => v.toFixed(2))} and ${walks.position.map((v) => v.toFixed(2))}`); }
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
