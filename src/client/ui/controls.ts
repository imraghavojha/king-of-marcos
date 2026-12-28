import { el, pick } from './dom.ts';

/** What each key does, in the order in which a new player needs it. The bindings are in core/input.ts. */
export const CONTROLS: readonly [does: string, keys: string, pad: string][] = [
  ['Walk', 'W A S D', 'Left stick'], ['Look around', 'Mouse', 'Right stick'], ['Run', 'Shift', 'Press left stick'], ['Jump, climb', 'Space', 'A'],
  ['Open, take, help, get in', 'E', 'Y'], ['Crouch', 'C', 'B'], ['Dive', 'X', 'Up'],
  ['Aim', 'Right button', 'LT'], ['Shoot', 'Left button', 'RT'], ['Reload', 'R', 'X'], ['Strike', 'F', 'RB'], ['Throw', 'G', 'LB'],
  ['Change weapon', '1 to 9, wheel', 'Left, right'], ['Look over the other shoulder', 'Q', 'Press right stick'], ['Bag', 'B', 'Down'],
  ['What is there to do', 'Tab', 'View'], ['Pause', 'Esc', 'Menu'],
];
export function controlsPanel(back: () => void): HTMLElement {
  const table = el('div', 'controls', el('b', '', ''), el('b', '', 'Keys and mouse'), el('b', '', 'Pad'));
  for (const [does, keys, pad] of CONTROLS) table.append(el('span', '', does), el('span', '', keys), el('span', '', pad));
  return el('div', 'menu', table, pick('Back', back));
}
/** For somebody who has never played: the few he needs at once, on the card of the first mission. */
export function firstKeys(onPad: boolean) {
  return ['Walk', 'Look around', 'Run', 'Jump, climb', 'Open, take, help, get in', 'What is there to do'].map((does) => { const row = CONTROLS.find(([d]) => d === does)!; return [does, row[onPad ? 2 : 1]] as const; });
}
