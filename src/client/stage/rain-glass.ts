import * as T from 'three/webgpu';
import { nits, surfaceNoise } from '../render/api.ts';
import { tsl } from '../render/tsl.ts';

// Weather above the street stops at the roof. Under an overhang, the water
// on a pane, the run-off at the lip and the spatter on the sill remain.
const { mix, positionGeometry, time, vec2, vec3 } = tsl;
type Water = 'rainGlass' | 'rainEdge' | 'rainSill';
const sheets = new Map<Water, T.Mesh>();
export function rainSheet(kind: Water) {
  const old = sheets.get(kind);
  if (old) return old.clone();
  const floor = kind === 'rainSill', glass = kind === 'rainGlass';
  const geometry = floor ? new T.PlaneGeometry(5, 3.6).rotateX(-Math.PI / 2) : new T.PlaneGeometry(glass ? 4.92 : 3.4, 3.55);
  const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide });
  // The fallback renderer cannot evaluate a node opacity mask. A plain
  // white rectangle here would close the door in front of the camera.
  m.userData.lean = { skip: true };
  m.forceSinglePass = true;
  if (floor) {
    const p = positionGeometry.xz, rough = surfaceNoise(p.mul(0.38)).r;
    const bank = p.mul(vec2(0.45, 0.63)).length().add(rough.mul(0.48)).smoothstep(0.94, 1.16).oneMinus();
    // Small expanding rings break up the reflection of the sky in the door.
    const cell = p.mul(4.5), seed = surfaceNoise(cell.floor().mul(0.17)).rg;
    const age = time.mul(1.8).add(seed.x.mul(13)).fract(), radius = cell.fract().sub(seed.mul(0.36).add(0.32)).length();
    const ring = radius.sub(age.mul(0.32)).abs().smoothstep(0.01, 0.06).oneMinus().mul(age.oneMinus());
    const sky = p.x.add(rough.mul(0.4)).abs().smoothstep(0.1, 1.6).oneMinus();
    m.colorNode = nits(vec3(0.35, 0.6, 0.88), sky.mul(16).add(ring.mul(95)).add(1));
    m.opacityNode = bank.mul(ring.mul(0.6).add(0.48)).clamp();
  } else {
    const p = positionGeometry.xy, x = p.x.add(p.y.mul(glass ? 0.035 : 0.19));
    const lane = x.mul(glass ? 26 : 16), rnd = surfaceNoise(vec2(lane.floor().mul(0.113), 0.41)).r;
    const speed = rnd.mul(glass ? 0.86 : 3).add(glass ? 0.2 : 5.4);
    const y = p.y.add(time.mul(speed)).add(rnd.mul(19)).fract();
    const width = lane.fract().sub(0.5).abs().smoothstep(0.025, 0.18).oneMinus();
    const streak = width.mul(y.smoothstep(0.03, glass ? 0.52 : 0.32).oneMinus()).mul(rnd.smoothstep(0.17, 0.65));
    const drops = glass ? surfaceNoise(p.mul(vec2(3.3, 2.1))).r.smoothstep(0.71, 0.89).mul(0.52) : 0;
    const water = streak.add(drops).clamp();
    const edge = p.x.abs().smoothstep(glass ? 2.35 : 1.4, glass ? 2.46 : 1.7).oneMinus();
    m.colorNode = nits(mix(vec3(0.05, 0.12, 0.22), vec3(0.61, 0.84, 1), water), water.mul(85).add(5));
    m.opacityNode = edge.mul(water.mul(0.75).add(glass ? 0.24 : 0)).clamp();
  }
  const sheet = new T.Mesh(geometry, m);
  sheet.renderOrder = 18;
  sheets.set(kind, sheet);
  return sheet.clone();
}
