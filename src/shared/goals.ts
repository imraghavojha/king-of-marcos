/** Said of an act that has no goal of its own (guidance() in sim/acts.ts). An answer for whoever asks with Tab, and for nobody else: the mark on the screen says as much. */
export const LOOK = 'Look around', MARKER = 'Reach the marker';
export const saysNothing = (goal: string) => goal === LOOK || goal === MARKER;
