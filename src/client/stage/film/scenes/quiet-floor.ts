import { COPYISTS } from '../../../../../content/missions/12-quiet-floor/places.ts';
import type { Vec3 } from '../../../../shared/types.ts';
import { render, type LocalLight } from '../../../render/api.ts';
import { ending, opening, take } from '../compose.ts';
import { Page } from '../page.ts';

// The scribe sits on the seventh floor of the library, his desk and candle in front of him.
// The last copyist still has a writing desk. The first keeps his ledger on the floor.
const [X, Y, Z, YAW] = COPYISTS[5], SCRIBE: Vec3 = [X, Y, Z], STOPS = 4.3, /** Until here the picture is up there with him. */ DESK = 9.4;
const desk = (ahead: number, up: number, right = 0): Vec3 => [SCRIBE[0] - Math.sin(YAW) * ahead + Math.cos(YAW) * right, SCRIBE[1] + up, SCRIBE[2] - Math.cos(YAW) * ahead - Math.sin(YAW) * right];

/** The sheet lies beside his candle, turned to him. Its own frame: x along the line, y up, z down the page and towards him. */
const SHEET = desk(0.81, 0.79, 0.075), sheet = (x: number, y: number, z: number): Vec3 => { const a = YAW; return [SHEET[0] + Math.cos(a) * x + Math.sin(a) * z, SHEET[1] + y, SHEET[2] - Math.sin(a) * x + Math.cos(a) * z]; };

/** A pen writes by the light of a candle. It stops: he has heard something. Then the four who are down there, and the only lit floor in the building. */
export const pen = opening('Quiet Floor', [
  take(6.6, { from: sheet(0.015, 0.125, 0.222), to: sheet(0.032, 0.09, 0.182), look: sheet(0.002, 0.004, 0.014), lookTo: sheet(0.024, 0.004, 0.014), lens: 26, lensTo: 20, sharp: sheet(0.004, 0.003, 0.0175), sharpTo: sheet(0.027, 0.003, 0.0175), range: 0.012, spread: 5, hand: 0.12 }),
  // From behind him. He does not turn round. He listens.
  take(2.8, { from: desk(-1.7, 1.58, 1.14), to: desk(-1.55, 1.55, 1.06), look: desk(0.42, 1.27, 0.1), lens: 28, lensTo: 27, sharp: desk(0, 1.2), range: 0.4, spread: 3.5, hand: 0.5, grade: { stops: -0.7 } }),
  take(4.8, { from: [-342.4, -1.5, 43], to: [-344.6, -1.9, 42], look: [-384, 17, 38], lookTo: [-384, 11, 38], lens: 46, lensTo: 50, hand: 0.9 }),
], {
  facing: 1.55, pitch: 0.16, grade: { stops: -0.1, contrast: 1.24, saturation: 0.92, warmth: 0.08, vignette: 0.46, fill: 0.04 },
  noises: [{ at: 0, id: 'pen/writes', position: SHEET }, { at: STOPS, id: 'monk/stops', position: desk(0, 1.2) }],
  dress(root) {
    const page = new Page(); page.object.position.set(...SHEET); page.object.rotation.set(0.12, YAW, 0, 'YXZ'); root.add(page.object); let flame: LocalLight | null = null;
    return {
      begin() { flame = render.lights.add({ position: sheet(-0.2, 0.17, -0.1), color: 0xffa550, candela: 0, radius: 1.6, shadow: true }); },
      // The same page, with its line broken off, for as long as anybody sees the desk. His own book and pen lie where it is.
      staged(f, t) {
        if (t < DESK) f.notes = f.notes.filter((n) => n.key !== 'book5' && n.key !== 'quill5');
        // So near only his sleeve and his hand are in the picture, and the copyist of the host has no fingers for a pen.
        if (t < 6.6) f.actor('film/scribe', 'parka', desk(0.3, -0.36, -0.06), 'wait', YAW, { rightHand: page.palm() });
      },
      update(t) { page.object.visible = t < DESK; page.update(Math.min(t, STOPS), t - STOPS, t >= 6.6); if (flame) flame.candela = t < 6.6 ? 2.6 * (0.93 + 0.05 * Math.sin(t * 11) + 0.04 * Math.sin(t * 27)) : 0; },
      end() { flame?.remove(); flame = null; },
    };
  },
});

/** A bench, a lamp, a list. Then the way it looks from there: one lit floor, and somebody puts it out. */
export const names = ending([
  // The page, close. A finger's width of light, and names from top to bottom.
  take(5, { from: [-345.31, -2.47, 36.02], to: [-345.36, -2.53, 35.94], look: [-345.5, -3.2, 35.54], lens: 38, lensTo: 34, sharp: [-345.5, -3.2, 35.6], range: 0.5, hand: 0.5 }),
  // From behind them: the bench is small, and up there somebody is still awake.
  take(8, { from: [-341.6, -2.2, 38.4], to: [-338.4, -2.1, 42.6], look: [-352, -0.5, 39], lookTo: [-384, 10.5, 38], lens: 44, lensTo: 56, hand: 0.6 }),
], { grade: { saturation: 0.9, contrast: 1.18, vignette: 0.36 } });
