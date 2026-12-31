import { pad } from './pads.ts';
import './style.css';
import { canUseWeaponInSeat } from '../../shared/boards.ts';
import { wearingPack } from '../../shared/pockets.ts';
import { pockets } from './pockets.ts';
import { inside } from '../../sim/region.ts';
import { climbAim } from '../core/aim.ts';
import * as THREE from 'three/webgpu';
import { ANIMS } from '../../shared/constants.ts';
import type { Mission } from '../../sim/mission.ts';
import type { Snapshot, UseAction, Vec3 } from '../../shared/types.ts';
import { WEAPON_STATS } from '../../shared/weapons.ts';
import { onStageCut } from '../stage/lines.ts';
import { lineLost, LOST } from '../core/absent.ts';
import type { ClientContext, ClientModule } from '../core/context.ts';
import type { NetTransport } from '../core/transport.ts';
import { el } from './dom.ts';

const names: Record<string, string> = { raghav: 'Raghav', aadin: 'Aadin', dhruv: 'Dhruv', mohit: 'Mohit' };

/** What the use key would do right now. */
const WORDS: Record<UseAction, string> = {
  take: 'Take', help: 'Help', carry: 'Lift', drive: 'Drive', work: '', drag: 'Drag', free: 'Cut loose', jam: 'Jam it', drop: 'Set down', pull: 'Tear free',
};

/** What the mission says the nearest thing in reach is for. */
function workWords(defs: Mission['props'], { props }: Snapshot, [x, y, z]: Vec3) {
  let words = '', near = Infinity;
  defs?.forEach((def, i) => {
    const q = props?.[i]; if (!q?.active || def.via !== 'use') return;
    const d = Math.hypot(q.position[0] - x, q.position[1] - y, q.position[2] - z);
    if (d < Math.min(near, (def.radius ?? 2) + 0.4)) [near, words] = [d, def.says ?? ''];
  });
  return words;
}

/** Only what a player needs in a fight, and only while they need it. */
const DEATH = ANIMS.indexOf('death');

export function create(): ClientModule {
  const cross = el('div', 'cross', el('i'), el('i'), el('i'), el('i')), ticks = [...cross.children] as HTMLElement[];
  const clip = document.createTextNode(''), spare = el('small'), ammo = el('div', 'ammo', clip, spare);
  const hurt = el('div', 'hurt'), goal = el('div', 'goal'), metres = el('b'), mark = el('div', 'mark', metres), line = el('div', 'line');
  const act = document.createTextNode(''), useKey = el('kbd', '', 'E'), tossKey = el('kbd', '', 'G'), worked = el('i'), key = el('div', 'key', useKey, act, worked), toss = el('div', 'key toss', tossKey, 'Throw');
  const pack = pockets(), bagKey = el('kbd', '', 'B'), bagHint = el('span', 'bagHint', bagKey, ' Bag');
  toss.append(bagHint);
  const root = el('div', 'hud', hurt, cross, ammo, mark, goal, line, key, toss, pack.root);
  /** Red arcs around the centre: where the last blows came from. */
  const blows = Array.from({ length: 4 }, () => { const node = el('div', 'blow'); root.append(node); return { node, from: [0, 0], left: 0 }; });
  // Held: where was I going? Nothing on screen tells the player what to do unless they ask.
  let asking = false, ended = false;
  window.addEventListener('keydown', (e) => { if (e.code === 'Tab' && root.isConnected) { e.preventDefault(); asking = true; } });
  window.addEventListener('keyup', (e) => { if (e.code === 'Tab') asking = false; });
  window.addEventListener('blur', () => { asking = false; });
  const friends = new Map<number, HTMLElement>(), lastAt = new Map<number, [number, number, number]>(), at = new THREE.Vector3();
  // Quiet Hours gives the player a neighbour instead of a compass.
  // Each local player may lose sight of them independently of the crew.
  let progressTick = -1, best = Infinity, x = 0, z = 0, lastTask = '';
  /** How near he has been to the goal, since when he is no nearer, and how often that has been said to him. */
  let workWas = 0, workAt = 0;
  let nearest = Infinity, stood = 0, reminded = 0, shownAway = -1;
  let goalUntil = 0, lineUntil = 0, shownGoal = '', shownAmmo = '', gap = 0, damage = 0, worn = 0, beat = 0, armedUntil = 0, checked = 0, held: unknown, tossUntil = 0, said = '', saidAt = 0, heard = 0;

  /** Screen position in pixels, or null behind the camera. */
  const project = (ctx: ClientContext, x: number, y: number, z: number): [number, number] | null => {
    at.set(x, y, z).project(ctx.camera);
    return at.z > 1 ? null : [(at.x * 0.5 + 0.5) * innerWidth, (0.5 - at.y * 0.5) * innerHeight];
  };
  /** The same, but what is behind or beside the player sits on the edge of the screen on that side. */
  const edge = (ctx: ClientContext, x: number, y: number, z: number): [number, number] => {
    at.set(x, y, z).applyMatrix4(ctx.camera.matrixWorldInverse);
    const behind = at.z > -0.1, side = at.x;
    at.applyMatrix4(ctx.camera.projectionMatrix);
    const px = behind ? (side < 0 ? 0 : innerWidth) : (at.x * 0.5 + 0.5) * innerWidth, py = behind ? innerHeight * 0.6 : (0.5 - at.y * 0.5) * innerHeight;
    return [Math.max(36, Math.min(innerWidth - 36, px)), Math.max(36, Math.min(innerHeight - 36, py))];
  };
  const place = (node: HTMLElement, p: [number, number] | null) => { node.style.display = p ? '' : 'none'; if (p) { node.style.left = `${p[0]}px`; node.style.top = `${p[1]}px`; } };

  return {
    name: 'ui',
    init(ctx) {
      if (ctx.level) ctx.ui.append(root);
      // Whoever dies in the middle of his sentence has said it.
      onStageCut((cut) => { if (cut && line.textContent === cut.id) lineUntil = 0; });
    },
    events(events, ctx) {
      for (const e of events) {
        if (e.type === 'mission' && e.phase === 'complete') ended = true;
        else if (e.type === 'mission' && e.phase === 'restore') {
          // Back at a checkpoint: what he has to do is said once more, and nothing of the blows that felled him is left.
          if (shownGoal) goalUntil = performance.now() + 4000;
          damage = worn = 0; lineUntil = 0;
          for (const blow of blows) blow.left = 0;
        }
        else if (e.type === 'line') { line.textContent = e.id; line.classList.add('on'); lineUntil = performance.now() + 1500 + e.id.length * 55; }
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
      if (id + words !== shownGoal) { shownGoal = id + words; goalUntil = words ? now + 4000 : 0; nearest = Infinity; reminded = 0; }
      // Steps of the older missions have no goal of their own. They show only to someone who asks.
      const target = objective?.target, away = target ? Math.hypot(target[0] - me.position[0], target[1] - me.position[1], target[2] - me.position[2]) : 0;
      const guided = ctx.level?.mission.id === '01-quiet-hours';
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
      goal.textContent = guided ? (back ? 'Take the street doors to the truck out front' : words || (lost ? 'Leave the apartment' : '')) :
        words || ((asking || pad.asks) && !objective?.act ? id : '');
      goal.classList.toggle('on', guided ? lost || asking || pad.asks : asking || pad.asks || now < goalUntil);
      const above = target ? target[1] - me.position[1] : 0, flat = target ? Math.hypot(target[0] - me.position[0], target[2] - me.position[2]) : 0;
      // Somebody who comes no nearer for a while, and is not being hit, is told once more where it is. Each time he waits longer for it.
      if (away < nearest - 4 || now < goalUntil || damage > 0.05 || me.vehicle !== null || ctx.film?.holds) { stood = now; if (away < nearest - 4) { nearest = target ? away : Infinity; reminded = 0; } }
      else if (!guided && words && away > 12 && now - stood > 20000 * (1 + reminded)) { reminded++; goalUntil = now + 4000; }
      if (target && Math.round(away) !== shownAway) metres.textContent = `${shownAway = Math.round(away)} m`;
      // The mark stays three seconds longer than the words: by then he has turned round to it.
      place(mark, !guided && target && away > 5 && (asking || pad.asks || now < goalUntil + 3000) ? edge(ctx, target[0], target[1] + 1.6, target[2]) : null);
      mark.dataset.way = flat < 14 && above > 2.6 ? 'up' : flat < 14 && above < -2.6 ? 'down' : '';
      if (now > lineUntil) line.classList.remove('on');

      // The simulation says what the key would do, from the same rules that then do it. The snapshot's copy of the player has it, the predicted one doesn't.
      const own = snapshot.players.find((p) => p.id === me.id);
      pack.show(own ?? me, snapshot, !!ctx.usingPad, ctx.camera, handsFree);
      root.classList.toggle('packing',own?.pack?.opened !== undefined);
      const use = own?.use ?? (me.stance === 'downed' && snapshot.players.length === 1 ? 'help' : null);
      if (use) act.data = use === 'drive' && me.vehicle !== null ? 'Get out' : use === 'work' ? workWords(ctx.level.mission.props, snapshot, me.position) : WORDS[use];
      // Said once, for a moment. It comes back after the key has meant something else or nothing for a while. Somebody who needs help keeps it on.
      if (use === 'take' && snapshot.players.some(p => p.pack?.offering === me.id)) act.data = 'Take from friend';
      // The button that is in his hands. The same names as in the bag (pockets.ts).
      const [y, lb] = ctx.usingPad ? ['Y', 'LB'] : ['E', 'G'];
      if (useKey.textContent !== y) { useKey.textContent = y; tossKey.textContent = lb; }
      const sense = use && (use === 'drive' && me.vehicle !== null ? 'out' : use);
      if (sense && (sense !== said || now - heard > 4000)) { said = sense; saidAt = now; }
      if (sense) heard = now;
      key.classList.toggle('on', !!sense && (use === 'help' || use === 'free' || use === 'pull' || use === 'work' || now - saidAt < 3000));
      // How far his hands have got with it. Without that nobody knows that a key wants to be held.
      const done = use === 'work' ? objective?.progress ?? 0 : 0;
      if (done !== workWas) { if (done > workWas) workAt = now; workWas = done; }
      worked.style.width = done > 0 && now - workAt < 400 ? `${done * 100}%` : '0';
      // The first seconds with something in the hand. Whoever keeps it longer knows. In a flat where nothing has happened yet the first key a game teaches is not throwing: there it waits until the act has a goal.
      if (own?.holding !== held && (words || !own?.holding)) { held = own?.holding; tossUntil = held ? now + 3500 : 0; }
      if (now < tossUntil && own) {
        bagHint.hidden = !wearingPack(ctx.level.mission.id, own, snapshot) || !!own.stunt || own.vehicle !== null;
        const binding = ctx.usingPad ? '↓' : 'B';
        if (bagKey.textContent !== binding) bagKey.textContent = binding;
      }
      toss.classList.toggle('on', now < tossUntil && !use);
      // A scene with its own camera, or the end of the mission: nothing to press, nothing to count.
      root.classList.toggle('away', !!ctx.film?.holds || ended);

      for (const p of snapshot.players) {
        if (p.id === me.id) continue;
        let tag = friends.get(p.id);
        if (!tag) { tag = el('div', 'friend', names[p.character] ?? ''); friends.set(p.id, tag); root.append(tag); }
        if (tag.classList.contains('gone')) { tag.textContent = names[p.character] ?? ''; tag.classList.remove('gone'); }
        lastAt.set(p.id, [p.position[0], p.position[1] + 2.05, p.position[2]]);
        // Somebody who needs help can be found from anywhere: the name sits on the edge of the screen on their side.
        const taken = p.hooked !== undefined || !!p.netTicks, lost = taken || p.stance === 'downed';
        tag.classList.toggle('down', lost); tag.classList.toggle('taken', taken);
        place(tag, p.stance === 'dead' ? null : (lost ? edge : project)(ctx, p.position[0], p.position[1] + (p.stance === 'downed' ? 0.9 : 2.05), p.position[2]));
      }
      const { roster } = ctx.transport as Partial<NetTransport>;
      for (const [pid, tag] of friends) if (!snapshot.players.some((p) => p.id === pid)) {
        if (!lineLost(pid, snapshot, roster)) { tag.remove(); friends.delete(pid); lastAt.delete(pid); continue; }
        // His body is gone. Where he was his name says why.
        if (!tag.classList.contains('gone')) { tag.textContent += ` · ${LOST}`; tag.classList.remove('down', 'taken'); tag.classList.add('gone'); }
        place(tag, project(ctx, ...lastAt.get(pid)!));
      }
    },
  };
}
