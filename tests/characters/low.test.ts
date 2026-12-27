// Men who kneel, sit, lie, swim or hang: their feet are not those of somebody who stands (motion/army.ts, motion/crowd.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { trackOf, treadOf } from '../../src/client/characters/motion/army.ts';
import { on } from '../../src/client/characters/motion/switch.ts';
import { load } from '../../tools/characters/contact/troop.ts';

const skip = !existsSync(fileURLToPath(new URL('../../assets/built/characters/army/army.bin.gz', import.meta.url))) ? 'the built army is not on this machine' : !on.ranks ? 'the switch is off' : false, DT = 1 / 60;
test('who kneels, sits or lies is as high as his clip has him, and who swims or hangs over an edge gets no standing feet', { skip }, () => {
  const d = load(), low = (d.clips as unknown as { name: string; skeleton?: number; loop: boolean; stride: number; seconds: number }[]).filter((c) => !c.skeleton && c.loop && !c.stride); let held = 0, free = 0;
  for (const c of low) { const lies = trackOf(d as never, c as never).lies, m = { alive: true, flags: 0, seatX: 0, seatY: 0, seatZ: 0, anim: 0, position: [0, 0, 0], clips: [], body: c, old: c, cycle: 0, oldCycle: 0, yaw: 0, vx: 0, vz: 0, outfit: { look: { height: 1 } }, staggerX: 0, staggerZ: 0, turn: 0 }; let down = 0, lock = 1; for (let i = 0; i < 60; i++) { m.cycle = i / 60 / c.seconds; const t = treadOf(d as never, m as never, 1, true, 0, { groundHeight: () => 0 }, DT, i === 0)!; down = Math.max(down, -t.out[10]); lock = t.out[15]; } if (lies) { free++; assert.ok(lock < 0.02, c.name); } else held++; assert.ok(down < 0.12, `${c.name}: ${down.toFixed(2)} m deeper than his clip`); }
  assert.ok(held > 40 && free >= 4 && free < 12, `${held} and ${free}`);
});
