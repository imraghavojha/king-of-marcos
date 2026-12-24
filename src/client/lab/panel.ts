import type { UnitId, Vec3 } from '../../shared/types.ts';
import { el, pick } from '../ui/dom.ts';
import { actOf } from '../../lab/adapter.ts';
import type { Lab } from './index.ts';
import { clock } from './page.ts';

const SQUADS: [string, UnitId[]][] = [
  ['Levies', ['levy', 'levy', 'levy', 'levy', 'spearman', 'spearman', 'levy', 'sergeant']], ['Shields', ['pavise', 'manAtArms', 'manAtArms', 'spearman', 'pavise', 'crossbowman']],
  ['Bows', ['longbowman', 'longbowman', 'crossbowman', 'crossbowman', 'longbowman']], ['Knights', ['knight', 'knight', 'knight', 'duelist']],
  ['Riders', ['cavalry', 'cavalry', 'cavalry', 'cavalry']], ['Dogs', ['dog', 'dog', 'dog', 'falconer']], ['Fire', ['firePot', 'siphoneer', 'sapper']], ['Crowd', Array.from({ length: 60 }, () => 'levy' as const)],
];
const SHOWS = ['Region', 'Paths', 'Director', 'Triggers', 'Collision', 'Frames'] as const;
type Show = (typeof SHOWS)[number];

export class Panel {
  private lab: Lab;
  private root = el('div', 'panel');
  private watch = el('div', 'lab-watch');
  private canvas = el('canvas', 'lab-canvas');
  private info = el('p');
  private shown = new Set<Show>();
  private clockAt = 0;
  constructor(lab: Lab, ui: HTMLElement) {
    this.lab = lab;
    this.root.hidden = true;
    ui.append(this.canvas, this.watch, this.root);
    for (const name of lab.params.get('show')?.split(',') ?? []) if ((SHOWS as readonly string[]).includes(name)) this.show(name as Show);
    this.refresh();
  }
  toggle() {
    this.root.hidden = !this.root.hidden;
    if (!this.root.hidden) { document.exitPointerLock(); this.refresh(); } else void this.lab.game!.input.capture();
  }
  private show(name: Show) {
    if (!this.shown.delete(name)) this.shown.add(name);
    this.lab.post({ type: 'watch', on: this.shown.size > 0 });
  }

  refresh() {
    const { lab } = this, act = (text: string, run: () => void, on?: boolean) => pick(text, () => { run(); this.refresh(); }, on);
    const cheat = (text: string, key: 'god' | 'ammo' | 'freeze') => act(text, () => lab.toggle(key), lab.toggles[key]);
    this.root.replaceChildren(this.info,
      cheat('Invincible', 'god'), cheat('Endless ammunition', 'ammo'), cheat('Freeze the army', 'freeze'), act('Fly', () => lab.setFly(!lab.flying), lab.flying),
      el('div', 'row', ...([[0, 'Stop'], [0.1, '⅒'], [0.25, '¼'], [0.5, '½'], [1, '1']] as [number, string][]).map(([v, text]) => act(text, () => lab.pace(v), lab.speed === v)), act('Step', () => lab.step())),
      act('Teleport to where I look', () => { const at = lab.aim(); if (at) { lab.command({ do: 'teleport', player: 0, to: at }); if (lab.flying) lab.setFly(false); } }),
      el('div', 'row', ...SQUADS.map(([name, units]) => act(name, () => { const at = lab.aim(); if (at) lab.command({ do: 'spawn', units, at }); }))),
      el('div', 'row', ...SHOWS.map((name) => act(name, () => this.show(name), this.shown.has(name)))),
      act('Restart act', () => lab.again()), act('Next act', () => lab.next()), act('Something is wrong', () => { this.root.hidden = true; void lab.report(); }), pick('Lab', () => { location.search = '?lab'; }));
    const again = (from: string) => { const q = new URLSearchParams(location.search); q.set('from', from); location.search = q.toString(); };
    this.watch.replaceChildren(...(lab.watching && lab.replay && !lab.filming ? [
      el('span'), el('div', 'row', lab.over ? null : pick(lab.speed ? 'Stop' : 'Go on', () => { lab.pace(lab.speed ? 0 : 1); }), pick('Again', () => again(String(Math.max(0, lab.replay!.ticks / 30 - 10)))), pick('From the start', () => again('0')), pick('Play on from here', () => lab.takeOver()), pick('Lab', () => { location.search = '?lab'; })),
    ] : []));
  }

  /** Lines over the picture. A flat canvas, so nothing here can change how the game itself is drawn. */
  draw() {
    const { lab, canvas, shown } = this, { ctx } = lab.game!, now = performance.now(), { snapshot } = ctx;
    if (now > this.clockAt) {
      this.clockAt = now + 200;
      const p = ctx.local?.position;
      this.info.textContent = `${snapshot ? actOf(snapshot) : ''}  ${clock(lab.shownTick)}\n${p ? [...p].map((v) => v.toFixed(1)).join('  ') : ''}`;
      const time = this.watch.querySelector('span');
      if (time && lab.replay) time.textContent = `${clock(lab.shownTick)} of ${clock(lab.replay.ticks)}`;
    }
    const wide = innerWidth, high = innerHeight, g = canvas.getContext('2d')!;
    if (!shown.size) { if (canvas.width) canvas.width = 0; return; }
    if (canvas.width !== wide || canvas.height !== high) { canvas.width = wide; canvas.height = high; } else g.clearRect(0, 0, wide, high);
    g.font = '600 13px "Overpass Variable", sans-serif';
    const { camera } = ctx, view = camera.matrixWorldInverse.elements, lens = camera.projectionMatrix.elements;
    // Into the camera's own space, cut at the lens, then onto the screen.
    const local = (x: number, y: number, z: number): Vec3 => [view[0] * x + view[4] * y + view[8] * z + view[12], view[1] * x + view[5] * y + view[9] * z + view[13], view[2] * x + view[6] * y + view[10] * z + view[14]];
    const flat = ([x, y, z]: Vec3): [number, number] => [(0.5 + (lens[0] * x) / -z / 2) * wide, (0.5 - (lens[5] * y) / -z / 2) * high];
    const line = (ax: number, ay: number, az: number, bx: number, by: number, bz: number) => {
      let a = local(ax, ay, az), b = local(bx, by, bz);
      const near = -0.1;
      if (a[2] > near && b[2] > near) return;
      if (a[2] > near || b[2] > near) { const t = (near - a[2]) / (b[2] - a[2]), cut: Vec3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, near]; if (a[2] > near) a = cut; else b = cut; }
      const p = flat(a), q = flat(b);
      g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]);
    };
    const label = (text: string, x: number, y: number, z: number) => { const a = local(x, y, z); if (a[2] < -0.5 && a[2] > -160) { const p = flat(a); g.fillText(text, p[0], p[1]); } };
    const { inside } = lab, me = camera.position;
    if (inside && shown.has('Region')) for (const z of inside.zones) {
      if ((z.at[0] - me.x) ** 2 + (z.at[2] - me.z) ** 2 > 200 ** 2) continue;
      g.strokeStyle = g.fillStyle = z.now ? '#ffd27a' : 'rgb(238 233 221 / .45)';
      g.beginPath();
      const ring = z.points ?? Array.from({ length: 24 }, (_, i) => [z.at[0] + Math.cos((i / 12) * Math.PI) * z.radius, z.at[2] + Math.sin((i / 12) * Math.PI) * z.radius] as const);
      ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; line(p[0], z.at[1] + 0.1, p[1], q[0], z.at[1] + 0.1, q[1]); });
      g.stroke();
      label(z.name, z.at[0], z.at[1] + 0.4, z.at[2]);
    }
    if (inside && shown.has('Paths')) {
      g.strokeStyle = '#ff9a7d';
      g.beginPath();
      for (let i = 0; i < inside.paths.length; i += 6) line(inside.paths[i], inside.paths[i + 1] + 0.2, inside.paths[i + 2], inside.paths[i + 3], inside.paths[i + 4] + 0.2, inside.paths[i + 5]);
      g.stroke();
    }
    if (shown.has('Collision') && lab.level) {
      g.strokeStyle = 'rgb(140 215 255 / .55)';
      g.beginPath();
      const { world } = lab.level;
      for (const i of world.around(me.x, me.z, 14)) {
        const { panel: { center, half }, c, s, cp, sp } = world.boxes[i];
        if (!world.active(i)) continue;
        const corner = (n: number): Vec3 => { const a = n & 1 ? half[0] : -half[0], h = n & 2 ? half[1] : -half[1], d = n & 4 ? half[2] : -half[2], v = d * cp + h * sp; return [center[0] + a * c + v * s, center[1] + h * cp - d * sp, center[2] - a * s + v * c]; };
        const at = [0, 1, 2, 3, 4, 5, 6, 7].map(corner);
        for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) line(...at[a], ...at[b]);
      }
      g.stroke();
    }
    g.fillStyle = '#eee9dd';
    let row = 110;
    const say = (text: string) => { g.fillText(text, 28, (row += 20)); };
    if (inside && shown.has('Director')) {
      const d = inside.director;
      say(`Director ${d.enabled ? '' : 'off'}  ${d.intensity === null ? '' : `intensity ${d.intensity.toFixed(2)}`}  next in ${d.next.toFixed(0)} s  groups sent ${d.waves}  awake ${inside.remaining}`);
      if (d.intensity !== null) { g.fillRect(28, (row += 8), 200 * d.intensity, 5); row += 6; }
    }
    if (inside && shown.has('Triggers')) for (const t of inside.triggers) { g.globalAlpha = t.done ? 0.45 : 1; say(`${t.done ? 'done' : 'open'}  ${t.name}`); g.globalAlpha = 1; }
    if (shown.has('Frames')) this.graph(g, high);
  }
  private graph(g: CanvasRenderingContext2D, high: number) {
    const { frames } = this.lab, recent = frames.slice(-240), base = high - 70, scale = 2;
    recent.forEach((f, i) => {
      g.fillStyle = f.every > 50 ? '#c4452d' : 'rgb(238 233 221 / .3)'; g.fillRect(28 + i * 2, base - Math.min(120, f.every * scale), 2, Math.min(120, f.every * scale));
      g.fillStyle = '#8cd7ff'; g.fillRect(28 + i * 2, base - Math.min(120, f.cpu * scale), 2, Math.min(120, f.cpu * scale));
    });
    g.fillStyle = 'rgb(238 233 221 / .7)'; g.fillRect(28, base - 16.7 * scale, 480, 1);
    const middle = (key: 'every' | 'cpu') => { const s = recent.map((f) => f[key]).sort((a, b) => a - b); return (s[s.length >> 1] ?? 0).toFixed(1); };
    const gpu = this.gpu(), heap = (performance as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize;
    g.fillText(`frame ${middle('every')} ms   main thread ${middle('cpu')} ms   GPU ${gpu === null ? 'not measured' : `${gpu.toFixed(1)} ms`}${heap ? `   memory ${Math.round(heap / 1048576)} MB` : ''}`, 28, base + 20);
  }
  /** The render module measures its own passes when asked. */
  private gpu(): number | null {
    const r = (window as { __render?: { gpu?: { profiling: boolean; timings: Map<string, number[]> } } }).__render?.gpu;
    if (!r) return null;
    r.profiling = true;
    const list = r.timings.get('frame');
    if (!list?.length) return null;
    // Nobody else empties these lists.
    for (const times of r.timings.values()) if (times.length > 600) times.splice(0, 300);
    const last = list.slice(-60).sort((a, b) => a - b);
    return last[last.length >> 1];
  }
}
