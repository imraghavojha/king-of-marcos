// What goes through him in a fight: a blast, a heavy gun, a man who stands on top of him. Seen, over in half a second, and never in his way.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Shock } from './shock.ts';
import { AT, blast, LEGS, near, shaken } from '../../../../tools/characters/locomotion/shock.ts';

const D = 180 / Math.PI;
const goes = (does: (s: Shock) => void, seconds = 1, aims = 0) => { const s = new Shock(), out: { t: number; drop: number; nod: number; tip: number; turn: number; shrug: number }[] = []; does(s); for (let t = 0; t < seconds; t += 1 / 60) { s.step(1 / 60, aims); out.push({ t: t + 1 / 60, drop: s.drop * 100, nod: s.nod * D, tip: s.tip * D, turn: s.turn * D, shrug: s.shrug * 100 }); } return out; };
const most = (r: { [k: string]: number }[], k: string) => r.reduce((a, b) => (Math.abs(b[k]) > Math.abs(a) ? b[k] : a), 0);
test('a blast: knees, shoulders, head and chest, away from it, half as much at 20 m, over in 0.6 s', () => {
  const r = goes((s) => s.blast(8, 1.57)), far = goes((s) => s.blast(20, 1.57)); assert.ok(most(r, 'drop') > 4.5 && most(r, 'drop') < 7); assert.ok(most(r, 'shrug') > 3); assert.ok(most(r, 'nod') > 12 && most(r, 'nod') < 20); assert.ok(most(r, 'turn') < -10 && most(r, 'turn') > -16);
  { /* 0.1 s to its height was a jolt in two pictures (critic seven); now 0.18. */ const t = r.find((x) => x.drop > 4)!.t; assert.ok(t > 0.09 && t < 0.18, `${t} s`); } assert.ok(r.filter((x) => x.t > 0.65).every((x) => x.drop < 0.1)); assert.ok(Math.abs(most(far, 'drop') / most(r, 'drop') - 0.5) < 0.05); assert.equal(most(goes((s) => s.blast(40, 1)), 'drop'), 0);
});
test('one after the other they grow weaker, and nothing jumps', () => { const s = new Shock(), tops: number[] = []; let was = 0; for (let i = 0; i < 150; i++) { if (i % 48 === 0) { s.blast(8, 1); tops.push(0); } s.step(1 / 60, 0); tops[tops.length - 1] = Math.max(tops.at(-1)!, s.drop); assert.ok(Math.abs(s.drop - was) < 0.03, `${s.drop - was}`); was = s.drop; } assert.ok(tops[1] < tops[0] * 0.92 && tops[2] < tops[1] * 0.95, tops.join(' ')); });
test('a pump gun throws him back, a carbine does not', () => { assert.ok(most(goes((s) => s.shot(0.065)), 'tip') < -2); assert.equal(most(goes((s) => s.shot(0.011)), 'tip'), 0); });
test('on the whole body: running and aiming he feels it too, and is himself again after a second', () => {
  for (const l of ['jogs', 'sprints', 'aims']) { const r = shaken(LEGS[l], (a, t, first) => { blast(8, 1.57)(a, t, first); }).filter((x) => x.t > 0); assert.ok(Math.min(...r.map((x) => x.head)) < -6, `${l}: head`); assert.ok(r.filter((x) => x.t > 1.2 && x.t < 2).every((x) => Math.abs(x.head) < 2), `${l}: up again`); }
  const n = shaken(LEGS.stands, near(1.2)).filter((x) => x.t > 0.6); assert.ok(n.every((x) => x.chest > 13 && x.chest < 27), `${n[0].chest}`); assert.ok(AT > 1);
});
