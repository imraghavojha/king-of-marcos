// How the recorder's player behaves. Each runs in the page before every frame and returns a note for the log.
export const players = {
  /** Stands there and looks. */
  watch(g) { g.input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: g.view.pitch < 0.2 ? 0.02 : 0 }; const c = g.ctx.level.world.course, p = g.modules.find((m) => m.name === 'stage'); return `age ${c.age(0).toFixed(2)} taken ${c.taken.map((t) => t.length)} ready ${p.settled(g.ctx)}`; },
  /** Stands and looks straight ahead, for the wall of dust in content/missions/yard/gust.ts. */
  gust(g) { const l = g.ctx.local, c = g.ctx.level.world.course; if (!l) return 'waiting'; g.input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 }; return `age ${c.age(0).toFixed(2)} at ${[...l.position].map((v) => v.toFixed(2))} health ${l.state.health}`; },
  /** Looks about, shoots like a person, leaves those who cling alone, slides, runs for the gap, jumps, and watches it go. */
  tower(g) {
    const l = g.ctx.local, s = g.ctx.snapshot, c = g.ctx.level.world.course;
    if (!l || !s) return 'waiting';
    const p = l.state, me = l.position, age = c.age(0), step = c.state.gaze?.step ?? '', m = (g.__me ??= { t: 0, jumps: 0 }), B = { fire: 1, aim: 2, jump: 4, sprint: 8 }, v = s.soldiers;
    m.t++;
    let yaw = null, pitch = 0, moveX = 0, moveY = 0, want = 0, near = 26;
    const f = c.pose(0), brink = f.p[2] + f.r[7] * 24, over = me[2] < -264.1;
    if (step === 'first hit' || step === 'second hit') for (let i = 0; i < v.count; i++) {
      if (v.anim[i] === 21 || Math.abs(v.y[i] - me[1]) > 9 || Math.abs(v.x[i] - 1458) > 3.4) continue;
      const x = v.x[i] - me[0], z = v.z[i] - me[2], d = Math.hypot(x, z);
      if (d >= near || z > 0) continue;
      near = d; yaw = Math.atan2(-x, -z); pitch = Math.atan2(v.y[i] + 1.1 - me[1] - 1.5, d);
    }
    if (yaw !== null) { yaw += Math.sin(m.t * 0.11) * 0.03; pitch += Math.sin(m.t * 0.17) * 0.02; want |= near < 8 ? 0 : B.aim; if (m.t % 46 < 8) want |= B.fire; }
    // In the quiet he walks a few steps into the room.
    if (step === 'warning' && age > 1 && age < 2.4) moveY = 0.45;
    if (step === 'second hit' && m.t % 80 < 24) moveX = -0.5;
    if (!over && step === 'slide' && age > 18.6) { moveY = 1; want = B.sprint; if (me[2] - brink < 1.1 && !p.stunt && m.jumps < 3 && p.stance !== 'air') { want |= B.jump; m.jumps++; } }
    if (over) { want = 0; yaw = null; if (p.stunt) moveY = 1; }
    let turn = 0, nod = 0;
    if (yaw !== null) { const d = Math.atan2(Math.sin(yaw - g.view.yaw), Math.cos(yaw - g.view.yaw)); turn = Math.max(-0.07, Math.min(0.07, d * 0.2)); nod = Math.max(-0.035, Math.min(0.035, (pitch - g.view.pitch) * 0.18)); if (Math.abs(d) > 0.1) want &= ~B.fire; }
    g.input.scripted = { moveX, moveY, yaw: turn, pitch: nod };
    for (const b of Object.values(B)) if (want & b) { if (!g.input.isHeld(b)) g.input.press(b); } else g.input.release(b);
    return `${step} age ${age.toFixed(1)} ${p.stance}/${p.stunt?.kind ?? ''} hp ${p.health} at ${[me[0] - 1458, me[1] + 37.1, me[2] + 248].map((n) => n.toFixed(1))}`;
  },
  /** Gets in, drives, holds on, looks down, turns and shoots with one hand, climbs, and lets himself be pulled up. */
  deck(g) {
    const l = g.ctx.local, s = g.ctx.snapshot, c = g.ctx.level.world.course;
    if (!l || !s) return 'waiting';
    const p = l.state, me = l.position, step = c.state.gaze?.step ?? '', m = (g.__me ??= { t: 0, in: {} }), B = { fire: 1, aim: 2, sprint: 8, use: 128 }, car = s.vehicles[0], v = s.soldiers;
    m.t++; m.in[step] ??= m.t;
    
    let wx = 0, wz = 0, want = 0, yaw = null, pitch = 0;
    if (p.vehicle !== null) { g.input.scripted = { moveX: 0, moveY: step ? 0.5 : 0.75, yaw: 0, pitch: 0 }; for (const b of Object.values(B)) g.input.release(b); return `${step} driving ${car.position[2].toFixed(1)}`; }
    if (!step && car.held === undefined) { const x = car.position[0] - me[0], z = car.position[2] - me[2], d = Math.hypot(x, z); if (m.t > 45) { if (d > 2) { wx = x / d; wz = z / d; } else { m.at ??= m.t; if ((m.t - m.at) % 60 < 2) want = B.use; } } }
    if (p.stunt?.kind === 'climb' && p.stunt.on === 1) m.slab ??= m.t;
    const turned = m.slab ? (m.t - m.slab) / 30 : -1;
    if (p.stunt?.kind === 'climb' && turned > 0.7 && turned < 2.9) {
      let near = 99;
      for (let i = 0; i < v.count; i++) { if (v.anim[i] === 21) continue; const x = v.x[i] - me[0], z = v.z[i] - me[2], d = Math.hypot(x, z); if (d < near) { near = d; yaw = Math.atan2(-x, -z); pitch = Math.atan2(v.y[i] + 1.2 - me[1] - 1.5, d); } }
      if (yaw !== null) { want = B.aim; if (m.t % 15 < 4 && turned > 1.3) want |= B.fire; }
    } else if (p.stunt?.kind === 'climb' && step !== 'abyss' && step !== 'break') wz = 1;
    const at = g.view.yaw, moveX = wx * Math.cos(at) - wz * Math.sin(at), moveY = -wx * Math.sin(at) - wz * Math.cos(at);
    let turn = 0, nod = 0;
    if (yaw !== null) { const d = Math.atan2(Math.sin(yaw - at), Math.cos(yaw - at)); turn = Math.max(-0.16, Math.min(0.16, d * 0.25)); nod = Math.max(-0.06, Math.min(0.06, (pitch - g.view.pitch) * 0.25)); if (Math.abs(d) > 0.1) want &= ~B.fire; }
    g.input.scripted = { moveX, moveY, yaw: turn, pitch: nod };
    for (const b of Object.values(B)) if (want & b) { if (!g.input.isHeld(b)) g.input.press(b); } else g.input.release(b);
    return `${step} ${p.stance}/${p.stunt?.kind ?? ''} hp ${p.health} at ${[me[0] - 1436, me[1] + 37.1, me[2] + 250].map((n) => n.toFixed(1))}`;
  },
  /** Runs from them between the crates, hides in the corner and holds his breath, and leans on the door. */
  hunted(g) {
    const l = g.ctx.local, s = g.ctx.snapshot, c = g.ctx.level.world.course;
    if (!l || !s) return 'waiting';
    const p = l.state, me = l.position, x = me[0] - 1452, z = me[2] + 286, step = c.state.gaze?.step ?? '', v = s.soldiers, B = { sprint: 8, crouch: 16, use: 128 };
    let to = null, want = 0, face = null;
    if (step === 'run') { to = [[-1.7, 43.5], [-1.7, 40], [0.8, 30], [0.8, 26], [-0.2, 21.5], [-0.2, 16], [0, 1.2], [0, -2.5]].find((q) => z > q[1] + 0.3) ?? [0, -3]; want = B.sprint; }
    if (step === 'quiet') { to = z > -5.5 && x < 1 ? [0, -6] : x < 2.8 ? [3.2, -6] : x < 3.6 && z > -10 ? [3.2, -10.4] : x < 4.45 ? [4.9, -10.4] : [4.62, -8.9]; want = B.crouch; face = [0, -5]; for (let i = 0; i < v.count; i++) if (Math.hypot(v.x[i] - me[0], v.z[i] - me[2]) < 3.3) want |= B.use; }
    if (step === 'door') { to = x > 3.6 && z < -7 ? (z > -10.05 && x > 4.3 ? [4.7, -10.5] : [3.2, -10.3]) : z < -6.5 && x > 1 ? [3.2, -6] : z < -2 ? (x > 1 ? [0, -6] : [0, -1.6]) : [0, 0.8]; }
    const there = !to || Math.hypot(to[0] - x, to[1] - z) < 0.4, look = there ? face : to, at = g.view.yaw;
    const d = look ? Math.atan2(-(look[0] - x), -(look[1] - z)) - at : 0, turn = Math.atan2(Math.sin(d), Math.cos(d));
    let moveX = 0, moveY = 0;
    if (!there) { const n = Math.hypot(to[0] - x, to[1] - z), wx = (to[0] - x) / n, wz = (to[1] - z) / n; moveX = wx * Math.cos(at) - wz * Math.sin(at); moveY = -wx * Math.sin(at) - wz * Math.cos(at); }
    g.input.scripted = { moveX, moveY, yaw: Math.max(-0.12, Math.min(0.12, turn * 0.2)), pitch: 0 };
    for (const b of Object.values(B)) if (want & b) { if (!g.input.isHeld(b)) g.input.press(b); } else g.input.release(b);
    return `${step} ${p.stance} hp ${p.health} ${JSON.stringify(p.play ?? {})} at ${x.toFixed(1)},${z.toFixed(1)}`;
  },
};
