import type { Game } from './index.ts';
import type { PlayerState } from '../shared/types.ts';
import type { Goal } from './choice.ts';
import { packed } from '../shared/pockets.ts';
import { WEAPON_STATS } from '../shared/weapons.ts';
import { lies } from './fallen.ts';

// One player and four: section 6 of docs/DIRECTOR.md. Together there are reasons to split up, reasons not to be left
// alone, and a hand is worth giving. Alone there is more time, fewer things at once, and a friend on the phone.

export interface Crew {
  /** By player: ticks he has been far from everybody. */
  apart: Record<number, number>;
  /** By player: tick at which he last had an enemy near him. */
  busy: Record<number, number>;
  /** Somebody has gone off alone, and they have noticed. Player id. */
  stray?: number;
  /** Not before this tick again. */
  next: number;
  /** Tick at which somebody last spoke. */
  spoke: number;
  /** Lines that have been said in this mission. */
  said: string[];
  mood: string;
  retries: number;
}
export const crewState = (): Crew => ({ apart: {}, busy: {}, next: 0, spoke: 0, said: [], mood: '', retries: 0 });

/** Metres from everybody, and ticks, until they come for whoever is alone. */
const FAR = 40,
  LONG = 360,
  /** Never sooner again, for anybody. */
  AGAIN = 2700,
  /** Without an enemy within 25 m for this long, while friends have some, he is somebody they have forgotten. */
  IDLE = 240;
const flat = (a: PlayerState, b: PlayerState) => Math.hypot(a.position[0] - b.position[0], a.position[2] - b.position[2]);
const up = (p: PlayerState) => p.health > 0 && p.stance !== 'dead';
export const isAlone = (g: Game) => g.s.players.length === 1;

/** Somebody who has nothing to do while the others fight. The next group is his. */
export function forgotten(g: Game, p: PlayerState) {
  const { busy } = g.s.acts.crew,
    { time } = g.s;
  return g.s.players.length > 1 && time - (busy[p.id] ?? time) > IDLE && g.s.players.some((o) => o !== p && up(o) && time - (busy[o.id] ?? -999) < 60);
}

/** What a friend calls out the first time they want something else than the players. */
const WANTS: Partial<Record<Goal, [together: string, alone: string]>> = {
  burn: ['They’re at the car with torches!', 'Is that… are they lighting a car?'],
  steal: ['Hey! They’re walking off with our stuff!', 'Somebody’s stealing your ammo, man.'],
  door: ['They’re blocking the door!', 'That’s your door. They’re on your door.'],
};
/** The friend on the phone, for whoever plays alone. Each once in a mission. */
const PHONE = {
  rest: ['Still there? Good. Drink something.', 'Okay. Breathe. You’re doing a thing nobody does.', 'I can hear birds. Is it over? Is it a little over?'],
  hurt: ['You’re breathing weird. Get behind something.', 'Don’t be a hero. Be behind a wall.'],
  dry: ['How many bullets? …That’s not a number I like.', 'Take one of theirs if you have to.'],
  again: ['Okay. Not that way, then.', 'New plan. Same plan, but slower.'],
  peak: ['That was a lot of screaming. Was any of it you?', 'I counted to a hundred. Say something.'],
} as const;

function say(g: Game, line: string, speaker: string) {
  const c = g.s.acts.crew;
  if (!line || c.said.includes(line)) return false;
  c.said.push(line);
  c.spoke = g.s.time;
  g.runtime.act({ line, speaker });
  return true;
}
/** Told once for each thing they want: with friends by one of them, alone over the phone. */
export function tellGoal(g: Game, goal: Goal) {
  const words = WANTS[goal];
  if (!words || g.s.weaponsLowered) return;
  // Not into the end of another call. The next time they want it is early enough.
  if (isAlone(g)) phone(g) && g.s.time - g.s.acts.crew.spoke >= 90 && say(g, words[1], 'phone');
  else say(g, words[0], 'player');
}
/** Nobody rings somebody who has no phone, who is held, or who is hiding. */
const phone = (g: Game) => g.mission.phone !== false && !g.s.players[0].unarmed && !g.s.weaponsLowered && !g.s.stroll;

function dry(g: Game, index = 0) {
  const p = g.s.players[index], k = g.s.kit[index];
  if (p.unarmed || !WEAPON_STATS[p.weapon].reload.length || p.ammo || p.reserve) return false;
  return k.guns.every((id, j) => k.clips[j] < 0 || !WEAPON_STATS[id].reload.length || (!packed(p.pack,id) && (j === k.slot || k.clips[j] + k.spare[j] <= 0)));
}

const FALLEN = 'Check the fallen. They carry ammo.';
/** Only point out ammunition that is still there, on this floor and in sight.
 * A scripted tip can be spoken in the stadium, where nobody has a phone. */
function pointOutAmmo(g: Game) {
  const s = g.s;
  if (s.weaponsLowered || s.stroll || s.time - s.acts.crew.spoke < 120 || s.kit.some(k => k.rescue)) return;
  for (let i = 0; i < s.players.length; i++) {
    const p = s.players[i];
    if (!up(p) || p.vehicle !== null || p.carrying || !dry(g, i)) continue;
    const [x, y, z] = p.position;
    for (const item of s.pickups) {
      if (item.reward !== 'ammo' || item.had?.includes(p.id)) continue;
      const line = item.hint ?? (item.loose && s.director.enabled ? FALLEN : '');
      if (!line || s.acts.crew.said.includes(line)) continue;
      const [X, Y, Z] = item.position;
      if (Math.abs(Y - y) > 1.8 || Math.hypot(X - x, Z - z) > 20 || g.world.covered(x, y + 1.55, z, X, Y + 0.16, Z)) continue;
      say(g, line, 'player');
      return;
    }
    if (s.director.enabled && !s.acts.crew.said.includes(FALLEN) && lies(g, p, 12)) return void say(g, FALLEN, 'player');
  }
}
function ring(g: Game, about: keyof typeof PHONE) {
  const line = PHONE[about].find((l) => !g.s.acts.crew.said.includes(l));
  if (line) say(g, line, 'phone');
}

/** Once per tick, in missions made of acts. */
export function crewTick(g: Game) {
  const s = g.s,
    c = s.acts.crew;
  for (const e of g.events) if (e.type === 'line') c.spoke = s.time;
  if (s.time % 10) return;
  const { mood, retries } = s.acts,
    moment = !!s.acts.big && s.acts.big.step >= 0 && !s.acts.big.over;
  if (!moment) pointOutAmmo(g);
  if (s.players.length > 1) {
    for (const p of s.players) {
      const others = s.players.filter((o) => o !== p && up(o)),
        gone = up(p) && p.vehicle === null && others.length > 0 && others.every((o) => o.vehicle === null && flat(o, p) > FAR);
      c.apart[p.id] = gone && !moment ? (c.apart[p.id] ?? 0) + 10 : 0;
    }
    if (!s.director.enabled || s.weaponsLowered || moment || s.time < c.next || c.stray !== undefined) return;
    const p = s.players.find((p) => c.apart[p.id] >= LONG);
    if (p) c.stray = p.id;
    return;
  }
  // The phone. Only when nobody has spoken for a while, and never into a big moment.
  const changed = mood !== c.mood,
    fell = retries > c.retries;
  c.mood = mood;
  c.retries = retries;
  if (!s.players.length || moment || !s.director.enabled || !phone(g) || s.time - c.spoke < (fell ? 90 : 1500)) return;
  const p = s.players[0];
  if (fell) ring(g, 'again');
  else if (p.health > 0 && p.health < 32) ring(g, 'hurt');
  else if (p.health > 0 && dry(g)) ring(g, 'dry');
  else if (changed && mood === 'rest') ring(g, 'rest');
  else if (changed && mood === 'fade') ring(g, 'peak');
}
/** They have been sent for him. */
export function strayDone(g: Game, sent: boolean) {
  const c = g.s.acts.crew;
  if (sent) say(g, 'Where are you? Don’t go off alone!', 'player');
  c.stray = undefined;
  c.next = g.s.time + (sent ? AGAIN : 300);
}
