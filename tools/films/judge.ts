// What is wrong in this picture: seats and soles, things without a hand, hands that do not close, the lens in something, black in the middle.
import * as T from 'three';
import type { Vec3 } from '../../src/shared/types.ts';
import { bodies, onStage, type Stage } from './stage.ts';
import { first, floors, gap, ground, things, within, type Thing } from './solids.ts';
import { Cars } from './cars.ts';
import { folk, player, type Part, type Posed } from './skin.ts';

export type Kind = 'seat' | 'sole' | 'air' | 'sunk' | 'alone' | 'hangs' | 'grip' | 'pierced' | 'lens' | 'flight' | 'black' | 'twice' | 'way';
export interface Fault { kind: Kind; who: string; cm: number; note: string }
/** Centimetres from which on it is told. Cloth gives, boxes of the houses are not exactly what is drawn. */
export const LIMIT = { seatOver: 6, seatIn: 14, soleOver: 6, soleIn: 5, air: 8, grip: 6, moves: 0.5, lens: 12 } as const;
/** So many of 720 lines it must be large in the picture. */
const LINES = 4;
const WATER = new Set(['swim', 'afloat', 'vest']);
/** Goes by itself, and is meant to. */
const ALIVE = /^hang\d|^brush\d|^shirt\d|gull|bird|pigeon|grackle|horse|dog|fish|turtle|leaf|leaves|flag|banner|boat|kayak|canoe|barge|float|drift|balloon|clock|hand of|fan|wheel|door|gate|curtain|cloth|water|wave|foam|rain|ripple|rope|string|cable|wire|net|sway|lamp|lantern|bell|pendulum|lift|cage|hook|crane|load|veil|shield|paper|litter|ash|ember/i;

interface Track { at: T.Vector3[]; speed: number; down: number; seen: number; /** What lay still and touched something a moment ago still does. */ rests: number }
const p0 = new T.Vector3(), p1 = new T.Vector3(), d0 = new T.Vector3(), hits: { y: number; what: string }[] = [];

export class Judge {
  private tracks = new Map<T.Object3D, Track>();
  private was: T.Vector3 | null = null; private look = new T.Vector3(); private darkFor = 0;
  private readonly s: Stage;
  constructor(s: Stage) { this.s = s; }
  people = 0; moving = 0;
  /** Since when somebody has been sitting on nothing. */
  private sitting = new Map<string, number>();
  private flying = new Map<string, number>();
  private hips = new Map<string, number>();
  private cars = new Cars();
  private frustum = new T.Frustum();

  picture(t: number, cut: boolean): Fault[] {
    const out: Fault[] = [], { ctx, game } = this.s, w = game.world, cam = ctx.camera as unknown as T.PerspectiveCamera, eye = cam.position.clone();
    this.frustum.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const stageRoot = ctx.scene.getObjectByName('Stage') as unknown as T.Object3D, filmRoot = ctx.scene.getObjectByName('Film') as unknown as T.Object3D;
    const set = things(stageRoot), own = filmRoot ? filmRoot.children.filter((c) => c.visible).flatMap((c) => things(c, true)) : [], rest = ctx.scene.children.filter((c) => c !== (stageRoot as never) && c !== (filmRoot as never) && !/^(player|weaponMount|People)/.test(c.name)).flatMap((c) => things(c as unknown as T.Object3D));
    const all = [...set, ...own, ...rest, ...things(this.cars.update(this.s.snapshot, eye) as unknown as T.Object3D)];
    /** Lines of the picture that `cm` take there, nothing if it is not in the picture or something stands before it. */
    const lines = (x: number, y: number, z: number, cm: number) => {
      p0.set(x, y, z); if (!this.frustum.containsPoint(p0)) return 0; const far = p0.distanceTo(eye); if (far < 0.05 || far > 40) return 0;
      d0.copy(p0).sub(eye).divideScalar(far); const hit = ctx.world.raycast(eye.toArray() as Vec3, d0.toArray() as Vec3, far - 0.25); if (hit && hit.distance < far - 0.3) return 0;
      if (far > 0.5 && first(all, eye, d0, far - 0.2)) return 0;
      return (cm / 100 / (2 * far * Math.tan((cam.fov * Math.PI) / 360))) * 720;
    };

    // ---- everybody
    const crowd: Posed[] = [];
    for (const f of onStage()) { if (!f.folk || !Number.isFinite(f.world.elements[12])) continue; const e = f.world.elements; if (p0.set(e[12], e[13], e[14]).distanceTo(eye) > 30) continue; const one = folk(f), o = ctx.scene.getObjectByName('stage/' + one.who) as unknown as { pose?: string; carried?: boolean; fall?: number; visible: boolean } | undefined; if (o && !o.visible) continue; one.pose = o?.carried ? 'carried' : (o?.fall ?? 0) > 0 ? 'falls' : o?.pose; crowd.push(one); }
    for (const [id, b] of bodies) { const one = player(id, b); if (one) { const st = this.s.snapshot.players.find((p) => p.id === id); one.pose = st?.vehicle != null ? 'rides' : st?.swimming ? 'swim' : st?.stunt ? 'stunt' : st?.stance; crowd.push(one); } }
    this.people = Math.max(this.people, crowd.length);
    for (const c of crowd) {
      if (WATER.has(c.pose ?? '') || ['carried', 'falls', 'rides', 'stunt', 'hauled', 'led', 'start', 'lie'].includes(c.pose ?? '')) continue;
      const hip = c.joint(0), fl = c.joint(22), fr = c.joint(26);
      const near = all.filter((t) => t.box.distanceToPoint(hip) < 1.3);
      const low = (parts: Part[], n: number, up: number, down: number) => {
        const list: number[] = []; for (let i = 0; i < c.part.length; i++) if (parts.includes(c.part[i])) list.push(i);
        list.sort((a, b) => c.at[a * 3 + 1] - c.at[b * 3 + 1]); let best = Infinity, deep = 0, sunk = 0, spot = 0, what = '', over = '';
        for (const i of list.slice(0, n)) {
          const x = c.at[i * 3], y = c.at[i * 3 + 1], z = c.at[i * 3 + 2]; hits.length = 0; floors(near, x, y, z, up, down, hits); ground(w, x, y, z, up, down, hits);
          // Straw, blankets and the edge of a seat have holes and slopes: a seat rests on what is a hand's breadth beside that point.
          if (parts[0] === 'seat') for (const [dx, dz] of [[0.06, 0], [-0.06, 0], [0, 0.06], [0, -0.06]]) floors(near, x + dx, y, z + dz, up, down, hits);
          let g = Infinity, name = ''; for (const h of hits) if (Math.abs(y - h.y) < Math.abs(g)) { g = y - h.y; name = h.what; }
          if (g < best) { best = g; spot = i; over = name; } if (g < -0.02) { sunk++; if (-g > deep) { deep = -g; what = name; } }
        }
        return { gap: best, deep, sunk: sunk / Math.max(1, Math.min(n, list.length)), x: c.at[spot * 3], y: c.at[spot * 3 + 1], z: c.at[spot * 3 + 2], what, over };
      };
      const L = low(['soleL'], 10, 0.3, 0.6), R = low(['soleR'], 10, 0.3, 0.6), S = low(['seat'], 14, 0.3, 0.9), cm = (v: number) => (v === Infinity ? 60 : v * 100), tell = (kind: Kind, v: number, x: number, y: number, z: number, note: string) => { if (lines(x, y, z, v) >= LINES) out.push({ kind, who: c.who, cm: v, note: `${note}${c.pose ? `, ${c.pose}` : ''}${c.role ? ` (${c.role})` : ''}` }); };
      const away = Math.hypot(hip.x - (fl.x + fr.x) / 2, hip.z - (fl.z + fr.z) / 2), high = hip.y - Math.min(fl.y, fr.y), trunk = c.joint(5).sub(hip), sits = high < 0.74 * c.tall && away > 0.2 * c.tall && trunk.y > 0.3 * c.tall && Math.abs(L.y - R.y) < 0.35;
      // Standing up takes a second in which nobody sits and nobody stands. Whoever has been like this for longer sits, also while nobody sees it.
      const wrong = sits && (cm(S.gap) > LIMIT.seatOver || (S.deep * 100 > LIMIT.seatIn && S.sunk > 0.4)); const rose = hip.y - (this.hips.get(c.who) ?? hip.y); this.hips.set(c.who, hip.y);
      // On the way up or down he does not sit yet.
      if (!wrong || Math.abs(rose) > 0.006) this.sitting.delete(c.who); else if (!this.sitting.has(c.who)) this.sitting.set(c.who, this.s.now);
      if (wrong && this.s.now - (this.sitting.get(c.who) ?? Infinity) > 0.8) {
        if (cm(S.gap) > LIMIT.seatOver) tell('seat', cm(S.gap), S.x, S.y, S.z, `sits over ${S.gap === Infinity ? 'nothing' : S.over}`);
        else if (S.deep * 100 > LIMIT.seatIn && S.sunk > 0.4) tell('seat', S.deep * 100, S.x, S.y + S.deep, S.z, `sits in ${S.what}`);
      }
      for (const [side, f] of [['left', L], ['right', R]] as const) if (f.deep * 100 > LIMIT.soleIn && f.sunk > 0.3) tell('sole', f.deep * 100, f.x, f.y + f.deep, f.z, `${side} shoe in ${f.what}`);
      const sole = Math.min(cm(L.gap), cm(R.gap));
      // Whoever runs is off the ground for a fifth of a second.
      const flies = !sits && sole > LIMIT.air; if (!flies) this.flying.delete(c.who); else if (!this.flying.has(c.who)) this.flying.set(c.who, this.s.now);
      if (flies && this.s.now - this.flying.get(c.who)! > 0.3) { const others = low(['shin', 'back', 'head', 'handL', 'handR', 'rest', 'seat'], 60, 0.12, 0.6); if (cm(others.gap) > LIMIT.air) tell('air', Math.min(sole, cm(others.gap)), (L.x + R.x) / 2, Math.min(L.y, R.y), (L.z + R.z) / 2, 'nothing of the body on anything'); }
      else if (sits && Math.min(sole, 60) > 12 && cm(S.gap) > LIMIT.seatOver) tell('air', sole, L.x, L.y, L.z, 'soles in the air as well');
    }

    // ---- things
    /** A torch or a shield goes along with the soldier who has it: his hands are of another drawing. */
    const host = this.s.snapshot.soldiers as unknown as { count: number; x: ArrayLike<number>; y: ArrayLike<number>; z: ArrayLike<number> };
    const borne = (m: T.Vector3) => { for (let i = 0; i < host.count; i++) if ((host.x[i] - m.x) ** 2 + (host.z[i] - m.z) ** 2 < 0.8 && m.y > host.y[i] - 0.2 && m.y < host.y[i] + 2.9) return true; return false; };
    const owners = new Map<T.Object3D, Thing[]>(); for (const t of [...set, ...own]) owners.has(t.owner) ? owners.get(t.owner)!.push(t) : owners.set(t.owner, [t]);
    const hands = crowd.flatMap((c) => (['L', 'R'] as const).map((S) => ({ c, S, ...c.palm[S] })));
    /** What moves, and what is wrong with it. A cup on a tray is held if the tray is. */
    const movers: { parts: Thing[]; box: T.Box3; step: T.Vector3; palm: number; faults: Fault[] }[] = [];
    for (const [o, parts] of owners) {
      const box = new T.Box3(); for (const t of parts) box.union(t.box); const size = box.getSize(new T.Vector3()).length(), m = parts[0].matrix, geo = parts[0].mesh.geometry.boundingBox!, corners = [geo.min.clone(), geo.max.clone(), new T.Vector3(geo.min.x, geo.max.y, geo.min.z)].map((v) => v.applyMatrix4(m));
      const track = this.tracks.get(o), name = parts[0].name.replace(/^(Stage > )?stage\//, '') || (parts[0].mesh.geometry.type === 'BufferGeometry' ? o.type : parts[0].mesh.geometry.type) + ` ${(size * 100).toFixed(0)} cm`;
      const way = track && !cut ? Math.max(...corners.map((v, i) => v.distanceTo(track.at[i]))) : 0, fall = track && !cut ? corners[0].y - track.at[0].y : 0;
      const now: Track = { at: corners, speed: way, down: fall, seen: (track?.seen ?? 0) + 1, rests: way > 0 ? 0 : Math.max(0, (track?.rests ?? 0) - 1) }; this.tracks.set(o, now);
      if (size > 3.2 || size < 0.02 || box.distanceToPoint(eye) > 14) continue;
      const mid = box.getCenter(new T.Vector3()); if (borne(mid)) continue;
      const moves = way * 100 > LIMIT.moves && way < 0.9, touch = (at: T.Vector3, limit: number) => Math.min(...parts.map((t) => gap(t, at, limit)));
      // The hand that is nearest to it, by the skin of its fingers.
      let by: (typeof hands)[number] | null = null, skin = 0.16;
      for (const h of hands) { if (box.distanceToPoint(h.at) > 0.3) continue; for (let i = 0; i < h.c.part.length; i++) if (h.c.part[i] === `hand${h.S}`) { p1.set(h.c.at[i * 3], h.c.at[i * 3 + 1], h.c.at[i * 3 + 2]); const g = touch(p1, skin); if (g < skin) { skin = g; by = h; } } }
      const faults: Fault[] = [];
      if (moves) { this.moving++; movers.push({ parts, box: box.clone(), step: corners[0].clone().sub(track!.at[0]), palm: by ? touch(by.at, 0.3) : 9, faults }); }
      if (moves && by && skin < 0.05) {
        // It goes along with this hand: then the hand is round it.
        const g = touch(by.at, 0.3); if (g * 100 > LIMIT.grip && lines(by.at.x, by.at.y, by.at.z, g * 100) >= LINES) faults.push({ kind: 'grip', who: by.c.who, cm: g * 100, note: `${by.S === 'L' ? 'left' : 'right'} palm off ${name}` });
        let inside = 0; for (let i = 0; i < by.c.part.length; i++) if (by.c.part[i] === `hand${by.S}`) { p1.set(by.c.at[i * 3], by.c.at[i * 3 + 1], by.c.at[i * 3 + 2]); if (parts.some((t) => within(t, p1) && gap(t, p1, 0.2) > 0.012)) inside++; }
        if (inside > 5 && lines(by.at.x, by.at.y, by.at.z, 3) >= LINES) faults.push({ kind: 'pierced', who: by.c.who, cm: inside, note: `${inside} places of the ${by.S === 'L' ? 'left' : 'right'} hand inside ${name}` });
        continue;
      }
      if (by && skin < 0.03 || now.rests > 0) continue;
      const big = lines(mid.x, mid.y, mid.z, Math.min(30, size * 100)); if (big < 14) continue;
      // What touches it: the world, another thing, somebody's clothes.
      const spots: T.Vector3[] = []; for (const t of parts) { const pos = t.mesh.geometry.attributes.position, step = Math.max(1, Math.floor(pos.count / 40)); for (let i = 0; i < pos.count; i += step) spots.push(new T.Vector3().fromBufferAttribute(pos as T.BufferAttribute, i).applyMatrix4(t.matrix)); }
      let touched = false; const around = all.filter((t) => t.owner !== o && t.box.intersectsBox(box.clone().expandByScalar(0.06)));
      for (const s of spots) { if (around.some((t) => gap(t, s, 0.05) < 0.05)) { touched = true; break; } hits.length = 0; ground(w, s.x, s.y, s.z, 0.08, 0.06, hits); if (hits.length) { touched = true; break; } for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (w.ray(s.x - x * 0.03, s.y, s.z - z * 0.03, x, 0, z, 0.09) >= 0) { touched = true; break; } if (touched) break; if (w.ray(s.x, s.y - 0.03, s.z, 0, 1, 0, 0.12) >= 0) { touched = true; break; } }
      if (!touched) for (const c of crowd) { if (box.distanceToPoint(c.joint(3)) > 0.9) continue; for (let i = 0; i < c.part.length && !touched; i++) if (touch(p1.set(c.at[i * 3], c.at[i * 3 + 1], c.at[i * 3 + 2]), 0.05) < 0.05) touched = true; if (touched) break; }
      if (touched && !moves) now.rests = 12;
      const falls = fall < -0.02 && track && fall <= track.down + 0.004, cmFree = by ? skin * 100 : 99;
      if (moves && !falls && !ALIVE.test(name)) faults.push({ kind: 'alone', who: name, cm: way * 100, note: touched ? `moves, nearest hand ${by ? `${cmFree.toFixed(0)} cm off` : 'more than 16 cm off'}` : 'moves and touches nothing' });
      else if (!touched && !falls && !moves) out.push({ kind: 'hangs', who: name, cm: Math.min(99, cmFree), note: 'touches nothing' });
    }
    for (const m of movers) {
      if (!m.faults.length) continue;
      const on = movers.some((h) => h !== m && h.palm < m.palm && h.palm < 0.12 && h.step.distanceTo(m.step) < 0.25 * m.step.length() + 0.003 && h.box.clone().expandByScalar(0.04).intersectsBox(m.box));
      if (!on) out.push(...m.faults);
    }

    // ---- the lens
    const fwd = cam.getWorldDirection(new T.Vector3());
    if (this.was && !cut) {
      const far = this.was.distanceTo(eye);
      if (far > 0.004) { d0.copy(eye).sub(this.was).divideScalar(far); const hit = ctx.world.raycast(this.was.toArray() as Vec3, d0.toArray() as Vec3, far), thing = first(all, this.was, d0, far); if (hit && hit.distance < far || thing) out.push({ kind: 'flight', who: 'lens', cm: far * 100, note: `goes through ${thing ? thing.what : 'a wall or the ground'}` }); }
    }
    for (const c of crowd) { if (c.kind === 'player' && !this.s.reel.active) continue; let best = Infinity, part = ''; for (const [a, b, r, n] of [[0, 3, 0.15, 'trunk'], [3, 5, 0.12, 'head'], [7, 8, 0.05, 'arm'], [8, 9, 0.04, 'arm'], [14, 15, 0.05, 'arm'], [15, 16, 0.04, 'arm'], [20, 21, 0.08, 'leg'], [21, 22, 0.06, 'leg'], [24, 25, 0.08, 'leg'], [25, 26, 0.06, 'leg']] as const) { const seg = new T.Line3(c.joint(a), c.joint(b)), d = seg.closestPointToPoint(eye, true, p1).distanceTo(eye) - r; if (d < best) { best = d; part = n; } } if (best * 100 < LIMIT.lens) out.push({ kind: 'lens', who: c.who, cm: best * 100, note: `the lens at the ${part}` }); }
    let blind = 0, near = ''; const dir = new T.Vector3();
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { dir.set(i * 0.4, j * 0.4, 0.5).unproject(cam).sub(eye).normalize(); const hit = ctx.world.raycast(eye.toArray() as Vec3, dir.toArray() as Vec3, 0.2), thing = first(all, eye, dir, 0.2), tree = (w as unknown as { bark?(a: Vec3, b: Vec3, n: number): number }).bark?.(eye.toArray() as Vec3, dir.toArray() as Vec3, 0.6) ?? 9; if (hit || thing || tree < 0.55) { blind++; near = thing?.what ?? (hit ? 'a wall' : 'a tree'); } }
    if (blind >= 8) out.push({ kind: 'lens', who: 'lens', cm: blind * 4, note: `${near} before ${blind * 4} % of the picture` });
    const army = host;
    for (let i = 0; i < army.count; i++) { const dx = army.x[i] - eye.x, dz = army.z[i] - eye.z, dy = eye.y - army.y[i]; if (dx * dx + dz * dz < 0.3 && dy > -0.1 && dy < 1.9) out.push({ kind: 'lens', who: `soldier ${i}`, cm: (Math.hypot(dx, dz) - 0.25) * 100, note: 'the lens in a soldier' }); }
    this.darkFor = this.s.dark > 0.9 ? this.darkFor + 1 : 0;
    if (this.darkFor === 6 && this.s.reel.active) out.push({ kind: 'black', who: 'picture', cm: 0, note: 'black while the film runs' });
    this.was = eye; this.look.copy(fwd);
    return out;
  }
}
