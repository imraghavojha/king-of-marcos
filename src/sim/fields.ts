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
    /** Up to this tick he only watches, because enough of them are fighting already. */
    kept: new Uint32Array(n),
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
    /** Player id + 1 of the player he has left the front to fight. */
    cast: new Uint8Array(n),
    /** Sent in by drive.ts: since which tick, whether he goes round to the other side and to which bearing, and not again before this tick. */
    sent: new Uint32Array(n),
    round: new Uint8Array(n),
    bearing: new Float32Array(n),
    tired: new Uint32Array(n),
    /** Going round to a second side until this tick, and so far from the player. 1: this wind-up is a shot from there. See second.ts. */
    flank: new Uint32Array(n),
    flankR: new Float32Array(n),
    second: new Uint8Array(n),
    /** An ordinary bolt that goes where the player runs, unless he heeds the call: 1 the man follows him with it, 2 the player has turned off. See follow() in second.ts. */
    ahead: new Uint8Array(n),
    /** He holds one of the places at his player: called out and near him. See holds() in front.ts. */
    place: new Uint8Array(n),
    /** The head of an army strikes until this tick. Those have a file of their own and no wind. See bosses/basis.ts. */
    blow: new Uint32Array(n),
    /** Ticks for which he steps back, because somebody fell. */
    recoil: new Uint8Array(n),
    /** Ticks for which he has to move on, because he was standing in a doorway. */
    narrow: new Uint8Array(n),
    /** His part in a squad: 1 keeps the player busy, 2 and 3 go round him. */
    part: new Uint8Array(n),
    /** Ordered to keep four metres from the next man: his number among them, from 1. */
    apart: new Uint8Array(n),
    /** His place in a line of the household. See manner.ts. */
    postX: new Float32Array(n),
    postZ: new Float32Array(n),
    /** On a fixed way: how far beside his line he goes, and by how much he stands off it right now. See lanes.ts. */
    lane: new Float32Array(n),
    /** And how far behind his place, where there is no room beside it. */
    lag: new Float32Array(n),
    /** How a horse stood after the last tick, horse.ts. 0: not yet. */
    rein: new Float32Array(n),
    reinX: new Float32Array(n),
    reinZ: new Float32Array(n),
    /** Radians a tick it is bending, and for how many ticks it still backs up. */
    bend: new Float32Array(n),
    /** Metres a horse with weight made in its last tick (horse.ts). */
    stride: new Float32Array(n),
    backs: new Uint8Array(n),
    /** Ticks in which there was no room for the whole of it. */
    pinned: new Uint8Array(n),
    /** The last place where it stood free, and ticks in which it does not squeeze through again. */
    freeX: new Float32Array(n),
    freeZ: new Float32Array(n),
    tight: new Uint16Array(n),
    laneX: new Float32Array(n),
    laneZ: new Float32Array(n),
    /** Where he last got anywhere on foot, and when. See balk() in recovery.ts. */
    treadX: new Float32Array(n),
    treadZ: new Float32Array(n),
    treadAt: new Uint32Array(n),
    /** How often he has given up trying within two metres of this place. */
    balked: new Uint8Array(n),
    balkX: new Float32Array(n),
    balkZ: new Float32Array(n),
    /** Until this tick he keeps back from a player who is above or below him and out of reach. */
    aloof: new Uint32Array(n),
    under: new Uint8Array(n),
    /** Wounds that last, and whether he has given up. Bits in body.ts. */
    maimed: new Uint8Array(n),
    kneeUntil: new Uint32Array(n),
    /** Ticks until he stands again who was struck down: over one knee and one hand. See rises() in body.ts. */
    rising: new Uint8Array(n),
    /** Ticks he has been at somebody's throat with nothing begun. See EAGER in pressure.ts. */
    eager: new Uint8Array(n),
    /** The blow he is at is one with his club, though he has somebody's gun. */
    clubs: new Uint8Array(n),
    /** Twice the ticks he has stood at an edge with nothing below it. See brim() in army.ts. */
    edge: new Uint8Array(n),
    /** Ticks he has run after somebody, and until when he is out of breath. See chase.ts. */
    breath: new Uint8Array(n),
    blown: new Uint32Array(n),
    /** Until this tick his ears ring: he ducks where he is, hears no order and strikes nobody. */
    deaf: new Uint32Array(n),
    /** Until this tick a commander does not let himself be stabbed again. */
    onGuard: new Uint32Array(n),
    /** What he wears, two bits for each part. See armour.ts. */
    armour: new Uint8Array(n),
    /** Ticks for which he points at a roof (`signals`) or looks where somebody points, and until when he does not begin again. */
    pointing: new Uint8Array(n),
    signals: new Uint8Array(n),
    quiet: new Uint32Array(n),
    /** Ordered to watch roofs and windows. */
    skyward: new Uint8Array(n),
    /** Id of the band whose plan he follows. 0 when in none. See bands.ts. */
    band: new Uint16Array(n),
    /** In a herd: the next point of its way, from 1. 0 when in none. */
    herd: new Uint8Array(n),
    /** Ticks for which he holds on to something, because the floor has tipped. */
    cling: new Uint8Array(n),
    /** 1: he has lost his footing on a floor that tips, and is not on his feet again yet. */
    slid: new Uint8Array(n),
    /** What he is about to throw at somebody he cannot reach. */
    hurl: new Uint8Array(n),
    /** What stands between him and the player. 1 at eye level, 2 at the knee, 8 once he has looked. */
    glance: new Uint8Array(n),
    /** Something solid stands where his way round would begin. */
    curve: new Uint8Array(n),
    /** Ticks for which he glides on at the same speed before he thinks again, and by how much each tick. */
    coast: new Uint8Array(n),
    glideX: new Float32Array(n),
    glideY: new Float32Array(n),
    glideZ: new Float32Array(n),
    /** An officer fell before his eyes, and he has not made up his mind yet. */
    shaken: new Uint8Array(n),
    /** Where he runs to when he runs. Zero: just away. */
    fleeX: new Float32Array(n),
    fleeZ: new Float32Array(n),
    /** How sure he is that there is somebody. See wits.ts. */
    wits: new Uint8Array(n),
  };
}

export function routes(n: number) {
  return {
    /** Panel index + 1 of the window he is taking, negative when he goes through it against its normal. */
    gap: new Int32Array(n),
    gapTicks: new Uint8Array(n),
  };
}

/** Men who have been kicked. See kick.ts. */
export function throws(n: number) {
  return {
    /** 1 in the air or sliding, 2 on the ground. */
    thrown: new Uint8Array(n),
    thrownTicks: new Uint8Array(n),
    /** Index + 1 of the man the boot met, who counts how many went down after him. */
    thrownRoot: new Uint16Array(n),
    thrownLinks: new Uint8Array(n),
    thrownPush: new Float32Array(n),
    /** Where his fall began. */
    thrownTop: new Float32Array(n),
    falling: new Uint8Array(n),
    /** The kick has killed him. He dies when he comes to rest. */
    doomed: new Uint8Array(n),
    /** Ticks for which he sees stars after a bottle or a brick, and how many it were. See toss.ts. */
    dazed: new Uint8Array(n),
    dazedFor: new Uint8Array(n),
    /** The telephone he hears, and the tick from which it is all he thinks of. See phone.ts. */
    call: new Uint32Array(n),
    callAt: new Uint32Array(n),
    /** When he last jumped out of the way of a car nobody drives. */
    dodged: new Uint32Array(n),
    /** Until this tick he keeps away from the edge he saw somebody go over. */
    wary: new Uint32Array(n),
    lipX: new Float32Array(n),
    lipZ: new Float32Array(n),
    lipYaw: new Float32Array(n),
  };
}
