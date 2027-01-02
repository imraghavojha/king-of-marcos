// A door somebody opens opens: it is whole, nobody hears it break, it moves on its hinge or up in its rails and not in one jump, it goes through no wall, hurts nobody who stands in its
// way, and afterwards one can walk through. The real game with the key held.
import test from 'node:test';
import assert from 'node:assert/strict';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { Button, type Vec3 } from '../../src/shared/types.ts';

interface Door { mission: string; act: string; prop: string; /** Used before. */ first?: string; /** What of the story is over by then, as counters. */ over?: string[]; leaves: string[]; /** What keeps it shut, if the leaves are not panels of a house themselves: building and panel. */ shut?: [number, number][]; /** Where somebody stands in the way of the leaves, if the prop lies a step before the door. */ inside?: Vec3; /** Where he stands, and where he wants to go. */ from: Vec3; to: Vec3 }
const DOORS: Door[] = [
  { mission: '15-open-gym', act: 'ready', prop: 'gateCourt', leaves: ['courtLeaf0', 'courtLeaf1'], from: [-1088.35, 21.09, 71.35], to: [-1085.3, 21.09, 68.2] },
  { mission: '15-open-gym', act: 'ready', prop: 'gateEast', leaves: ['eastLeaf0', 'eastLeaf1'], from: [-1060.2, 21.09, 122.3], to: [-1056.6, 21.09, 124.8] },
  // The gate slides in front of the fixed piece of fence beside it: two metres are open then, and there one goes through.
  { mission: '06-home-court', act: 'pens', prop: 'cell/NW', leaves: ['penNW'], from: [597.66, -36.05, 75.78], to: [594.56, -36.05, 75.78] },
  { mission: '06-home-court', act: 'pens', prop: 'cell/SW', leaves: ['penSW'], from: [598.15, -36.05, 86.95], to: [595.05, -36.05, 86.95] },
  { mission: '06-home-court', act: 'pens', prop: 'cell/NE', leaves: ['penNE'], from: [599.19, -36.05, 71.39], to: [602.29, -36.05, 71.39] },
  { mission: '06-home-court', act: 'pens', prop: 'cell/SE', leaves: ['penSE'], from: [599.83, -36.05, 91.00], to: [602.93, -36.05, 91.00] },
  { mission: '09-top-down', act: 'door', prop: 'door', first: 'bar', leaves: ['nineLeaf0', 'nineLeaf1'], shut: [[90041, 0]], inside: [153.02, -3.73, 53.94], from: [151.45, -3.73, 55.58], to: [153.32, -3.73, 53.23] },
  { mission: '10-epiphany', act: 'court', prop: 'waiting', over: ['mo', 'mo/go', 'mo/done'], leaves: ['waitingLeaf'], shut: [[130012, 0]], from: [-171.3, -25.34, 717.95], to: [-166.6, -25.34, 717.9] },
  { mission: '12-quiet-floor', act: 'door', prop: 'exit', first: 'cable', leaves: ['exitLeaf0', 'exitLeaf1'], shut: [[120001, 0]], from: [-409.7, 3.18, 60.2], to: [-410.2, 3.18, 56.2] },
];
for (const d of DOORS) for (const stands of [false, true]) test(`${d.mission.slice(0, 2)} ${d.prop} ${stands ? 'shoves whoever stands before it aside' : 'opens, whole, and he walks through'}`, { timeout: 120_000 }, async () => {
  const { mission, ...level } = (await levelFor(d.mission))(), g = new Game({ mission: d.mission, seed: 4, players: [0, 1].map((id) => ({ id, character: 'raghav' as const, name: '' })) }, { ...level, mission });
  startAt(g, d.act); g.runtime.act({ director: false });
  const w = g.world, c = w.course!, prop = g.runtime.prop(d.prop)!, ids = d.leaves.map((id) => c.piece(id)), [p, q] = g.s.players, panels = d.shut?.map(([b, n]) => w.panelBase(b)! + n) ?? ids.flatMap((i) => c.taken[i].map((n) => w.panelBase(c.def.pieces![i].from!.building)! + n));
  if (d.first) { const k = g.s.props.findIndex((o) => o.id === d.first); g.s.props[k].active = true; g.runtime.activate(k); }
  for (const k of d.over ?? []) g.s.counters[k] = 1;
  // The key for it is not asked here.
  prop.active = true;
  assert.equal(panels.length, d.shut?.length ?? d.leaves.length, 'one panel for each leaf'); assert.ok(panels.every((i) => w.hp[i] > 0), 'it is shut before');
  const at = prop.position, out: Vec3 = [at[0] + (d.to[0] - at[0]) * 0.28, 0, at[2] + (d.to[2] - at[2]) * 0.28], put = (o: typeof p, v: Vec3) => { o.position = [v[0], w.groundHeight(v[0], v[2], at[1]), v[2]]; o.velocity = [0, 0, 0]; o.vehicle = null; };
  put(p, d.from); put(q, stands ? d.inside ?? out : [d.from[0] * 2 - at[0], 0, d.from[2] * 2 - at[2]]);
  let most = 0, began = -1, last = ids.map((i) => c.poseAt(i, g.s.time)), deep = '', seq = g.s.time, ended = 0;
  const broke: string[] = [];
  for (let t = 0; t < 30 * 9; t++) {
    const open = g.runtime.used(d.prop), goal = d.to, walk = began >= 0 && t > began + 55, yaw = Math.atan2(-((walk ? goal[0] : at[0]) - p.position[0]), -((walk ? goal[2] : at[2]) - p.position[2]));
    const there = Math.hypot(goal[0] - p.position[0], goal[2] - p.position[2]) < 0.6; if (there && !ended) ended = t;
    g.input(0, { seq: ++seq, moveX: 0, moveY: walk && !ended ? 1 : 0, yaw, pitch: 0, weaponSlot: 0, buttons: open ? 0 : Button.use });
    g.input(1, { seq, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 });
    // Nobody of theirs: what hurts here is the door.
    g.s.army.hp.fill(0); const { events } = g.tick();
    for (const e of events) if (e.type === 'collapse' || e.type === 'panelBreak') for (const n of e.type === 'collapse' ? e.panels : [e.panel]) if (panels.includes(w.panelBase(e.building)! + n)) broke.push(`${e.type} ${n} at ${t}`);
    ids.forEach((i, k) => {
      const now = c.poseAt(i, g.s.time), b = c.def.pieces![i].blocks[0], far = Math.hypot(...now.p.map((v, n) => v - last[k].p[n])), turn = Math.acos(Math.max(-1, Math.min(1, now.r[0] * last[k].r[0] + now.r[2] * last[k].r[2])));
      if (far + turn > 0.002 && began < 0) began = t;
      most = Math.max(most, far + turn * b.half[0] * 2); last[k] = { p: [...now.p], r: [...now.r] } as typeof now;
      if (!c.begun(i) || deep) return;
      // Through no wall, but for its hinge and the rails it runs up in.
      if (turn > 0.002) for (const u of [-0.8, -0.4, 0, 0.4, 0.98]) for (const v of [-0.8, 0, 0.9]) {
        const s = Math.sign(b.at[0]) || 1, l = [b.at[0] + s * u * b.half[0], b.at[1] + v * b.half[1], 0], x = [0, 1, 2].map((n) => now.p[n] + now.r[n] * l[0] + now.r[3 + n] * l[1] + now.r[6 + n] * l[2]);
        for (const j of w.around(x[0], x[2], 1.5)) { const o = w.boxes[j]; if (!(w.hp[j] > 0) || panels.includes(j)) continue; const { center, half, yaw: a, opening } = o.panel, [dx, dz] = [x[0] - center[0], x[2] - center[2]], lx = dx * Math.cos(a) - dz * Math.sin(a), ly = x[1] - center[1], lz = dx * Math.sin(a) + dz * Math.cos(a);
          if (Math.abs(lx) < half[0] && Math.abs(ly) < half[1] && Math.abs(lz) < half[2] && !(opening && lx > opening[0] && lx < opening[2] && ly > opening[1] && ly < opening[3])) deep = `${d.leaves[k]} ${((t - began) / 30).toFixed(1)} s after it began is in ${o.panel.kind} ${j - w.panelBase(o.b)!} of ${o.b} at ${x.map((n) => n.toFixed(2))}`; }
      }
    });
  }
  assert.deepEqual(broke, []); assert.ok(began > 0, 'it moves'); assert.ok(most < 0.42, `${most.toFixed(2)} m in one tick`); assert.equal(deep, '');
  assert.ok(p.health === 100 && q.health === 100, `hurt: ${p.health} ${q.health}`); assert.ok(ended, `he stands at ${p.position.map((n) => n.toFixed(2))}, wants to ${d.to}`);
  for (const o of [p, q]) assert.ok(c.overlap(...o.position, 0.28, 1.29) < 0.05, 'in a leaf');
});
