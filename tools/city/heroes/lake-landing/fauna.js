// Metres, nose down +X. Profile rings share vertices so a moving highlight
// runs continuously from operculum to tail and across the shell.
import * as T from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function swimmer(turtle) {
  const parts = [];
  function loft(rings, n, shade) {
    const pos = [],
      col = [],
      index = [],
      c = new T.Color();
    for (let i = 0; i < rings.length; i++) {
      const [x, h, w, d, z = 0] = rings[i];
      for (let j = 0; j < n; j++) {
        const a = (j * Math.PI * 2) / n,
          y = Math.cos(a),
          s = Math.sin(a);
        pos.push(x, h + w * y, z + d * s);
        shade(c, x, y, s, i, j);
        col.push(c.r, c.g, c.b);
        if (i) {
          const t = i * n + j,
            k = i * n + ((j + 1) % n);
          index.push(t - n, k - n, t, k - n, k, t);
        }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    parts.push(g);
  }
  function detail(x, y, z, w, h, d, hex, n = 7, angle = 0) {
    const g = new T.SphereGeometry(1, n, 5),
      c = new T.Color(hex);
    g.scale(w, h, d);
    g.rotateY(angle);
    g.translate(x, y, z);
    const colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    parts.push(g);
  }
  // Webbing between fin rays, with a darker edge near the body.
  function fin(root, outer, base, tip) {
    const positions = [],
      colors = [],
      index = [];
    for (const [i, v] of outer.entries()) {
      positions.push(...root[i], ...v);
      colors.push(...new T.Color(base).toArray(), ...new T.Color(tip).toArray());
      const t = i * 2;
      if (i) index.push(t - 2, t - 1, t, t, t - 1, t + 1, t, t - 1, t - 2, t + 1, t - 1, t);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    g.setIndex(index);
    const flat = g.toNonIndexed();
    flat.computeVertexNormals();
    parts.push(flat);
    g.dispose();
  }
  if (!turtle) {
    const bands = [
      [-0.174, 0.003, 0.009, 0.003],
      [-0.138, 0.002, 0.016, 0.009],
      [-0.089, 0.008, 0.031, 0.018],
      [-0.044, 0.006, 0.046, 0.027],
      [0.007, 0.003, 0.052, 0.032],
      [0.054, 0.004, 0.05, 0.033],
      [0.085, 0.005, 0.044, 0.03],
      [0.109, 0.006, 0.036, 0.026],
      [0.139, 0.001, 0.026, 0.019],
      [0.162, -0.006, 0.013, 0.009],
      [0.169, -0.006, 0.001, 0.001],
    ];
    const profile = [];
    for (let i = 0; i < bands.length - 1; i++)
      for (let t = 0; t < 3; t++) profile.push(bands[i].map((a, k) => a + ((bands[i + 1][k] - a) * t) / 3));
    profile.push(bands.at(-1));
    loft(profile, 18, (c, x, y, s, i, j) => {
      c.setHex(y > 0.56 ? 0x384a39 : y < -0.4 ? 0xaebba4 : 0x748575);
      if (Math.abs(y - 0.14) < 0.15 && x < 0.081) c.setHex(0x374636);
      c.multiplyScalar(0.93 + 0.13 * Math.sin(i * 2.1 + j * 0.8) + 0.08 * Math.cos(i * 0.89));
      if (i === 18 && Math.abs(y) < 0.64) c.multiplyScalar(0.37);
    });
    fin(
      [
        [-0.145, -0.013, 0],
        [-0.146, -0.007, 0],
        [-0.15, 0.005, 0],
        [-0.146, 0.013, 0],
        [-0.146, 0.017, 0],
      ],
      [
        [-0.214, -0.045, 0.005],
        [-0.198, -0.019, 0],
        [-0.192, 0.004, 0],
        [-0.208, 0.032, 0],
        [-0.219, 0.049, -0.003],
      ],
      0x3e4735,
      0x958565,
    );
    fin(
      [
        [-0.115, 0.023, 0],
        [-0.078, 0.037, 0],
        [-0.043, 0.05, 0],
        [0.02, 0.053, 0],
        [0.064, 0.047, 0],
      ],
      [
        [-0.132, 0.039, 0],
        [-0.094, 0.068, 0],
        [-0.049, 0.066, 0],
        [0.013, 0.082, 0],
        [0.052, 0.068, 0],
      ],
      0x354934,
      0x81947b,
    );
    for (const q of [-1, 1]) {
      detail(0.109, 0.013, 0.024 * q, 0.0095, 0.008, 0.0032, 0xbea46c);
      detail(0.111, 0.013, 0.026 * q, 0.0057, 0.0059, 0.0029, 0x15201e);
      detail(0.112, 0.016, 0.028 * q, 0.0019, 0.0016, 0.001, 0xf3f0ca);
      fin(
        [
          [0.059, 0.001, 0.032 * q],
          [0.065, -0.012, 0.031 * q],
          [0.073, -0.021, 0.026 * q],
        ],
        [
          [-0.016, -0.014, 0.057 * q],
          [0.004, -0.035, 0.055 * q],
          [0.041, -0.042, 0.04 * q],
        ],
        0x515c47,
        0x8f946b,
      );
      detail(0.15, -0.008, q * 0.013, 0.015, 0.0016, 0.0017, 0x272f25, 6, 0.31 * q);
    }
  } else {
    // Slightly flattened oval carapace with a flared, serrated marginal rim.
    const pts = [],
      cols = [],
      ids = [],
      n = 60;
    const bands = [0, 0.13, 0.27, 0.4, 0.414, 0.53, 0.64, 0.74, 0.758, 0.82, 0.91, 0.925, 1];
    for (let i = 0; i < bands.length; i++)
      for (let j = 0; j < n; j++) {
        const a = (j * 2 * Math.PI) / n,
          r = bands[i],
          cs = Math.cos(a),
          sn = Math.sin(a);
        const cut = i === 3 || i === 7 || i === 10 || ((j + (i < 4 ? 3 : 0)) % 6 === 0 && i > 0);
        const fluting = r > 0.91 ? 0.006 * Math.sin(20 * a) : 0;
        pts.push(
          r * cs * 0.228,
          0.119 * Math.pow(1 - r * r, 0.64) - 0.022 - 0.008 * r * cs - (cut ? 0.005 : 0) + fluting,
          r * sn * (0.173 - 0.015 * cs),
        );
        const c = new T.Color(cut ? 0x202917 : r > 0.92 ? 0x686441 : 0x42472b);
        c.multiplyScalar(0.93 + 0.16 * Math.sin(i * 3.95 + j * 0.61) + 0.09 * Math.sin(j * 1.2));
        cols.push(c.r, c.g, c.b);
        if (i) {
          const t = i * n + j,
            k = i * n + ((j + 1) % n);
          ids.push(t - n, k - n, t, k - n, k, t);
        }
      }
    const shell = new T.BufferGeometry();
    shell.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    shell.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    shell.setIndex(ids);
    shell.computeVertexNormals();
    parts.push(shell);
    detail(0, -0.03, 0, 0.22, 0.042, 0.164, 0x958454, 15);
    const scale = (c, x, y, s, i, j) => c.setHex(y < -0.45 ? 0xb6a265 : j % 4 === 1 ? 0xaa9952 : 0x465130);
    loft(
      [
        [0.164, -0.011, 0.045, 0.041],
        [0.21, -0.007, 0.028, 0.032],
        [0.25, 0.007, 0.025, 0.029],
        [0.276, 0.018, 0.035, 0.041],
        [0.309, 0.021, 0.032, 0.037],
        [0.338, 0.014, 0.019, 0.025],
        [0.346, 0.014, 0.002, 0.002],
      ],
      16,
      scale,
    );
    for (const q of [-1, 1]) {
      detail(0.312, 0.034, 0.031 * q, 0.008, 0.008, 0.005, 0xc9b575);
      detail(0.314, 0.033, 0.035 * q, 0.005, 0.005, 0.003, 0x131c17);
      detail(0.287, 0.023, 0.04 * q, 0.015, 0.004, 0.002, 0xa14a2c);
      detail(0.331, 0.009, 0.022 * q, 0.014, 0.0016, 0.0016, 0x252514, 6, 0.45 * q);
      for (const s of [-1, 1]) {
        const x = 0.12 * s;
        detail(x, -0.033, q * 0.145, 0.075, 0.027, 0.039, 0x44512f, 9, s * q * 0.91);
        detail(x - 0.053, -0.054, q * 0.192, 0.06, 0.014, 0.032, 0x626438, 9, -q * 0.81);
        for (let k = 0; k < 4; k++)
          detail(
            x - 0.105 + 0.009 * k,
            -0.059,
            q * (0.204 + 0.008 * k),
            0.022,
            0.004,
            0.004,
            0x9e945f,
            5,
            q * 0.43,
          );
      }
    }
  }
  for (const g of parts) {
    g.deleteAttribute('uv');
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
  }
  const geometry = mergeGeometries(parts);
  for (const g of parts) g.dispose();
  return geometry;
}
