import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { BLOCKS, blockAt, blockCentre, bowl, east, local, yaw } from './places.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { RING, ringed } from './camp.ts';
import { lines } from './lines.ts';
import { pose } from '../../../src/sim/roles.ts';

// Four thousand feet and seven opinions. Everything is kept in counters, so a checkpoint restores the mood as well.
/** Faces the field from the west. */
const bowlYaw = east;
const line = (k: number) => 'line/' + k;
const marshals = (k: number) => 'marshal/' + k;
export const WON = 60;

/** The people in the seats are drawn from places.ts by src/client/stage/stand.ts and never sent. Only these are men. */
export const seated: Action[] = [
  // A line of spears and standards at the foot of the seats, one file for each block.
  ...BLOCKS.flatMap((b, k): Action[] =>
    ([[-4.6, 'spearman'], [-2.3, 'spearman'], [0, 'bearer'], [2.3, 'spearman'], [4.6, 'manAtArms']] as const).map(([side, unit]) => ({
      spawn: { at: bowl(-37.2, 26.5 + (k - 3) * 13 + side, 0.14), unit, contingent: b.contingent, yaw: bowlYaw, group: line(k), pose: 'guard', fixed: true },
    })),
  ),
  ...BLOCKS.flatMap((b, k): Action[] =>
    [-3.4, 3.4].map((side) => ({
      spawn: { at: bowl(-40.7, 26.5 + (k - 3) * 13 + side, 0.6), unit: side < 0 ? 'crossbowman' : 'manAtArms', contingent: 'household', yaw: bowlYaw, group: marshals(k), pose: 'guard', fixed: true },
    })),
  ),
];

/** What each block likes. A deed is worth something different to everybody. */
const taste = {
  //        lantern guild boar household orsola pilgrims families
  blow: [1, 1, 3, 1, 2, 4, 4],
  bleed: [2, 1, 4, 1, 3, 9, 9],
  duel: [16, 2, 10, 18, 16, 8, 8],
  foul: [-18, 0, 6, -20, -16, -6, -6],
  wheels: [1, 6, 6, -2, -6, 3, 3],
  balk: [6, 10, 4, 0, 9, 8, 8],
  crash: [4, 16, 12, 2, 4, 14, 14],
  tower: [12, 26, 20, 4, 8, 28, 28],
  fall: [6, 6, 14, -4, 4, 12, 12],
  mercy: [34, 14, 6, 26, 44, 40, 40],
  kill: [-8, 4, 22, -24, -26, 6, 6],
  idle: [0, -2, -4, -3, -3, -1, -1],
  insult: [-12, -4, 10, -60, -6, 4, 4],
  trespass: [-6, -4, 2, -8, -5, 0, 0],
} as const;
export type Deed = keyof typeof taste;

export const favour = (ctx: MissionContext, k: number) => ctx.counters['fav/' + k] ?? 0;
export const won = (ctx: MissionContext) => BLOCKS.filter((_, k) => favour(ctx, k) >= WON).length;

export function please(ctx: MissionContext, deed: Deed, times = 1) {
  const c = ctx.counters;
  let best = 0;
  // Nobody gives his heart away in the first round.
  // Nor in the first seconds of the last. He has to be got off his horse before anybody dares.
  const most = c['champion/foot'] === undefined ? [18, 30, 52, 58, 59][c.round ?? 0] : 100;
  taste[deed].forEach((n, k) => {
    c['fav/' + k] = Math.max(-40, Math.min(Math.max(most, favour(ctx, k)), favour(ctx, k) + n * times));
    if (n > taste[deed][best]) best = k;
  });
  // The blocks that like it most go up. The rest hear them do it.
  const strength = taste[deed][best] * times;
  if (strength >= 8) {
    c['up/' + best] = ctx.tick + 30 * Math.min(8, 2 + strength / 5);
    if (strength >= 14) for (let k = 0; k < 7; k++) if (taste[deed][k] >= strength * 0.45) c['up/' + k] = c['up/' + best];
    if (since(ctx, 'cheered') < 0 || since(ctx, 'cheered') > 5) {
      c.cheered = ctx.tick;
      ctx.act({ signal: strength >= 14 ? 'stadium/cheer' : 'crowd/cheer' });
    }
  }
}
export function hush(ctx: MissionContext, seconds: number) {
  ctx.counters.hush = ctx.tick + seconds * 30;
}

/**
 * What everybody can see of it without being told: torches that go up in the stand, one more for every bit of it
 * (stage/bowl), what is thrown, the king, and drums that take up the rhythm of the blows.
 */
function opinion(ctx: MissionContext) {
  const c = ctx.counters;
  let sum = 0;
  for (let k = 0; k < 7; k++) {
    const f = favour(ctx, k),
      step = Math.floor(f / 6);
    sum += f;
    if (c['step/' + k] === step) continue;
    // They have liked something. It rains bread and small money from that side.
    if (step > (c['most/' + k] ?? 0) && step % 3 === 0) {
      c['most/' + k] = step;
      if (since(ctx, 'coins') < 0 || since(ctx, 'coins') > 4) {
        c.coins = ctx.tick;
        ctx.act({ signal: 'crowd/coins' });
      }
    }
    c['step/' + k] = step;
    if (!c['fled/' + k]) mood(ctx, k, c['mood/' + k] ?? 0);
    if (f >= 14 && since(ctx, 'field') > 40 && mark(ctx, 'said/torches')) ctx.act(lines.torches);
    if (f >= WON && mark(ctx, 'said/feet')) ctx.act(lines.feet);
  }
  const love = Math.round(sum / 7);
  if (c.love !== love) {
    c.love = love;
    ctx.act({ moveProp: 'love', at: [love, 0, 0] });
  }
  // The drummers are bored as well. From the first liking on they strike when the players do.
  if (love < 8 || ctx.tick < (c.beat ?? 0)) return;
  const { events } = host(ctx);
  if (!events.some((e) => e.type === 'soldierHit' || e.type === 'soldierDeath')) return;
  c.beat = ctx.tick + 9;
  ctx.act({ signal: 'bed/drum/ring' });
}

/** Sits a block down or stands it up. Written only on a change, because each order walks the whole army. */
function posture(ctx: MissionContext) {
  const c = ctx.counters,
    quiet = (c.hush ?? 0) > ctx.tick;
  opinion(ctx);
  for (let k = 0; k < 7; k++) {
    if (c['fled/' + k]) continue;
    const up = (c['up/' + k] ?? 0) > ctx.tick,
      f = favour(ctx, k);
    const level = quiet ? 0 : up || f >= WON ? 2 : f >= 14 ? 1 : 0;
    // A change needs a moment, so that a stand does not flicker.
    const show = !level && f < -14 && !quiet ? 4 : level;
    if (c['mood/' + k] === show || ctx.tick < (c['moodAt/' + k] ?? 0)) continue;
    c['mood/' + k] = show;
    c['moodAt/' + k] = ctx.tick + 24;
    mood(ctx, k, show);
  }
}
/** 0 sits, 1 half of them stand, 2 all of them, 3 leaves, 4 has folded its arms. The number travels as a place. */
const mood = (ctx: MissionContext, k: number, level: number) => ctx.act({ moveProp: 'mood' + k, at: [level, Math.round(favour(ctx, k)), 0] });

/** Open ground inside the ring, as near as possible to a place. Never in a cart, on a fence or in a fire. */
export function clear(ctx: MissionContext, x: number, z: number): Vec3 {
  const w = host(ctx).world;
  for (let n = 0; n < 60; n++) {
    const a = n * 2.399,
      r = 0.55 * Math.sqrt(n),
      X = x + Math.cos(a) * r,
      Z = z + Math.sin(a) * r;
    if (ringed(X, Z) > 0.88) {
      // Too far out: pull the search towards the middle.
      x += (RING.x - x) * 0.12;
      z += (RING.z - z) * 0.12;
      continue;
    }
    const p = bowl(X, Z, 0.2),
      y = w.groundHeight(p[0], p[2], p[1] + 0.6);
    if (Math.abs(y - p[1]) < 0.35 && !w.blocked(p[0], y, p[2], 0.8, 1.8)) return [p[0], y + 0.05, p[2]];
  }
  return bowl(RING.x, RING.z, 0.24);
}

const GIFTS = [
  { at: 10, block: 6, reward: 'knife' },
  { at: 24, block: 5, reward: 'poleaxe' },
  { at: 36, block: 2, reward: 'crossbow' },
  { at: 50, block: 1, reward: 'firework' },
] as const;

/** The stand that threw the bow can spare one bundle per round. They
 * throw it towards the archer, even when he is not the first player. */
export function spareBolts(ctx: MissionContext) {
  const c = ctx.counters, landing = c['gift/4'];
  if (landing) {
    if (ctx.tick >= landing) {
      ctx.act({ reward: 'ammo', at: ctx.prop('gift4')!.position });
      ctx.act({ setProp: 'gift4', active: false });
      delete c['gift/4'];
    }
    return;
  }
  if (!c.round || c['bolts/' + c.round] !== undefined || ctx.tick % 6 || c['gift/2'] !== -1) return;
  for (const p of ctx.players) {
    if (p.health <= 0 || p.weapon !== 'crossbow' || p.unarmed || p.ammo || p.reserve || p.reloading) continue;
    const [x, y, z] = local(p.position);
    if (Math.abs(y - 0.2) > 1 || ringed(x, z) > 1.05) continue;
    const g = host(ctx), [X, Y, Z] = p.position;
    if (g.s.pickups.some(q => q.reward === 'ammo' && Math.hypot(X - q.position[0], Y - q.position[1], Z - q.position[2]) < 5)) continue;
    const at = clear(ctx, x - Math.sin(p.yaw - yaw) * 3, z - Math.cos(p.yaw - yaw) * 3);
    if (Math.hypot(X - at[0], Z - at[2]) > 6 || g.world.covered(X, Y + 1.5, Z, at[0], at[1] + 0.18, at[2])) continue;
    mark(ctx, 'bolts/' + c.round);
    ctx.act({ moveProp: 'gift4', at });
    ctx.act({ setProp: 'gift4', active: true });
    ctx.act({ signal: 'gift/4' });
    c['gift/4'] = ctx.tick + 42;
    return;
  }
}

/** Once thrown, the gift lands even if everyone has left the ring or the show has ended. */
function landGifts(ctx: MissionContext) {
  GIFTS.forEach(({ reward }, i) => {
    const key = 'gift/' + i, due = ctx.counters[key];
    if (!(due > 0 && ctx.tick >= due)) return;
    ctx.counters[key] = -1;
    ctx.act({ reward, at: ctx.prop('gift' + i)!.position });
    ctx.act({ setProp: 'gift' + i, active: false });
  });
}
/** Things come over the wall: food when they are bored, bottles when they are cross, weapons when they have chosen. */
function throwing(ctx: MissionContext) {
  const c = ctx.counters,
    p = ctx.players.find((q) => q.health > 0 && local(q.position)[0] < 38);
  if (!p) return;
  // Not while the herald is still saying who they are.
  if (since(ctx, 'field') < 28) return;
  const [x, , z] = local(p.position);
  GIFTS.forEach(({ at, block }, i) => {
    if (c['gift/' + i]) return;
    if (Math.max(favour(ctx, block), favour(ctx, 6), favour(ctx, 5)) < at) return;
    // It lands on this side of the lists from him, in front of him, where he can see it come.
    const X = Math.max(4, x - 5),
      Z = Math.max(-18, Math.min(70, z + ((i % 2) * 2 - 1) * 2));
    ctx.act({ moveProp: 'gift' + i, at: clear(ctx, X, Z) });
    ctx.act({ setProp: 'gift' + i, active: true });
    ctx.act({ signal: 'gift/' + i });
    if (!i) ctx.act(lines.gift);
    c['gift/' + i] = ctx.tick + 42;
  });
}

/** Counts what everybody has just seen. */
function deeds(ctx: MissionContext) {
  const c = ctx.counters,
    g = host(ctx);
  for (const e of g.events) {
    if (e.type === 'soldierDeath' && !c.broken) {
      const [x] = local(e.position);
      if (x < -41 || x > 41) continue;
      please(ctx, e.cause === 'vehicle' ? 'wheels' : e.cause === 'crush' ? 'crash' : e.unit === 'cavalry' ? 'fall' : 'blow');
      c.busy = ctx.tick;
    } else if (e.type === 'soldierHit') c.busy = ctx.tick;
    else if (e.type === 'playerHurt') {
      // Whoever is being hit is not standing about.
      c.busy = ctx.tick;
      const p = ctx.players.find((q) => q.id === e.player);
      // Still standing with that much blood on you is worth a great deal to people who walked here barefoot.
      if (p && p.health > 0 && p.health < 40 && (since(ctx, 'bled') < 0 || since(ctx, 'bled') > 12) && (c.bleeds = (c.bleeds ?? 0) + 1) < 5) {
        c.bled = ctx.tick;
        please(ctx, 'bleed');
      }
    } else if (e.type === 'playerDowned') hush(ctx, 3);
    // Getting up is worth a lot the first time.
    else if (e.type === 'playerRevived' && (c.gotUp = (c.gotUp ?? 0) + 1) < 4) please(ctx, 'bleed', 1.5 / c.gotUp);
  }
  for (const [name, deed] of [['duelWon', 'duel'], ['duelBroken', 'foul']] as const) {
    const n = c[name] ?? 0;
    if (n > (c['told/' + name] ?? 0)) please(ctx, deed);
    c['told/' + name] = n;
  }
}

/** Nobody has paid to look at somebody standing still. */
function boredom(ctx: MissionContext) {
  const c = ctx.counters;
  if (c.busy === undefined || c.counting !== undefined || ctx.players.every((p) => p.health <= 0)) c.busy = ctx.tick;
  const idle = (ctx.tick - c.busy) / 30;
  if (idle < 20) {
    delete c.bored;
    return;
  }
  if (ctx.tick % 30 === 0) please(ctx, 'idle');
  const stage = Math.floor(idle / 8);
  if (c.bored === stage) return;
  c.bored = stage;
  ctx.act({ signal: idle < 34 ? 'crowd/boo' : 'crowd/bottles' });
  if (idle < 30 && mark(ctx, 'said/refuse')) ctx.act(lines.refuse);
  // The marshals are paid to keep it moving.
  const p = ctx.players.find((q) => q.health > 0);
  if (idle > 40 && p) ctx.act({ group: marshals(blockAt(local(p.position)[2])), pose: 'join' });
}

/** Somebody is standing in the seats. The people near them move, the marshals do not. */
function trespass(ctx: MissionContext) {
  const c = ctx.counters;
  // Whoever strikes the line, or walks up to it, has that file to deal with and no other.
  // Spawn's wakes: 'hurt' will do the first half of this once it survives a restart.
  const g = host(ctx),
    { army } = g.s;
  for (const e of g.events) {
    if (e.type !== 'soldierHit' && e.type !== 'soldierDeath') continue;
    const name = army.groups[army.group[army.view.id.indexOf(e.soldier)]] ?? '';
    if (name.startsWith('line/') && mark(ctx, 'struck/' + name)) ctx.act({ group: name, pose: 'join' });
  }
  for (const p of ctx.players) {
    const [x, y, z] = local(p.position);
    if (p.health && x < -33.5 && x > -41.4 && mark(ctx, 'struck/' + line(blockAt(z)))) ctx.act({ group: line(blockAt(z)), pose: 'join' });
    if (!p.health || x > -41.4 || x < -68 || y < 0.9) continue;
    // The royal box and its stairs have their own guard.
    if (y > 4.4 && z > 21 && z < 33 && x > -49) continue;
    const k = blockAt(z);
    if (c['fled/' + k] || c['climbed/' + k] !== undefined) continue;
    c['climbed/' + k] = ctx.tick;
    please(ctx, 'trespass');
    ctx.act({ signal: 'stand/breach' });
    ctx.act({ group: marshals(k), pose: 'join' });
    empty(ctx, k);
  }
}
export function empty(ctx: MissionContext, k: number) {
  if (ctx.counters['fled/' + k]) return;
  ctx.counters['fled/' + k] = 1;
  mood(ctx, k, 3);
}

/** Three blocks have had enough of being told to sit. True on the tick it begins. */
export function turning(ctx: MissionContext): boolean {
  if (won(ctx) < 3 || !mark(ctx, 'turned')) return false;
  ctx.act({ signal: 'crowd/turns' });
  ctx.act(lines.turned);
  return true;
}
/** One marshal after another goes backwards over the seats. */
function pulled(ctx: MissionContext) {
  const t = since(ctx, 'turned');
  if (t < 0 || t > 8) return;
  const { army } = host(ctx).s,
    v = army.view;
  for (let k = 0; k < 7; k++) {
    if (ctx.counters['pulled/' + k] || t < 0.6 + k * 0.7) continue;
    ctx.counters['pulled/' + k] = 1;
    const group = army.groups.indexOf(marshals(k));
    if (favour(ctx, k) < 20) {
      ctx.act({ group: marshals(k), pose: 'flee' });
      continue;
    }
    ctx.act({ signal: 'marshal/' + k });
    // Those at their posts go down among the people behind them. Whoever has come down into the ring runs, like everybody else down there.
    for (let i = 0; i < v.count; i++) {
      if (army.group[i] !== group || !(army.hp[i] > 0)) continue;
      const [x, , z] = local([v.x[i], v.y[i], v.z[i]]);
      if (x < -39.4 && Math.abs(Math.abs(z - 26.5 - (k - 3) * 13) - 3.4) < 1.6) ctx.retire(v.id[i]);
      else pose(host(ctx), i, 'flee');
    }
  }
}
/** Everybody goes home at once. South end first, because that is where the mast is. */
export function stampede(ctx: MissionContext, seconds: number) {
  for (let k = 0; k < 7; k++) if (seconds > (6 - k) * 0.55) empty(ctx, k);
}

export function crowd(ctx: MissionContext, fighting: boolean) {
  deeds(ctx);
  trespass(ctx);
  pulled(ctx);
  landGifts(ctx);
  if (ctx.counters.broken) {
    if (ctx.counters['gift/4']) spareBolts(ctx);
    return;
  }
  if (fighting) boredom(ctx);
  else ctx.counters.busy = ctx.tick;
  throwing(ctx);
  spareBolts(ctx);
  posture(ctx);
}
export { blockCentre };
