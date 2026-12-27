/**
 * Where the head of a flood stands and which way it runs. The simulation knows only its depth (z), and round a bend that says
 * little. The stage writes it down in every picture in which it draws the wave, and the river lies down in front of it.
 */
/** `cold`: 0 to 1, how far its river is black instead of brown. */
export const head = { on: false, x: 0, z: 0, dx: 0, dz: 1, cold: 0 };
