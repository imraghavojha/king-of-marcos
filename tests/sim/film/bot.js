// A player who fights: backs away, keeps moving, shoots what is closest in front, dives out when closed in.
// Plain JavaScript without imports, so the same text runs in Node and inside the page.
export function makeBot() {
  let side = 1, stuck = 0, last = [0, 0], dive = 0, lookBack = 0, tick = 0, burst = 0;
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  // Returns turning in radians per tick, movement and buttons. Bits as in shared/types Button.
  return function bot(p, s, buttons, DEATH = 21) {
    tick++;
    const [x, y, z] = p.position;
    let best = -1, cost = 1e9, close = 0, ax = 0, az = 0;
    for (let i = 0; i < s.count; i++) {
      if (s.anim[i] === DEATH) continue;
      const dx = s.x[i] - x, dz = s.z[i] - z, d = Math.hypot(dx, dz);
      if (d > 45 || Math.abs(s.y[i] - y) > 4) continue;
      if (d < 7) { const w = 1 / (0.6 + d); ax += (dx / d) * w; az += (dz / d) * w; }
      if (d < 3.2) close++;
      // Turning round takes time, so what is in front counts as closer.
      const off = Math.abs(wrap(Math.atan2(-dx, -dz) - p.yaw)), c = d + off * (d < 3 ? 1.2 : 4);
      if (c < cost) { cost = c; best = i; }
    }
    const out = { turn: 0, tilt: 0, moveX: 0, moveY: 0, buttons: 0 };
    if (best < 0) { out.moveY = 0.7; out.turn = 0.01; return out; }
    const dx = s.x[best] - x, dz = s.z[best] - z, d = Math.hypot(dx, dz);
    // Hands are not machines: the aim wanders, more so while running.
    const sway = (Math.sin(tick * 0.137) + Math.sin(tick * 0.061 + 2)) * (0.035 + 0.12 / Math.max(2, d));
    const want = Math.atan2(-dx, -dz) + sway, off = wrap(want - p.yaw);
    if (Math.hypot(x - last[0], z - last[1]) < 0.02) stuck++; else stuck = Math.max(0, stuck - 1);
    last = [x, z];
    if (stuck > 14) { side = -side; stuck = 0; }
    if (dive > 0) {
      dive--;
      // Turn to the widest gap, then throw yourself into it.
      const away = wrap(Math.atan2(ax, az) - p.yaw);
      if (dive > 34) out.turn = Math.max(-0.35, Math.min(0.35, away));
      out.moveY = 1;
      out.buttons = buttons.sprint | (dive === 34 || dive === 33 ? buttons.dive : 0);
      return out;
    }
    if (close >= 4 && tick > lookBack) { dive = 42; lookBack = tick + 150; }
    out.turn = Math.max(-0.16, Math.min(0.16, off * 0.24));
    out.tilt = (Math.atan2(s.y[best] + 1.2 - (y + 1.55), d) - p.pitch) * 0.4;
    out.moveX = side * (d < 9 ? 1 : 0.6);
    out.moveY = d < 7 ? -1 : d > 16 ? 0.8 : 0;
    if (tick % 170 === 0) side = -side;
    if (d < 22) out.buttons |= d > 5 ? buttons.aim : 0;
    if (Math.abs(off) < 0.09 + 0.25 / d && d < 30) burst = 5;
    if (burst > 0 && !p.reloading) { burst--; if (tick % 24 < 9) out.buttons |= buttons.fire; }
    if (d < 1.6 && tick % 40 < 2) out.buttons |= buttons.melee;
    return out;
  };
}
