// What the recorder's player does once the scene has let go. Each step walks to `to`, or stands for `wait` seconds, looking at `look`.
export const walks = {
  // Mission 4, from the cell to the grass. He rattles the bars and shoves the boards, which is how a player shortens the wait.
  tunnel: [
    { wait: 0.4 }, { to: [1348.65, -216.72] },
    { press: 128, times: 8, look: [1348.1, -35.01, -217.05] },
    { wait: 0.6 },
    { to: [1347.14, -216.0] },
    { to: [1346.32, -214.67] },
    { to: [1348.02, -202.99] },
    { to: [1349.4, -192.08] },
    { to: [1350.1, -184.5] },
    { to: [1343.63, -183.15] },
    { to: [1334.03, -181.76] },
    { wait: 5, look: [1332.74, -34.71, -181.57] },
    { press: 128, times: 8, look: [1332.74, -34.71, -181.57] },
    { wait: 0.8 },
    { to: [1330.17, -181.19] },
    { wait: 3, look: [1245.89, -27.21, -188.14] },
  ],
  // Mission 14, the talk at the bench: honest answers, one look at the tank while the master's back is turned, the gun on the right, a nod.
  // --mission 14-office-hours --query act=forge
  bench: [
    { hears: 'Come here', look: [-651.6, -3.5, 222.4] }, { to: [-652.3, 231.5] }, { to: [-650.9, 230.2] }, { to: [-649.7, 228.3] }, { to: [-650.4, 226.6] }, { to: [-651.7, 225.2] }, { hears: 'Are you smiths', look: [-651.6, -3.5, 222.4] }, { wait: 1.6, look: [-651.6, -3.5, 222.4] }, { shake: 1.9, look: [-651.6, -3.5, 222.4] },
    { hears: 'for my scholar', look: [-651.6, -3.5, 222.4] }, { wait: 1.4, look: [-651.6, -3.5, 222.4] }, { shake: 1.9, look: [-651.6, -3.5, 222.4] },
    { hears: 'look left', look: [-650, -3.6, 220.4] }, { wait: 2.4, look: [-650, -3.6, 220.4] }, { wait: 1.5, look: [-654.3, -3.9, 225.1] },
    { hears: 'I was gone', look: [-650, -3.6, 220.4] }, { wait: 1.6, look: [-650, -3.6, 220.4] }, { shake: 1.9, look: [-650, -3.6, 220.4] },
    { hears: 'Look at the handle', look: [-650, -3.6, 220.4] }, { wait: 1, look: [-648.3, -4.2, 223.9] }, { to: [-649.6, 224.9] }, { press: 128, times: 3, look: [-648.3, -4.2, 223.9] },
    { wait: 0.8, look: [-650, -4.2, 222.4] }, { press: 128, times: 3, look: [-650, -4.2, 222.4] }, { hears: 'You’re sure', look: [-650, -3.6, 220.4] }, { wait: 2, look: [-650, -3.6, 220.4] }, { nod: 1.9, look: [-650, -3.6, 220.4] },
    { wait: 5, look: [-652.5, -3.9, 222.5] }, { to: [-654, 231.5] }, { to: [-654.4, 239] }, { to: [-655, 247] }, { wait: 6, look: [-655, -4, 228] },
  ],
  balcony: [
    { wait: 0.3 }, { to: [3518.35, -294.2] }, { to: [3519.55, -293.25] }, { to: [3521.02, -294.67] }, { to: [3519.98, -295.9] }, { to: [3518.47, -297.36] }, { to: [3518.21, -298.53] }, { to: [3517.1, -299.75] },
    { wait: 6, look: [3501.2, -31.4, -316.2] }, { wait: 5, look: [3509.6, -24.0, -291.1] }, { wait: 6, look: [3460, -30, -411] },
  ],
  wake: [
    { wait: 1.6 },
    { to: [3516.35, -295.55], look: [3515.2, -24.0, -297.6] }, { wait: 1.8, look: [3515.2, -23.9, -297.6] },
    { to: [3518.35, -294.2] }, { to: [3519.55, -293.25] }, { to: [3521.02, -294.67] }, { wait: 0.8, look: [3524, -24.3, -292] },
    { to: [3519.98, -295.9] }, { to: [3518.47, -297.36] }, { to: [3518.21, -298.53] }, { to: [3517.1, -299.75] },
    { wait: 5.5, look: [3501.2, -31.4, -316.2] }, { wait: 3.4, look: [3509.6, -24.0, -291.1] }, { wait: 5, look: [3462, -30, -412] }, { wait: 3, look: [3490, -30, -330] },
  ],
};
/** Runs in the page before each frame. */
export function walker(steps) {
  const g = window.__game; g.__walk ??= { n: 0, t: 0, stuck: 0 }; const w = g.__walk, s = steps[w.n], l = g.ctx.local; if (!l) return 'waiting';
  const turnTo = (x, y, z, rate) => { const dx = x - l.position[0], dz = z - l.position[2], yaw = Math.atan2(-dx, -dz), pitch = y === null ? -0.05 : Math.atan2(y - l.position[1] - 1.6, Math.hypot(dx, dz)); let d = yaw - g.view.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); w.v = (w.v ?? 0) + (Math.max(-rate, Math.min(rate, d * 0.09)) - (w.v ?? 0)) * 0.16; return { yaw: w.v, pitch: (pitch - g.view.pitch) * 0.05, off: Math.abs(d) }; };
  if (!s) { g.input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 }; return 'done'; }
  // A button of the game (128 is use) pressed `times` times, twice a second, while he looks at something.
  if (s.press) {
    const beat = Math.floor(w.t * 30) % 15; if (beat === 6) g.input.press(s.press); if (beat === 9) g.input.release(s.press);
  }
  w.t += 1 / 30; let turn = { yaw: 0, pitch: 0, off: 0 }, moveY = 0, side = 0;
  if (s.to) {
    const far = Math.hypot(s.to[0] - l.position[0], s.to[1] - l.position[2]); turn = turnTo(s.to[0], s.look?.[1] ?? null, s.to[1], 0.06); moveY = turn.off > 1.1 ? 0 : Math.max(0.25, 1 - turn.off);
    // A door post in the way: a step to the side, once left and once right.
    if (Math.abs(far - (w.far ?? 99)) > 0.02 || turn.off > 1.1) { w.far = far; w.still = 0; } else w.still = (w.still ?? 0) + 1 / 30;
    if (w.still > 0.5) { side = Math.floor(w.still / 0.9) % 2 ? -1 : 1; moveY *= 0.4; }
    if (far < 0.35 || w.t > 16) { if (w.t > 16) w.stuck++; w.n++; w.t = 0; }
  } else {
    if (s.look) turn = turnTo(...s.look, 0.045);
    // A head that answers: three swings a second, on top of where he looks. The speed of the swing, not its place, goes into the input.
    const swing = s.nod || s.shake ? Math.cos(w.t * 7.5) * 0.05 : 0; if (s.nod) turn.pitch = swing * 0.8; if (s.shake) turn.yaw = swing * 1.3;
    // Until somebody has said it, at most forty seconds.
    const done = s.hears ? w.t > 40 || [...document.querySelectorAll('#ui *')].some((e) => e.children.length === 0 && e.textContent.includes(s.hears)) : w.t > (s.nod ?? s.shake ?? s.wait ?? s.times / 2);
    if (done) { if (s.hears && w.t > 40) w.stuck++; w.n++; w.t = 0; }
  }
  g.input.scripted = { moveX: side, moveY, yaw: turn.yaw, pitch: turn.pitch }; return `${w.n}${w.stuck ? ` stuck ${w.stuck}` : ''}`;
}
