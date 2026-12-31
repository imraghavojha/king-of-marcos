import type * as THREE from 'three/webgpu';
import { Vector3 } from 'three/webgpu';
import type { Mission } from '../../sim/mission.ts';
import { Button, type PlayerState, type Snapshot, type Thing, type UseAction, type Vec3 } from '../../shared/types.ts';
import { hull } from '../../shared/vehicle.ts';
import { el } from './dom.ts';

// What the use key does, at the thing itself. The simulation decides (src/sim/offers.ts), and this only draws what it says: a small mark on whatever can be
// used from a few steps away, and in its place the key and a word as soon as it is within reach. What wants to be held has a ring that fills.

const WORDS: Record<UseAction, string> = {
  take: 'Take', help: 'Help', carry: 'Lift', drive: 'Get in', work: 'Use', drag: 'Drag', free: 'Cut loose', jam: 'Jam pedal', drop: 'Set down', pull: 'Tear free',
};
const NO = { locked: 'Locked', wreck: 'Wrecked', full: 'Full' } as const;

/** What a mission calls it. The ring says already that the key wants to be held. */
export function plain(says: string | undefined): string {
  const word = (says ?? '').replace(/^hold(:| to) ?/i, '').trim();
  return word ? word[0].toUpperCase() + word.slice(1) : WORDS.work;
}
export function word(p: PlayerState, s: Snapshot, defs: Mission['props']): string {
  const use = p.use!, [kind, id] = p.on ?? ['', -1];
  if (kind === 'prop') return use === 'drag' && !defs?.[id]?.says ? WORDS.drag : plain(defs?.[id]?.says);
  if (use === 'drive') {
    const horse = s.vehicles.find((v) => v.id === (p.vehicle ?? id))?.kind === 'horse';
    return p.vehicle !== null ? (horse ? 'Get off' : 'Get out') : horse ? 'Ride' : WORDS.drive;
  }
  if (use === 'help' && !p.on && p.stance === 'downed') return 'Get up';
  return WORDS[use];
}

/** Where it is in this very picture. Between two snapshots everything that moves is drawn in between, and so is the mark on it. */
export function whereIs([kind, id]: Thing, s: Snapshot, was: Snapshot | null, alpha: number, me: Vec3): Vec3 | null {
  const between = (a: Vec3 | undefined, b: Vec3, up: number): Vec3 => {
    const t = a && Math.hypot(a[0] - b[0], a[2] - b[2]) < 3 ? alpha : 1, from = a ?? b;
    return [from[0] + (b[0] - from[0]) * t, from[1] + (b[1] - from[1]) * t + up, from[2] + (b[2] - from[2]) * t];
  };
  if (kind === 'prop') { const q = s.props?.[id]; return q ? between(was?.props?.[id]?.position, q.position, 0) : null; }
  if (kind === 'pickup') { const q = s.pickups?.[id]; return q ? [q.position[0], q.position[1] + 0.3, q.position[2]] : null; }
  if (kind === 'person') { const q = s.people?.[id]; return q ? between(was?.people?.find((h) => h.id === q.id)?.position, q.position, 0.5) : null; }
  if (kind === 'player') { const q = s.players.find((p) => p.id === id); return q ? between(was?.players.find((p) => p.id === id)?.position, q.position, q.stance === 'downed' ? 0.5 : 1.2) : null; }
  if (kind === 'car') {
    const v = s.vehicles.find((c) => c.id === id); if (!v) return null;
    return hull({ kind: v.kind, rotation: v.rotation, position: between(was?.vehicles.find((c) => c.id === id)?.position, v.position, 0) }, me);
  }
  const i = s.soldiers.id.indexOf(id);
  return i >= 0 && i < s.soldiers.count ? [s.soldiers.x[i], s.soldiers.y[i] + 1.3, s.soldiers.z[i]] : null;
}

const ROUND = 2 * Math.PI * 17;
const svg = (tag: string, more: Record<string, string>) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(more)) n.setAttribute(k, v); return n; };

export function prompts() {
  const key = document.createTextNode('E'), said = el('span'), fill = svg('circle', { cx: '20', cy: '20', r: '17', class: 'fill', 'stroke-dasharray': `${ROUND}` }), ring = svg('svg', { viewBox: '0 0 40 40' });
  ring.append(svg('circle', { cx: '20', cy: '20', r: '17' }), fill);
  const node = el('div', 'use', el('kbd', '', key, ring), said), no = el('div', 'no'), marks = Array.from({ length: 4 }, () => el('i', 'usable')), root = el('div', 'prompts', ...marks, node, no), at = new Vector3();
  let shown = '', since = 0, seen = 0;
  /** In pixels, or null where it is not in the picture. */
  const project = (camera: THREE.PerspectiveCamera, [x, y, z]: Vec3, rim: number): [number, number] | null => {
    at.set(x, y, z).project(camera);
    const px = (at.x * 0.5 + 0.5) * innerWidth, py = (0.5 - at.y * 0.5) * innerHeight;
    return at.z > 1 || px < rim || py < rim || px > innerWidth - rim || py > innerHeight - rim ? null : [px, py];
  };
  return {
    root,
    show(own: PlayerState | undefined, me: PlayerState, s: Snapshot, was: Snapshot | null, alpha: number, camera: THREE.PerspectiveCamera, defs: Mission['props'], pad: boolean) {
      const now = performance.now(), use = own?.use, on = own?.on;
      no.textContent = own?.no && !use ? NO[own.no] : ''; 
      const id = use ? `${use}/${on ?? ''}/${me.vehicle !== null}` : '';
      if (id && (id !== shown || now - seen > 4000)) { shown = id; since = now; }
      if (id) seen = now;
      // About himself it is said once, for a moment, unless he needs it. At a thing it stays as long as he stands before it.
      const lasting = !!on || own?.holds || use === 'pull';
      node.classList.toggle('on', !!id && (lasting || now - since < 3000));
      if (id && own) {
        const name = pad ? 'Y' : 'E', words = word(own, s, defs);
        if (key.data !== name) key.data = name;
        if (said.textContent !== words) said.textContent = words;
        const place = on && whereIs(on, s, was, alpha, me.position), p = place && project(camera, place, 40);
        node.classList.toggle('there', !!p);
        node.style.left = p ? `${p[0].toFixed(1)}px` : ''; node.style.top = p ? `${p[1].toFixed(1)}px` : '';
        const holds = !!own.holds;
        node.classList.toggle('holds', holds);
        node.classList.toggle('pressed', !!((me.motion?.buttons ?? 0) & Button.use));
        fill.setAttribute('stroke-dashoffset', String(ROUND * (1 - (own.done ?? 0))));
      }
      const around = (own && !me.aiming && own.around) || [];
      marks.forEach((m, i) => {
        const thing = around[i], here = thing && !(on && thing[0] === on[0] && thing[1] === on[1]) ? whereIs(thing, s, was, alpha, me.position) : null, p = here && project(camera, here, 12);
        m.classList.toggle('on', !!p);
        if (!p || !here) return;
        const far = Math.hypot(here[0] - me.position[0], here[2] - me.position[2]);
        m.style.left = `${p[0].toFixed(1)}px`; m.style.top = `${p[1].toFixed(1)}px`;
        m.style.setProperty('--size', String(Math.max(0.6, Math.min(1.1, 4.5 / (far + 2)) ).toFixed(2)));
      });
    },
  };
}
