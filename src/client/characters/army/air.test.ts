// Whoever loses the floor and falls less than a man's height ran on in the air until he was down.
import test from 'node:test';
import assert from 'node:assert/strict';
import { COMMAND_WORDS } from './compute.ts';
import { Man, pose } from './march.ts';
import { backup } from './standin.ts';
import { dressUp } from './outfit.ts';
import { lookOf } from '../../../shared/look.ts';
import type { SoldierView } from '../../../shared/types.ts';
import type { ClientContext } from '../../core/context.ts';

const data = backup(), commands = new Uint32Array(COMMAND_WORDS);
const view = (z: number, y: number) => ({ count: 1, id: [33], x: [0], y: [y], z: [z], yaw: [0], anim: [2], phase: [0], flags: [0], pose: [0] }) as unknown as SoldierView;
/** He runs to -z over this floor and falls as authority.ts lets him fall: 0.6 m/s more in every tick, as soon as more than 0.45 m are missing. */
function run(floor: (z: number) => number, speed = 4, hz = 60, seconds = 2.5) {
  const m = new Man(data, dressUp(data, lookOf('levy', 33)), 1, 0, 33), at: [number, number][] = [[0, floor(0)]];
  m.slot = 1; m.distance = 6;
  for (let k = 1, v = 0; k < seconds * 30 + 2; k++) {
    const z = (-k * speed) / 30, under = floor(z); let y = at[k - 1][1];
    if (y - under < (v ? .03 : .45)) { y = under; v = 0; } else { v += .6; y = Math.max(under, y - v / 30); if (y === under) v = 0; }
    at.push([z, y]);
  }
  const world = { floorBelow: (_x: number, z: number, most: number) => { const y = floor(z); return y <= most ? y : -99; }, groundHeight: (_x: number, z: number) => floor(z) };
  const out: { gap: number; air: boolean; gives: number; stride: number; clip: string }[] = [];
  for (let k = 0; k < seconds * hz; k++) {
    const t = (k / hz) * 30, i = Math.floor(t), a = at[i], b = at[i + 1];
    m.sample(view(b[0], b[1]), 0, view(a[0], a[1]), 0, t - i, 1 / hz, k === 0);
    pose({ data, commands }, m, 0, { world } as unknown as ClientContext, 1 / hz, k / hz, k === 0, true, 0);
    out.push({ gap: m.position[1] - floor(m.position[2]), air: m.airborne, gives: m.gives, stride: m.body.stride, clip: m.body.name });
  }
  return out;
}

test('nobody runs on in the air, and his knees give when he is down', () => {
  for (const hz of [30, 60, 120]) for (const deep of [.6, .9, 1.15]) {
    const s = run((z) => (z > -4 ? 0 : -deep), 4, hz), which = `${hz} Hz, ${deep} m: `;
    const falls = s.map((o, k) => (o.gap > .25 ? k : -1)).filter((k) => k >= 0), last = falls.at(-1)!;
    const ran = falls.filter((k) => s[k].stride).length / hz;
    assert.ok(falls.length && ran < .15, `${which}ran on for ${ran.toFixed(2)} of ${(falls.length / hz).toFixed(2)} s in the air`);
    const after = s.slice(last, last + hz * .4), bends = Math.max(...after.map((o) => o.gives));
    assert.ok(bends > .08 && bends < .24, `${which}knees gave ${bends.toFixed(3)} m`);
    assert.ok(s.slice(last + hz * .15).every((o) => !o.air) && s.at(-1)!.gives === 0 && s.at(-1)!.stride, `${which}he runs on when he is down`);
  }
});

test('a stair, a kerb and a steep way down are no fall', () => {
  for (const hz of [30, 60, 120]) for (const [name, floor] of [
    ['stair', (z: number) => Math.min(0, Math.floor((z + 4) / .28) * .18)],
    ['kerb', (z: number) => (z > -4 ? 0 : -.2)],
    ['slope', (z: number) => Math.min(0, (z + 4) * .7)]
  ] as [string, (z: number) => number][]) for (const speed of [1.4, 4, 5.5]) assert.ok(run(floor, speed, hz).every((o) => !o.air), `${name}, ${speed} m/s, ${hz} Hz`);
});
