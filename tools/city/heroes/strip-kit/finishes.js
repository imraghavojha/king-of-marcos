import * as T from 'three/webgpu';
import {
  attribute,
  uv,
  positionView,
  normalView,
  instanceIndex,
  normalWorld,
  cameraPosition,
  positionWorld,
  vec2,
  vec3,
  vec4,
  float,
  mix,
  texture,
  cameraProjectionMatrix,
} from 'three/tsl';
import { surfaceNoise, environment, sceneDistance, sceneColor, nits } from '../../../../src/client/render/api.ts';

// Single derivative-friendly mask shared by every fixture. R chipped glass,
// G hand grease, B scuffs and A edge runs. No photographic colour or lighting.
export function wearSheet() {
  const size = 512,
    data = new Uint8Array(size * size * 4);
  let seed = 771;
  const roll = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function line(channel, x, y, u, v, intensity) {
    const steps = Math.max(1, Math.ceil(1.4 * Math.hypot(u - x, v - y)));
    for (let i = 0; i <= steps; i++) {
      const a = x + ((u - x) * i) / steps,
        b = y + ((v - y) * i) / steps;
      for (let m = Math.floor(a); m <= Math.ceil(a); m++)
        for (let n = Math.floor(b); n <= Math.ceil(b); n++) {
          if (m < 0 || n < 0 || m >= size || n >= size) continue;
          const k = (m + n * size) * 4 + channel;
          data[k] = Math.max(data[k], intensity * (1 - Math.abs(a - m)) * (1 - Math.abs(b - n)));
        }
    }
  }
  for (let j = 0; j < 12; j++) {
    let x = 103,
      y = 174,
      a = j * 0.5236 + roll() * 0.3,
      px = x,
      py = y;
    for (let i = 0; i < 11; i++) {
      a += (roll() - 0.48) * 0.47;
      const d = 2 + roll() * (i + 3) * 2.8;
      x += d * Math.cos(a);
      y += d * Math.sin(a);
      line(0, px, py, x, y, 255 - i * 10);
      if (roll() > 0.57) line(0, x, y, x + Math.cos(a + 0.86) * d * 0.92, y + Math.sin(a + 0.86) * d * 0.92, 176);
      px = x;
      py = y;
    }
  }
  for (let k = 0; k < 6; k++) {
    const x = 78 + roll() * 360,
      y = 142 + roll() * 174,
      a = roll() * 1.6;
    for (let j = 1; j < 17; j++) {
      let prev;
      for (let i = 0; i <= 54; i++) {
        const t = i * 0.105 + j * 0.058,
          r = j * 1.47 + 0.71 * Math.sin(t * 3);
        const u = x + r * (Math.cos(t) * Math.cos(a) + 1.51 * Math.sin(t) * Math.sin(a));
        const v = y + r * (Math.cos(t) * Math.sin(a) - 1.51 * Math.sin(t) * Math.cos(a));
        if (prev && roll() > 0.11) line(1, ...prev, u, v, 163);
        prev = [u, v];
      }
    }
  }
  for (let i = 0; i < 430; i++) {
    const x = 512 * roll(),
      y = 512 * roll();
    line(2, x, y, x + roll() ** 3 * 124, y + (roll() - 0.48) * (i % 7 === 0 ? 76 : 4), 48 + roll() * 157);
    if (i % 7 === 0) line(3, x, 512, x + 2 * roll(), 512 - 195 * roll() ** 2, 54 + roll() * 132);
  }
  const map = new T.DataTexture(data, size, size);
  map.generateMipmaps = true;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.needsUpdate = true;
  return map;
}

// A short ray in the captured opaque image only accepts a sample near its
// actual depth. Offscreen rays retain the render module's directional sky mirror.
function reflected() {
  const direction = positionView.normalize().reflect(normalView);
  let result = vec3(0);
  for (const step of [12, 6, 2.5, 1]) {
    const p = positionView.add(direction.mul(step));
    const projected = cameraProjectionMatrix.mul(vec4(p, 1));
    const q = projected.xy.div(projected.w.max(0.001)).mul(vec2(0.5, -0.5)).add(0.5);
    const margin = q.oneMinus().min(q);
    const ok = margin.x.min(margin.y).smoothstep(0.01, 0.1).mul(projected.w.smoothstep(0.1, 0.5));
    const hit = sceneDistance(q)
      .add(p.z)
      .abs()
      .smoothstep(0.025, 0.08 + step * 0.06)
      .oneMinus()
      .mul(ok);
    result = mix(result, sceneColor(q), hit);
  }
  return result;
}

export function finishes(tier) {
  const map = wearSheet(),
    pane = uv();
  const glass = new T.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide });
  glass.forceSinglePass = true;
  glass.userData.lean = { color: 0x4a6264, opacity: 0.3 };
  const toEye = cameraPosition.sub(positionWorld).normalize();
  const incidence = normalWorld.dot(toEye).abs().clamp();
  const rim = pane.min(pane.oneMinus());
  const oxide = surfaceNoise(positionWorld.xz.mul(0.42).add(positionWorld.y.mul(0.49))).g;
  const edge = rim.x.min(rim.y).smoothstep(0.005, 0.042).oneMinus();
  const sill = pane.y.smoothstep(0.01, 0.124).oneMinus();
  const corner = rim.length().smoothstep(0.018, 0.18).oneMinus();
  const dirt = edge.mul(0.44).add(sill.mul(0.41)).add(corner.mul(0.6)).mul(oxide.mul(1.25).add(0.11)).clamp();
  const crack = texture(map, pane).r.mul(attribute('impact', 'float')).mul(2.1).clamp();
  const rain = surfaceNoise(
    vec2(
      positionWorld.x.add(positionWorld.z.mul(0.71)).mul(0.83),
      positionWorld.y.mul(0.25).add(environment.time.mul(0.034)),
    ),
  )
    .a.smoothstep(0.71, 0.95)
    .mul(environment.rain);
  glass.colorNode = mix(
    mix(vec3(0.058, 0.105, 0.11), vec3(0.32, 0.244, 0.151), dirt),
    vec3(0.81, 0.86, 0.85),
    crack,
  );
  glass.opacityNode = incidence
    .oneMinus()
    .pow(3)
    .mul(0.55)
    .add(0.135)
    .add(dirt.mul(0.53))
    .add(crack.mul(0.75))
    .add(rain.mul(0.14))
    .clamp();
  glass.roughnessNode = dirt.mul(0.57).add(0.038).add(rain.mul(0.18));
  if (tier === 'high') glass.emissiveNode = nits(reflected().mul(0.25), 1);

  const metal = new T.MeshStandardNodeMaterial({ metalness: 0.86 });
  metal.userData.lean = { color: 0x85888a };
  const stamp = texture(map, vec2(uv().x.add(float(instanceIndex).mul(0.318)), uv().y));
  const brushed = surfaceNoise(vec2(positionWorld.z.sub(positionWorld.x).mul(0.047), positionWorld.y.mul(5))).b;
  const soil = stamp.g.mul(0.62).add(stamp.a.mul(0.52)).add(stamp.b.mul(0.33)).clamp();
  metal.roughnessNode = soil.mul(0.68).add(brushed.mul(0.18)).add(0.213);
  metal.colorNode = vec3(0.59, 0.61, 0.62).mul(brushed.mul(0.15).add(0.91)).mul(soil.mul(0.46).oneMinus());
  return {
    glass,
    metal,
    dispose() {
      glass.dispose();
      metal.dispose();
      map.dispose();
    },
  };
}
