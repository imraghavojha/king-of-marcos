// Who is carried through the room while he strikes puts his feet down on the way instead of gliding (motion/army.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ANIMS } from '../../src/shared/constants.ts';
import { trackOf, treadOf } from '../../src/client/characters/motion/army.ts';
import { on } from '../../src/client/characters/motion/switch.ts';
import { load } from '../../tools/characters/contact/troop.ts';

const skip = !existsSync(fileURLToPath(new URL('../../assets/built/characters/army/army.bin.gz', import.meta.url))) ? 'the built army is not on this machine' : !on.ranks ? 'the switch is off' : false, DT = 1 / 60, HIGH = (ANIMS as readonly string[]).indexOf('attackHigh');
/** A second of a blow at a speed. Metres that feet slide which are down, and how often one is lifted. */
function strikes(v: number) {
  const d = load(), one = (anim: string, loop: boolean) => d.clips.find((c) => (c as unknown as { anim?: string }).anim === anim && !(c as unknown as { skeleton?: number }).skeleton && !c.unit && c.loop === loop && (!loop || c.stride > 0))!, blow = one('attackHigh', false), clips = [one('idle', true), one('walk', true), one('run', true)]; assert.ok(blow && clips[1] && clips[2]);
  const m = { alive: true, flags: 0, seatX: 0, seatY: 0, seatZ: 0, anim: HIGH, position: [0, 0, 0], clips, body: blow, old: clips[2], cycle: 0, oldCycle: 0.3, yaw: 0, vx: 0, vz: -v, outfit: { look: { height: 1 } }, staggerX: 0, staggerZ: 0, turn: 0 }, last: (number[] | null)[] = [null, null]; let slid = 0, steps = 0; const was = [true, true];
  for (let i = 0; i < 60; i++) {
    m.position[2] -= v * DT; m.cycle = i / 60; const t = treadOf(d as never, m as never, Math.min(1, i / 6), true, 0, { groundHeight: () => 0 }, DT, i === 0)!, c = Math.cos(t.hips), s = Math.sin(t.hips);
    for (const n of [0, 1]) { const x = t.out[n * 4], z = t.out[n * 4 + 1], at = [m.position[0] + x * c + z * s, m.position[2] - x * s + z * c], down = t.out[n * 4 + 2] < 0.012; if (i > 12 && down && was[n] && last[n]) slid += Math.hypot(at[0] - last[n]![0], at[1] - last[n]![1]); if (i > 12 && was[n] && !down) steps++; was[n] = down; last[n] = at; }
  }
  return { slid, steps };
}
test('who strikes on the run takes steps, and a foot that is down stands', { skip }, () => { for (const v of [1.5, 3, 4.4]) { const r = strikes(v); assert.ok(r.slid < v * 0.06, `${v} m/s: ${r.slid.toFixed(2)} m`); assert.ok(r.steps >= 2, `${v} m/s: ${r.steps} steps`); } });
test('who strikes on the spot keeps the feet of his blow', { skip }, () => { const d = load(), clips = [d.clips.find((c) => c.loop && c.stride > 0)!], blow = d.clips.find((c) => (c as unknown as { anim?: string }).anim === 'attackHigh' && !c.loop && !c.unit)!, m = { alive: true, flags: 0, seatX: 0, seatY: 0, seatZ: 0, anim: HIGH, position: [0, 0, 0], clips: [clips[0], clips[0], clips[0]], body: blow, old: blow, cycle: 0.5, oldCycle: 0.5, yaw: 0, vx: 0.2, vz: 0, outfit: { look: { height: 1 } }, staggerX: 0, staggerZ: 0, turn: 0 }; const t = treadOf(d as never, m as never, 1, true, 0, { groundHeight: () => 0 }, DT, true)!; assert.equal(t.strides, false); });
test('out of any stand into any blow his feet go in steps: none is dragged, none stays behind, and his hips do not drop', { skip }, () => {
  const d = load(), kind = d.clips as unknown as { anim?: string; skeleton?: number; loop: boolean; seconds: number }[], names = ANIMS as readonly string[], blows = kind.filter((c) => !c.skeleton && !c.loop && names.indexOf(c.anim ?? '') >= 5 && names.indexOf(c.anim ?? '') <= 10), stands = kind.filter((c) => !c.skeleton && c.loop && ['idle', 'brace', 'shieldWall'].includes(c.anim ?? '') && !trackOf(d as never, c as never).lies); assert.ok(blows.length > 5 && stands.length > 2);
  let drag = 0, down = 0, fast = 0, worst = '';
  for (const blow of blows) for (const stand of stands) {
    const m = { alive: true, flags: 0, seatX: 0, seatY: 0, seatZ: 0, anim: 0, position: [0, 0, 0], clips: [], body: stand, old: stand, cycle: 0.2, oldCycle: 0.2, yaw: 0, vx: 0, vz: 0, outfit: { look: { height: 1 } }, staggerX: 0, staggerZ: 0, turn: 0 }, run = (mix: number, first = false) => treadOf(d as never, m as never, mix, true, 0, { groundHeight: () => 0 }, DT, first)!; let last: number[] | null = null; const slid = [0, 0];
    for (let i = 0; i < 40; i++) run(1, i === 0); m.anim = names.indexOf(kind[kind.indexOf(blow)].anim!); m.body = blow; m.oldCycle = 0.2;
    for (let i = 0; i < 60; i++) { m.cycle = Math.min(1, i / 60 / blow.seconds); const t = run(Math.min(1, i / 8)), c = Math.cos(t.hips), s = Math.sin(t.hips), at = [0, 4].flatMap((k) => [t.out[k] * c + t.out[k + 1] * s, -t.out[k] * s + t.out[k + 1] * c, t.out[k + 2]]); down = Math.max(down, -t.out[10]);
      if (last) for (const n of [0, 1]) { const way = Math.hypot(at[n * 3] - last[n * 3], at[n * 3 + 1] - last[n * 3 + 1]); fast = Math.max(fast, way * 60); if (at[n * 3 + 2] < 0.012 && last[n * 3 + 2] < 0.012) { slid[n] += way; if (slid[n] > drag) { drag = slid[n]; worst = `${blow.anim} after ${stand.anim}`; } } } last = at; }
  }
  assert.ok(drag < 0.08, `${drag.toFixed(2)} m dragged, ${worst}`); assert.ok(down < 0.27, `hips ${down.toFixed(2)} m down`); assert.ok(fast < 9, `${fast.toFixed(1)} m a second`);
});
