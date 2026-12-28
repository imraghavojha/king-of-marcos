/** One optional light update per frame on High. Lost shadow coverage and
 * invalid static depth still take priority. The two near maps stay live. */
export const LIGHT_CYCLE = Array.from({ length: 32 }, (_, i) => ({
  clouds: i % 4 === 0,
  mirror: i % 4 === 1 ? i >> 2 : -1,
  plain: i === 2,
  probe: i === 18,
  atmosphere: i === 10 || i === 26,
  cascade: i % 4 === 3 ? 2 : i % 8 === 6 ? 3 : -1,
}));
export type LightSlot = (typeof LIGHT_CYCLE)[number];

/** In steady weather the finished cloud maps still slide every frame.
 * Let their replacements and the indirect light advance at half rate.
 * The plain source changes at slot 2. Mirror 0, at slot 1 of the next
 * round, is the last level to read that source. Keep the sun slots. */
const calm = Array.from({ length: 64 }, (_, frame) => {
  const slot = LIGHT_CYCLE[frame % 32];
  const reflect = frame >= 2 && frame < 34;
  return {
    ...slot, clouds: slot.clouds && frame % 8 === 0,
    plain: slot.plain && reflect, mirror: reflect ? slot.mirror : -1, probe: slot.probe && reflect,
  };
});
export function lightSlot(frame: number, steady: boolean): LightSlot {
  return steady ? calm[frame % calm.length] : LIGHT_CYCLE[frame % LIGHT_CYCLE.length];
}
