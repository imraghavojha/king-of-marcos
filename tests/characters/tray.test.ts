// The soup tray of 3: it floated beside him through a turn and a roll. What is in both hands goes where the hands go, and nobody rolls with it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { play, type Row } from '../../tools/characters/keys.ts';
import { borne } from '../../src/client/core/borne.ts';
import { room, trays } from '../../content/missions/03-dine-in/places.ts';

/** Half the way between his palms, see players/tray.ts. */ const WIDE = 0.235;
const tray = trays[1], into = room(0, 0), dx = into[0] - tray[0], dz = into[2] - tray[2], far = Math.hypot(dx, dz), at = [tray[0] + (dx / far) * 1.1, -32.29, tray[2] + (dz / far) * 1.1] as [number, number, number];
const seen: ({ position: readonly number[]; yaw: number } | null)[] = [], look = () => { const b = borne.get(0); seen.push(b ? { position: [...b.position], yaw: b.yaw } : null); };
const rows: Row[] = await play({ mission: '03-dine-in', act: 'kitchen', at, yaw: Math.atan2(at[0] - tray[0], at[2] - tray[2]), keys: 'wait 4; e 0.3; wait 0.5; w 0.8 turn 120 0; w+x 0.2; w 0.3; space 0.1; wait 0.4', each: look });
// `each` runs before its tick: what it sees is the picture before.
const was = seen.slice(seen.length - rows.length + 1), carries = rows.map((r, i) => ({ r, b: was[i] ?? null })).filter(({ r, b }) => r.held === 'tray' && b), from = carries[0]?.r.t ?? 0;

test('he takes it with the key and has it in his hands', () => { assert.ok(carries.length > 40, `${carries.length} pictures with it`); });
test('both hands are under it in every picture, through the turn too', () => {
  for (const { r, b } of carries) if (r.t > from + 0.35) {
    // Each wrist by its own end of the tray: the palm lies under the edge, the wrist a hand's breadth away from it.
    const c = Math.cos(b!.yaw), n = Math.sin(b!.yaw);
    for (const k of [0, 1] as const) { const x = b!.position[0] + (k ? WIDE : -WIDE) * c, z = b!.position[2] - (k ? WIDE : -WIDE) * n, h = r.hand[k], off = Math.hypot(h[0] - x, h[1] - b!.position[1], h[2] - z); assert.ok(off < 0.16, `${k ? 'right' : 'left'} wrist ${off.toFixed(2)} m from its end of it at ${r.t.toFixed(2)} s`); }
  }
});
test('no hand jumps on it', () => {
  for (let i = 1; i < carries.length; i++) { const [a, c] = [carries[i - 1], carries[i]]; if (c.r.t < from + 0.35 || c.r.t - a.r.t > 0.04) continue;
    for (const k of [0, 1] as const) { const d = Math.hypot(...[0, 1, 2].map((j) => c.r.hand[k][j] - c.b!.position[j] - a.r.hand[k][j] + a.b!.position[j])); assert.ok(d < 0.07, `${k ? 'right' : 'left'} hand ${(d * 100).toFixed(0)} cm in one picture at ${c.r.t.toFixed(2)} s`); } }
});
test('with it he neither rolls nor hops, and it stays in his hands', () => {
  const pressed = rows.filter((r) => r.keys.includes('x') || r.keys === 'space'), after = rows.filter((r) => r.t >= pressed[0].t); assert.ok(pressed.length > 7);
  assert.deepEqual([...new Set(after.map((r) => `${r.stance} ${r.held}`))], ['stand tray']);
});
