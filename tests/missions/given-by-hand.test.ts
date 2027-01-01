import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import type { Vec3 } from '../../src/shared/types.ts';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { levelFor } from '../../tools/lab/level.ts';

// "Drink" means that he drinks. Whatever the key gives goes to him who pressed it (`{ give }`), and no bag or chest appears beside the thing. Every use of every
// act is pressed once by somebody who is hurt and has hardly a cartridge left. ONLY=02,16 looks at some missions.
/** Where something really comes to light that lay there before. */
const FINDS: Record<string, string> = {
  '01-quiet-hours box': 'the parcel box is full of parcels', '04-new-year life/hidden': 'it lay under the wagon', '07-high-water life/rope': 'the rope pulls a chest out of the mud',
  '01-quiet-hours life/nurse': 'what she has for the second player',
  '01-quiet-hours life/lamp': 'he has no gun in this act, so they lie there until he has one', '14-office-hours bell': 'the box of the man at the printer, five seconds after that was pressed',
};
const skip = existsSync('assets/built/city') ? false : 'the city is not built here: tools/cloud/setup.sh', only = process.env.ONLY?.split(',');
for (const id of CAMPAIGN as readonly string[]) if (!only || only.some((o) => id.startsWith(o)))
  test(`${id}: the key gives into the hand and not onto the ground`, { skip }, async () => {
    const level = await levelFor(id), wrong: string[] = [], tried = new Set<string>();
    for (const act of (level().mission.acts ?? level().mission.objectives).map((a) => a.id)) {
      const g = new Game({ mission: id, seed: 4, players: [{ id: 0, character: 'raghav', name: '' }] }, level());
      startAt(g, act);
      const p = g.s.players[0], rest = (n: number, at?: Vec3) => { for (let t = 0; t < n; t++) { p.health = 60; if (at) { p.position = [...at]; p.velocity = [0, 0, 0]; } g.tick(); } };
      rest(8);
      for (const [i, prop] of g.s.props.entries()) {
        const def = g.mission.props![i];
        if (!prop.active || def.via !== 'use' || def.heavy || def.hold || tried.has(prop.id) || g.runtime.id !== act) continue;
        tried.add(prop.id);
        const at: Vec3 = [prop.position[0] + 0.9, 0, prop.position[2]]; at[1] = g.world.groundHeight(at[0], at[2], prop.position[1] + 0.3);
        rest(1, at);
        const before = new Set(g.s.pickups);
        // With full pockets the cartridges lie there for later, so his are empty.
        const k = g.s.kit[0]; p.reserve = p.ammo = 0; k.spare = k.spare.map(() => 0); delete p.pack;
        g.runtime.activate(i); rest(12, at);
        // The next act has begun with it, and puts its own supplies where they belong.
        if (g.runtime.id !== act) break;
        for (const q of g.s.pickups) if (!before.has(q) && !q.loose && (q.reward === 'heal' || q.reward === 'ammo') && Math.hypot(q.position[0] - prop.position[0], q.position[2] - prop.position[2]) < 5 && !FINDS[`${id} ${prop.id}`]) wrong.push(`${act}: "${def.says ?? prop.id}" (${prop.id}) puts ${q.reward} on the ground`);
      }
    }
    assert.ok(tried.size > 1, 'hardly anything was pressed'); assert.deepEqual(wrong, []);
  });
