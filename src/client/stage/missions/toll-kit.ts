import { oak, steel, tar, wood, type Part } from '../kit.ts';

const WET = 0x5b4433, DARK = 0x3d3029, RUST = 0x7a4a30, sides = [-1, 1];
/** The gate under the bridge, as carpenters build one who have a hardware store and four days. Origin at the foot of the leaf, x along it. */
export const tollKit = {
  tollLeaf(p: Part) {
    // Roof beams on end, no two alike, sharpened with an axe.
    for (let i = 0; i < 13; i++) {
      const x = -2.22 + i * 0.37, tall = 3.9 + ((i * 7) % 5) * 0.13, c = i % 4 === 1 ? oak : i % 3 ? WET : DARK;
      p.box(c, [x, tall / 2, ((i * 5) % 3) * 0.03], [0.33, tall, 0.2], [0, 0, ((i * 3) % 5 - 2) * 0.006], 0.02);
      p.box(c, [x, tall + 0.07, ((i * 5) % 3) * 0.03], [0.2, 0.26, 0.16], [0, 0, 0.785]);
    }
    for (const y of [0.75, 2.05, 3.3]) p.box(DARK, [0, y, 0.2], [4.75, 0.26, 0.16], undefined, 0.02);
    for (const s of sides) p.box(DARK, [s * 0.6, 2, 0.26], [0.2, 3.3, 0.12], [0, 0, s * 0.62]);
    for (const y of [0.75, 2.05, 3.3]) for (let i = 0; i < 6; i++) p.egg(steel, [-2 + i * 0.8, y, 0.3], [0.09, 0.09, 0.05]);
    // The ring the chain goes through, on a plate.
    p.box(tar, [1.6, 1.15, -0.13], [0.5, 0.5, 0.05]);
    p.ring(steel, [1.6, 1.05, -0.24], 0.42);
  },
  /** The wicket beside it: 2.6 m of whatever was left. Two house doors, a road sign and three beams to hold them. */
  tollWicket(p: Part) {
    for (const x of [-1.2, 0, 1.2]) p.box(x ? WET : oak, [x, 2.3, 0.04], [0.2, 4.6 + x * 0.1, 0.2], undefined, 0.02);
    for (const s of sides) {
      p.box(s > 0 ? 0x6d3b35 : 0xb9b5a6, [s * 0.6, 1.1, -0.06], [0.98, 2.1, 0.06], [0, 0, s * 0.02], 0.015);
      for (const y of [0.65, 1.5]) p.box(s > 0 ? 0x5c312c : 0xa19d8f, [s * 0.6, y, -0.095], [0.62, 0.6, 0.02], [0, 0, s * 0.02]);
      p.egg(steel, [s * 0.22, 1.05, -0.13], [0.07, 0.07, 0.07]);
    }
    p.box(0x2f6b45, [0.05, 2.95, -0.09], [2.3, 1.3, 0.03], [0, 0, -0.05]);
    p.box(0xd9ddd6, [0.05, 2.95, -0.108], [2.16, 1.16, 0.01], [0, 0, -0.05]);
    p.box(0x2f6b45, [0.05, 2.95, -0.115], [2.08, 1.08, 0.01], [0, 0, -0.05]);
    for (const y of [0.4, 2.2, 3.9]) p.box(DARK, [0, y, 0.2], [2.6, 0.22, 0.14], undefined, 0.02);
  },
  /** A garage door, two road signs and a mattress: what fills the gap beside the wrecks. */
  tollPatch(p: Part) {
    for (let i = 0; i < 4; i++) p.box(0xa9a79e, [0, 0.5 + i * 0.95, 0], [2.6, 0.9, 0.06], [0.03 * (i % 2 ? 1 : -1), 0, 0.02 * i]);
    p.box(RUST, [-0.5, 1.9, -0.09], [0.9, 0.9, 0.02], [0, 0, 0.785]);
    for (const s of sides) p.box(WET, [s * 1.2, 2.3, 0.12], [0.24, 4.7, 0.24], undefined, 0.03);
  },
  /** A car nobody will move again, without wheels, windows or a front end. Origin on the ground, nose toward -z. */
  tollWreck(p: Part) {
    p.box(RUST, [0, 0.52, 0.1], [1.7, 0.5, 4.2], undefined, 0.12);
    p.box(tar, [0, 0.98, 0.35], [1.46, 0.5, 2.1], undefined, 0.16);
    p.box(RUST, [0, 1.25, 0.4], [1.36, 0.09, 1.7], undefined, 0.03);
    p.box(tar, [0, 0.6, -2.02], [1.4, 0.3, 0.12]);
    for (const s of sides) for (const z of [-1.3, 1.35]) p.rod(tar, [s * 0.7, 0.3, z], [s * 0.88, 0.3, z], 0.5);
  },
  /** Their winch behind the gate: a drum with cable between two posts, a wheel of spokes at each end. */
  tollWinch(p: Part) {
    for (const s of sides) { p.box(WET, [s * 0.55, 0.6, 0], [0.16, 1.2, 0.5], undefined, 0.02); p.rod(steel, [s * 0.5, 0.95, 0], [s * 0.86, 0.95, 0], 0.07); for (let i = 0; i < 4; i++) p.rod(wood, [s * 0.8, 0.95, 0], [s * 0.8, 0.95 + Math.cos(i * 1.57 + 0.4) * 0.62, Math.sin(i * 1.57 + 0.4) * 0.62], 0.06); }
    p.rod(DARK, [-0.5, 0.95, 0], [0.5, 0.95, 0], 0.32);
    for (let i = 0; i < 7; i++) p.ring(steel, [-0.36 + i * 0.12, 0.95, 0], 0.4, 0.4, [0, 1.57, 0]);
  },
  /** Steel doors out of a shop, leaning on each other. Origin on the ground. */
  tollDoors(p: Part) {
    for (let i = 0; i < 3; i++) {
      const z = i * 0.13, c = [0x59636b, 0x6f3f36, 0x4b5a4e][i];
      p.box(c, [i * 0.12 - 0.1, 1, z], [0.92, 2.05, 0.05], [0.13, 0, 0.02 * i], 0.01);
      p.egg(steel, [i * 0.12 + 0.26, 0.98, z - 0.06], [0.06, 0.06, 0.05]);
    }
    p.box(0xc9ccc4, [-0.1, 1.5, -0.1], [0.34, 0.2, 0.01], [0.13, 0, 0]);
  },
  /** Two of them wired across the front of a truck. Origin where the bumper is, looking toward -z. */
  tollRam(p: Part) {
    for (const s of sides) p.box(s > 0 ? 0x59636b : 0x6f3f36, [0, 0.42 + (s > 0 ? 0.62 : 0), -0.04 * s], [1.98, 0.6, 0.05], [0.06 * s, 0, 0.025 * s], 0.01);
    for (const x of [-0.72, -0.2, 0.55]) p.rod(tar, [x, 0.12, -0.08], [x + 0.06, 1.32, -0.08], 0.018);
  },
  /** An ice chest and a tool bag full of other people's medicine. */
  tollChest(p: Part) {
    p.box(0xb8443a, [0, 0.24, 0], [0.86, 0.46, 0.48], undefined, 0.04);
    p.box(0xe6e3d8, [0, 0.52, 0], [0.9, 0.1, 0.52], undefined, 0.03);
    p.box(0xe6e3d8, [0, 0.27, -0.245], [0.2, 0.06, 0.01]); p.box(0xe6e3d8, [0, 0.27, -0.246], [0.06, 0.2, 0.01]);
    p.box(0x37424a, [0.78, 0.17, 0.05], [0.5, 0.32, 0.34], [0, 0.3, 0], 0.08);
    p.ring(tar, [0.78, 0.36, 0.05], 0.13);
  },
  /** Two bottles from behind the grill. */
  tollGas(p: Part) {
    for (const s of sides) { p.rod(0xd8d6cb, [s * 0.24, 0.05, s * 0.04], [s * 0.24, 0.46, s * 0.04], 0.32); p.ring(steel, [s * 0.24, 0.54, s * 0.04], 0.1); p.egg(steel, [s * 0.24, 0.5, s * 0.04], [0.08, 0.1, 0.08]); }
  },
};
