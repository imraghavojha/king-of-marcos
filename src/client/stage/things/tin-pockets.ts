import { blend, clamp, look, thing, w, type Make } from './make.ts';

// Still Water. The five steel blocks of each air pocket carry this thin skin.
// Local y = 0 is the lake. Leave the whole bottom open, including the grate in the last pocket.
const outer = 1.71, inner = 1.55;
const flanges = look('lacquer', 0x4a4940, { under: 0x945633, wear: 0.24, edge: 0.76, rough: 0.61 });
const zinc = look('metal', 0x989585, { under: 0x583524, wear: 0.25, rough: 0.55 });
const mud = look('earth', 0x3e432c, { rough: 0.52 });
const coats = [0x8d9890, 0x596f70, 0x908374];
const rows = [-1.64, -0.61, -0.135, 0.025, 0.145, 0.67, 1.025, 1.19];
const pitch = outer / 5;

function wall(m: Make, which: number, side: number) {
  const seed = which * 17 + side * 5, coat = coats[which];
  // Ten standing ribs per side. The low spots collect rust under the lid and dark wash
  // as far up as the wave reaches. The different heights keep the tide mark broken.
  const skin = look('lacquer', (x, y, z) => {
    const k = Math.round(x * 4 / pitch), streak = w(k + seed, 2.4);
    const rust = clamp((streak + 0.27) * 1.46) * clamp(1.5 * y - 0.33);
    const stain = blend(coat, 0x874527, rust);
    const dry = blend(stain, 0x242927, clamp((outer + 0.025 - z) * 13));
    const wet = blend(0x333d30, 0x5e6342, w(seed + k, 4) * 0.5 + 0.45);
    if (y < -0.38) return blend(0x374743, wet, 0.33 + 0.27 * streak);
    return blend(dry, wet, clamp((0.158 + 0.055 * streak - y) * 7));
  }, { under: 0x754229, wear: 0.12, rough: 0.5 });
  m.sheet(skin, 40, 7, (u, v) => {
    const k = Math.round(u * 40), row = Math.round(v * 7);
    const wash = row >= 2 && row <= 4 ? 0.046 * w(seed + k, 2.4) : 0;
    return [(2 * u - 1) * outer, rows[row] + wash, outer + [0.027, 0.007, 0.006, 0.007][k % 4]];
  });

  // The inner sheet stays within 4 mm of the wall. The grate frame reaches to 1.54 m.
  const lining = look('lacquer', (x, y) => {
    const mottled = blend(0x454c42, coat, 0.55 + 0.28 * w(13 * x + seed));
    return y < 0.08 ? blend(0x31443a, mottled, 0.2) : blend(mottled, 0x653625, clamp(y - 0.67));
  }, { rough: 0.66, under: 0x64412b, wear: 0.16 });
  m.sheet(lining, 8, 4, (u, v) => [(1 - 2 * u) * inner, [-1.64, -0.21, 0.06, 0.72, 1.134][Math.round(v * 4)], inner - 0.003]);
  // Folded lower edge and lid flashing wrap into the opening, tying both sheets together.
  m.box(flanges, [0, -1.632, 1.643], [side % 2 ? 3.084 : 3.488, 0.045, 0.202], [0, 0, 0], 0);
  m.box(zinc, [0, 1.197, 1.64], [side % 2 ? 3.078 : 3.482, 0.136, 0.202], [0, 0, 0], 0.008);
  m.box(flanges, [0, 1.124, 1.721], [side % 2 ? 3.387 : 3.484, 0.027, 0.051], [0, 0, 0], 0);
  for (const sign of [-1, 1]) {
    const x = sign * pitch * (which === 1 && sign === -1 ? 3 : 2);
    m.box(flanges, [sign * (side % 2 ? 1.675 : 1.696), -0.237, 1.729], [side % 2 ? 0.074 : 0.093, 2.777, 0.034], [0, 0, 0], 0);
    m.box(which === 2 ? zinc : flanges, [x, -0.237, 1.735], [0.061, 2.777, 0.014], [0, 0, 0], 0);
    for (const y of [-1.415, 0.262, 0.994]) {
      m.rod(zinc, [x, y, 1.741], [x, y, 1.754], 0.021, 0.018, 5);
    }
    // Dark runs of oxide below the fasteners, tapering to the old waterline.
    m.sheet(look('earth', 0x703b24, { rough: 0.62 }), 1, 2, (u, v) =>
      [x + (u - 0.5) * (0.007 + 0.026 * v), 0.99 - (1 - v) * (0.22 + 0.16 * w(seed + sign)), 1.743]);
  }
  // A short tuft caught on a rib. The roots pass into the corrugation at the waterline.
  for (let j = 0; j < 4; j++) {
    const root = (side % 2 ? -1 : 1) * pitch + (j - 1.5) * 0.011;
    m.sheet(mud, 1, 3, (u, v) => [
      root + (0.5 - u) * (0.022 - 0.016 * v) + v * (j - 1.5) * 0.04,
      -0.013 - v * (0.17 + w(seed + j) * 0.105),
      1.728 + Math.sin(v * 2.1) * 0.026,
    ]);
  }
}

function pocket(which: number) {
  return thing('stand', [3.51, 2.92, 3.51], (m) => {
    for (let side = 0; side < 4; side++)
      m.at([0, 0, 0], [0, side * Math.PI / 2, 0], () => wall(m, which, side));
    // Line the underside up to the four folded edges. Keep the hook path and
    // dive opening clear. Raised seams above a cut-away lid read as loose rods.
    const ceiling = look('lacquer', (x, _y, z) => {
      const edge = Math.max(Math.abs(x), Math.abs(z));
      const coat = blend(0x424642, coats[which], 0.32 + 0.12 * w(5 * x, 5 * z));
      return blend(coat, 0x6c402d, clamp((edge - 1.04) * 1.45));
    }, { rough: 0.7, under: 0x593925, wear: 0.11 });
    m.sheet(ceiling, 8, 8, (u, v) => [(2 * u - 1) * inner, 1.146, (2 * v - 1) * inner]);
  });
}

export const tinPockets = { tinLamp: pocket(0), tinPrompt: pocket(1), tinStage: pocket(2) };
