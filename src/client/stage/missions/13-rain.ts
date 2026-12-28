import type { Vec3 } from '../../../shared/types.ts';
import type { Frame } from '../score.ts';

// LBJ's plan axes point SE and NE. Glass is just inside the mullions,
// run-off just outside the overhang, never a screen across the stair.
const yaw = -0.7876061084, s = Math.sin(yaw), c = Math.cos(yaw);
const hall = (u: number, v: number, y: number): Vec3 => [-531.91 + u * c - v * s, y, -14.62 - u * s - v * c];
const front = yaw + Math.PI / 2;
export function downpour(f: Frame) {
  for (const y of [5.12, 9.56]) for (let i = 0; i < 5; i++)
    f.put('vaultPane/' + y + '/' + i, 'rainGlass', hall(22.01, -21.46 + (i + 0.5) * 5.182, y + 2), { yaw: front, far: 46 });
  // The food court is the other approach from the square. Its south-east
  // wall and the two windows either side of the amphitheatre face the rain.
  for (let i = 0; i < 5; i++)
    f.put('foodPane' + i, 'rainGlass', hall(50.12, 4.45 + (i + 0.5) * 5.11, 7.12), { yaw: front, far: 45 });
  for (const [i, x] of [24.38, 28.8, 40.05, 44.15, 48.24].entries())
    f.put('courtPane' + i, 'rainGlass', hall(x, 4.62, 7.12), { yaw, size: 0.83, far: 45 });
  for (let i = 0; i < 2; i++)
    f.put('vaultWindow' + i, 'rainGlass', hall(28.46, -28.835 + i * 4.915, 7.12), { yaw: front, far: 46 });
  for (const [i, [at, turn]] of ([
    [hall(50.29, 33.5, 5.12), front], [hall(34.5, 4.45, 5.12), yaw], [hall(28.63, -26.38, 9.56), front],
    [hall(-22.56, -27.15, 14.27), front + Math.PI], [hall(-20.16, -6, 14.27), front + Math.PI],
  ] as [Vec3, number][]).entries()) {
    f.put('runOff' + i, 'rainEdge', f.at(at, 0, 1.78, 0.65, turn), { yaw: turn, far: 36 });
    f.put('wetStep' + i, 'rainSill', f.at(at, 0, 0.022, -0.84, turn), { yaw: turn, far: 35 });
  }

  // The amber beam sweeps the brick behind the flight. The oil lamp on
  // the landing stays lit even when the rotating reflector points away.
  const spin = f.t * 2.65;
  for (const [i, foot] of [hall(4.08, -19.96, 7.34), hall(28.1, -22.11, 9.56), hall(33.83, 27.34, 7.34)].entries()) {
    const angle = spin + i * 1.73, at = f.at(foot, 0, 1.93);
    f.put('stormStand' + i, 'pole', foot, { size: 0.48 });
    f.put('stormLamp' + i, 'lamp', f.at(foot, 0, 1.74), { yaw: angle });
    if (f.s.lightsOut || !f.is('rain', 'queue')) continue;
    f.put('stormBulb' + i, 'flame', at, { size: 0.8 });
    f.put('stormBeam' + i, 'light', at, { cd: 14500, radius: 14, color: 0xff5615, dir: [Math.cos(angle) * 0.94, -0.34, Math.sin(angle) * 0.94], angle: 0.48, shadow: false });
    f.light('stormGlow' + i, at, 125, 2, 0xff580c);
  }
}
