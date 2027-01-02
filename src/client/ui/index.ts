import { pad } from './pads.ts';
import './style.css';
import { canUseWeaponInSeat } from '../../shared/boards.ts';
import { wearingPack } from '../../shared/pockets.ts';
import { pockets } from './pockets.ts';
import { inside } from '../../sim/region.ts';
import { climbAim } from '../core/aim.ts';
import * as THREE from 'three/webgpu';
import { ANIMS } from '../../shared/constants.ts';
import type { PlayerState, SimEvent, Snapshot, Vec3 } from '../../shared/types.ts';
import { bodies, off } from './bodies.ts';
import { room } from './room.ts';
import { prompts, THINGS } from './prompts.ts';
import { WEAPON_STATS } from '../../shared/weapons.ts';
import { saysNothing } from '../../shared/goals.ts';
import { captionAllowed, speaking } from '../core/voices.ts';
import { ofArmy, onStageCut, onStageLine, type Speech } from '../stage/lines.ts';
import { lineLost, LOST } from '../core/absent.ts';
import type { ClientContext, ClientModule } from '../core/context.ts';
import type { NetTransport } from '../core/transport.ts';
import { el, grown, opened } from './dom.ts';

const names: Record<string, string> = { raghav: 'Raghav', aadin: 'Aadin', dhruv: 'Dhruv', mohit: 'Mohit' };

/** `marshal` as Marshal, `manAtArms` as Man at arms. Which of the captains it is his voice and his men say. */
const title = (speaker: string) => { const s = speaker.replace(/^.+Captain$/, 'captain').replace(/[A-Z]/g, (c) => ` ${c.toLowerCase()}`); return s[0].toUpperCase() + s.slice(1); };
/** Whether a friend is saying already what the goal says: a long word is in both. */
export const sameCue = (goal: string, said: string) => { const words = (t: string): string[] => t.toLowerCase().match(/[a-zà-ÿ]{6,}/g) ?? [], heard = words(said); return words(goal).some((w) => heard.includes(w)); };
/** Milliseconds for which a friend who has left is still in the list. */
const LEFT = 5000;
/** Metres within which one sees who is speaking. */
const SEEN = 12;

/** Only what a player needs in a fight, and only while they need it. */
const DEATH = ANIMS.indexOf('death');

export function create(): ClientModule {
  const cross = el('div', 'cross', el('i'), el('i'), el('i'), el('i')), ticks = [...cross.children] as HTMLElement[];
  const clip = document.createTextNode(''), spare = el('small'), gain = el('em'), ammo = el('div', 'ammo', clip, spare, gain);
  const hurt = el('div', 'hurt'), goal = el('div', 'goal'), metres = el('b'), mark = el('div', 'mark', metres), whose = el('b'), said = document.createTextNode(''), line = el('div', 'line', whose, said);
  const hands = prompts((...sign) => taken.clear(...sign)), tossKey = el('kbd', '', 'G'), toss = el('div', 'key toss', tossKey, 'Throw');
  const pack = pockets(), bagKey = el('kbd', '', 'B'), bagHint = el('span', 'bagHint', bagKey, ' Bag');
  toss.append(bagHint);
  const life = el('i'), health = el('div', 'health', life), crew = el('div', 'crew');
  const root = el('div', 'hud', hurt, hands.root, cross, ammo, health, mark, crew, goal, toss, pack.root);
  /** Red arcs around the centre: where the last blows came from. */
  const blows = Array.from({ length: 4 }, () => { const node = el('div', 'blow'); root.append(node); return { node, from: [0, 0], left: 0 }; });
  // Where was I going? Nothing on screen tells the player what to do unless they ask. Held it stays, and a tap is long enough to read it and to turn round.
  let asking = false, asked = -Infinity, ended = false;
  window.addEventListener('keydown', (e) => { if (e.code === 'Tab' && root.isConnected && !opened()) { e.preventDefault(); if (!e.repeat) asked = performance.now(); asking = true; } });
  window.addEventListener('keyup', (e) => { if (e.code === 'Tab') asking = false; });
  window.addEventListener('blur', () => { asking = false; });
  const friends = new Map<number, HTMLElement>(), rows = new Map<number, { row: HTMLElement; bar: HTMLElement; does: Text }>(), lastAt = new Map<number, [number, number, number]>(), at = new THREE.Vector3();
  // Quiet Hours gives the player a neighbour instead of a compass.
  // Each local player may lose sight of them independently of the crew.
  let progressTick = -1, best = Infinity, x = 0, z = 0, lastTask = '';
  /** How near he has been to the goal, since when he is no nearer, and how often that has been said to him. */
  let nearest = Infinity, stood = 0, reminded = 0, shownAway = -1, placedAt: Vec3 | null = null, placedSince = 0, aside: [number, number] = [0, 0], asideAt = 0;
  let pendingLine: Extract<SimEvent, { type: 'line' }> | undefined;
  let goalUntil = 0, lineUntil = 0, spoken = '', shownGoal = '', shownAmmo = '', gap = 0, damage = 0, worn = 0, beat = 0, armedUntil = 0, checked = 0, held: unknown, tossUntil = 0, wellAt = 0, nameUntil = 0, gainUntil = 0;
  /** Who says it and where he stands, by the words: a caption comes when its recording is heard, and that may be much later than the event. */
  const told = new Map<string, { speaker: string; from?: Speech }>();

  /** Screen position in pixels, or null behind the camera. */
  const project = (ctx: ClientContext, x: number, y: number, z: number): [number, number] | null => {
    at.set(x, y, z).project(ctx.camera);
    return at.z > 1 ? null : [(at.x * 0.5 + 0.5) * innerWidth, (0.5 - at.y * 0.5) * innerHeight];
  };
  /** The same, but what is behind or beside the player sits on the edge of the screen on that side. Then the third number says which way out it lies, in degrees from the right, clockwise. */
  const edge = (ctx: ClientContext, x: number, y: number, z: number): [number, number, number?] => {
    at.set(x, y, z).applyMatrix4(ctx.camera.matrixWorldInverse);
    const behind = at.z > -0.1, side = at.x;
    at.applyMatrix4(ctx.camera.projectionMatrix);
    const px = behind ? (side < 0 ? 0 : innerWidth) : (at.x * 0.5 + 0.5) * innerWidth, py = behind ? innerHeight * 0.6 : (0.5 - at.y * 0.5) * innerHeight;
    const rim = 36 * grown.by, u = Math.max(rim, Math.min(innerWidth - rim, px)), v = Math.max(rim, Math.min(innerHeight - rim, py));
    return px === u && py === v ? [u, v] : [u, v, behind ? (side < 0 ? 180 : 0) : (Math.atan2(py - v, px - u) * 180) / Math.PI];
  };
  /** One rule for everything that is drawn at a place in the world (room.ts): it stands above whatever is written on the screen, never on it. */
  const taken = room([...[line, goal, health, toss].map((n) => [n, () => n.classList.contains('on')] as const), [ammo, () => shownAmmo !== '' && ammo.style.opacity !== '0'], [crew, () => crew.textContent !== '']]);
  const clear = <P extends [number, number, number?]>(p: P | null, half: number, below: number) => { if (p) [p[0], p[1]] = taken.clear(p[0], p[1], half * grown.by, half * grown.by, 12 * grown.by, below * grown.by); return p; };
  const place = (node: HTMLElement, p: [number, number, number?] | null) => { node.style.display = p ? '' : 'none'; if (p) { node.style.left = `${p[0] / grown.by}px`; node.style.top = `${p[1] / grown.by}px`; } };

  /** Everybody else at a glance, in a corner that never moves: how he is, and one word when he cannot fight. */
  const crewRow = (p: PlayerState, s: Snapshot) => {
    let r = rows.get(p.id);
    if (!r) { const bar = el('i'), does = document.createTextNode(''); r = { bar, does, row: el('div', 'mate', el('span', '', names[p.character] ?? ''), el('div', 'health on', bar), el('em', '', does)) }; rows.set(p.id, r); crew.append(r.row); }
    const down = p.stance === 'downed', caught = p.hooked !== undefined || !!p.netTicks, helps = p.use === 'help' && !!p.done && p.on?.[0] === 'player';
    const helped = down && s.players.some((q) => q !== p && q.on?.[0] === 'player' && q.on[1] === p.id && !!q.done);
    const does = p.stance === 'dead' ? 'Dead' : helped ? 'Getting up' : down ? 'Down' : caught ? 'Caught' : helps ? 'Helping' : '';
    if (r.does.data !== does) r.does.data = does;
    r.bar.style.width = `${Math.max(0, Math.min(1, down ? p.bleeds ?? p.done ?? 0 : p.health / 100)) * 100}%`;
    r.row.className = `mate${down || caught || p.stance === 'dead' ? ' down' : ''}${p.stance === 'dead' ? ' gone' : ''}`;
  };

  /** The name before what somebody of the army says: an order to his men is not one to the player. Nobody needs it who sees him talk, but nobody looks for a mouth when somebody shouts. */
  const nameOf = (ctx: ClientContext, text: string) => {
    const { speaker, from } = told.get(text) ?? { speaker: '' };
    if (!ofArmy(speaker)) return '';
    const me = ctx.local?.state.position;
    if (me && from && !text.includes('!') && (from.source === 'soldier' || from.source === 'actor')) {
      const [x, y, z] = from.position, at = project(ctx, x, y, z);
      if (at && Math.hypot(x - me[0], z - me[2]) < SEEN && at[0] > 0 && at[0] < innerWidth && at[1] > 0 && at[1] < innerHeight) return '';
    }
    return `${title(speaker)}: `;
  };
  const say = (ctx: ClientContext, text: string) => {
    whose.textContent = nameOf(ctx, text); said.data = text;
    // The same once is enough. Whoever gets nowhere or asks is told the rest.
    spoken = ofArmy(told.get(text)?.speaker ?? '') ? '' : text;
    if (spoken && performance.now() < goalUntil && sameCue(goal.textContent ?? '', spoken)) goalUntil = 0;
  };

  return {
    name: 'ui',
    init(ctx) {
      if (ctx.level) ctx.ui.append(root, line);
      // Whoever dies in the middle of his sentence has said it.
      onStageCut((cut) => { if (cut && said.data === cut.id) lineUntil = 0; });
      onStageLine((speech) => {
        const known = speech && told.get(speech.id);
        if (!known) return;
        known.from = speech;
        if (speech.id === said.data) whose.textContent = nameOf(ctx, speech.id);
      });
    },
    events(events, ctx) {
      for (const e of events) {
        if (e.type === 'mission' && e.phase === 'complete') ended = true;
        else if (e.type === 'mission' && e.phase === 'restore') {
          // Back at a checkpoint: what he has to do is said once more, and nothing of the blows that felled him is left.
          if (shownGoal) goalUntil = performance.now() + 4000;
          damage = worn = 0; lineUntil = 0; pendingLine = undefined;
          for (const blow of blows) blow.left = 0;
        }
        else if (e.type === 'line') {
          pendingLine = e;
          told.delete(e.id); told.set(e.id, { speaker: e.speaker });
          if (told.size > 24) told.delete(told.keys().next().value!);
        }
        // What he walked over: how much it was, and for which gun if it is not the one whose number stands there.
        else if (e.type === 'supply' && e.player === ctx.transport.playerId && e.reward === 'ammo') {
          const now = performance.now(), own = ctx.local?.state.weapon, gun = own && e.weapon && e.weapon !== own ? ` ${THINGS[e.weapon] ?? e.weapon}` : '';
          gain.textContent = `+${e.amount}${gun}`; gainUntil = now + 1800; armedUntil = Math.max(armedUntil, now + 2500);
        }
        else if (e.type === 'playerHurt' && e.player === ctx.transport.playerId) {
          damage = Math.min(1, damage + e.amount / 45);
          // An arc points at whoever did it. A fall or a blow of the scenery comes from the very place where he is himself (hurt() in combat.ts): it reddens the picture and points
          // nowhere. No two bodies are ever that near each other, so an enemy keeps his arc, also at arm's length.
          const own = [ctx.snapshot, ctx.previous].map((s) => s?.players.find((p) => p.id === e.player)?.position);
          if (own.some((at) => at && Math.hypot(e.from[0] - at[0], e.from[2] - at[2]) < 0.3)) continue;
          // The same attacker again refreshes his arc. A new one takes the oldest.
          const blow = blows.find((b) => b.left > 0 && Math.hypot(b.from[0] - e.from[0], b.from[1] - e.from[2]) < 2) ?? blows.reduce((a, b) => (b.left < a.left ? b : a));
          blow.from = [e.from[0], e.from[2]]; blow.left = 1.1;
        }
      }
    },
    update(dt, ctx) {
      const local = ctx.local, snapshot = ctx.snapshot;
      if (!local || !snapshot || !ctx.level) return;
      const me = local.state, now = performance.now(), w = WEAPON_STATS[me.weapon], alive = me.stance !== 'dead', armed = w.reload.length > 0;

      const cone = w.spread * (me.aiming ? (w.pellets > 1 ? 0.78 : 0.17) : 1) * (me.stance === 'crouch' ? 0.73 : 1);
      const want = Math.max(3, (Math.tan(cone) / Math.tan((ctx.camera.fov * Math.PI) / 360)) * innerHeight * 0.5);
      gap += (want - gap) * (1 - Math.exp(-14 * dt));
      // Hands are down during a truce. Nothing on screen should suggest otherwise.
      const calm = (!!snapshot.weaponsLowered && !me.aiming) || !!snapshot.players.find((p) => p.id === me.id)?.unarmed;
      // In a seat from which nobody shoots there is nothing to aim with and nothing to count. The same answer as in the simulation.
      const ride = me.vehicle === null ? undefined : snapshot.vehicles.find(v => v.id === me.vehicle);
      const handsFree = me.vehicle === null || (!!ride && !ride.settles && canUseWeaponInSeat(me.id, ride));
      cross.style.opacity = alive && handsFree && !me.reloading && !calm ? '1' : '0';
      const sight = climbAim.get(ctx.camera);
      if (sight) {
        at.fromArray(sight).project(ctx.camera);
        cross.style.left = `${50 + 50*at.x}%`;
        cross.style.top = `${50 - 50*at.y}%`;
      } else if (cross.style.left) {
        cross.style.left = cross.style.top = '';
      }
      ticks[0].style.left = `${-gap - 8}px`; ticks[1].style.left = `${gap}px`; ticks[2].style.top = `${-gap - 8}px`; ticks[3].style.top = `${gap}px`;

      const text = armed && alive ? `${me.ammo}|${me.reserve}` : '';
      if (text !== shownAmmo) {
        shownAmmo = text;
        clip.data = text ? String(me.ammo) : '';
        spare.textContent = text ? String(me.reserve) : '';
        ammo.classList.toggle('low', me.ammo <= w.magazine * 0.25);
        armedUntil = now + 5000;
      }
      // Numbers are for fights. In a quiet room there are none.
      if (me.aiming || me.reloading) armedUntil = now + 5000;
      else if (now > checked) {
        checked = now + 400;
        const s = snapshot.soldiers;
        for (let i = 0; i < s.count; i++) if (s.anim[i] !== DEATH && !s.pose?.[i] && (s.x[i] - me.position[0]) ** 2 + (s.z[i] - me.position[2]) ** 2 < 2500) { armedUntil = Math.max(armedUntil, now + 1500); break; }
      }
      ammo.style.opacity = now < armedUntil && handsFree && !calm ? '1' : '0';
      gain.classList.toggle('on', now < gainUntil);
      damage = Math.max(0, damage - dt * 1.4);
      // The blow itself is strong and over in a second. What stays while he is badly hurt lies at the rim only, and leaves within three seconds of his recovery.
      // Close to falling it beats with his heart, so that it can be read without colouring the whole picture for minutes.
      const near = Math.max(0, 1 - me.health / 65); worn += (near - worn) * (1 - Math.exp(-dt * (near > worn ? 5 : 1.7))); if (!near && worn < 0.01) worn = 0;
      beat = (beat + dt * (1 + 0.8 * near)) % 1;
      hurt.style.opacity = String(Math.min(1, worn * (0.3 - 0.08 * Math.min(1, near * 2) * Math.min(1, beat * 1.6)) + damage * 0.6));

      for (const blow of blows) {
        if (blow.left > 0) {
          blow.left -= dt;
          ctx.camera.getWorldDirection(at);
          const turn = Math.atan2(blow.from[0] - me.position[0], -(blow.from[1] - me.position[2])) - Math.atan2(at.x, -at.z);
          blow.node.style.transform = `rotate(${turn}rad)`;
        }
        blow.node.style.opacity = String(Math.max(0, Math.min(1, blow.left * 1.6)));
      }

      const objective = snapshot.objective, id = objective?.id ?? '', goalText = objective?.goal ?? '';
      // The two phases of the bench conversation share a single instruction.
      const words = ctx.level?.mission.id === '14-office-hours' && (goalText === 'Answer him' || goalText === 'Nod, or shake')
        ? 'Nod or shake your head' : goalText;
      if (id + words !== shownGoal) { shownGoal = id + words; goalUntil = words && !(now < lineUntil && sameCue(words, spoken)) ? now + 4000 : 0; nearest = Infinity; reminded = 0; }
      // One text at a time in that corner: the goal is said when the name of the mission has faded.
      if (ctx.film?.names) { nameUntil = now + 900; if (now < goalUntil) goalUntil = now + 4900; }
      // Steps of the older missions have no goal of their own. They show only to someone who asks.
      // Not the place behind the wall but the next door, corner or stair on the way there, with the metres he still has to go (src/sim/way.ts).
      const step = objective?.target && me.vehicle === null ? snapshot.players.find((p) => p.id === me.id) : undefined, target = step?.way ?? objective?.target;
      const away = !target ? 0 : step?.far ?? Math.hypot(target[0] - me.position[0], target[1] - me.position[1], target[2] - me.position[2]);
      // The way to a new place is known a moment later. Until then nothing is shown: the mark would stand behind a wall and jump.
      const to = objective?.target ?? null;
      if (!to || !placedAt || Math.hypot(to[0] - placedAt[0], to[1] - placedAt[1], to[2] - placedAt[2]) > 6) placedSince = now;
      placedAt = to;
      const unknown = !!step && step.far === undefined && now - placedSince < 1000;
      const guided = ctx.level?.mission.id === '01-quiet-hours', asks = asking || pad.asks || now < asked + 4000;
      let lost = false;
      if (guided) {
        const task = id + words + (snapshot.props?.some(q => q.id === 'leads' && q.active) ? '/out' : '');
        const friend = snapshot.people?.find(p => p.id === (snapshot.players.length > 1 ? 'runner0' : 'mate'));
        const walking = Math.hypot(me.position[0]-x,me.position[2]-z) > 2;
        const together = friend && Math.hypot(friend.position[0]-me.position[0],friend.position[2]-me.position[2]) < 7;
        if ((id === 'home' && snapshot.tick < 720) || task !== lastTask || snapshot.tick < progressTick || away < best-2 || (walking && together) || me.use === 'work') {
          lastTask = task; progressTick = snapshot.tick; best = away;
          x = me.position[0]; z = me.position[2];
        }
        lost = snapshot.tick - progressTick >= 450 && !!objective && id !== 'overpass' && (id !== 'home' || inside(ctx.level!.mission.areas.flat, ...me.position));
      }
      const back = guided && id === 'armed' && !snapshot.props?.some(q => q.id === 'leads' && q.active);
      goal.textContent = guided ? (back ? 'Take the street doors to the truck out front' : id === 'home' && saysNothing(words) ? 'Leave the apartment' : words) :
        words || (asks && !objective?.act ? id : '');
      goal.classList.toggle('on', now >= nameUntil && (asks || (guided ? lost : now < goalUntil && !saysNothing(words))));
      const above = target ? target[1] - me.position[1] : 0, flat = target ? Math.hypot(target[0] - me.position[0], target[2] - me.position[2]) : 0;
      // Somebody who comes no nearer for a while, and is not being hit, is told once more where it is. Each time he waits longer for it.
      if (away < nearest - 4 || now < goalUntil || damage > 0.05 || me.vehicle !== null || ctx.film?.holds) { stood = now; if (away < nearest - 4) { nearest = target ? away : Infinity; reminded = 0; } }
      else if (!guided && words && away > 12 && now - stood > 20000 * (1 + reminded)) { reminded++; goalUntil = now + 4000; }
      if (target && Math.round(away) !== shownAway) metres.textContent = `${shownAway = Math.round(away)} m`;
      // The mark stays three seconds longer than the words: by then he has turned round to it.
      // Whoever asks is shown it from three metres away as well: he has not got there. Where he stands already there is nothing to show, and on the ground nothing matters but getting up.
      const spot = target && !unknown && away >= 1.5 && me.stance !== 'downed' && alive && (step?.way || away > 5 || asks) && (asks || (guided ? lost : now < goalUntil + 3000)) ? edge(ctx, target[0], target[1] + 1.6, target[2]) : null;
      // Nor does it stand on his own head or on somebody's chest, where its metres cannot be read. They walk, and it moves aside for them, it does not jump.
      if (spot && spot[2] === undefined) {
        const u = grown.by, free = off(spot[0], spot[1], 28 * u, 12 * u, 42 * u, bodies(ctx.camera, snapshot, me, flat, innerWidth, innerHeight, 24 * u), 60 * u, innerWidth);
        const t = asideAt && now - asideAt < 200 ? 1 - Math.exp((asideAt - now) / 90) : 1;
        aside = [aside[0] + (free[0] - spot[0] - aside[0]) * t, aside[1] + (free[1] - spot[1] - aside[1]) * t]; asideAt = now;
        spot[0] += aside[0]; spot[1] += aside[1];
      }
      place(mark, clear(spot, 28, 42));
      // At the edge of the picture it is an arrow that points out of it, and not the mark that stands on the place itself.
      mark.classList.toggle('aside', spot?.[2] !== undefined);
      if (spot?.[2] !== undefined) mark.style.setProperty('--out', `${spot[2]}deg`);
      mark.dataset.way = spot?.[2] !== undefined ? '' : flat < 14 && above > 2.6 ? 'up' : flat < 14 && above < -2.6 ? 'down' : '';
      // Audio runs before UI in the same frame. A deadline missed by
      // the speech queue must never flash a caption during events().
      if (pendingLine && captionAllowed(pendingLine)) {
        say(ctx, pendingLine.id);
        line.classList.add('on');
        lineUntil = now + 1500 + pendingLine.id.length * 55;
      }
      pendingLine = undefined;
      const audible = speaking();
      if (audible) {
        if (said.data !== audible) say(ctx, audible);
        line.classList.toggle('on', !ctx.film?.active || ctx.ui.querySelector('.film .say.on')?.textContent !== audible);
        lineUntil = now + 180;
      } else if (now > lineUntil) line.classList.remove('on');

      // The simulation says what the key would do, from the same rules that then do it. The snapshot's copy of the player has it, the predicted one doesn't.
      const own = snapshot.players.find((p) => p.id === me.id);
      pack.show(own ?? me, snapshot, !!ctx.usingPad, ctx.camera, handsFree);
      root.classList.toggle('packing',own?.pack?.opened !== undefined);
      const use = own?.use ?? null;
      hands.show(own, me, snapshot, ctx.previous, ctx.alpha, ctx.camera, ctx.level.mission.props, !!ctx.usingPad, !!own && !wearingPack(ctx.level.mission.id, own, snapshot));
      // The button that is in his hands. The same names as in the bag (pockets.ts).
      const lb = ctx.usingPad ? 'LB' : 'G';
      if (tossKey.textContent !== lb) tossKey.textContent = lb;
      // How he is himself: only while he is hurt, and three seconds longer.
      if (me.health < 99.5) wellAt = now + 3000;
      // On the ground it is the time he has left.
      life.style.width = `${me.stance === 'downed' ? 100 * (own?.bleeds ?? own?.done ?? 0) : Math.max(0, Math.min(100, me.health))}%`;
      health.classList.toggle('on', alive && now < wellAt); health.classList.toggle('low', me.health < 35);
      // The first seconds with something in the hand. Whoever keeps it longer knows. In a flat where nothing has happened yet the first key a game teaches is not throwing: there it waits until the act has a goal.
      // While everybody keeps his hands down the key does nothing, or ends the truce: it is said when they are up again.
      if (own?.holding !== held && ((words && !snapshot.weaponsLowered) || !own?.holding || own.holding === 'tray')) { held = own?.holding === 'tray' ? undefined : own?.holding; tossUntil = held ? now + 3500 : 0; }
      if (now < tossUntil && own) {
        bagHint.hidden = !wearingPack(ctx.level.mission.id, own, snapshot) || !!own.stunt || own.vehicle !== null;
        const binding = ctx.usingPad ? '↓' : 'B';
        if (bagKey.textContent !== binding) bagKey.textContent = binding;
      }
      toss.classList.toggle('on', now < tossUntil && !use && !snapshot.weaponsLowered);
      // A scene with its own camera, or the end of the mission: nothing to press, nothing to count.
      root.classList.toggle('away', !!ctx.film?.holds || ended);

      const taller: [number, number, number?][] = [];
      for (const p of snapshot.players) {
        if (p.id === me.id) continue;
        crewRow(p, snapshot);
        let tag = friends.get(p.id);
        if (!tag) { tag = el('div', 'friend', names[p.character] ?? ''); friends.set(p.id, tag); root.append(tag); }
        if (tag.classList.contains('gone')) { tag.textContent = names[p.character] ?? ''; tag.classList.remove('gone'); }
        lastAt.set(p.id, [p.position[0], p.position[1] + 2.05, p.position[2]]);
        // Somebody who needs help can be found from anywhere: the name sits on the edge of the screen on their side.
        const taken = p.hooked !== undefined || !!p.netTicks, lost = taken || p.stance === 'downed';
        tag.style.setProperty('--left', String(p.stance === 'downed' ? p.bleeds ?? p.done ?? 1 : 0)); tag.classList.toggle('helped', !!p.done);
        tag.classList.toggle('down', lost); tag.classList.toggle('taken', taken);
        const spot = p.stance === 'dead' ? null : (lost ? edge : project)(ctx, p.position[0], p.position[1] + (p.stance === 'downed' ? 0.9 : 2.05), p.position[2]);
        // Two behind each other: one name above the other, or neither can be read.
        if (spot) { clear(spot, 40, 14); for (const [x, y] of taller) if (Math.abs(x - spot[0]) < 70 * grown.by && Math.abs(y - spot[1]) < 20 * grown.by) spot[1] = y - 20 * grown.by; taller.push(spot); }
        place(tag, spot);
      }
      const { roster } = ctx.transport as Partial<NetTransport>;
      for (const [pid, tag] of friends) if (!snapshot.players.some((p) => p.id === pid)) {
        rows.get(pid)?.row.classList.add('gone');
        if (!lineLost(pid, snapshot, roster)) {
          // He has left. That is said for a moment where he stood in the list, or somebody looks for him.
          const r = rows.get(pid); if (r) { r.does.data = 'Left'; r.row.classList.remove('down'); rows.delete(pid); setTimeout(() => r.row.remove(), LEFT); }
          tag.remove(); friends.delete(pid); lastAt.delete(pid); continue;
        }
        // His body is gone. Where he was his name says why.
        if (!tag.classList.contains('gone')) { tag.textContent += ` · ${LOST}`; tag.classList.remove('down', 'taken'); tag.classList.add('gone'); }
        place(tag, project(ctx, ...lastAt.get(pid)!));
      }
    },
  };
}
