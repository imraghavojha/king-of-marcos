// `owner` is what the lamp hangs from: the slab above it, not the one below, or it stays in the sky when the ceiling has gone.
// `top`: the height of that ceiling. Then rods reach up to it.
// Downlights are grouped by floor so that a dark or demolished storey has no active lamps.
export function ceiling(s, owner, rect, height, floor, skip = () => false, draw = true, top = 0) {
  // Commission at 1,250 cd, then trim each circuit for its finished ceiling height and wall reflectance.
  const factor =
    {
      'jc-kellam': floor < 2 ? 0.8 : floor > 35 ? 1.16 : 0.9,
      'dorm-tower': 0.95,
      'dorm-jackson': 0.82,
      'dorm-san-jacinto': 1.1,
    }[s.info.slug] ?? 1;
  const [x, y, X, Y] = rect,
    n = Math.max(1, Math.round((X - x) / 2.9)),
    m = Math.max(1, Math.round((Y - y) / 2.9));
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = x + ((i + 0.5) * (X - x)) / n,
        b = y + ((j + 0.5) * (Y - y)) / m;
      if (skip(a, b)) continue;
      const slab = owner(a, b);
      if (draw) {
        slab.global.box(a, b, height, 0.64, 1.24, 0.033, 'paint#a49d92', 1);
        if (top) for (const k of [-1, 1]) slab.global.box(a, b + k * 0.5, (top + height) / 2, 0.012, 0.012, top - height, 'steel#8f8d88', 60);
        slab.global.box(a, b, height - 0.022, 0.6, 1.2, 0.041, 'paint#f6f4e7!0.38', 1);
      }
      s.lights.push({
        position: s.world([a, b, height - 0.16]),
        candela: Math.round(1250 * factor),
        radius: 5.8,
        color: 0xfff6e8,
        direction: [0, -1, 0],
        angle: 1.29,
        softness: 0.25,
        floor: s.info.origin[1] + floor,
        panel: slab.id,
      });
    }
}
