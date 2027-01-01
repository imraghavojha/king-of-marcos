import type * as THREE from 'three/webgpu';
import { Vector3 } from 'three/webgpu';
import type { Mission } from '../../sim/mission.ts';
import { Button, type PlayerState, type Snapshot, type Thing, type UseAction, type Vec3 } from '../../shared/types.ts';
import { rollOf } from '../../shared/car-grid.ts';
import { hull } from '../../shared/vehicle.ts';
import { el } from './dom.ts';

// What the use key does, at the thing itself. The simulation decides (src/sim/offers.ts), and this only draws what it says: a small mark on whatever can be
// used from a few steps away, and in its place the key and a word as soon as it is within reach. What wants to be held has a ring that fills.

const WORDS: Record<UseAction, string> = {
  take: 'Take', help: 'Help', carry: 'Lift', drive: 'Get in', work: 'Use', drag: 'Drag', free: 'Cut loose', jam: 'Jam pedal', drop: 'Set down', pull: 'Tear free',
};
/** What lies there, in one word. What is not in the list says its own name. */
export const THINGS: Partial<Record<string, string>> = {
  pumpShotgun: 'shotgun', doubleBarrel: 'shotgun', autoShotgun: 'shotgun', huntingRifle: 'rifle', leverAction: 'rifle', battleRifle: 'rifle', fiftyCal: 'heavy rifle', beltFed: 'machine gun', grenadeLauncher: 'launcher',
};
const NO = { locked: 'Locked', wreck: 'Wrecked', full: 'Full', dead: 'Won’t start', empty: 'Empty', well: 'Not hurt', far: 'Too far' } as const;

/** What a mission calls it, as short as a button is read: without the articles, and without "Hold", which the ring says already. */
export function plain(says: string | undefined): string {
  const word = (says ?? '').replace(/^hold(:| to) ?/i, '').replace(/ (?:the|a|an)(?= )/gi, '').trim();
  return word ? word[0].toUpperCase() + word.slice(1) : WORDS.work;
}
export function word(p: PlayerState, s: Snapshot, defs: Mission['props']): string {
  const use = p.use!, [kind, id] = p.on ?? ['', -1];
  if (kind === 'prop') return use === 'drag' && !defs?.[id]?.says ? WORDS.drag : plain(defs?.[id]?.says);
  if (use === 'drive') {
    const kind = s.vehicles.find((v) => v.id === (p.vehicle ?? id))?.kind, astride = kind === 'horse' || kind === 'dirtBike';
    return p.vehicle !== null ? (astride ? 'Get off' : 'Get out') : kind === 'horse' ? 'Ride' : astride ? 'Get on' : WORDS.drive;
  }
  if (kind === 'pickup') { const what = s.pickups?.[id]?.reward; return what ? `${WORDS.take} ${THINGS[what] ?? what}` : WORDS.take; }
  if (use === 'help' && !p.on && p.stance === 'downed') return 'Get up';
  return WORDS[use];
}

/** Where it is in this very picture. Between two snapshots everything that moves is drawn in between, and so is the mark on it. */
export function whereIs([kind, id]: Thing, s: Snapshot, was: Snapshot | null, alpha: number, me: Vec3, far = false): Vec3 | null {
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
    const position = between(was?.vehicles.find((c) => c.id === id)?.position, v.position, 0);
    // From afar the whole car is meant, close by the side he stands at.
    return far ? [position[0], position[1] + 1, position[2]] : hull({ ...v, position }, me);
  }
  const i = s.soldiers.id.indexOf(id);
  return i >= 0 && i < s.soldiers.count ? [s.soldiers.x[i], s.soldiers.y[i] + 1.3, s.soldiers.z[i]] : null;
}

/** Milliseconds a car lies before its driver is told. Most come down on their wheels by themselves, and what he has not yet tried needs no sign. */
const LIES = 2000;
/** Says since when he has been lying on the side or the roof of his car, and that he can do something about it: nobody guesses that A and D right it (shared/car.ts). It goes with the first picture in which it stands. */
export function rocking() {
  let since = -1, car = -1;
  return (now: number, me: Pick<PlayerState, 'id' | 'vehicle'>, vehicles: Snapshot['vehicles']): boolean => {
    const v = me.vehicle === null ? undefined : vehicles.find((c) => c.id === me.vehicle);
    if (!v || v.occupants[0] !== me.id || !(v.health > 0) || !v.chassis) { since = -1; return false; }
    const roll = Math.abs(rollOf(v.chassis)), lay = since >= 0 && car === v.id;
    // The same bounds within which the keys do it. Once it lies it lies until it is nearly up.
    if (roll < 0.6 || (!lay && (roll <= 1 || Math.hypot(v.velocity[0], v.velocity[2]) > 2.4))) { since = -1; return false; }
    if (!lay) { since = now; car = v.id; }
    return now - since >= LIES;
  };
}

/** Milliseconds until a word has been read. Before that it is not exchanged for "Hold". */
const READ = 900;
const ROUND = 2 * Math.PI * 17;
const svg = (tag: string, more: Record<string, string>) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(more)) n.setAttribute(k, v); return n; };

export function prompts(clear: (x: number, y: number, left: number, right: number, up: number, down: number) => [number, number] = (x, y) => [x, y]) {
  const key = document.createTextNode('E'), said = el('span'), fill = svg('circle', { cx: '20', cy: '20', r: '17', class: 'fill', 'stroke-dasharray': `${ROUND}` }), ring = svg('svg', { viewBox: '0 0 40 40' });
  ring.append(svg('circle', { cx: '20', cy: '20', r: '17' }), fill);
  const node = el('div', 'use', el('kbd', '', key, ring), said), no = el('div', 'no'), rocks = el('div', 'use rocks', el('kbd', 'keyed', 'A'), el('kbd', 'keyed', 'D'), el('kbd', 'stick', 'L'), el('span', '', 'Rock it over')), rocked = rocking(), marks = Array.from({ length: 4 }, () => el('i', 'usable')), root = el('div', 'prompts', ...marks, node, rocks, no), at = new Vector3();
  let shown = '', since = 0, seen = 0, rides = false, boarded = 0, rode = false, stood = 0, bagless = 0, tapped = '', pressed = 0, sayHold = Infinity, held = false, width = 0;
  /** Nobody who has just taken the wheel wants to hear how to leave it. It is said when he has come somewhere and stands, or has sat there for long without setting off. */
  const wouldLeave = (now: number, me: PlayerState, s: Snapshot) => {
    const v = me.vehicle === null ? undefined : s.vehicles.find((c) => c.id === me.vehicle);
    if (!v) { rides = false; return true; }
    if (!rides) { rides = true; rode = false; boarded = stood = now; }
    // It burns. There is nothing more urgent to say, and it is said as long as he sits in it.
    if (!(v.health > 0)) return true;
    const speed = Math.hypot(v.velocity[0], v.velocity[2]);
    if (speed > 4) rode = true;
    if (speed > 1.5) stood = now;
    return rode ? now - stood > 1200 : now - boarded > 9000 && now - stood > 1200;
  };
  /** In pixels, or null where it is not in the picture. */
  const project = (camera: THREE.PerspectiveCamera, [x, y, z]: Vec3, rim: number): [number, number] | null => {
    at.set(x, y, z).project(camera);
    const px = (at.x * 0.5 + 0.5) * innerWidth, py = (0.5 - at.y * 0.5) * innerHeight;
    return at.z > 1 || px < rim || py < rim || px > innerWidth - rim || py > innerHeight - rim ? null : [px, py];
  };
  return {
    root,
    show(own: PlayerState | undefined, me: PlayerState, s: Snapshot, was: Snapshot | null, alpha: number, camera: THREE.PerspectiveCamera, defs: Mission['props'], pad: boolean, bare = false) {
      const now = performance.now(), on = own?.on, leaves = wouldLeave(now, me, s), use = own?.no === 'dead' || (own?.use === 'drive' && !on && !leaves) ? null : own?.use;
      rocks.classList.toggle('on', rocked(now, me, s.vehicles)); rocks.classList.toggle('pad', pad);
      // Whoever asks for a bag that he has not got hears it once, or he goes on trying the key.
      if (bare && (me.motion?.buttons ?? 0) & Button.bag && me.health > 0) bagless = now + 1200;
      no.textContent = own?.no && !use ? NO[own.no] : now < bagless && !use ? 'No bag' : '';
      // Whoever lies there and is being helped has nothing to press, and sees how far it is.
      const raised = !use && me.stance === 'downed' && !!own?.done;
      const id = use ? `${use}/${on ?? ''}/${me.vehicle !== null}` : raised ? 'raised' : '';
      if (id && (id !== shown || now - seen > 4000)) { shown = id; since = now; }
      if (id) seen = now; else { tapped = ''; held = !!((me.motion?.buttons ?? 0) & Button.use); }
      // About himself it is said once, for a moment, unless he needs it. At a thing it stays as long as he stands before it.
      const lasting = !!on || own?.holds || use === 'pull' || raised || (me.vehicle !== null && s.vehicles.some((v) => v.id === me.vehicle && !(v.health > 0)));
      node.classList.toggle('on', !!id && (lasting || now - since < 3000));
      if (id && own) {
        const holds = !!own.holds || raised, down = !!((me.motion?.buttons ?? 0) & Button.use);
        // He has only tapped on something that wants to be held, and it is still there: then it says so. Whoever holds it from the start never reads this.
        if (down && own.holds && (!held || tapped === id)) { if (tapped !== id || sayHold !== Infinity) pressed = now; tapped = id; sayHold = Infinity; }
        else if (tapped !== id) tapped = '';
        else if (sayHold === Infinity) sayHold = now - pressed < 500 ? Math.max(now + 150, since + READ) : -Infinity;
        const name = pad ? 'Y' : 'E', words = raised ? 'Getting up' : tapped && now > sayHold && now < sayHold + 1800 ? 'Hold' : word(own, s, defs);
        if (key.data !== name) key.data = name;
        if (said.textContent !== words) { said.textContent = words; width = 0; }
        held = down;
        const place = on && whereIs(on, s, was, alpha, me.position), p = place && project(camera, place, 40);
        // Key and word wholly in the picture, and beside whatever else is written there.
        if (p) { width ||= node.offsetWidth; [p[0], p[1]] = clear(Math.min(p[0], innerWidth - width - 8), p[1], 24, width, 24, 24); }
        node.classList.toggle('there', !!p);
        node.style.left = p ? `${p[0].toFixed(1)}px` : ''; node.style.top = p ? `${p[1].toFixed(1)}px` : '';
        // Alone on the ground: the ring is the time he has left, until he begins to get up. Then it fills.
        const runs = !raised && me.stance === 'downed' && own.bleeds !== undefined && !own.done;
        node.classList.toggle('runs', runs);
        node.classList.toggle('raised', raised);
        node.classList.toggle('holds', holds);
        node.classList.toggle('pressed', down);
        fill.setAttribute('stroke-dashoffset', String(ROUND * (1 - (runs ? own.bleeds! : own.done ?? 0))));
      }
      const around = (own && !me.aiming && own.around) || [];
      const top = around.length ? project(camera, [me.position[0], me.position[1] + 1.85, me.position[2]], -innerHeight) : null, foot = top && project(camera, me.position, -innerHeight);
      const wide = top && foot ? (foot[1] - top[1]) * 0.17 : 0, body = top && foot && me.vehicle === null ? [Math.min(top[0], foot[0]) - wide, Math.max(top[0], foot[0]) + wide, top[1]] : null;
      marks.forEach((m, i) => {
        const thing = around[i], here = thing && !(on && thing[0] === on[0] && thing[1] === on[1]) ? whereIs(thing, s, was, alpha, me.position, true) : null, p = here && project(camera, here, 12);
        if (p) [p[0], p[1]] = clear(p[0], p[1], 9, 9, 9, 9);
        m.classList.toggle('on', !!p);
        if (!p || !here) return;
        const far = Math.hypot(here[0] - me.position[0], here[2] - me.position[2]);
        // On his own back it would look like a badge.
        m.classList.toggle('behind', !!body && p[0] > body[0] && p[0] < body[1] && p[1] > body[2]);
        m.style.left = `${p[0].toFixed(1)}px`; m.style.top = `${p[1].toFixed(1)}px`;
        m.style.setProperty('--size', Math.max(0.8, Math.min(1.1, 8 / (far + 3))).toFixed(2));
      });
    },
  };
}
