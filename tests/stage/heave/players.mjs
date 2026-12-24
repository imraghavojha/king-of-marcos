// How the recorder's player behaves. Each runs in the page before every frame and returns a note for the log.
export const players = {
  /** Stands there and looks. */
  watch(g) { g.input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: g.view.pitch < 0.2 ? 0.02 : 0 }; const c = g.ctx.level.world.course, p = g.modules.find((m) => m.name === 'stage'); return `age ${c.age(0).toFixed(2)} taken ${c.taken.map((t) => t.length)} ready ${p.settled(g.ctx)}`; },
  /** Shoots like a person, keeps out of the way until it tips, runs for the gap, jumps, and looks back. */
  tower(g) {
    const l = g.ctx.local, s = g.ctx.snapshot, w = g.ctx.level.world, c = w.course;
    if (!l || !s) return 'waiting';
    const p = l.state, me = l.position, age = c.age(0), m = (g.__me ??= { t: 0, jumps: 0 }), B = { fire: 1, aim: 2, jump: 4, sprint: 8 }, v = s.soldiers;
    m.t++;
    let yaw = null, pitch = 0, moveX = 0, moveY = 0, want = 0, near = 26;
    for (let i = 0; i < v.count; i++) {
      if (v.anim[i] === 21 || Math.abs(v.y[i] - me[1]) > 9) continue;
      const x = v.x[i] - me[0], z = v.z[i] - me[2], d = Math.hypot(x, z);
      if (d >= near || (age > 8 && z > 1)) continue;
      near = d; yaw = Math.atan2(-x, -z); pitch = Math.atan2(v.y[i] + 1.1 - me[1] - 1.5, d);
    }
    const front = c.pose(0), brink = front.p[2] + front.r[7] * 24 + front.r[8] * 0, over = me[2] < -262.4;
    if (yaw !== null) { yaw += Math.sin(m.t * 0.11) * 0.035; pitch += Math.sin(m.t * 0.17) * 0.02; }
    if (!over && age > 11.2) { yaw = null; moveY = 1; want |= B.sprint; if (me[2] - brink < 1.1 && !p.stunt && m.jumps < 3 && p.stance !== 'air') { want |= B.jump; m.jumps++; } }
    else if (!over && age > 8.4 && yaw === null) moveY = 0.15;
    if (yaw !== null && !p.stunt?.kind?.startsWith('h')) { want |= near < 9 ? 0 : B.aim; if (m.t % 40 < (near < 8 ? 16 : 9)) want |= B.fire; }
    if (age < 8.4 && age > 4.2 && m.t % 70 < 26) moveX = 0.5;
    if (over) { moveX = moveY = 0; if (p.stunt) moveY = 1; want = 0; yaw = null; }
    let turn = 0, nod = 0;
    if (yaw !== null) { const d = Math.atan2(Math.sin(yaw - g.view.yaw), Math.cos(yaw - g.view.yaw)); turn = Math.max(-0.085, Math.min(0.085, d * 0.22)); nod = Math.max(-0.04, Math.min(0.04, (pitch - g.view.pitch) * 0.2)); if (Math.abs(d) > 0.12) want &= ~B.fire; }
    g.input.scripted = { moveX, moveY, yaw: turn, pitch: nod };
    for (const b of Object.values(B)) if (want & b) { if (!g.input.isHeld(b)) g.input.press(b); } else g.input.release(b);
    return `age ${age.toFixed(1)} ${p.stance}/${p.stunt?.kind ?? ''} hp ${p.health} at ${[me[0] - 1458, me[1] + 37.1, me[2] + 248].map((n) => n.toFixed(1))}`;
  },
};
