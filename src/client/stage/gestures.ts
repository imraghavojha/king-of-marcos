import type * as T from 'three/webgpu';
import type { ClientContext } from '../core/context.ts';
import type { SoldierView } from '../../shared/types.ts';
import type { Clip } from '../characters/army/data.ts';
import type { Rig } from '../characters/army/rig.ts';
import type { Man } from '../characters/army/march.ts';

// What soldiers do because the simulation says so (src/sim/gesture.ts): the numbers it sends, the arms that carry while the
// legs walk, and the things in their hands. The movements are tools/characters/army/gestures.py. Without `gesture` in the
// snapshot nothing here runs. See tools/characters/army/GESTURES.md.

/** Goes on after `cling` in CrowdPose. The simulation sends these numbers, and the clips are found by these names. */
export const MORE = {
  putDown: 26,
  upKnees: 27,
  upKneesFull: 28,
  upGround: 29,
  upGroundFull: 30,
  upLying: 31,
  upLedge: 32,
  swim: 33,
  float: 34,
  hurt: 35,
  tray: 36,
  shield: 37,
  parcel: 38,
  shoulder: 39,
  slung: 40,
  sweep: 41,
  saw: 42,
  sawn: 43,
  hammer: 44,
  ledge: 45,
  drink: 46,
  laces: 47,
  back: 48,
  tend: 49,
  chalk: 50,
  /** Giving up, src/sim/mercy.ts: he throws it down, he is on his knees with both arms up, he backs off with his hands up. */
  letGo: 51,
  beg: 52,
  handsUp: 53,
  /** Before they notice anybody, src/sim/pastime.ts. */
  warm: 54,
  stoke: 55,
  argue: 56,
  answer: 57,
  peek: 58,
  drag: 59,
  push: 60,
  /** src/sim/duo.ts. */
  doze: 61,
  kick: 62,
  bet: 63,
} as const;
export const names = Object.keys(MORE) as (keyof typeof MORE)[];
export const FIRST_MORE = MORE.putDown;
const RISES = MORE.upLedge;

/** What the simulation says he does with his hands. 0: nothing, his `pose` counts. */
export const gestured = (v: SoldierView, i: number): number => (v as { gesture?: ArrayLike<number> }).gesture?.[i] ?? 0;
/** He takes a step back with whatever he holds, sleeps on it, or has it in his hand while he kicks. Everybody else in a scene has laid his weapon aside. */
export const armed = (seat: number) => seat === MORE.back || seat === MORE.doze || seat === MORE.kick;

/** Arms that hold something while the legs do as they like. They take the place of the arms he has ready, and give it back. */
export function hold(m: Man, load: Clip | undefined) {
  if (load) {
    if (m.ready === load) return;
    m.kept ??= m.ready;
    m.ready = load;
  } else if (m.kept && m.guard < 0.02) {
    m.ready = m.kept;
    m.kept = undefined;
  }
}

// ---------------------------------------------------------------- the things
type Vector = T.Vector3;
/** Where a thing sits. grip: in the right fist, y along it. left: the same in the left. span: level between both hands, x from
 * left to right. pole: y from the right hand to the left. ahead: between the hands, away from him. man: at his feet. */
type Hold = 'grip' | 'left' | 'span' | 'pole' | 'ahead' | 'man';
interface Thing {
  hold: Hold;
  /** Metres from where it is held to its lowest point, when it lies on the ground. */
  low: number;
  /** Lies on its side when he has put it down. */
  flat?: true;
  /** It burns, so many metres before him. */
  burns?: number;
  draw(p: import('./kit.ts').Part, kit: typeof import('./kit.ts')): void;
}
/** Metres from the bristles to the right hand, from the handle of the saw to the other one: as in gestures.py. */
const BROOM = 0.98,
  BLADE = 1.26;
const board: Thing = {
  hold: 'left',
  low: 0.012,
  draw: (p, k) => {
    p.box(k.wood, [0.1, 0, -0.02], [0.3, 0.014, 0.22]);
    p.box(k.paper, [0.1, 0.009, -0.02], [0.2, 0.003, 0.16]);
  },
};
const things: Partial<Record<number, Thing[]>> = {
  18: [board],
  [MORE.tray]: [
    {
      hold: 'span',
      low: 0.012,
      draw: (p, k) => {
        p.box(k.oak, [0, 0, 0], [0.4, 0.014, 0.3]);
        for (const s of [-1, 1]) p.box(k.wood, [s * 0.2, 0.014, 0], [0.014, 0.032, 0.3]);
        for (const s of [-1, 1]) p.box(k.wood, [0, 0.012, s * 0.15], [0.4, 0.028, 0.012]);
        for (const [x, z] of [[-0.1, -0.06], [0.09, -0.05], [0, 0.07]] as const) p.turn(k.paper, [x, 0.007, z], [[0.001, 0.004], [0.035, 0.004], [0.062, 0.05], [0.056, 0.05], [0.03, 0.012], [0.001, 0.012]]);
      },
    },
  ],
  [MORE.shield]: [
    {
      hold: 'span',
      low: 0.36,
      flat: true,
      draw: (p, k) => {
        p.box(k.wood, [0, 0.08, 0], [0.46, 0.4, 0.022]);
        p.box(k.wood, [0, -0.17, 0], [0.36, 0.14, 0.022]);
        p.box(k.wood, [0, -0.28, 0], [0.2, 0.1, 0.022]);
        p.box(k.red, [0, 0.0, -0.013], [0.07, 0.52, 0.006]);
        p.egg(k.steel, [0, 0.04, -0.014], [0.13, 0.13, 0.06]);
      },
    },
  ],
  [MORE.parcel]: [
    {
      hold: 'span',
      low: 0.03,
      draw: (p, k) => {
        p.box(k.oak, [0, 0.12, 0], [0.34, 0.24, 0.26], undefined, 0.012);
        p.box(k.paper, [0, 0.12, 0], [0.03, 0.246, 0.266]);
        p.box(k.paper, [0, 0.12, 0], [0.346, 0.246, 0.024]);
      },
    },
  ],
  [MORE.sweep]: [
    {
      hold: 'pole',
      low: 0.02,
      flat: true,
      draw: (p, k) => {
        p.rod(k.oak, [0, 0.12 - BROOM, 0], [0, 1.5 - BROOM, 0], 0.028);
        p.box(k.wood, [0, 0.13 - BROOM, 0], [0.3, 0.04, 0.05]);
        for (let i = 0; i < 7; i++) p.box(k.tar, [(i - 3) * 0.042, 0.055 - BROOM, 0], [0.036, 0.11, 0.045], [0, 0, (i - 3) * 0.05]);
      },
    },
  ],
  // One of the two brings it.
  [MORE.saw]: [
    {
      hold: 'ahead',
      low: 0.1,
      flat: true,
      draw: (p, k) => {
        for (const z of [0, -BLADE]) p.rod(k.oak, [0, -0.09, z], [0, 0.1, z], 0.032);
        p.box(k.steel, [0, -0.02, -BLADE / 2], [0.003, 0.12, BLADE - 0.03]);
        for (let i = 0; i < 24; i++) p.box(k.steel, [0, -0.083, -0.06 - (i * (BLADE - 0.12)) / 23], [0.003, 0.026, 0.026], [Math.PI / 4, 0, 0]);
      },
    },
  ],
  [MORE.hammer]: [
    {
      hold: 'grip',
      low: 0.03,
      flat: true,
      draw: (p, k) => {
        p.rod(k.oak, [0, -0.07, 0], [0, 0.29, 0], 0.028);
        p.box(k.steel, [0, 0.27, -0.005], [0.028, 0.03, 0.11], undefined, 0.004);
      },
    },
    {
      hold: 'man',
      low: 0,
      draw: (p, k) => {
        p.box(k.wood, [0.17, 0.2, -0.6], [0.44, 0.4, 0.34]);
        for (const x of [0, 0.34]) p.box(k.oak, [x, 0.2, -0.425], [0.05, 0.4, 0.014]);
        p.box(k.oak, [0.17, 0.42, -0.58], [0.62, 0.035, 0.2]);
        for (const x of [0.1, 0.2, 0.31]) p.rod(k.steel, [x, 0.43, -0.53], [x, x === 0.1 ? 0.475 : 0.44, -0.53], 0.007);
      },
    },
  ],
  // Embers between four stones, and the stick he turns them with. The flames are in update().
  [MORE.stoke]: [
    { hold: 'grip', low: 0.014, flat: true, draw: (p, k) => p.rod(k.wood, [0, 0.52, 0], [0.01, -0.08, 0], 0.026) },
    {
      hold: 'man',
      low: 0,
      burns: 0.95,
      draw: (p, k) => {
        const at = (r: number, a: number, y: number): [number, number, number] => [r * Math.cos(a), y, -0.95 + r * Math.sin(a)];
        for (let i = 0; i < 9; i++) p.fragment(0x6f6a62, at(0.38, i * 0.7, 0.04), [0.17, 0.13, 0.16], [i, i, i]);
        p.egg(0x15110f, [0, 0.01, -0.95], [0.7, 0.05, 0.7]);
        for (let i = 0; i < 5; i++) p.rod(0x2b1c13, at(0.36, i * 1.26, 0.04), at(-0.05, i, 0.24), 0.07);
        for (let i = 0; i < 5; i++) p.egg(0xff5a14, at(0.08 + 0.03 * i, i * 2.1, 0.06), [0.12, 0.05, 0.1], undefined, 60);
      },
    },
  ],
  [MORE.drag]: [
    {
      hold: 'man',
      low: 0,
      draw: (p, k) => {
        const z = -0.93;
        p.box(k.oak, [0, 0.27, z], [0.52, 0.42, 0.78], undefined, 0.012);
        p.box(k.wood, [0, 0.51, z], [0.56, 0.08, 0.82], undefined, 0.02);
        for (const d of [-0.26, 0.26]) p.box(k.steel, [0, 0.29, z + d], [0.535, 0.47, 0.045]);
        for (const s of [-1, 1]) p.box(k.wood, [s * 0.22, 0.03, z], [0.06, 0.06, 0.84]);
        p.box(k.brass, [0.274, 0.45, z], [0.016, 0.11, 0.09]);
        for (const s of [-1, 1]) p.line(k.steel, [[-0.12, 0.44, z + s * 0.4], [-0.12, 0.52, z + s * 0.46], [0.12, 0.52, z + s * 0.46], [0.12, 0.44, z + s * 0.4]], 0.02);
      },
    },
  ],
  // White, because nothing else on a man is. At 15 m this is what one sees first, and it means the same everywhere.
  [MORE.handsUp]: [
    {
      hold: 'grip',
      low: 0.01,
      flat: true,
      draw: (p, k) => {
        p.box(k.paper, [0.13, 0.13, 0], [0.27, 0.34, 0.006], [0.1, 0, 0.12]);
        p.box(k.paper, [0.36, 0.1, 0.02], [0.22, 0.32, 0.006], [-0.15, 0.25, -0.1]);
        p.box(k.paper, [0.0, -0.08, 0], [0.05, 0.14, 0.03]);
      },
    },
  ],
  [MORE.chalk]: [{ hold: 'grip', low: 0.006, flat: true, draw: (p, k) => p.rod(k.paper, [0, 0, -0.01], [0, 0.075, -0.01], 0.013) }],
  [MORE.drink]: [
    {
      hold: 'grip',
      low: 0.06,
      draw: (p, k) => {
        p.turn(k.wood, [-0.055, 0, 0], [[0.001, -0.06], [0.04, -0.06], [0.044, 0.05], [0.036, 0.05], [0.034, -0.04], [0.001, -0.04]]);
        p.ring(k.steel, [-0.055, 0.03, 0], 0.086, 0.086, [Math.PI / 2, 0, 0]);
        p.line(k.wood, [[-0.015, 0.035, 0], [0.012, 0.025, 0], [0.012, -0.03, 0], [-0.015, -0.04, 0]], 0.014);
      },
    },
  ],
};
/** What he throws down when he gives up lies in front of his feet, clear of his knees, and says what he was. */
const thrown = (held: string, shield: boolean): Thing[] => [
  {
    hold: 'man',
    low: 0,
    draw: (p, k) => {
      const y = 0.03,
        z = -0.72;
      if (shield) {
        p.box(k.wood, [-0.42, 0.05, -0.5], [0.46, 0.022, 0.4], [0.06, 0.5, 0.02]);
        p.box(k.wood, [-0.36, 0.045, -0.24], [0.34, 0.022, 0.2], [0.06, 0.5, 0.02]);
        p.egg(k.steel, [-0.43, 0.075, -0.52], [0.13, 0.06, 0.13]);
      }
      if (held === 'crossbow') {
        p.box(k.oak, [0.1, y + 0.02, z], [0.68, 0.05, 0.045]);
        p.line(k.steel, [[-0.1, y + 0.02, z - 0.34], [-0.19, y + 0.02, z - 0.17], [-0.21, y + 0.02, z], [-0.19, y + 0.02, z + 0.17], [-0.1, y + 0.02, z + 0.34]], 0.022);
        p.line(k.paper, [[-0.1, y + 0.03, z - 0.34], [0.02, y + 0.045, z], [-0.1, y + 0.03, z + 0.34]], 0.006);
      } else if (held === 'longbow') p.line(k.oak, [[-0.86, y, z + 0.16], [-0.45, y, z - 0.02], [0, y, z - 0.08], [0.45, y, z - 0.02], [0.86, y, z + 0.16]], 0.026);
      else if (SHAFTS.has(held)) {
        p.rod(k.oak, [-0.95, y, z + 0.14], [0.98, y, z - 0.16], 0.03);
        p.box(k.steel, [1.1, y, z - 0.18], [0.27, 0.012, 0.055], [0, 0.15, 0]);
        if (held !== 'spear' && held !== 'lance') p.box(k.steel, [0.92, y, z - 0.24], [0.17, 0.016, 0.2], [0, 0.15, 0]);
      } else if (held === 'sword' || held === 'greatsword') {
        const long = held === 'sword' ? 0.78 : 1.12;
        p.box(k.steel, [long / 2 + 0.06, y, z], [long, 0.008, 0.05]);
        p.box(k.brass, [0.04, y, z], [0.032, 0.03, 0.23]);
        p.rod(k.wood, [-0.16, y, z], [0.03, y, z], 0.03);
        p.egg(k.brass, [-0.18, y, z], [0.055, 0.04, 0.055]);
      } else {
        p.rod(k.oak, [-0.4, y, z + 0.06], [0.42, y, z - 0.06], 0.034);
        p.box(k.steel, [0.36, y + 0.01, z - 0.11], [0.1, 0.04, 0.24], [0, 0.14, 0]);
      }
    },
  },
];
const SHAFTS = new Set(['spear', 'halberd', 'pitchfork', 'scythe', 'poleaxe', 'lance', 'staff', 'banner', 'bill', 'pike']);
/** Seconds from the start of getting up until his hands are empty, and seconds a thing lies there. After that it goes as soon as nobody is within 20 m. */
const PUTS = 14 / 30,
  LIES = 120,
  FAR = 45;
// Rest directions of the two hands, from joints.json as in rig.py: along the fist, thumb first, and from the wrist to the grip.
const FIST = [-0.3801, 0.4492, -0.8086] as const,
  GRIP = [0.0317, -0.0368, -0.0498] as const;

/** Between the hands of people of the town. The clip `bowl` of tools/characters/people/clips.py holds it alone. Before that is
 * in their pack they carry it on a board, with the arms of `haul`, whose hands are twice as far apart. */
const bowl = (p: import('./kit.ts').Part, k: typeof import('./kit.ts'), on: number) => {
  p.turn(k.paper, [0, on, 0], [[0.001, 0], [0.04, 0], [0.078, 0.035], [0.088, 0.07], [0.081, 0.07], [0.07, 0.038], [0.036, 0.012], [0.001, 0.012]]);
  p.rod(k.brass, [0, on + 0.05, 0], [0, on + 0.053, 0], 0.15);
};

/** A parcel of a coat, 34 by 26 by 10 cm. The clip `parcel` of the same file has it upright under the arm, the origin at its lower edge. Before that
 * is in their pack it lies flat on the arms of `haul`. */
const parcel = (p: import('./kit.ts').Part, k: typeof import('./kit.ts'), upright: boolean) => {
  const [w, h, d] = upright ? [0.1, 0.26, 0.34] : [0.34, 0.1, 0.26],
    y = h / 2;
  p.box(k.paper, [0, y, 0], [w, h, d], undefined, 0.02);
  p.box(k.oak, [0, y, 0], [w + 0.006, h + 0.006, 0.012]);
  p.box(k.oak, [0, y, 0], upright ? [w + 0.006, 0.012, d + 0.006] : [0.012, h + 0.006, d + 0.006]);
};
/** From the fingers under it to the middle of its lower edge: towards the ribs, and back. */
const UNDER = [0.04, 0.005, 0.07] as const;

/** What army/index.ts tells about one man: how his bones stand in this frame. */
export interface Hands {
  man: Man;
  rig: Rig;
}
interface Item {
  mesh: T.Mesh;
  thing: Thing;
  /** The gesture it belongs to. */
  seat: number;
  /** Seconds since he began to get up, or since it lies there. */
  since: number;
  lies: boolean;
  seen: number;
}
/** Draws what the men of a mission hold. One mesh for each thing within 45 m, all with the material of the stage. */
export class Things {
  private items = new Map<number, Item[]>();
  private frame = 0;
  private three?: typeof T;
  private kit?: typeof import('./kit.ts');
  private asked?: (ctx: ClientContext, id: number) => Hands | undefined;
  private loading = false;
  private tools?: Record<'r' | 'l' | 'a' | 'b' | 'c', Vector> & { q: T.Quaternion; m: T.Matrix4 };
  get count() {
    let n = 0;
    for (const list of this.items.values()) n += list.length;
    return n;
  }
  private async load() {
    this.loading = true;
    const [three, kit, army] = await Promise.all([import('three/webgpu'), import('./kit.ts'), import('../characters/army/index.ts')]);
    this.ready(three, kit, army.soldierHands);
  }
  /** For tests without an army. */
  ready(three: typeof T, kit: typeof import('./kit.ts'), hands: (ctx: ClientContext, id: number) => Hands | undefined) {
    const v = () => new three.Vector3();
    this.tools = { r: v(), l: v(), a: v(), b: v(), c: v(), q: new three.Quaternion(), m: new three.Matrix4() };
    [this.three, this.kit, this.asked] = [three, kit, hands];
  }
  /** Keys on the stage of the people who carry something. people.ts asks for each of its people whether this has them. */
  readonly bearers = new Map<string, string>();
  /** Ids of soldiers who have something of the stage in their hands in this frame: then the thing that belongs to their gesture is not there. Said anew in every frame. */
  readonly bare = new Set<number>();
  private bowls = new Map<string, T.Mesh>();
  private scene?: T.Object3D;
  private people(ctx: ClientContext, people: ReadonlyArray<{ id: string; holds?: string }> | undefined) {
    if (this.bearers.size) this.bearers.clear();
    for (const p of people ?? []) if (p.holds) this.bearers.set('person:' + p.id, p.holds);
    if (this.bearers.size && !this.kit && !this.loading) void this.load();
    this.scene = ctx.scene;
    for (const [key, mesh] of this.bowls)
      if (this.bearers.get(key) !== mesh.userData.what) {
        mesh.removeFromParent();
        this.bowls.delete(key);
      } else mesh.visible = (mesh.userData.waits = (mesh.userData.waits ?? 0) + 1) < 3; // Whoever is not on stage shows nothing either.
  }
  /** The arms for it: which clip there is. */
  arms(clips: Record<string, unknown>, key = '') {
    const what = this.bearers.get(key) ?? 'bowl';
    return clips[what] ? what : 'haul';
  }
  /** His hands in this frame, in the world. Called when his body has been worked out. */
  serve(key: string, body: { p: ArrayLike<number>; tall: number }, world: T.Matrix4, clips: Record<string, unknown>) {
    if (!this.kit || !this.scene) return;
    const { r, l, a, b } = this.tools!;
    let mesh = this.bowls.get(key);
    if (!mesh) {
      const what = this.bearers.get(key)!,
        alone = !!clips[what],
        k = this.kit;
      mesh = k.piece(`gesture/${what}/${alone}`, (p) => {
        if (what === 'parcel') return parcel(p, k, alone);
        if (!alone) p.box(k.oak, [0, 0, 0], [0.36, 0.018, 0.2]);
        // Fingers under it, thumbs along the rim: measured on the clip.
        bowl(p, k, alone ? 0.012 : 0.009);
      });
      mesh.userData.what = what;
      mesh.userData.under = alone && what === 'parcel';
      this.bowls.set(key, mesh);
      this.scene.add(mesh);
    }
    const at = (out: Vector, i: number) => out.set(body.p[i * 3], body.p[i * 3 + 1], body.p[i * 3 + 2]).add(b.set(body.p[i * 3 + 3], body.p[i * 3 + 4], body.p[i * 3 + 5])).multiplyScalar(body.tall / 2);
    // Between the roots and the middle joints of the fingers of both hands. It stays level, whatever the arms do.
    at(r, 17);
    at(l, 10);
    if (mesh.userData.under) {
      // Under the arm whose hand is lower, which is the left one unless the clip is seen in a mirror.
      a.copy(l.y < r.y ? l : r);
      a.x -= Math.sign(a.x) * UNDER[0];
      a.y += UNDER[1];
      a.z += UNDER[2];
    } else a.copy(r).add(l).multiplyScalar(0.5);
    a.applyMatrix4(world);
    mesh.position.copy(a);
    mesh.userData.waits = 0;
    mesh.visible = true;
    const e = world.elements;
    mesh.rotation.set(0, Math.atan2(e[8], e[10]), 0);
  }
  update(ctx: ClientContext, view: SoldierView, dt: number, people?: ReadonlyArray<{ id: string; holds?: string }>) {
    this.people(ctx, people);
    const g = (view as { gesture?: ArrayLike<number> }).gesture;
    if (!g) {
      if (this.items.size) this.reset();
      return;
    }
    this.frame++;
    const eye = ctx.camera.position;
    for (let i = 0; i < view.count; i++) {
      const seat = g[i];
      if (!seat) continue;
      const id = view.id[i];
      let list = this.items.get(id);
      if (this.bare.has(id)) {
        if (list) this.drop(id);
        continue;
      }
      const own = things[seat] ?? (seat === MORE.letGo && !list ? this.weapon(ctx, id) : undefined);
      if (!own && !list) continue;
      if (!this.kit) {
        if (!this.loading) void this.load();
        return;
      }
      if ((view.x[i] - eye.x) ** 2 + (view.z[i] - eye.z) ** 2 > FAR * FAR) continue;
      // He has taken it up again, or something else.
      if (own && list && (list[0].seat !== seat || list[0].lies)) {
        this.drop(id);
        list = undefined;
      }
      if (own && !list) {
        list = own.map((thing, n) => {
          const mesh = this.kit!.piece(`gesture/${seat}/${n}${seat === MORE.letGo ? '/' + this.what : ''}`, (p) => thing.draw(p, this.kit!));
          ctx.scene.add(mesh);
          return { mesh, thing, seat, since: 0, lies: false, seen: 0 };
        });
        this.items.set(id, list);
      }
      for (const item of list!) {
        if (item.lies) continue;
        const rising = seat >= FIRST_MORE && seat <= RISES;
        // Already at something else, with empty hands: it lies where he was.
        if (!rising && item.seat !== seat) {
          this.lay(item, { position: [view.x[i], view.y[i], view.z[i]], yaw: view.yaw[i] });
          continue;
        }
        item.since = rising ? item.since + dt : 0;
        const hands = this.asked!(ctx, id);
        // Not drawn: then neither is what he holds.
        item.mesh.visible = !!hands;
        if (!hands) continue;
        item.seen = this.frame;
        this.place(item, hands);
        if (item.since >= PUTS) this.lay(item, hands.man);
      }
    }
    for (const [id, list] of this.items)
      for (const item of list) {
        if (item.lies) {
          item.since += dt;
          if (item.since > LIES && item.mesh.position.distanceToSquared(eye) > 20 * 20) {
            this.drop(id);
            break;
          }
        } else if (item.seen !== this.frame) {
          const i = view.id.indexOf(id),
            gone = i < 0 || i >= view.count;
          if (gone || (view.x[i] - eye.x) ** 2 + (view.z[i] - eye.z) ** 2 > FAR * FAR) {
            this.drop(id);
            break;
          }
          // Out of his hands from one moment to the next.
          if (!g[i]) this.lay(item, { position: [view.x[i], view.y[i], view.z[i]], yaw: view.yaw[i] });
        }
      }
    this.bare.clear();
    if (this.items.size || this.lit) this.burn(ctx);
  }
  private fires?: import('./bowl/fires.ts').Fires;
  private lit = '';
  /** The flames. Fetched when the first fire comes into sight. */
  private burn(ctx: ClientContext) {
    const list: { at: [number, number, number]; size: number; seed: number }[] = [];
    for (const [id, items] of this.items)
      for (const { mesh, thing } of items) {
        if (!thing.burns || !mesh.visible) continue;
        const q = this.tools!.a.set(0, 0.05, -thing.burns).applyQuaternion(mesh.quaternion).add(mesh.position);
        list.push({ at: [q.x, q.y, q.z], size: 0.5, seed: id });
      }
    if (!list.length && !this.lit) return;
    if (!this.fires) {
      if (this.lit !== 'comes') {
        this.lit = 'comes';
        void import('./bowl/fires.ts').then(({ Fires }) => (this.fires = new Fires(ctx, 12, 4)));
      }
      return;
    }
    const now = list.map((f) => f.at.map((c) => c.toFixed(1)).join()).join(';');
    if (now !== this.lit) {
      this.lit = now;
      this.fires.set(list);
    }
    this.fires.update(ctx.camera.position);
  }
  private what = '';
  /** What he had in his hands until just now. Undefined until he is drawn. */
  private weapon(ctx: ClientContext, id: number): Thing[] | undefined {
    if (!this.kit) {
      if (!this.loading) void this.load();
      return;
    }
    const look = this.asked!(ctx, id)?.man.outfit.look;
    if (!look) return;
    const shield = look.shield !== 'none';
    this.what = `${look.held}/${shield}`;
    return thrown(look.held, shield);
  }
  private place(item: Item, { man, rig }: Hands) {
    const { r, l, a, b, c, q, m } = this.tools!,
      o = item.mesh,
      h = man.outfit.look.height,
      { thing } = item;
    const grip = (out: Vector, s: 1 | -1) => out.set(s * GRIP[0], GRIP[1], GRIP[2]).multiplyScalar(h).applyQuaternion(rig.q[s > 0 ? 16 : 9]).add(rig.p[s > 0 ? 16 : 9]),
      ahead = (out: Vector) => out.set(-Math.sin(man.yaw), 0, -Math.cos(man.yaw));
    if (thing.hold === 'man') {
      o.position.set(man.position[0], man.position[1], man.position[2]);
      o.quaternion.copy(q.setFromAxisAngle(a.set(0, 1, 0), man.yaw));
      return;
    }
    grip(r, 1);
    grip(l, -1);
    // b is up, c points away from what he sees of it, a to the right.
    if (thing.hold === 'grip' || thing.hold === 'left') {
      const s = thing.hold === 'grip' ? 1 : -1;
      o.position.copy(s > 0 ? r : l);
      if (s > 0) b.set(FIST[0], FIST[1], FIST[2]).applyQuaternion(rig.q[16]);
      else b.set(0, 1, 0);
      ahead(c).negate();
    } else if (thing.hold === 'pole') {
      o.position.copy(r);
      b.copy(l).sub(r);
      ahead(c).negate();
    } else {
      o.position.copy(r).add(l).multiplyScalar(0.5);
      b.set(0, 1, 0);
      if (thing.hold === 'span') c.copy(r).sub(l).cross(b);
      else ahead(c).negate();
    }
    b.normalize();
    a.crossVectors(b, c);
    // Held exactly along his line of sight: any side will do.
    if (a.lengthSq() < 1e-4) a.set(Math.cos(man.yaw), 0, -Math.sin(man.yaw));
    a.normalize();
    c.crossVectors(a, b);
    o.quaternion.setFromRotationMatrix(m.makeBasis(a, b, c));
  }
  /** On the ground under his hands, at rest. */
  private lay(item: Item, man: { position: ArrayLike<number>; yaw: number }) {
    const { a, b, q } = this.tools!,
      o = item.mesh;
    item.lies = true;
    item.since = 0;
    if (item.thing.hold === 'man') return;
    o.position.y = man.position[1] + (item.thing.flat ? 0.02 : item.thing.low);
    o.quaternion.setFromAxisAngle(b.set(0, 1, 0), man.yaw + 0.3);
    if (item.thing.flat) o.quaternion.multiply(q.setFromAxisAngle(item.thing.hold === 'ahead' ? a.set(0, 0, 1) : a.set(1, 0, 0), Math.PI / 2));
  }
  private drop(id: number) {
    for (const { mesh } of this.items.get(id) ?? []) mesh.removeFromParent();
    this.items.delete(id);
  }
  /** For a new run, or back at the last save. */
  reset() {
    for (const id of [...this.items.keys()]) this.drop(id);
    this.fires?.dispose();
    this.fires = undefined;
    this.lit = '';
    for (const mesh of this.bowls.values()) mesh.removeFromParent();
    this.bowls.clear();
    this.bearers.clear();
  }
}
export const inHand = new Things();
