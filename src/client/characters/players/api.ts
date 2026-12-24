import type { Body } from './index.ts';

/** Everyone on screen, by player id. */
export const bodies = new Map<number, Body>();

/** `street`: dressed, as in the whole game. `home`: just got up, in a T-shirt and bare feet, without cap or glasses. */
export type Look = 'street' | 'home';

/**
 * What the four are wearing. The stage may say it every frame; only a change does anything.
 * A change waits until this machine's camera does not see the person, so nobody is seen changing. `now` does not wait: use it on a
 * cut, behind a closed door or while the picture is black.
 */
export const wardrobe = {
  look: 'street' as Look, hurry: false,
  wear(look: Look, now = false): void { if (look !== this.look) { this.look = look; this.hurry = now; } else if (now) this.hurry = true; },
};
