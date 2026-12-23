// Per-soldier arrays of the behaviour files. Imports nothing, because state.ts needs it before anything else exists.

export function nerves(n: number) {
  return {
    startle: new Uint16Array(n),
    flinch: new Uint8Array(n),
    /** 0 has noticed nothing. 1 has heard the fighting and knows where it came from. */
    alarm: new Uint8Array(n),
    sourceX: new Float32Array(n),
    sourceZ: new Float32Array(n),
    /** Not before this tick does he jerk again. Otherwise steady fire would freeze a crowd. */
    steady: new Uint32Array(n),
    /** Close enough that a posed man drops what he was told to do and fights. */
    roused: new Uint8Array(n),
    /** How often a posed man has started and gone back to his post. */
    unrest: new Uint8Array(n),
    /** His troop is getting up, so he does too. */
    sworn: new Uint8Array(n),
    /** Set by the mission: he looks up, but fights only when hurt or told to join. */
    calm: new Uint8Array(n),
    hold: new Uint8Array(n),
    holdTicks: new Uint16Array(n),
  };
}

export function crowdings(n: number) {
  return {
    /** Ticks left of a shove or grab being prepared, and which of the two. */
    press: new Uint8Array(n),
    pressKind: new Uint8Array(n),
    /** Whole length of the wind-up in progress. */
    windup: new Uint8Array(n),
    /** A place in a shield wall, valid until slotUntil. */
    slotX: new Float32Array(n),
    slotZ: new Float32Array(n),
    slotYaw: new Float32Array(n),
    slotUntil: new Uint32Array(n),
  };
}

export function routes(n: number) {
  return {
    /** Panel index + 1 of the window he is taking, negative when he goes through it against its normal. */
    gap: new Int32Array(n),
    gapTicks: new Uint8Array(n),
  };
}
