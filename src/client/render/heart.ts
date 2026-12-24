import { breathOf, type Waters } from '../../shared/under.ts';
import type { PlayerState } from '../../shared/types.ts';

// Want of breath, for the picture, the small sign and sound. Without three.js, so that sound can read it. render/under.ts moves it on, once a frame.

/** From this much air on he feels it. 1 is full lungs. */
export const UNEASY = 0.55;
/** 0 to 1. Nothing at first, a lot at the end. */
export const strainOf = (air: number): number => Math.min(1, Math.max(0, UNEASY - air) / (UNEASY - 0.04)) ** 1.6;
/** Beats of his heart per second. */
export const pulse = (air: number): number => 1.1 + 1.5 * Math.min(1, Math.max(0, UNEASY - air) / UNEASY);

export const heart = {
  /** Air left, 1 to 0, and what he feels of it: 0 to 1, smoothed. It takes a second to leave him after he has come up. */
  air: 1, strain: 0,
  /** Counts the beats, and the seconds since the last one. The picture closes in on the beat, and again 0.24 s later. */
  beats: 0, since: 9,
};
export function beat(p: PlayerState | undefined, mission: Waters, dt: number): void {
  const air = heart.air = p ? breathOf(p, mission) : 1, strain = strainOf(air);
  heart.since += dt; if (heart.since > 1 / pulse(air)) { heart.since = 0; heart.beats++; }
  heart.strain += (strain - heart.strain) * (1 - Math.exp(-dt * (strain > heart.strain ? 6 : 2.5)));
  if (heart.strain < 0.004) heart.strain = 0;
}

/** Five small bubbles under the crosshair that go out one after the other. Only for those who want a sign besides the picture. */
export class Sign {
  private readonly dots: HTMLElement[]; private readonly root: HTMLElement; private shown = -1;
  constructor(ui: HTMLElement) {
    this.root = ui.ownerDocument.createElement('div');
    this.root.setAttribute('role', 'meter'); this.root.setAttribute('aria-label', 'Air'); this.root.setAttribute('aria-valuemin', '0'); this.root.setAttribute('aria-valuemax', '5');
    this.root.style.cssText = 'position:absolute;left:50%;top:62%;transform:translateX(-50%);display:flex;gap:7px;pointer-events:none;opacity:0;transition:opacity .3s';
    this.dots = Array.from({ length: 5 }, () => { const d = ui.ownerDocument.createElement('i'); d.style.cssText = 'width:9px;height:9px;border-radius:50%;border:1.5px solid #e9f6f2;box-shadow:0 0 3px #000a;transition:opacity .25s'; this.root.append(d); return d; });
    ui.append(this.root);
  }
  /** Full lungs need no sign. */
  update(air: number, wanted: boolean): void {
    const left = wanted && air < 0.995 ? Math.ceil(air * 5) : -1; if (left === this.shown) return;
    this.shown = left; this.root.style.opacity = left < 0 ? '0' : '0.9'; if (left < 0) return;
    this.root.setAttribute('aria-valuenow', String(left)); this.dots.forEach((d, i) => { d.style.opacity = i < left ? '1' : '0.18'; });
  }
}
