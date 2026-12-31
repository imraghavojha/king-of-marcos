import type { PlayerState, Snapshot } from '../../shared/types.ts';
import { bundle, fits, OPEN, TEND, type Find } from '../../shared/pockets.ts';
import { canUseWeaponInSeat } from '../../shared/boards.ts';
import { isJunk } from '../../shared/toss.ts';
import { WEAPON_STATS } from '../../shared/weapons.ts';
import { Vector3, type PerspectiveCamera } from 'three/webgpu';
import { blockedSight } from '../core/aim.ts';
import { el } from './dom.ts';

const shapes = {
  phone: 'M14 5H30V35H14Z M17 8H27V28H17Z M21 31H23 M6 10L9 7 M35 7L38 10 M10 29L6 33 M35 29L39 33',
  brick: 'M4 15L27 9L40 15V25L17 32L4 25Z M4 15L17 21L40 15 M17 21V32 M13 15L26 12 M18 17L31 14',
  bottle: 'M19 4H25V8H19Z M20 8V14Q20 16 16 19Q14 20 14 24V35H30V24Q30 20 28 19Q24 16 24 14V8 M14 24H30 M14 31H30',
  dressing: 'M9 8H35V33H9Z M19 12V18H13V23H19V29H25V23H31V18H25V12Z',
  repair: 'M11 33L8 30L22 16Q20 4 31 6L26 11L30 15L35 10Q38 20 26 20Z',
  bolt: 'M8 32L35 6L31 15 M35 6L26 10 M9 24L15 23L14 30 M5 28L11 27L10 34',
  rounds: 'M11 34V15L13 12V8L15 4L17 8V12L19 15V34Z M10 30H20 M12 17H18 M24 34V15L26 12V8L28 4L30 8V12L32 15V34Z M23 30H33 M25 17H31',
  empty: 'M13 20H31 M22 11V29',
};
function label(item: Find | null) {
  if (!item) return 'Empty';
  if (isJunk(item) || item === 'dressing' || item === 'repair') return item[0].toUpperCase() + item.slice(1);
  if (item === 'crossbow') return 'Bolt';
  return bundle(item) + ' ' + item.replace(/([A-Z])/g, ' $1').toLowerCase() + ' rounds';
}
function icon(item: Find | null) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  svg.setAttribute('viewBox','0 0 44 40');
  path.setAttribute('d', !item ? shapes.empty : item === 'crossbow' ? shapes.bolt :
    isJunk(item) || item === 'dressing' || item === 'repair' ? shapes[item] : shapes.rounds);
  svg.append(path);
  return svg;
}

export function pockets() {
  const loops = [0,1,2].map(() => el('span','loop')), call = el('div','packCall'), control = el('div','packKeys');
  const root = el('div','pockets', el('div','loops', ...loops), call, control);
  // Leave the bottom subtitle band clear even in a small window.
  root.style.bottom = 'max(23%, 95px)';
  const chosen = el('div'), block = el('div', '', '×'), projected = new Vector3();
  chosen.style.cssText = 'position:absolute;bottom:96px;right:36px;font-weight:650;font-size:16px;text-shadow:0 1px 4px black';
  block.style.cssText = 'position:absolute;transform:translate(-50%,-50%);color:#ff8063;font:bold 24px/1 sans-serif;text-shadow:0 1px 3px black';
  block.hidden = chosen.hidden = true;
  let last = '', weapon = '', until = 0;
  function show(p: PlayerState, s: Snapshot, pad: boolean, camera: PerspectiveCamera) {
    const b = p.pack;
    const open = b?.opened !== undefined;
    root.classList.toggle('open',open);
    const quiet = open || p.unarmed || p.health <= 0 || (p.vehicle !== null && !canUseWeaponInSeat(p.id, s.vehicles.find((v) => v.id === p.vehicle))) || s.weaponsLowered;
    if (p.weapon !== weapon) {
      until = weapon ? s.tick + 36 : 0;
      weapon = p.weapon;
      chosen.textContent = (weapon[0].toUpperCase() + weapon.slice(1)).replace(/([a-z])([A-Z])/g, '$1 $2');
    }
    chosen.hidden = !!quiet || s.tick >= until;
    const hit = blockedSight.get(camera);
    block.hidden = !hit || !!quiet || p.reloading;
    if (hit && !block.hidden) {
      projected.fromArray(hit).project(camera);
      block.hidden = projected.z < 0 || projected.z > 1;
      block.style.left = (50 + 49 * Math.max(-1, Math.min(1, projected.x))) + '%';
      block.style.top = (50 - 48 * Math.max(-1, Math.min(1, projected.y))) + '%';
    }
    if (!b || b.opened === undefined) { last = ''; return; }
    const held = b.loops[b.slot], age = s.tick - b.opened;
    const busy = b.tending !== undefined;
    const found = s.pickups?.find(q => (q.reward === 'heal' || q.reward === 'repair' || isJunk(q.reward)) && Math.hypot(q.position[0]-p.position[0],q.position[1]-p.position[1],q.position[2]-p.position[2]) <= 2);
    const find = found?.reward;
    const item: Find | null = p.holding ?? (find === 'heal' ? 'dressing' : find === 'repair' ? 'repair' : find && isJunk(find) ? find :
      WEAPON_STATS[p.weapon].reload.length && p.reserve >= bundle(p.weapon) ? p.weapon : null);
    const near = s.players.some(q => q !== p && q.health > 0 && Math.hypot(q.position[0]-p.position[0],q.position[1]-p.position[1],q.position[2]-p.position[2]) <= 1.5);
    const selected = age < OPEN ? 'Opening…' : busy ? 'Dressing wound' : b.offering !== undefined ? 'Offering ' + label(held).toLowerCase() :
      held ? label(held) : !item ? 'Empty' : fits(b,b.slot,item) ? 'Stow ' + label(item).toLowerCase() : 'Needs two loops';
    root.style.setProperty('--treated', busy ? Math.min(1, (s.tick-b.tending!)/TEND).toFixed(2) : '0');
    const stamp = [selected,...b.loops,b.slot,near,pad].join('|');
    if (stamp === last) return;
    last = stamp;
    for (let j=0; j<3; j++) {
      const covered = j > 0 && b.loops[j-1] === 'brick';
      loops[j].hidden = covered;
      loops[j].classList.toggle('selected', j===b.slot);
      loops[j].classList.toggle('occupied', !!b.loops[j]);
      loops[j].classList.toggle('wide', b.loops[j]==='brick');
      loops[j].replaceChildren(icon(b.loops[j]));
      if (!pad && !covered) loops[j].prepend(el('kbd', '', String(j+1)));
    }
    call.textContent = selected;
    control.replaceChildren();
    const key = (k: string, action: string) => control.append(el('span','',el('kbd','',k),' '+action));
    if (age >= OPEN && !busy) {
      if (pad) key('← →','Select');
      if (held) {
        key(pad ? 'X' : 'R',isJunk(held) ? 'Equip' : 'Use');
        if (near) key(pad ? 'Y' : 'E','Hold to offer');
      } else if (item && fits(b,b.slot,item)) key(pad ? 'A' : 'Enter','Stow');
    }
    key(pad ? '↓' : 'B','Close');
  }
  return { root: el('div', '', root, block, chosen), show };
}
