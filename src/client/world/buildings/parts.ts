import type { Panel } from '../../../shared/city.ts';
import type { Vec3 } from '../../../shared/types.ts';
import type { Context } from './facade.ts';
import { textureOrigin } from './facade.ts';
import { PARTS, skinOf, type Part } from './look.ts';
import { bars, blocked, conduit, gasMeters, hood, louvre, mural, patch, splitUnit, stain } from './walls.ts';
import { drawFence, drawStrings, drawYard } from './yard.ts';
import { Frame, MeshSink, box, hex, layerOf, polygon, tube, type Look } from './mesh.ts';

const steel: Look = { layer: layerOf('steel'), tint: hex('#9a9c9a'), dirt: 0.4 };
const dark: Look = { layer: layerOf('paint'), tint: hex('#2b2b2b'), dirt: 0.2 };
const unit: Look = { layer: layerOf('paint'), tint: hex('#b9b5a8'), dirt: 0.5 };
const orange: Look = { layer: layerOf('canvas'), tint: hex('#d8662a'), dirt: 0.3 };

/** Fittings that hang on a panel and fall with it. `p` sizes are explained where each kind is made, in grammar.ts. */
export function addPart(solid: MeshSink, glass: MeshSink, f: Frame, panel: Panel, p: Part, c: Context, level: number) {
  const [kind, , x, y, z, a, b, d, skin, text] = p, look = c.skins[skin] ?? steel, far = level > 0;
  const at = (dx: number, dy: number, dz: number): Vec3 => [x + dx, y + dy, z + dz];
  // Fittings on a tilted roof stand upright.
  const upright = new Frame(f.point(x, y, z), panel.yaw);
  const wallOf = (): Look => c.skins[c.meta[p[1] * 4]] ?? steel;
  switch (PARTS[kind]) {
    case 'gutter':
      if (far) box(solid, f, at(-a / 2, -0.02, -0.1), at(a / 2, 0.1, 0), look);
      else { box(solid, f, at(-a / 2, -0.04, -b), at(a / 2, -0.03, 0), look); box(solid, f, at(-a / 2, -0.04, -b - 0.01), at(a / 2, 0.08, -b), look); box(solid, f, at(-a / 2, -0.04, -0.012), at(a / 2, 0.09, 0), look); }
      break;
    case 'downspout': {
      if (far) break;
      const top = d - 0.1, foot = top - b + 0.25;
      box(solid, f, at(-0.04, foot, -0.07), at(0.04, top, -0.012), look, { skip: ['z1'], turn: true });
      box(solid, f, at(-0.04, foot - 0.08, -0.3), at(0.04, foot, -0.012), look);
      for (let h = foot + 0.5; h < top; h += 1.8) box(solid, f, at(-0.055, h, -0.074), at(0.055, h + 0.03, 0), look);
      break;
    }
    case 'condenser': {
      box(solid, f, at(-a / 2 - 0.08, 0, -d / 2 - 0.08), at(a / 2 + 0.08, 0.09, d / 2 + 0.08), { layer: layerOf('concrete'), tint: hex('#a7a297'), dirt: 0.6 });
      if (far) { box(solid, f, at(-a / 2, 0.09, -d / 2), at(a / 2, b, d / 2), unit); break; }
      box(solid, f, at(-a / 2 + 0.03, 0.12, -d / 2 + 0.03), at(a / 2 - 0.03, b - 0.06, d / 2 - 0.03), dark);
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(solid, f, at((sx * a) / 2 - sx * 0.06, 0.09, (sz * d) / 2 - sz * 0.06), at((sx * a) / 2, b, (sz * d) / 2), unit, { turn: true });
      for (let i = 0; i < 12; i++) { const h = 0.14 + (i * (b - 0.26)) / 12; box(solid, f, at(-a / 2, h, -d / 2), at(a / 2, h + 0.018, d / 2), unit, { skip: ['y0'] }); }
      box(solid, f, at(-a / 2, b - 0.06, -d / 2), at(a / 2, b, d / 2), unit);
      tube(solid, f, at(0, b, 0), at(0, b + 0.012, 0), Math.min(a, d) * 0.4, dark, 14);
      for (let i = 0; i < 4; i++) box(solid, f, at(-a * 0.38, b + 0.013, -d * 0.3 + i * d * 0.2), at(a * 0.38, b + 0.022, -d * 0.3 + i * d * 0.2 + 0.012), unit);
      tube(solid, f, at(a / 2 - 0.1, 0.3, d / 2), at(a / 2 - 0.1, 0.3, 0.55), 0.02, dark, 6, false);
      break;
    }
    case 'windowUnit':
      box(solid, f, at(-a / 2, -b / 2, -d), at(a / 2, b / 2, 0), unit);
      if (!far) for (let i = 0; i < 7; i++) box(solid, f, at(-a / 2 + 0.04, -b / 2 + 0.05 + i * 0.048, -d - 0.008), at(a / 2 - 0.04, -b / 2 + 0.07 + i * 0.048, -d), dark);
      break;
    case 'meter':
      if (far) break;
      box(solid, f, at(-a / 2, -b / 2, -0.12), at(a / 2, b / 2, 0), steel);
      tube(solid, f, at(0, 0.05, -0.2), at(0, 0.05, -0.12), 0.09, { ...steel, tint: hex('#c8cccc') }, 14);
      tube(solid, f, at(0, b / 2, -0.06), at(0, b / 2 + 2.2, -0.06), 0.022, steel, 6);
      break;
    case 'lamp': {
      if (far) break;
      const warm: Look = { layer: 0, tint: hex('#ffe2b0'), glow: d > 1.5 ? 1 : 0.8 };
      if (d > 1.5) { box(solid, f, at(-a / 2, -b / 2, -0.16), at(a / 2, b / 2, 0), dark); box(solid, f, at(-a / 2 + 0.03, -b / 2 - 0.006, -0.14), at(a / 2 - 0.03, -b / 2, -0.03), warm); }
      else { box(solid, f, at(-0.05, -0.05, -0.03), at(0.05, 0.1, 0), dark); box(solid, f, at(-a / 2, -b / 2, -0.17), at(a / 2, b / 2, -0.05), warm); box(solid, f, at(-a / 2 - 0.015, b / 2, -0.19), at(a / 2 + 0.015, b / 2 + 0.03, -0.03), dark); }
      break;
    }
    case 'pipe':
      if (a > 0.4) { if (!far) for (let i = 0; i < 7; i++) box(solid, f, at(-a / 2, -b / 2 + (i * b) / 7, -0.05), at(a / 2, -b / 2 + (i * b) / 7 + b / 14, -0.01), look); break; }
      if (!far) { tube(solid, upright, [0, -0.1, 0], [0, b, 0], Math.max(a, 0.035), steel, 8); tube(solid, upright, [0, 0, 0], [0, 0.05, 0], Math.max(a, 0.035) * 2.2, dark, 8); }
      break;
    case 'turbine':
      if (far) break;
      tube(solid, upright, [0, -0.1, 0], [0, 0.16, 0], 0.13, steel, 12);
      for (let i = 0; i < 10; i++) { const t = (i / 10) * Math.PI * 2, u = t + 0.5; polygon(solid, upright, [[Math.cos(t) * 0.12, 0.16, Math.sin(t) * 0.12], [Math.cos(t) * 0.12, 0.42, Math.sin(t) * 0.12], [Math.cos(u) * 0.19, 0.3, Math.sin(u) * 0.19]], [Math.cos(t), 0, Math.sin(t)], steel, [[0, 0], [0, 0.2], [0.1, 0.1]]); }
      tube(solid, upright, [0, 0.42, 0], [0, 0.44, 0], 0.13, steel, 12);
      break;
    case 'chimney':
      box(solid, upright, [-a / 2, -1, -d / 2], [a / 2, b, d / 2], look, { skip: ['y0'] });
      box(solid, upright, [-a / 2 - 0.05, b, -d / 2 - 0.05], [a / 2 + 0.05, b + 0.08, d / 2 + 0.05], { layer: layerOf('concrete'), tint: hex('#a49d90'), dirt: 0.8 });
      if (!far) tube(solid, upright, [0, b + 0.08, 0], [0, b + 0.35, 0], 0.11, { layer: layerOf('clayTile'), tint: hex('#8f5a44') }, 10);
      break;
    case 'rooftopUnit':
      box(solid, f, at(-a / 2, 0, -d / 2), at(a / 2, 0.15, d / 2), dark);
      box(solid, f, at(-a / 2, 0.15, -d / 2), at(a / 2, b, d / 2), { layer: layerOf('steel'), tint: hex('#b7b8b2'), dirt: 0.6 });
      if (far) break;
      for (let i = 0; i < 9; i++) box(solid, f, at(-a / 2 - 0.012, 0.25 + (i * (b - 0.4)) / 9, -d / 2 + 0.08), at(-a / 2, 0.25 + (i * (b - 0.4)) / 9 + 0.03, d / 2 - 0.08), dark);
      tube(solid, f, at(a * 0.2, b, 0), at(a * 0.2, b + 0.05, 0), Math.min(a, d) * 0.3, dark, 14);
      box(solid, f, at(a / 2, 0.2, -d * 0.3), at(a / 2 + 0.35, b * 0.7, d * 0.3), steel);
      break;
    case 'dish':
      if (far) break;
      tube(solid, upright, [0, 0, 0], [0, 0.45, 0], 0.02, steel, 6);
      tube(solid, new Frame(upright.point(0, 0.5, 0), 0.4, 0.9), [0, -0.02, 0], [0, 0.02, 0], a / 2, { layer: 0, tint: hex('#c9c8c2'), dirt: 0.5 }, 16);
      break;
    case 'awning': {
      // Sloped canvas with a hanging valance, on every second bay in another tone.
      const tone = text >= 0 ? look : { ...look, dirt: 0.5, layer: layerOf('canvas') }, l = Math.hypot(b, d);
      polygon(solid, f, [at(a / 2, 0, -d), at(-a / 2, 0, -d), at(-a / 2, b, 0), at(a / 2, b, 0)], [0, d / l, -b / l], tone, [[0, 0], [a, 0], [a, l], [0, l]]);
      polygon(solid, f, [at(-a / 2, -0.01, -d), at(a / 2, -0.01, -d), at(a / 2, b - 0.01, 0), at(-a / 2, b - 0.01, 0)], [0, -d / l, b / l], tone, [[0, 0], [a, 0], [a, l], [0, l]], { ao: 0.6 });
      box(solid, f, at(-a / 2, -0.24, -d - 0.01), at(a / 2, 0, -d), tone);
      if (!far) for (const s of [-1, 1]) { tube(solid, f, at((s * a) / 2 - s * 0.03, 0, -d + 0.02), at((s * a) / 2 - s * 0.03, 0, 0), 0.014, dark, 6, false); polygon(solid, f, s < 0 ? [at(-a / 2, 0, 0), at(-a / 2, b, 0), at(-a / 2, 0, -d)] : [at(a / 2, 0, -d), at(a / 2, b, 0), at(a / 2, 0, 0)], [s, 0, 0], tone, [[0, 0], [0, b], [d, 0]]); }
      break;
    }
    case 'cornice': {
      const steps = far ? 1 : 4;
      for (let i = 0; i < steps; i++) box(solid, f, at(-a / 2, (b * i) / steps, -d * ((i + 1) / steps)), at(a / 2, (b * (i + 1)) / steps, 0), look, { skip: ['z1'] });
      if (!far) for (let i = 0; i < Math.round(a / 0.5); i++) { const s = -a / 2 + 0.25 + i * 0.5; box(solid, f, at(s - 0.05, -0.16, -d * 0.6), at(s + 0.05, 0.02, 0), look, { skip: ['z1'] }); }
      break;
    }
    case 'pilaster': box(solid, f, at(-a / 2, -b / 2, -d), at(a / 2, b / 2, 0), look, { skip: ['z1'] }); break;
    case 'band': box(solid, f, at(-a / 2, -b / 2, PARTS[kind] === 'band' && Math.abs(z) < 0.01 ? -d / 2 : -d), at(a / 2, b / 2, Math.abs(z) < 0.01 ? d / 2 : 0), look); break;
    case 'steps': {
      const n = Math.max(1, Math.round(b / 0.17)), rise = b / n;
      for (let i = 0; i < n; i++) box(solid, f, at(-a / 2, -b - 0.4, -d * (n - i)), at(a / 2, -rise * (n - i - 1) - (i === n - 1 ? 0.01 : 0), -d * (n - i - 1)), look, { skip: ['y0', 'z1'] });
      if (b > 0.5 && !far) for (const s of [-1, 1]) { tube(solid, f, at((s * a) / 2, 0.9, 0), at((s * a) / 2, 0.9 - b, -d * n), 0.02, dark, 6); tube(solid, f, at((s * a) / 2, -b, -d * n), at((s * a) / 2, 0.9 - b, -d * n), 0.02, dark, 6); }
      break;
    }
    case 'shutters':
      for (const s of [-1, 1]) {
        const x0 = s < 0 ? -a / 2 - 0.1 - d : a / 2 + 0.1, x1 = x0 + d;
        box(solid, f, at(x0, -b / 2, -0.035), at(x1, b / 2, 0), look, { skip: ['z1'], turn: true });
        if (!far) for (let i = 0; i < Math.round(b / 0.07); i++) { const h = -b / 2 + 0.06 + i * 0.07; if (h < b / 2 - 0.06) box(solid, f, at(x0 + 0.04, h, -0.046), at(x1 - 0.04, h + 0.035, -0.035), look, { skip: ['z1', 'x0', 'x1'] }); }
      }
      break;
    case 'rafterTails':
      if (!far) for (let i = 0; i < Math.round(a / d); i++) { const s = -a / 2 + d / 2 + i * d; box(solid, f, at(s - 0.03, -0.13, 0.02), at(s + 0.03, 0, b), look); }
      break;
    case 'sign': {
      const back: Look = { ...look, dirt: 0.2 };
      if (d > 0.1) box(solid, f, at(-a / 2, -b / 2, -d), at(a / 2, b / 2, 0), back, { skip: ['z1'] });
      letters(glass, f, at(0, 0, -Math.max(d, 0.03) - 0.012), a * 0.94, b * 0.8, c, text);
      break;
    }
    case 'poleSign': {
      const y0 = b - d;
      box(solid, f, at(-0.16, 0, -0.16), at(0.16, y0, 0.16), { ...steel, tint: hex('#8f9290') }, { turn: true });
      box(solid, f, at(-a / 2, y0, -0.2), at(a / 2, b, 0.2), { ...look, dirt: 0.2 });
      letters(glass, f, at(0, y0 + d / 2, -0.215), a * 0.92, d * 0.5, c, text);
      letters(glass, new Frame(f.point(x, y, z), panel.yaw + Math.PI), [0, y0 + d / 2, -0.215], a * 0.92, d * 0.5, c, text);
      break;
    }
    case 'lattice': {
      const h: Vec3 = [a / 2, b / 2, d / 2], tall = b >= a, r = 0.07, thin = 0.035, corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      const corner = (i: number, t: number): Vec3 => { const [p0, p1] = corners[(i + 4) % 4]; return tall ? [p0 * h[0], t * h[1], p1 * h[2]] : [t * h[0], p0 * h[1], p1 * h[2]]; };
      for (let i = 0; i < 4; i++) {
        tube(solid, f, corner(i, -1), corner(i, 1), r, look, far ? 3 : 6, false);
        const n = far ? 1 : Math.max(2, Math.round(Math.max(a, b) / 1.4));
        for (let s = 0; s < n; s++) { const t0 = -1 + (2 * s) / n, t1 = -1 + (2 * (s + 1)) / n; tube(solid, f, corner(s % 2 ? i : i + 1, t0), corner(s % 2 ? i + 1 : i, t1), thin, look, far ? 3 : 4, false); if (!far) tube(solid, f, corner(i, t1), corner(i + 1, t1), thin, look, 4, false); }
      }
      break;
    }
    case 'stain': if (!far) stain(solid, f, panel, x, y, z, a, b, d, wallOf(), c.look.hero ? [64, 64] : textureOrigin(c, panel), p[1] * 31 + Math.round(x * 100), Boolean(c.look.hero)); break;
    case 'patch': if (!far || a * b > 1.2) patch(solid, f, panel, x, y, z, a, b, { ...look, dirt: 0.6 }, textureOrigin(c, panel), d); break;
    case 'blocked': {
      // Bricked up with whatever was cheap that year: close to the wall, never quite the same.
      const wall = wallOf(), k = 0.8 + ((p[1] * 37) % 40) / 100;
      blocked(solid, f, x, y, z, a, b, d > 0, { ...wall, layer: wall.layer === layerOf('stucco') ? layerOf('block') : wall.layer, tint: [wall.tint[0] * k, wall.tint[1] * k * 0.98, wall.tint[2] * k * 0.96] }, c.skins[skinOf('trim')] ?? steel, [textureOrigin(c, panel)[0] + 0.31, textureOrigin(c, panel)[1] + 0.13]);
      break;
    }
    case 'louvre': louvre(solid, f, x, y, z, a, b, look, far); break;
    case 'conduit': if (!far) conduit(solid, f, x, y, z, a, b, d); break;
    case 'gasMeters': if (!far) gasMeters(solid, f, x, y, z, a, b, d); break;
    case 'splitUnit': splitUnit(solid, f, x, y, z, a, b, d, far); break;
    case 'hood': if (!far) hood(solid, f, x, y, z, a, d, look); break;
    case 'bars': if (!far) bars(solid, f, x, y, z, a, b); break;
    case 'mural': mural(solid, f, panel, x, y, z, a, b, d, wallOf()); break;
    case 'ghost': {
      // Lettering painted for a shop long gone, nearly the colour of the wall by now.
      const row = c.look.texts[text], wall = wallOf(), x0 = Math.max(x - a / 2, -panel.half[0]), x1 = Math.min(x + a / 2, panel.half[0]);
      if (row === undefined || x1 - x0 < 0.05) break;
      const u = (s: number) => (x + a / 2 - s) / a, pale = hex('#e6dcc4');
      polygon(glass, f, [[x1, y - b / 2, z - 0.006], [x0, y - b / 2, z - 0.006], [x0, y + b / 2, z - 0.006], [x1, y + b / 2, z - 0.006]], [0, 0, -1],
        { layer: LETTER_LAYER, tint: [0, 1, 2].map((i) => wall.tint[i] * 0.52 + pale[i] * 0.48) as unknown as Look['tint'], seed: signRow(row) }, [[u(x1), 0], [u(x0), 0], [u(x0), 1], [u(x1), 1]]);
      break;
    }
    case 'fence': drawFence(solid, glass, f, panel, a, b > 0, d, c.skins[skinOf('trim')] ?? steel, c.look.seed + p[1] * 97, far); break;
    case 'yard': drawYard(solid, glass, f, panel, a, b, c.skins[skinOf('trim')] ?? steel, far); break;
    case 'strings': drawStrings(solid, f, x, y, z, a, d, far); break;
    case 'netting':
      box(solid, f, at(-a / 2, b / 2 - 0.04, -0.03), at(a / 2, b / 2, 0.03), steel);
      box(solid, f, at(-a / 2, -b / 2, -0.012), at(a / 2, b / 2 - 0.04, 0.012), orange);
      break;
  }
}

/**
 * Signs are drawn from a shared sheet of words. The pane carries the row in its seed and a marker layer, and the
 * glass shader swaps the room for letters.
 */
export const LETTER_LAYER = 255;
function letters(glass: MeshSink, f: Frame, at: Vec3, w: number, h: number, c: Context, text: number) {
  const row = c.look.texts[text];
  if (row === undefined) return;
  polygon(glass, f, [[at[0] + w / 2, at[1] - h / 2, at[2]], [at[0] - w / 2, at[1] - h / 2, at[2]], [at[0] - w / 2, at[1] + h / 2, at[2]], [at[0] + w / 2, at[1] + h / 2, at[2]]], [0, 0, -1],
    { layer: LETTER_LAYER, tint: hex('#f2ecdc'), seed: signRow(row), glow: 1 }, [[0, 0], [1, 0], [1, 1], [0, 1]]);
}

/** Rows handed out while meshing. The page fills the sheet when it sees a new one. */
export const signRows: string[] = [];
function signRow(text: string): number {
  let i = signRows.indexOf(text);
  if (i < 0) i = signRows.length < 256 ? signRows.push(text) - 1 : signRows.length - 1;
  return i;
}
