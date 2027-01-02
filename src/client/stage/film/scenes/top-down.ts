import * as T from 'three/webgpu';
import type { Vec3 } from '../../../../shared/types.ts';
import { surface } from '../../../render/api.ts';
import { areas, start, TO, spot } from '../../../../../content/missions/09-top-down/places.ts';
import { lines } from '../../../../../content/missions/09-top-down/lines.ts';
import type { ClientContext } from '../../../core/context.ts';
import type { Scene, SetPiece } from '../film.ts';
import { aboard, ending, opening, take } from '../compose.ts';

// The roof in the tower's own metres: x to the hill, up from the roof, z away from the engines.
const roof = { origin: spot(12, 0, 0), yaw: TO.engines };
const on = (x: number, y: number, up: number): Vec3 => [x, up, -y];
/** Where somebody has put down a coffee: on the red beam round the roof, from y 14.49 to 14.79 and 2.15 above it. The beam further out lies under the sheet. */
const CUP = { x: -6.3, y: 14.6, up: 2.151 }, EDGE = 14.79;
/** The red sheet outside of it, from the beam down to the edge of the building. */
const SHEET = { from: 14.66, up: 2.15, to: 15.88, falls: 1.28 / 1.22 };
/** Something hits the building, far down. Each time harder. The third one is too much for the cup. */
const HITS = [0.9, 2.3, 3.5], KNOCK = [0.35, 0.7, 1.15], OVER = 4.05;

/** January 5, on top of eleven floors. Somebody's coffee, and what makes it shake. */
export const above = opening('Top Down', [
  // The first thing one sees is how far down it is, and who stands there. The cup is on the very edge of it.
  take(2.05, { from: on(-5.86, 15, 2.12), to: on(-5.88, 15.05, 2.08), look: on(-5.6, 60, -29), lens: 54, hand: 0.6 }),
  take(1.75, { from: on(-6.05, 14.1, 2.436), to: on(-6.08, 14.16, 2.406), look: on(CUP.x, CUP.y, CUP.up + 0.065), lookTo: on(CUP.x, CUP.y + 0.05, CUP.up + 0.055), lens: 'portrait', sharp: on(CUP.x, CUP.y, CUP.up + 0.065), sharpTo: on(CUP.x, CUP.y + 0.05, CUP.up + 0.055), range: 0.12, hand: 0.5 }),
  // And after it, all the way. Three engines, and one arm is already on its way up.
  take(2.5, { from: on(-5.95, 13.95, 3.2), to: on(-6.05, 14.4, 3), look: on(-5.8, 42, -31), lookTo: on(-2, 66, -36), lens: 46, lensTo: 34, hand: 1.5 }),
  // Whoever is up here, and in front of them the plant room with a radio in it.
  take(3.4, { from: on(-9.6, 11.8, 2.7), to: on(-7.5, 10.9, 2.15), look: on(4.9, 5.1, 1.5), lens: 46, lensTo: 48, hand: 0.9 }),
], {
  place: roof, facing: Math.atan2(start[0] - areas.radio.center[0], start[2] - areas.radio.center[2]), pitch: 0.02, dress: coffee,
  grade: { stops: -0.05, contrast: 1.24, saturation: 0.86, warmth: 0.12, vignette: 0.36 },
  noises: [
    ...HITS.map((at, i) => ({ at, id: i < 2 ? 'kellam/warn/6' : 'stone/hit', position: on(-4, 12, -30 + 8 * i) })),
    { at: 6, id: 'stone/loose', position: on(-3, 60, -40) },
  ],
});

const paint = (color: number, roughness: number) => surface(new T.MeshStandardNodeMaterial({ color, roughness }), { porosity: 0.6, dirt: 0.1, puddles: 0 });
/** The middle of the cup, `s` seconds after it has begun to go: over the beam, off it, down the sheet and into the air. Metres, seconds. */
function falls(s: number, from: number) {
  const middle = CUP.up + 0.055, pace = 0.55, off = Math.max(0, EDGE - from) / pace, g = 9.8, sheet = (y: number) => SHEET.up - (y - SHEET.from) * SHEET.falls + 0.07, run = Math.hypot(1, SHEET.falls);
  if (s <= off) return { y: from + pace * Math.max(0, s), up: middle, roll: 0 };
  let y = EDGE, up = middle, vy = pace, vup = 0, roll = 0, on = false;
  for (let t = off; t < s; t += 1 / 240) {
    vup -= g / 240; y += vy / 240; up += vup / 240; roll += (on ? 11 : 6) / 240;
    if (y > SHEET.to || up > sheet(y)) continue;
    // On the sheet: what goes into it is gone, the rest runs on down, and rolling takes a third of it.
    const along = (vy - vup * SHEET.falls) / run, held = along - (on ? (g * SHEET.falls) / run / 3 / 240 : 0);
    vy = held / run; vup = (-held * SHEET.falls) / run; up = sheet(y); on = true;
  }
  return { y, up, roll };
}
/** A paper cup, the coffee in it, and rings that start at the rim and run to the middle. */
function coffee(root: T.Group): SetPiece {
  const cup = new T.Group(), profile = [[0, 0.003], [0.027, 0.003], [0.027, 0], [0.029, 0], [0.0395, 0.108], [0.042, 0.11], [0.0415, 0.113], [0.0385, 0.111], [0.028, 0.006]].map(([x, y]) => new T.Vector2(x, y));
  const sleeve = [[0.0322, 0.03], [0.0385, 0.092]].map(([x, y]) => new T.Vector2(x, y));
  const part = (g: T.BufferGeometry, m: T.Material, y = 0) => { const mesh = new T.Mesh(g, m); mesh.position.y = y; mesh.castShadow = mesh.receiveShadow = true; cup.add(mesh); return mesh; };
  const white = paint(0xe9e4d8, 0.8), card = paint(0x8f6a48, 0.95), dark = new T.MeshStandardNodeMaterial({ color: 0x1d0f08, roughness: 0.08 }), shine = new T.MeshStandardNodeMaterial({ color: 0x9a7152, roughness: 0.1 });
  // Two-sided things dissolve close to the lens unless they say otherwise, and this one is all about being close.
  white.side = card.side = T.DoubleSide; white.userData.nearFade = card.userData.nearFade = false;
  part(new T.LatheGeometry(profile, 48), white);
  part(new T.LatheGeometry(sleeve, 48), card);
  const level = part(new T.CircleGeometry(0.0368, 48), dark, 0.094); level.rotation.x = -Math.PI / 2;
  const rings = Array.from({ length: 4 }, () => { const r = part(new T.TorusGeometry(1, 0.022, 6, 48), shine, 0.0941); r.rotation.x = -Math.PI / 2; r.castShadow = false; r.visible = false; return r; });
  root.add(cup);
  return {
    update(t) {
      let walk = 0, shake = 0, ring = 0;
      for (const r of rings) r.visible = false;
      HITS.forEach((at, i) => {
        const s = t - at; if (s < 0) return;
        const left = Math.exp(-s * 4.2) * KNOCK[i];
        shake += left * Math.sin(s * 74); walk += KNOCK[i] * Math.min(1, s / 0.7);
        // Two rings for every blow, further apart when it was harder.
        for (const k of [0, 1]) {
          const u = (s - k * 0.13) / 0.75; if (u < 0 || u > 1 || ring >= rings.length) continue;
          const r = rings[ring++], size = 0.036 * (1 - u) + 0.002; r.visible = true; r.scale.set(size, size, 0.02 + 0.05 * KNOCK[i] * (1 - u));
        }
      });
      const at = falls(t - OVER, CUP.y + 0.032 * walk), lean = -at.roll;
      // It turns about its middle, and its own zero is at its foot.
      cup.position.set(CUP.x + 0.0012 * shake, at.up + Math.abs(shake) * 0.0016 - 0.055 * Math.cos(lean), -at.y - 0.055 * Math.sin(lean));
      cup.rotation.set(lean, 0.18 * walk, shake * 0.012);
      cup.visible = t < 6.3;
    },
  };
}

/**
 * At the carts, from behind the van, where it has just come from. The back is open and they come running. Then from nearer, between the two who
 * kneel: the one draws him to the edge on his cloak, and the other, who has walked beside the window all the way, has his head in his hands. Metres
 * of the van: x right, z to its back.
 */
const meeting = opening('', [
  take(3.4, { from: [1.5, 1.62, 7.4], to: [1.35, 1.5, 7], look: [0, 1, 2.9], lookTo: [0, 0.9, 3], lens: 44, hand: 0.8 }),
  take(4.3, { from: [0.05, 1.78, 6.7], to: [0.08, 1.7, 6.25], look: [-0.14, 0.78, 3.05], lookTo: [-0.14, 0.74, 3.05], lens: 32, hand: 0.7 }),
], { facing: Math.PI, place: (ctx) => aboard(ctx, (v) => v.kind === 'suburban', { origin: [110, -34, 150], yaw: Math.PI }) });
/** The house falls right after it: the last take holds until that film cuts in, and the picture does not go back to the van in between. */
export const brothers: Scene = {
  ...meeting, name: undefined, linger: undefined, home: [meeting.control, meeting.control + 0.3],
};

const HOME = { at: 3.4, seconds: 2.6, speaker: lines.home.speaker, text: lines.home.line }, LATE = { at: 3.4, seconds: 3, speaker: lines.late.speaker, text: lines.late.line };
/**
 * From the car park, in one take. It leans, it goes, floor by floor, and when it is down it is dark. Then one sheet of paper lands.
 * The mission counts the same seconds: the bottom gives way at nine, and the top needs another seven to get there. It begins with a cut:
 * whoever sat in the van flew through the crown of the tree above it.
 */
export const down: Scene = ending([
  take(17, { from: [109.4, -33.7, 126.4], to: [107.6, -33.9, 128.6], look: [139.5, -9, 63], lookTo: [139.5, -24, 63], lens: 47, lensTo: 41, hand: 1.1 }),
], {
  facing: TO.back, leave: 0, voice: [110, -33.9, 124],
  grade: { contrast: 1.2, saturation: 0.86, warmth: 0.14, haze: 0.5, vignette: 0.34 },
  noises: [// The sound that exists for a page.
    { at: 18.25, id: 'stacks/ledger', position: [108, -35.4, 126] }],
  dress: papers,
});
/** The night guard speaks over it: one way if they found him, another if he had to find them. */
export function tell(found: boolean) { down.lines = [found ? HOME : LATE]; }

/** What an office of eleven floors has in it, coming towards the camera with the wind. */
function papers(root: T.Group, _ctx: ClientContext): SetPiece {
  const count = 90, white = paint(0xe8e2d2, 0.9), mesh = new T.InstancedMesh(new T.PlaneGeometry(0.21, 0.297), white, count), at = new T.Object3D();
  white.side = T.DoubleSide; mesh.frustumCulled = false; root.add(mesh);
  return {
    update(t) {
      for (let i = 0; i < count; i++) {
        const s = t - 6.2 - (i % 30) * 0.16, k = (i * 0.618) % 1, far = Math.max(0, s);
        at.position.set(132 - 4.2 * far + 26 * (k - 0.5) + 1.4 * Math.sin(far * 1.7 + i), -8 - 22 * ((i * 0.37) % 1) - 0.8 * far + 0.5 * Math.sin(far * 2.6 + i * 2), 78 + 7.5 * far + 16 * (((i * 0.71) % 1) - 0.5));
        at.rotation.set(far * 3 + i, i * 2, far * 2.2); at.scale.setScalar(s > 0 ? 1 : 0); at.updateMatrix(); mesh.setMatrixAt(i, at.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
