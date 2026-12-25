// People on the bed of a pickup, and tyres that are shot. Rules in src/sim/bed.ts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { car as tyres } from '../../../src/shared/car.ts';
import { FIELDS } from '../../../src/shared/car-grid.ts';
import { Button as B, type InputFrame, type SimEvent, type Vec3 } from '../../../src/shared/types.ts';
import { punctures } from '../../../src/sim/bed.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, config } from '../arenas.ts';

const at = (name: string) => FIELDS.findIndex(([n]) => n === name), L = at('looseL'), FLAT = at('flat');
const still: InputFrame = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
/** Three people in a pickup at 15 m/s. The third stands on the bed. */
function ride(driver: Partial<InputFrame>, third: Partial<InputFrame>, ticks: number, speed = 15) {
  const old = tyres.on; tyres.on = true;
  try {
    const g = new Game(config(1, 3), { mission: arena({ setup: [{ vehicle: 'pickup', at: [0, 0, 0] }] }) }), v = g.s.vehicles[0], log: SimEvent[] = [];
    g.s.players.forEach((p, i) => { p.vehicle = 0; p.stance = 'driving'; v.occupants[i] = p.id; });
    v.speed = v.driveSpeed = speed; v.velocity = [0, 0, -speed];
    let warned = -1, gone = -1;
    for (let t = 0; t < ticks; t++) {
      g.input(0, { ...still, seq: t + 1, ...driver }); g.input(2, { ...still, seq: t + 1, ...third });
      g.tick(); log.push(...structuredClone(g.events));
      if (warned < 0 && log.some((e) => e.type === 'body' && e.player && e.what === 'shove' && e.cause === 'vehicle')) warned = t;
      if (gone < 0 && g.s.players[2].vehicle === null) gone = t;
    }
    return { g, v, warned, gone, him: g.s.players[2] };
  } finally { tyres.on = old; }
}
const bend = { moveX: 1, moveY: 0.7 }, aims = { buttons: B.aim };

test('who aims on the bed in a long hard bend is thrown, and is warned a second before', () => {
  const r = ride(bend, aims, 240);
  assert.ok(r.warned > 0, 'he is told'); assert.ok(r.gone > 0, 'he goes');
  assert.ok((r.gone - r.warned) / 30 > 0.8, `only ${((r.gone - r.warned) / 30).toFixed(2)} s between the tell and the fall`);
  assert.ok(r.him.health > 0 && r.him.health < 100, `health ${r.him.health}`);
  assert.equal(r.v.occupants.length, 2);
});
test('who holds on stays, in the same bend', () => { assert.equal(ride(bend, {}, 240).gone, -1); });
test('three ways out after the tell: he lets go of the aim, he ducks, the driver opens the corner', () => {
  const { warned } = ride(bend, aims, 240);
  for (const out of ['aim', 'duck', 'driver'] as const) {
    const old = tyres.on; tyres.on = true;
    try {
      const g = new Game(config(1, 3), { mission: arena({ setup: [{ vehicle: 'pickup', at: [0, 0, 0] }] }) }), v = g.s.vehicles[0];
      g.s.players.forEach((p, i) => { p.vehicle = 0; p.stance = 'driving'; v.occupants[i] = p.id; });
      v.speed = v.driveSpeed = 15; v.velocity = [0, 0, -15];
      for (let t = 0; t < 240; t++) {
        // Half a second to notice it.
        const after = t > warned + 15;
        g.input(0, { ...still, seq: t + 1, ...(after && out === 'driver' ? { moveY: 0.3 } : bend) });
        g.input(2, { ...still, seq: t + 1, buttons: after && out === 'aim' ? 0 : after && out === 'duck' ? B.aim | B.crouch : B.aim });
        g.tick();
      }
      assert.equal(g.s.players[2].vehicle, 0, out); assert.equal(v.chassis![L], 0, `${out}: he stands firm again`);
    } finally { tyres.on = old; }
  }
});
test('quiet driving throws nobody, whatever he does', () => { assert.equal(ride({ moveX: 0.35, moveY: 0.6 }, aims, 300, 10).gone, -1); });
test('a shot tyre is flat for everybody, only when the shot meets it, and pulls the car that way', () => {
  const old = tyres.on; tyres.on = true;
  try {
    const g = new Game(config(1, 2), { mission: arena({ setup: [{ vehicle: 'pickup', at: [0, 0, 0] }] }) }), v = g.s.vehicles[0];
    g.tick();
    const shoot = (from: Vec3, to: Vec3) => { const d = to.map((x, i) => x - from[i]), n = Math.hypot(...d); g.events.length = 0; g.events.push({ type: 'shot', shooter: 99, weapon: 'pistol', origin: from, direction: d.map((x) => x / n) as Vec3, seed: 1 }); punctures(g); g.events.length = 0; };
    shoot([-8, 1.6, -1.67], [-0.83, 1.4, -1.67]); assert.equal(v.chassis![FLAT], 0, 'over the wheel');
    shoot([-8, 0.5, -1.67], [-0.83, 0.37, -1.67]); assert.equal(v.chassis![FLAT], 1, 'the front one on the left, and not the one behind it');
    v.occupants = [g.s.players[0].id]; g.s.players[0].vehicle = 0; g.s.players[0].stance = 'driving'; v.speed = v.driveSpeed = 14;
    for (let t = 0; t < 90; t++) { g.input(0, { ...still, seq: t + 1, moveY: 1 }); g.tick(); }
    assert.ok(v.speed > 8, `it still drives, at ${v.speed}`); assert.ok(v.position[0] < -0.3, `it pulls to the flat side: ${v.position[0]}`);
  } finally { tyres.on = old; }
});
