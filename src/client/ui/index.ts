import './style.css';
import * as THREE from 'three/webgpu';
import { ANIMS } from '../../shared/constants.ts';
import { WEAPON_STATS } from '../../shared/weapons.ts';
import type { ClientContext, ClientModule } from '../core/context.ts';
import { el } from './dom.ts';

const names: Record<string, string> = { raghav: 'Raghav', aadin: 'Aadin', dhruv: 'Dhruv', mohit: 'Mohit' };

/** Only what a player needs in a fight, and only while they need it. */
const DEATH = ANIMS.indexOf('death');

export function create(): ClientModule {
  const cross = el('div', 'cross', el('i'), el('i'), el('i'), el('i')), ticks = [...cross.children] as HTMLElement[];
  const clip = document.createTextNode(''), spare = el('small'), ammo = el('div', 'ammo', clip, spare);
  const hurt = el('div', 'hurt'), goal = el('div', 'goal'), mark = el('div', 'mark'), line = el('div', 'line'), key = el('div', 'key', 'E');
  const root = el('div', 'hud', hurt, cross, ammo, mark, goal, line, key);
  const friends = new Map<number, HTMLElement>(), at = new THREE.Vector3();
  let goalUntil = 0, lineUntil = 0, shownGoal = '', shownAmmo = '', gap = 0, damage = 0, armedUntil = 0, checked = 0;

  /** Screen position in pixels, or null behind the camera. */
  const project = (ctx: ClientContext, x: number, y: number, z: number): [number, number] | null => {
    at.set(x, y, z).project(ctx.camera);
    return at.z > 1 ? null : [(at.x * 0.5 + 0.5) * innerWidth, (0.5 - at.y * 0.5) * innerHeight];
  };
  const place = (node: HTMLElement, p: [number, number] | null) => { node.style.display = p ? '' : 'none'; if (p) { node.style.left = `${p[0]}px`; node.style.top = `${p[1]}px`; } };

  return {
    name: 'ui',
    init(ctx) { if (ctx.level) ctx.ui.append(root); },
    events(events, ctx) {
      for (const e of events) {
        if (e.type === 'line') { line.textContent = e.id; line.classList.add('on'); lineUntil = performance.now() + 1500 + e.id.length * 55; }
        else if (e.type === 'playerHurt' && e.player === ctx.transport.playerId) damage = Math.min(1, damage + e.amount / 45);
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
      const calm = !!snapshot.weaponsLowered && !me.aiming;
      cross.style.opacity = alive && me.vehicle === null && !me.reloading && !calm ? '1' : '0';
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
      ammo.style.opacity = now < armedUntil && !calm ? '1' : '0';
      damage = Math.max(0, damage - dt * 1.4);
      hurt.style.opacity = String(Math.min(1, Math.max(0, 1 - me.health / 65) * 0.85 + damage * 0.5));

      const objective = snapshot.objective, id = objective?.id ?? '';
      if (id !== shownGoal) { shownGoal = id; if (id) { goal.textContent = id; goalUntil = now + 4500; } }
      goal.classList.toggle('on', now < goalUntil);
      const target = objective?.target, far = target ? Math.hypot(target[0] - me.position[0], target[2] - me.position[2]) : 0;
      place(mark, target && far > 9 ? project(ctx, target[0], target[1] + 1.6, target[2]) : null);
      mark.style.opacity = now < goalUntil + 3000 ? '.95' : '.35';
      if (now > lineUntil) line.classList.remove('on');

      let use = me.stance === 'downed' && snapshot.players.length === 1;
      if (alive && me.vehicle === null && me.health > 0) {
        const near = (p: readonly number[], r: number) => (p[0] - me.position[0]) ** 2 + (p[2] - me.position[2]) ** 2 < r * r && Math.abs(p[1] - me.position[1]) < 2.5;
        use ||= !!snapshot.pickups?.some((p) => near(p.position, 2)) || snapshot.vehicles.some((v) => v.health > 0 && !v.occupants.length && near(v.position, 3.2))
          || !!snapshot.props?.some((p) => p.active && near(p.position, 2.5)) || snapshot.players.some((p) => p.id !== me.id && p.stance === 'downed' && near(p.position, 2.2));
      }
      key.classList.toggle('on', use);

      for (const p of snapshot.players) {
        if (p.id === me.id) continue;
        let tag = friends.get(p.id);
        if (!tag) { tag = el('div', 'friend', names[p.character] ?? ''); friends.set(p.id, tag); root.append(tag); }
        tag.classList.toggle('down', p.stance === 'downed');
        place(tag, p.stance === 'dead' ? null : project(ctx, p.position[0], p.position[1] + 2.05, p.position[2]));
      }
      for (const [pid, tag] of friends) if (!snapshot.players.some((p) => p.id === pid)) { tag.remove(); friends.delete(pid); }
    },
  };
}
