// The lens of somebody on his feet, in four sentences.
// 1. The hand owns the direction: nothing here knows how to turn the view.
// 2. He is in the picture: the lens stands beside his head, never in it, and where there is no room behind him it stays there and sees wider.
// 3. One place, reached in one movement: from his head to the side, from there straight back, as far as there is room. In as fast as a wall demands, out slowly and after a pause.
// 4. Only what is firm shortens it: walls, floors, hulls, what somebody could lean on. People, horses and small things make way for the lens, see near.ts.
// So that it never has to leap, the length knows what comes next: a wall that stands somewhat to the side already takes some of it. That is the whole of `length` and it needs no memory.
import type { Vec3 } from '../../shared/types.ts';

/** Metres from there in that direction to the first firm thing, at most `far`. */
export type Free = (from: Vec3, way: Vec3, far: number) => number;

/** Metres of air it likes to have under it. */
const UNDER = 0.12, /** From his soles to the middle of his head. */ TALL = 1.56;
/** Metres to the side of his head, and the least past its middle: more to the side, or else over it. */
export const SIDE = 0.5, PAST = 0.3;
/** Metres his head hangs forward of his middle, if nobody says where it is drawn; metres the lens keeps from its middle; and the parts of the way to the side that are tried. */
export const LEANS = 0.08; const KEEP = 0.4, /** From the middle of his head down to his shoulders. */ NECK = 0.24, /** Aiming, metres from the line of the cross to the middle of his head, and a tenth more for each metre: the circle of 6 degrees round it is free of him. */ CLEAR = 0.28, /** Nearer it is in his head: near.ts takes him out of the picture then. */ OUTSIDE = 0.32, PARTS = [1, 0.78, 0.56, 0.34, 0.12], /** Aiming the whole is further out, and half of it is just past his head. */ PARTS_ = [1, 0.78, 0.5, 0.34, 0.12];
/** Metres the lens keeps from what is behind it and from what is beside it: the picture begins 8 cm before it and is wider than high. */
const BEHIND = 0.06, /** Half its width, where it begins: so far before the lens. In a corner that opens towards him it is broad enough there. */ BROADER = 0.13, BEGINS = 0.08, /** Metres of nothing at all round its middle. */ HAIR = 0.05, /** From a ceiling it rises to. */ GRAZE = 0.2, BESIDE = 0.15, /** From a wall beside it, if that leaves it NARROW metres beside his head. */ LIKES = 0.7, NARROW = 0.34;
/** Metres of length one radian of turning may cost at most, and one metre of walking. At 120 degrees a second that is 4 m/s, an eighth of a metre in a picture. */
const TURN = 2, WALK = 1.3, /** And to the side he turns to faster than that: what it can still come in meanwhile, down to this. */ FLICK = 1.1;
/** Metres a second it comes in for what is only about to stand there, and one more if it is late. For what does stand there it comes at once. */
const IN = 4.8;
/** Radians and metres between two looks, seconds he is looked ahead. */
const FINE = 0.1, STEP = 0.2, SOON = 0.4;
/** What standing well to the side of him is worth, in metres behind him. */
const BROAD = 0.8;
/** Metres before the lens in which nothing firm should fill the picture. */
const NEARBY = 0.75;
/** Metres behind a shoulder that are enough: with them nobody asks for the other one. */
const SEEN = 0.95;
/** Seconds the usual shoulder has to be good before it goes back there, and how much better, in metres behind him, the other one must be to go there. A wall right beside the lens is no reason to stay. */
const HOLDS = 0.6, /** Seconds the key for the other shoulder counts: is there no room by then, he stays where he is. */ KEYED = 0.8, /** A shoulder he chose, so many times as good as any. */ PICKED = 1.5, STAYS = 0.35;
/** Out again: seconds of pause, metres a second. */
const PAUSE = 0.35, OUT = 1.6, /** Nearer than CLOSE he hardly fits into the picture: from there it goes out at once, FIRST metres a second. */ CLOSE = 0.5, FIRST = 3;
/** Metres a second down again from over his head. */
const DOWN = 2.4;
/** Metres a second to the side: over to the other shoulder, or as a door frame comes past. */
const ACROSS = 2.4, /** Metres a second it rises on the way over there while he aims. */ LIFTS = 3;
/** The widest picture for that, degrees, and where his head may stand in it, as a share of its half width. */
const WIDE = 100, EDGE = 0.8, /** Half its height for each metre before the lens. */ HIGH = Math.tan((WIDE * Math.PI) / 360), /** The same while he aims: that comes nearer, in a narrow gap too. There it stands closer beside his head, or the picture had to open to have him in it. */ AIMED = Math.tan((50 * Math.PI) / 360);

/** Metres to his head, as it is drawn, that the lens likes to have before it, and what each one less costs a place: as the room behind him runs out it goes over to the better shoulder while there is still some, past his head and not over it. */
const DEPTH = 0.95, SHALLOW = 2;
export interface Ask {
  dt: number; free: Free; /** The same without the water: that is a floor to the lens and no wall in the picture. */ firm: Free; /** The middle of his head, as he would hold it standing still. */ head: Vec3; velocity: Readonly<Vec3>; /** Metres his head hangs away from the lens: less than nothing if he faces it. */ leans: number; /** Metres it hangs to the right: aiming he lays it to the gun. */ sways: number; /** Metres it is drawn lower than `head`. */ drops?: number; yaw: number; pitch: number;
  /** Metres it would like behind him and beside him. */ back: number; side: number; /** 1 right, -1 left. */ shoulder: number; /** 0 to 1: he aims. */ aims: number;
  /** His hands hold an edge, a ladder or a friend. */ holds?: boolean;
  /** He is somewhere else at once, or the lens comes from another way of seeing him. */ fresh: boolean;
}
export class Arm {
  /** Metres behind him and to the side, above him to come past his head, as it stands. */
  back = 1.7; side = SIDE; up = 0;
  /** Metres of room behind the place it goes to. */ private there = 0; /** Metres from the lens forward to his head, and how far that is below the one it stands beside. */ private deep = 1.7; /** Radians a second the hand turns, and where it looked. */ private spins = 0; private looked = 0; private turns_ = 0; private drops = 0; private wait = 0; private held = 0; /** The shoulder it goes back to: the one he chose, and while he aims the one it had to go to, or it crosses behind his head, and he the cross, only to be home. */ private home = 0; private chosen = 0; /** Seconds left to go where the key sent it. */ private keyed = 0; /** He chose this shoulder himself, and it has not had to leave it since. */ private picked = false;
  readonly eye: Vec3 = [0, 0, 0];

  private ray(q: Ask, from: Vec3, x: number, y: number, z: number, far: number) { const l = Math.hypot(x, y, z); return l < 1e-4 || far <= 0 ? far : Math.min(far, q.free(from, [x / l, y / l, z / l], far)); }
  /** Room to one side of a head there, for a view turned so far. Along a wall it likes to stand nearer to him, or the wall is a third of the picture. */
  private room(q: Ask, at: Vec3, yaw: number, way: number, most: number, wall = LIKES) { const narrow = NARROW + q.aims * Math.max(0, q.sways * way); const far = this.ray(q, at, Math.cos(yaw) * way, 0, -Math.sin(yaw) * way, most + wall); return Math.min(most, Math.max(0, far - BESIDE, 0), Math.max(narrow, far - wall)); }
  /** Room behind that shoulder, at most `most`, from where the head is seen. */
  private behind(q: Ask, at: Vec3, yaw: number, side: number, up: number, most: number, /** What is only just below the lens counts too: the ground falls, and in a moment it stands behind the top of that wall. */ below = 0) {
    if (most <= 0) return 0; const c = Math.cos(q.pitch), x = Math.sin(yaw) * c, y = -Math.sin(q.pitch), z = Math.cos(yaw) * c, rx = Math.cos(yaw) * side, rz = -Math.sin(yaw) * side;
    let far = Math.max(0, this.ray(q, [at[0] + rx, at[1] + up, at[2] + rz], x, y, z, most + BEHIND) - BEHIND); if (below && far > 0) far = Math.min(far, Math.max(0, this.ray(q, [at[0] + rx, at[1] + up - below, at[2] + rz], x, y, z, far + BEHIND) - BEHIND));
    // The lens is as wide as its picture is where it begins: a wall that runs almost along the arm, or a door frame it comes past, would else be a hair beside it. To the inside too where he does not stand there himself.
    const first = Math.sign(side) || 1; for (const way of Math.abs(side) < 0.2 ? [first, -first] : [first]) if (far > 0.05) { const w = BROADER * way; far = Math.min(far, this.ray(q, [at[0] + rx + Math.cos(yaw) * w, at[1] + up, at[2] + rz - Math.sin(yaw) * w], x, y, z, far) + BEGINS); }
    // So far from its middle there is nothing at all, whatever slant a wall has.
    for (const w of [HAIR, -HAIR]) if (far > 0.05) far = Math.min(far, Math.max(0, this.ray(q, [at[0] + rx + Math.cos(yaw) * w, at[1] + up, at[2] + rz - Math.sin(yaw) * w], x, y, z, far + HAIR) - HAIR));
    // A ceiling it rises to as he looks down, the same.
    if (y > 0.02 && far > 0.05) { const l = Math.hypot(x * far, y * far + GRAZE, z * far); far *= Math.min(1, this.ray(q, [at[0] + rx, at[1] + up, at[2] + rz], x * far, y * far + GRAZE, z * far, l) / l); }
    // A post or the end of a wall between the two: nearer, until there is none, neither before the middle of him nor before his head as it hangs, unless that is in a wall itself.
    const lean = Math.abs(q.leans), hangs = lean > 0.03 && this.ray(q, at, -Math.sin(yaw) * q.leans, 0, -Math.cos(yaw) * q.leans, lean + 0.02) > lean + 0.01, lx = Math.sin(yaw) * q.leans, lz = Math.cos(yaw) * q.leans, clear = (b: number, nx: number, nz: number) => { const X = rx + x * b + nx, Y = up + y * b, Z = rz + z * b + nz, l = Math.hypot(X, Y, Z); return this.ray(q, nx || nz ? [at[0] - nx, at[1], at[2] - nz] : at, X, Y, Z, l) > l - 0.01; };
    const sees = (b: number) => clear(b, 0, 0) && (!hangs || clear(b, lx, lz));
    if (far > 0.05 && !sees(far)) { let a = 0, b = far; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; if (sees(m)) a = m; else b = m; } far = a; } return far;
  }
  /** The longest arm for now that will not have to leap: as long as there is room, and no longer than a wall beside it allows for the time it takes to turn or walk there. */
  private length(q: Ask, side: number, up: number, most: number) {
    // He falls: what is under the lens now stands behind it in a moment.
    const falls = Math.max(0, -q.velocity[1]) * SOON, under = falls > UNDER ? Math.max(UNDER, Math.min(falls, q.free(q.head, [0, -1, 0], falls + 0.05) - 0.05, q.firm(q.head, [0, -1, 0], falls + TALL) - TALL)) : UNDER;
    let far = this.behind(q, q.head, q.yaw, side, up, most, under);
    for (let turn = FINE; turn * (Math.abs(this.spins) > IN / TURN ? Math.max(FLICK, IN / Math.abs(this.spins)) : TURN) < far; turn += FINE) for (const way of [1, -1]) { const spare = turn * (way * this.spins > IN / TURN ? Math.max(FLICK, IN / Math.abs(this.spins)) : TURN), need = far - spare; if (need <= 0) continue; far = Math.min(far, this.behind(q, q.head, q.yaw + turn * way, /* Holding on to an edge he has its post at his shoulder: turned so far the lens stands nearer to his head, and no nearer behind him. */ q.holds ? (Math.sign(side) || 1) * this.room(q, q.head, q.yaw + turn * way, Math.sign(side) || 1, Math.abs(side), BESIDE) : side, up, need) + spare); }
    const [vx, , vz] = q.velocity, speed = Math.hypot(vx, vz); if (speed > 0.4) {
      const walk = Math.min(WALK, IN / speed), goes = Math.min(speed * SOON, Math.max(0, this.ray(q, q.head, vx, 0, vz, speed * SOON + 0.3) - 0.3));
      for (let step = STEP; step < goes && step * walk < far; step += STEP) { const spare = step * walk, at: Vec3 = [q.head[0] + (vx / speed) * step, q.head[1], q.head[2] + (vz / speed) * step]; far = Math.min(far, this.behind(q, at, q.yaw, side, up, far - spare) + spare); }
    } return far;
  }
  /** Does something firm right before the lens fill much of the picture: the top of a low wall, a post, a frame? Four looks, each halfway to a corner. */
  private filled(q: Ask, side: number, up: number, back: number) {
    const c = Math.cos(q.pitch), n = Math.sin(q.pitch), S = Math.sin(q.yaw), C = Math.cos(q.yaw), f: Vec3 = [-S * c, n, -C * c], u: Vec3 = [S * n, c, C * n], at: Vec3 = [q.head[0] + C * side - f[0] * back, q.head[1] + up - f[1] * back, q.head[2] - S * side - f[2] * back]; let shut = 0;
    for (const x of [-0.5, 0.5]) for (const y of [-0.28, 0.28]) { const l = Math.hypot(1, x, y); if (q.firm(at, [(f[0] + C * x + u[0] * y) / l, (f[1] + u[1] * y) / l, (f[2] - S * x + u[2] * y) / l], NEARBY * l) < NEARBY * l - 0.01) shut++; } return shut > 1;
  }
  /** Room beside him, now and in a moment. */
  private beside(q: Ask, way: number, most: number) {
    let far = this.room(q, q.head, q.yaw, way, most); for (const turn of [0.25, -0.25, 0.5, -0.5]) far = Math.min(far, this.room(q, q.head, q.yaw + turn, way, most) + Math.abs(turn) * 0.7);
    const [vx, , vz] = q.velocity, speed = Math.hypot(vx, vz); if (speed > 0.4) { const step = Math.min(speed * 0.15, Math.max(0, this.ray(q, q.head, vx, 0, vz, speed * 0.15 + 0.3) - 0.3)); far = Math.min(far, this.room(q, [q.head[0] + (vx / speed) * step, q.head[1], q.head[2] + (vz / speed) * step], q.yaw, way, most) + step * 0.5); } return far;
  }
  /** Metres it rises to come past his head, and never so far that his shoulders fall out of the picture. */
  private rise(q: Ask, side: number, back: number) {
    // Softly from the side on: on a circle round his head the first centimetre would lift it by a hand. And right at his ear as far as it must, or it would be in it and he not drawn.
    const past = Math.max(PAST, 0.42 * q.aims), deep = Math.max(0, back + q.leans), over = Math.max(Math.min(past * Math.max(0, 1 - (side / past) ** 2), deep * 0.3 + Math.max(0, back - SEEN)), Math.sqrt(Math.max(0, OUTSIDE ** 2 - (side - q.sways) ** 2 - deep * deep)), q.aims * Math.sqrt(Math.max(0, (CLEAR + 0.1 * deep) ** 2 - (side - q.sways) ** 2)));
    return over < 0.01 ? 0 : Math.max(0, this.ray(q, q.head, 0, 1, 0, over + 0.12) - 0.12);
  }
  /** Where beside him: the usual shoulder as long as there is something behind it. Otherwise that place, at either side and as far out as may be, from which he is seen best: the most room behind it, he no further out than the edge of the picture and the lens not in his head. */
  private place(q: Ask): number {
    if (q.shoulder !== this.chosen && !q.fresh) { /* The key: at once, and that is where he is at home until he is there. */ this.keyed = KEYED; this.picked = true; this.held = HOLDS + 1; } else if (q.fresh || (this.keyed -= q.dt) < 0 || (Math.sign(this.side) === this.chosen && Math.abs(this.side) > NARROW - 0.02)) this.keyed = 0;
    if (q.fresh || (!this.keyed && Math.sign(this.side) !== this.chosen)) this.picked = false;
    if (q.fresh || q.aims < 0.5 || q.shoulder !== this.chosen) this.home = this.chosen = q.shoulder; else if (!this.keyed && Math.abs(this.side) > NARROW - 0.02) this.home = Math.sign(this.side);
    const home = this.home, rooms = [this.beside(q, home, q.side), 0], usual = home * rooms[0]; const good = rooms[0] > q.side - 0.05 && this.length(q, usual, 0, SEEN) >= SEEN - 0.01, there = Math.sign(this.side) === home;
    // Back to the usual shoulder only when that has been good for a moment, or it goes to and fro over his head as he walks along a wall.
    this.held = good ? this.held + q.dt : 0; if (good && (q.fresh || there || this.held > HOLDS)) { this.there = SEEN; return usual; }
    rooms[1] = this.beside(q, -home, q.side); let best = -9, take = usual;
    for (const [k, way] of [home, -home].entries()) for (const part of q.aims > 0.5 ? PARTS_ : PARTS) {
      const most = q.side * part, side = Math.min(most, rooms[k]);
      const far = this.length(q, side * way, 0, SEEN), deep = far + q.leans, /** Metres from his head to the side, where it is drawn: a blow throws it half a metre. */ off = Math.abs(side * way - q.sways), /** How far beyond EDGE his head would stand in the widest picture. */ out = Math.min(3, Math.max(0, Math.max(off / 1.78, Math.sqrt(Math.max(0, OUTSIDE ** 2 - off * off - deep * deep))) / (Math.max(0.02, deep) * (HIGH + (AIMED - HIGH) * q.aims)) - EDGE)), near = Math.max(0, KEEP - Math.hypot(off, deep)), /** Nearer to the cross than that it stands over his head, and sees him only if the picture opens downwards. */ over = q.aims * Math.min(3, Math.max(0, (Math.sqrt(Math.max(0, (CLEAR + 0.1 * deep) ** 2 - off * off)) + NECK) / (Math.max(0.02, deep) * AIMED) - 1));
      const worth = Math.min(far, SEEN) + BROAD * Math.min(1, side / q.side) + (k ? 0 : 0.12) + (Math.abs(side * way - this.side) < 0.08 ? 0.05 : 0) + ((this.keyed ? home : Math.sign(this.side)) === way && !q.fresh ? STAYS * (/* Aiming, the way over there is across the cross: only from where he is on it already. */ q.aims > 0.5 ? (Math.abs(side * way - q.sways) < CLEAR / 2 ? 0 : 4) : this.picked ? PICKED : rooms[k] > q.side - 0.05 ? 1 : 0.25) : 0) - 5 * out - 2 * near - over - SHALLOW * (/* Aiming, the other shoulder is across the cross. */ 1 - q.aims) * Math.max(0, DEPTH - deep) - 4 * q.aims * Math.max(0, CLEAR - Math.abs(side * way - q.sways)); if (worth > best) { best = worth; take = side * way; this.there = far; }
    } return take;
  }
  /** Where the lens stands now. */
  stand(q: Ask): Vec3 {
    { const by = Math.atan2(Math.sin(q.yaw - this.looked), Math.cos(q.yaw - this.looked)); this.looked = q.yaw; this.turns_ = q.fresh ? 0 : by / Math.max(q.dt, 1e-3); }
    const { dt, head, yaw, pitch } = q, place = this.place(q), way = Math.sign(this.side) || 1;
    // Everything to the side is a movement. Only out of a wall it goes at once.
    if (q.fresh) this.side = place; else { const most = ACROSS * dt; let next = this.side + Math.max(-most, Math.min(most, place - this.side)); /* Aiming, the way over is round the circle that stays free, and that begins like a wall: it stood 24 cm higher from one picture to the next. Up first, and aside only as far as that carries it. */ const lifts = this.up + LIFTS * dt; if (q.aims > 0.5 && Math.abs(next) < Math.abs(this.side) && this.rise(q, next, this.back) > lifts) { let a = this.side, b = next; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (this.rise(q, m, this.back) > lifts) b = m; else a = m; } next = a; } /* Further out only where that does not push it at him: on a stair it went 16 cm aside, there a wall stood behind it, and it came half a metre nearer in four pictures. */ if (q.aims > 0.5 || Math.abs(next) <= Math.abs(this.side) || Math.sign(next) !== way || this.back < SEEN || this.behind(q, head, yaw, next, this.up, this.back) > this.back - IN * dt) this.side = next; const held = this.room(q, head, yaw, way, Math.abs(this.side), BESIDE); if (Math.abs(this.side) > held + 0.04 && Math.sign(this.side) === way) this.side = way * held; }
    const over = this.rise(q, this.side, this.back), still = this.up - DOWN * dt; this.up = q.fresh || over >= still ? over : Math.max(over, Math.min(still, this.ray(q, head, 0, 1, 0, still + 0.12) - 0.12)); this.spins = this.turns_; let far = this.length(q, this.side, this.up, q.back); this.spins = 0; while (far > SEEN && this.filled(q, this.side, this.up, far)) far = Math.max(SEEN, far - 0.2);
    if (!q.fresh && far < this.back) far = Math.max(far, Math.min(this.behind(q, head, yaw, this.side, this.up, this.back), this.back - (IN + Math.min(1, (this.back - far) * 4)) * dt));
    if (q.fresh || far <= this.back) { this.wait = far < this.back - 0.01 ? PAUSE : this.wait; this.back = far; } else if (this.back < CLOSE) this.back = Math.min(far, this.back + FIRST * dt); else if ((this.wait -= dt) <= 0) this.back = Math.min(far, this.back + Math.min(OUT, (far - this.back) * 5 + 0.05) * dt);
    this.deep = this.back + q.leans; this.drops = q.drops ?? 0; const c = Math.cos(pitch); this.eye[0] = head[0] + Math.cos(yaw) * this.side + Math.sin(yaw) * c * this.back; this.eye[1] = head[1] + this.up - Math.sin(pitch) * this.back; this.eye[2] = head[2] - Math.sin(yaw) * this.side + Math.cos(yaw) * c * this.back; return this.eye;
  }
  /** Degrees the picture needs so that his head is in it, and his shoulders, over which he is else a cap at its lower edge while the lens goes across behind him. */
  field(aspect: number) { return this.deep < 0.05 ? WIDE : Math.min(WIDE, (Math.atan(Math.max(Math.max(Math.abs(this.side) / aspect, this.up + this.drops) / (this.deep * EDGE), (this.up + this.drops + NECK) / Math.max(0.1, this.back))) * 360) / Math.PI); }
}
