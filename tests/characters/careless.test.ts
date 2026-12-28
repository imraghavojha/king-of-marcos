// In careless hands: the mouse is whipped, he reverses and jumps beside a wall, and the lens has to change sides. The picture never begins inside him, and
// where the lens comes right up to his head or chest he goes for it, whole, and comes back. Seen in the film of 28 December, mission 1, 19.55 to 19.75 s: the lens
// stepped aside for a wall and stood in him, and for eight pictures one saw his face and his shirt from within.
import assert from 'node:assert/strict';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { ChaseCamera } from '../../src/client/core/camera.ts';
import { direction } from '../../src/client/core/aim.ts';
import { AGAIN, Gone, OWN_TAKES, Self, SELF, skin, TAKES, WITHIN } from '../../src/client/core/near.ts';
import { settings } from '../../src/client/core/settings.ts';
import { guideOf } from '../../src/lab/adapter.ts';
import { Player, type Recording } from '../../src/lab/session.ts';
import type { PlayerState, Vec3 } from '../../src/shared/types.ts';
import type { World } from '../../src/sim/world.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Walker } from '../../tools/characters/locomotion/course.ts';
import { way } from '../../tools/characters/locomotion/inside.ts';
import { FROM, GAME, PICTURES, STEPS } from './careless.rows.ts';

/** He upright, as balls: head, chest, shoulders, hips. See players/outline.ts. */
const HIM = [0, 1.62, 0, 0.13, 0, 1.3, 0, 0.2, 0.22, 1.36, 0, 0.1, -0.22, 1.36, 0, 0.1, 0, 1, 0, 0.17];
const LOW = HIM.map((v, i) => (i % 4 === 1 ? v * 0.65 : v));
class Glass { p: Vec3 = [0, 0, 0]; r = [0, 0]; fov = 60; near = 0.08; aspect = 16 / 9; position = { fromArray: (a: number[]) => { this.p = [a[0], a[1], a[2]]; } }; rotation = { set: (x: number, y: number) => { this.r = [x, y]; } }; updateProjectionMatrix() {} updateMatrixWorld() {} }

/** One lens and what one sees of him through it. */
class Eyes {
  readonly camera = new ChaseCamera(); readonly glass = new Glass(); private readonly self = new Self();
  /** Seconds he was there and cut open, seconds in one go he was there with the lens right at him, longest time neither there nor gone, and what was worst. */
  open = 0; close = 0; half = 0; gone = 0; least = 9; note = ''; private now = 0; private mid = 0;
  draw(dt: number, p: PlayerState, at: Vec3, world: World, yaw: number, pitch: number, when: string, counts = true) {
    const { camera, glass: g } = this, low = p.stance === 'crouch', outer = low ? LOW : HIM, tall = low ? 0.65 : 1; settings.fov ||= 60;
    camera.yaw = yaw; camera.pitch = pitch; camera.down = { hips: [0, tall, 0], head: [0, 1.6 * tall, 0], falls: false, outer }; camera.update(dt, p, at, world, g as never, null);
    const far = (up: number) => Math.hypot(g.p[0] - at[0], g.p[1] - at[1] - up * tall, g.p[2] - at[2]), near = Math.min(far(1.3), far(1.62)), share = this.self.ask(far(1.3), far(1.62), skin(g.p, at, outer), p.aiming, dt); if (!counts) return;
    // How deep the plane on which the picture begins is in him, where he is in the picture.
    const f = direction(g.r[1], g.r[0]), rx = Math.cos(g.r[1]), rz = -Math.sin(g.r[1]), u = [-rz * f[1], rz * f[0] - rx * f[2], rx * f[1]], tan = Math.tan((g.fov * Math.PI) / 360); let cut = 0;
    for (let i = 0; i < outer.length; i += 4) { const d = [0, 1, 2].map((k) => at[k] + outer[i + k] - g.p[k]), r = outer[i + 3], deep = d[0] * f[0] + d[1] * f[1] + d[2] * f[2], reach = g.near * tan; if (Math.abs(deep - g.near) < r && Math.abs(d[0] * rx + d[2] * rz) - Math.sqrt(r * r - (deep - g.near) ** 2) < reach * 1.78 && Math.abs(d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) - Math.sqrt(r * r - (deep - g.near) ** 2) < reach) cut = Math.max(cut, r - (deep - g.near)); }
    this.least = Math.min(this.least, near); if (share === 1) this.gone += dt;
    if (cut > 0.005 && share < 1) { this.open += dt; this.note ||= `${when}: ${(cut * 100).toFixed(0)} cm inside him, lens ${near.toFixed(2)} m from him, picture from ${g.near.toFixed(2)} m`; }
    this.now = near < SELF && share < 1 && !p.aiming ? this.now + dt : 0; this.close = Math.max(this.close, this.now); this.mid = share > 0 && share < 1 ? this.mid + dt : 0; this.half = Math.max(this.half, this.mid);
  }
}
const person = (v: Partial<PlayerState>) => ({ id: 1, name: '', character: 'raghav', health: 100, stance: 'stand', aiming: false, weapon: 'carbine', vehicle: null, velocity: [0, 0, 0], yaw: 0, pitch: 0, ...v }) as unknown as PlayerState;

test('the lens that changes sides beside a wall never cuts him open (film 01-quiet-hours, 19.3 to 19.9 s)', async () => {
  // The walls as they stood then, after the blast of step 2354: the game is played again up to there. He goes as he went in the film, whatever changes in the game.
  const rec = JSON.parse(gunzipSync(Buffer.from(GAME, 'base64')).toString('utf8')) as Recording, player = new Player(rec, (await levelFor(rec.recipe.mission))()), { game } = player.session, eyes = new Eyes(); let had = PICTURES[0][0] - 0.025;
  while (!player.done && player.session.tick < FROM + STEPS.length - 1) {
    const { snapshot: s } = player.next(), step = player.session.tick - 1, a = STEPS[step - FROM], b = STEPS[step - FROM + 1]; if (!a || !b) continue;
    const guide = guideOf(game); eyes.camera.guide = guide && { ...guide, pull: 0 }; eyes.camera.army = s.soldiers; eyes.camera.others = s; const same = PICTURES.filter((q) => q[1] === step);
    for (const [i, [t]] of same.entries()) {
      const k = (i + 0.5) / same.length, m = (i: number) => a[i] + (b[i] - a[i]) * k;
      eyes.draw(t - had, person({ ...s.players[0], position: [b[0], b[1], b[2]], velocity: [b[3], b[4], b[5]], stance: b[8] ? 'air' : 'stand', aiming: false }), [m(0), m(1), m(2)], game.world, m(6), m(7), `${t.toFixed(2)} s`); had = t;
    }
  }
  if (process.env.TELL) console.log(`film: open ${eyes.open.toFixed(2)} s (${eyes.note}), least ${eyes.least.toFixed(2)}, gone ${eyes.gone.toFixed(2)}`);
  // Nor half gone for a picture and there again: the lens stayed 0.68 m from him.
  assert.equal(eyes.half, 0, `half gone for ${eyes.half.toFixed(2)} s`);
  assert.equal(eyes.open, 0, `cut open for ${eyes.open.toFixed(2)} s, first ${eyes.note}`); assert.ok(eyes.least > SELF, `${eyes.least.toFixed(2)} m from him`);
});
/** Whipped to and fro, turned right round, and still in between: radians past where he goes. */
const HANDS: Record<string, (t: number) => [yaw: number, pitch: number]> = {
  whips: (t) => [1.6 * Math.sin(t * 5) * (Math.sin(t * 0.9) > -0.3 ? 1 : 0), 0.35 * Math.sin(t * 3.1)], turns: (t) => [Math.PI * Math.round(t / 1.7) + 0.4 * Math.sin(t * 7), -0.2 + 0.4 * Math.sin(t * 1.3)], circles: (t) => [t * 2.6, 0.5 * Math.sin(t * 2.2)],
};
for (const [name, hand] of Object.entries(HANDS)) test(`careless hands in the hall and the flats of mission 1: ${name}`, { concurrency: true }, async () => {
  for (const crouch of [false, true]) {
    const { world, at, legs } = await way('arba'), w = new Walker([...at], 'raghav', 'carbine', legs, world as never), eyes = new Eyes(); let yaw = 0, n = 0;
    while (!w.done && w.seen.time < 60) { const s = w.step(1 / 60), dt = ++n % 3 ? 1 / 60 : 0; if (!dt) continue; const [turn, tip] = hand(s.time), to = s.yaw + turn; yaw += Math.max(-0.35, Math.min(0.35, to - yaw)); eyes.draw(n % 3 === 1 ? 2 / 60 : dt, crouch ? { ...s.state, stance: 'crouch' } : s.state, s.position, world as never, yaw, tip, `${s.time.toFixed(2)} s`, s.time > 0.7); }
    const text = `${crouch ? 'crouching' : 'standing'}: open ${eyes.open.toFixed(2)} s (${eyes.note}), close ${eyes.close.toFixed(2)}, gone ${eyes.gone.toFixed(2)}, half ${eyes.half.toFixed(2)}, least ${eyes.least.toFixed(2)}`; if (process.env.TELL) console.log(name, text);
    assert.ok(eyes.open === 0 && eyes.close <= OWN_TAKES + 0.035, text);
  }
});
test('he goes whole for a lens that comes up to his head, within 0.15 s, and comes back; at his shoulder he stays when he aims', () => {
  for (const speed of [1, 3]) { const self = new Self(); let t = 0, share = 0; for (let d = 1.4; d > 0.2; d -= speed / 60) { share = self.ask(d, d, d - 0.13, false, 1 / 60); if (share > 0 && share < 1) t += 1 / 60; if (d - 0.13 < 0.1) assert.equal(share, 1); } assert.ok(t <= OWN_TAKES + 1.01 / 60, `${t}`); for (let i = 0; i < 12; i++) share = self.ask(0.7, 0.7, 0.5, false, 1 / 60); assert.equal(share, 0); }
  const self = new Self(); for (let i = 0; i < 30; i++) assert.equal(self.ask(0.5, 0.31, 0.12, true, 1 / 60), 0);
});
test('somebody who runs at the lens is whole until he touches it, gone while he does, and back within two pictures after', () => {
  for (const speed of [3, 5, 7.5]) { const g = new Gone<string>(); for (let d = 6; d > -3; d -= speed / 60) { const far = Math.max(0, Math.abs(d) - 0.26), share = g.ask('a', g.soon('a', far, 1 / 60), 1 / 60), told = `${speed} m/s, ${d.toFixed(2)} m: ${share.toFixed(2)} gone`;
    if (far > WITHIN + speed * (TAKES + 1 / 60) + 0.01 && d > 0) assert.equal(share, 0, told); if (far < WITHIN - speed / 60) assert.ok(share > 0.95, told); if (d < 0 && far > AGAIN + speed * (TAKES + 1 / 60) + 0.01) assert.equal(share, 0, told); } }
  const g = new Gone<string>(); assert.equal(g.soon('a', 4, 1 / 60), 4); assert.equal(g.soon('a', 2, 1 / 60), 2, 'a cut is no run'); assert.ok(g.soon('a', 1.9, 1 / 60) < 1.9);
});
