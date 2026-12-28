import * as T from 'three/webgpu';
import { NAMES } from '../../../../content/names.ts';
import { court, HALL } from '../../../../content/missions/06-home-court/places.ts';
import type { SimEvent, Vec3 } from '../../../shared/types.ts';
import type { ClientContext } from '../../core/context.ts';
import { nits, render } from '../../render/api.ts';
import { eachLight } from '../../render/lights.ts';
import { tsl } from '../../render/tsl.ts';
import type { Frame } from '../score.ts';
import { iron, paint, rubber, steel } from '../things/grips.ts';
import { blend, look, Make, mix, sides, w, type Look } from '../things/make.ts';
import { material } from '../things/material.ts';
import { offices } from '../things/offices.ts';
import { rigging } from '../things/rigging.ts';
import { concourse, westTracks } from './06-concourse.ts';
import { fixtures } from '../fixtures.ts';
import { FLOOR, FRONT } from './06-camp.ts';

// The approach to section 100, in hall metres. Only the fixed east stand and
// southeast fan flank this passage. The retractable rows are across the court.
const FAN = 386, LOWER = 335, BACK = 336, UPPER = 337;
const pitch = 0.78, maroon = paint(0x612436), enamel = paint(0x323940, 0.24);
const gold = look('scenic', 0xe4bc78, { wear: 0.53, under: 0x712e42 });
const chalk = look('scenic', 0xf4e7c7, { wear: 0.39, under: 0x762e41 });
const flat: Vec3 = [0, 0, 0];
const lamp = court(19.16, 2.84, 15.15);

// These matte surfaces under a roof have no sky, rain or reflections.
// Interpolate the hall probes and local lights. Keep the same wear and grain
// per pixel as on the wall, where the lettering and hardware need full shading.
function sheltered() {
  const { Fn, normalWorldGeometry, positionWorld, vec3 } = tsl;
  const light = Fn(() => {
    const normal = normalWorldGeometry.toConst();
    const lux = render.probes.light(positionWorld, normal).rgb.add(vec3(0.06, 0.07, 0.09)).toVar();
    eachLight(positionWorld, ({ lux: direct, direction }) => {
      lux.addAssign(direct.mul(normal.dot(direction).max(0)).min(140));
    });
    return lux.div(Math.PI);
  })().toVarying();
  const m = new T.MeshBasicNodeMaterial();
  m.colorNode = nits(material().colorNode!, light);
  return m;
}

function steelBeam(m: Make, length: number) {
  m.box(enamel, [0, 0, 0], [0.046, 0.39, length], flat, 0);
  for (const s of sides) m.box(s < 0 ? enamel : iron, [0, s * 0.195, 0], [0.24, 0.035, length], flat, 0);
}
function girder() {
  const m = new Make();
  steelBeam(m, 1);
  return m.bake();
}

// Formwork joints, dark returns and mineral runs below the concrete treads.
// The original diagonal deck is left intact behind the steps.
function soffit(m: Make, panel: number, beam: (a: Vec3, b: Vec3) => void, high: boolean, west = false) {
  const fan = panel === FAN, upper = panel === UPPER, n = fan ? 20 : 10;
  const rise = fan ? 0.4075 : upper ? 0.42 : 0.395, length = n * pitch;
  const edge = (z: number) => fan ? 1.125 + 10.2 * z / length : 3.1;
  const rake = (z: number) => z * rise / pitch - 0.27;
  // Leave the lip of the fan clear where the path skirts its lowest rows.
  // At the other side players step directly onto the first two east treads.
  const setback = fan ? 1.02 : 0;
  // On the west the passage is open across the full width of the fan.
  // The lowest flange must clear a standing player, even at the inside edge.
  const start = upper ? 0 : west ? 8 * pitch : fan ? 2 * pitch : 3 * pitch;
  for (let i = fan ? -3 : -1; i <= (fan ? 2 : 1); i++) {
    const x = i * (fan ? 3.36 : 2.97);
    const z = fan ? Math.max(start, (Math.abs(x) + 0.13 + (x > 0 ? setback : 0) - 1.125) * length / 10.2) : start;
    beam([x, rake(z) - 0.217, z], [x, rake(length) - 0.217, length]);
  }
  if (fan) for (const s of sides) beam([s * (edge(start) - 0.13) - (s > 0 ? setback : 0), rake(start) - 0.217, start],
    [s * (edge(length) - 0.13) - (s > 0 ? setback : 0), rake(length) - 0.217, length]);
  for (const d of fan ? [7, 12.48] : [upper ? 5.2 : 6.24]) {
    const y = rake(d) - 0.55;
    beam([-edge(d) + 0.07, y, d], [edge(d) - setback - 0.07, y, d]);
  }
  if (!high) return;
  for (let i = upper ? 1 : west ? 9 : fan ? 2 : 4; i <= n; i++) {
    const a = (i - 1) * pitch, b = i * pitch;
    const y = rake(a) - 0.03, l = edge(a), r = edge(b);
    const tone = blend(0x504940, 0xafa698, (a + (upper ? 7.8 : 0)) / 12 + w(i) * 0.045);
    const bed = look('earth', (x, _, z) => {
      const stain = Math.sin(2.9 * x + Math.sin(x * 7.1) + 0.24 * z) > 0.83;
      return blend(tone, 0x39372f, (stain ? 0.28 : 0) + (z < a + 0.05 ? 0.31 : 0));
    }, { under: 0xd1bfa1, wear: 0.24 });
    m.sheet(bed, west ? 10 : 18, west ? 2 : 3, (u, v) => [(2 * u - 1) * mix(l, r, v) - u * setback, y, mix(a, b, v)]);
    const joint = look('earth', blend(tone, 0x252326, 0.34));
    m.sheet(joint, Math.ceil(2 * r), 1, (u, v) => [mix(-r, r - setback, u), y + v * rise, b]);
    for (const s of sides) m.sheet(joint, 1, 1, (u, v) => {
      const t = s < 0 ? u : 1 - u;
      return [s * mix(l, r, t) - (s > 0 ? setback : 0), y + v * (0.03 + t * rise), mix(a, b, t)];
    });
  }
}

// Stencilled block lettering. Points are in units of the height of a letter.
type Stroke = [number, number, number, number];
const letters: Record<string, Stroke[]> = {
  T: [[0, 1, 0.66, 1], [0.33, 1, 0.33, 0]],
  X: [[0, 1, 0.66, 0], [0, 0, 0.66, 1]],
  S: [[0.66, 1, 0, 1], [0, 1, 0, 0.5], [0, 0.5, 0.66, 0.5], [0.66, 0.5, 0.66, 0], [0.66, 0, 0, 0]],
  L: [[0, 1, 0, 0], [0, 0, 0.66, 0]],
  1: [[0.1, 0.84, 0.33, 1], [0.33, 1, 0.33, 0], [0.08, 0, 0.58, 0]],
  0: [[0, 0, 0, 1], [0, 1, 0.66, 1], [0.66, 1, 0.66, 0], [0.66, 0, 0, 0]],
  '<': [[0.41, 0.87, 0.04, 0.5], [0.04, 0.5, 0.41, 0.13], [0.04, 0.5, 0.8, 0.5]],
};
function stencil(m: Make, ink: Look, text: string, x: number, y: number, h: number) {
  for (const c of text) {
    for (const [a, b, d, e] of letters[c]) {
      const len = Math.hypot(d - a, e - b), dx = (d - a) / len, dy = (e - b) / len;
      m.sheet(ink, 1, 1, (u, v) => {
        const t = mix(-0.065, len + 0.065, u), k = (v - 0.5) * 0.174;
        return [x + h * (a + dx * t - dy * k), y + h * (b + dy * t + dx * k), 0.009];
      });
    }
    x += h;
  }
}

// Local +z faces arriving players. The painted steel backing is already in the house.
function wall(m: Make) {
  m.box(rubber, [0, 0.089, 0.017], [6.16, 0.178, 0.044], flat, 0);
  m.box(steel, [0, 0.18, 0.027], [6.16, 0.018, 0.032], flat, 0);
  for (const y of [0.84, 0.94, 2.92]) m.box(gold, [0, y, 0.005], [6.15, y === 0.94 ? 0.085 : 0.025, 0.009], flat, 0);
  stencil(m, chalk, '<100', -2.81, 1.31, 0.69);
  stencil(m, gold, NAMES.TXST, -2.76, 2.35, 0.36);
  for (let i = 1; i < 29; i++) {
    const x = 2.71 * w(i), y = 0.25 + 0.28 * (1 + w(i, 3));
    m.sheet(i % 3 ? iron : gold, 1, 1, (u, v) => [x + u * (0.08 + 0.12 * (1 + w(i, 5))), y + 0.038 * u * w(i, 4) + 0.014 * v * (1 - u), 0.008]);
  }
  // Hose cabinet with an open front, coiled hose, latch and hinges.
  const red = paint(0xa63024), hose = look('cloth', 0xc7bda0);
  m.box(red, [0.86, 1.58, 0.052], [0.85, 1.14, 0.11]);
  m.box(enamel, [0.86, 1.55, 0.11], [0.68, 0.87, 0.02]);
  for (let i = 0; i < 5; i++) m.turn(hose, [0.86, 1.59, 0.124], [[0.08 + i * 0.045, 0], [0.1 + i * 0.045, 0.021], [0.121 + i * 0.045, 0]], 16, [Math.PI / 2, 0, 0]);
  for (const s of sides) m.box(steel, [0.47, 1.58 + s * 0.38, 0.117], [0.038, 0.13, 0.03]);
  m.box(steel, [1.238, 1.58, 0.137], [0.033, 0.22, 0.058]);
  m.at([-2.48, 0, 0.4], [0, -2.94, 0], () => rigging.stackChair.draw(m));
  m.at([-1.94, 0, 0.29], [0, 1.4, 0], () => offices.fishBucketEmpty.draw(m));
  // Wall bracket and a caged fluorescent batten.
  for (const x of [-2.86, -1.94]) m.box(enamel, [x, 3.14, 0.19], [0.052, 0.09, 0.4]);
  m.box(maroon, [-2.4, 3.14, 0.4], [1.32, 0.12, 0.25]);
  m.box(look('plastic', 0xffedcb, { glow: 3 }), [-2.4, 3.054, 0.41], [1.22, 0.065, 0.19]);
  for (let i = 0; i < 6; i++) m.box(iron, [-2.95 + i * 0.22, 3.015, 0.41], [0.012, 0.014, 0.21], flat, 0);
}

// The west service passage is fifty metres from section 100. Its banks
// are fixed above the folding rows. The floor and the aisle stay clear.
export function westStand(outside: T.Material) {
  const quarter = Math.PI / 2;
  const roof = fixtures('West concourse steel and soffits', outside, attach => {
    const bank = (panel: number, origin: Vec3, yaw: number, shape: number) => {
      attach(panel, m => m.at(origin, [0, yaw, 0], () => {
        soffit(m, shape, (a, b) => {
          const start = new T.Vector3(...a), end = new T.Vector3(...b);
          const turn = new T.Euler().setFromRotationMatrix(new T.Matrix4().lookAt(end, start, T.Object3D.DEFAULT_UP));
          const d = start.distanceTo(end);
          m.at(start.lerp(end, 0.5).toArray(), [turn.x, turn.y, turn.z], () => steelBeam(m, d));
        }, true, true);
      }));
    };
    for (const [post, panel, z] of [[278, 281, -12.75], [284, 287, -4.25], [289, 292, 4.25], [295, 298, 12.75]]) {
      bank(panel, [-FRONT - 7.8, 3.95, z], -quarter, UPPER);
      attach(post, m => {
        // Enamel and a padded kick guard around the original 34 cm post.
        m.box(enamel, [-23.702, 3.29, z], [0.351, 6.58, 0.351], flat, 0);
        m.box(maroon, [-23.702, 0.68, z], [0.39, 1.36, 0.39], flat, 0);
        for (const y of [0.12, 1.19, 1.29]) m.box(y < 1 ? rubber : gold, [-23.702, y, z], [0.398, y < 1 ? 0.24 : 0.044, 0.398], flat, 0);
      });
    }
    // The opposite fan crosses the cutout at the loading dock. Leave it bare.
    bank(330, [-11.55, 0, 18.15], -Math.PI / 4, FAN);
  });
  roof.mesh.renderOrder = -1;
  return roof;
}

// One instance buffer for the steel, one detail mesh per breakable panel.
// Removing a support or restoring a checkpoint changes only the draw list.
export function passage(ctx: ClientContext, building: number) {
  const group = new T.Group(), high = ctx.tier !== 'low';
  group.name = 'Section 100';
  // The original slope is entirely behind the risers. Write the nearer
  // faces first so the covered deck fails the depth test before shading.
  const outside = sheltered();
  group.position.set(...court(0, FLOOR, 0));
  group.rotation.y = HALL;
  const bars: { panel: number; matrix: T.Matrix4 }[] = [];
  const details = new Map<number, T.Mesh>();
  let lens: T.BufferAttribute | undefined;
  const luminous: number[] = [];
  for (const panel of [FAN, LOWER, UPPER, BACK]) {
    const m = new Make(), fan = panel === FAN, upper = panel === UPPER;
    const yaw = fan ? Math.PI / 4 : Math.PI / 2;
    const origin: Vec3 = fan ? [11.55, 0, 18.15] : [FRONT + (upper ? 7.8 : panel === BACK ? 7.855 : 0), upper ? 3.95 : 0, 12.75];
    const base = new T.Matrix4().makeRotationY(yaw).setPosition(...origin);
    if (panel !== BACK) soffit(m, panel, (a, b) => {
      const start = new T.Vector3(...a), end = new T.Vector3(...b);
      const local = new T.Matrix4().lookAt(end, start, T.Object3D.DEFAULT_UP);
      local.scale(new T.Vector3(1, 1, start.distanceTo(end))).setPosition(start.lerp(end, 0.5));
      bars.push({ panel, matrix: base.clone().multiply(local) });
    }, high);
    if (!high) continue;
    if (panel === BACK) wall(m);
    const piece = new T.Mesh(m.bake(), panel === BACK ? material() : outside);
    piece.applyMatrix4(base);
    piece.receiveShadow = true;
    group.add(piece);
    details.set(panel, piece);
    if (panel === BACK) {
      lens = piece.geometry.getAttribute('finish') as T.BufferAttribute;
      for (let i = 0; i < lens.count; i++) if (lens.getZ(i) > 0) luminous.push(i);
    }
  }
  const beams = new T.InstancedMesh(girder(), outside, bars.length);
  beams.renderOrder = -1;
  beams.receiveShadow = true;
  group.add(beams);
  const west = new T.Group(), deck = high ? westStand(outside) : null;
  west.name = 'West concourse';
  west.position.copy(group.position);
  west.rotation.copy(group.rotation);
  const stalls = high ? concourse(material(), stencil) : null;
  if (deck && stalls) west.add(deck.mesh, stalls.mesh);
  let tracked = false;
  ctx.scene.add(group, west);
  const broken = new Set<number>();
  function refresh() {
    deck?.refresh(broken);
    stalls?.refresh(broken);
    beams.count = 0;
    for (const { panel, matrix } of bars) if (!broken.has(panel)) beams.setMatrixAt(beams.count++, matrix);
    beams.instanceMatrix.needsUpdate = true;
    beams.computeBoundingSphere();
    for (const [panel, piece] of details) piece.visible = !broken.has(panel);
  }
  refresh();
  let lit = true;
  return {
    reset(panels: Record<number, number[]>) {
      broken.clear();
      tracked = false;
      for (const id of panels[building] ?? []) broken.add(id);
      refresh();
    },
    update(f: Frame, events: SimEvent[], power: boolean) {
      const before = broken.size;
      for (const e of events) {
        if (e.type === 'panelBreak' && e.building === building) broken.add(e.panel);
        if (e.type === 'collapse' && e.building === building) for (const id of e.panels) broken.add(id);
      }
      if (before !== broken.size) refresh();
      if (!tracked && high && !broken.has(184)) {
        westTracks(render.decals, building);
        tracked = true;
      }
      const eye = ctx.camera.position;
      west.visible = (eye.x - 574) ** 2 + (eye.z - 82) ** 2 < 75 ** 2;
      const d2 = (eye.x - lamp[0]) ** 2 + (eye.z - lamp[2]) ** 2;
      group.visible = d2 < 42 ** 2;
      group.renderOrder = d2 < 11 ** 2 ? -1 : 0;
      if (!group.visible || !high || broken.has(BACK)) return;
      if (power) f.light('section100', lamp, 195, 5.6, 0xffe2b5, 24);
      if (lens && lit !== power) {
        for (const i of luminous) lens.setZ(i, power ? 3 : 0);
        lens.needsUpdate = true;
        lit = power;
      }
    },
  };
}
