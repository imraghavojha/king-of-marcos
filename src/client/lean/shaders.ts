/**
 * Every shader of the lean renderer. The rules that keep it fast on a small chip: light, fog and shine are worked out per vertex, a pixel
 * reads one texture and one shadow, and the picture is toned where it is drawn, so that no pass has to go over it again but the last.
 */
const LIGHT = `
uniform mat4 uViewProj, uNear, uFar;
uniform vec3 uEye, uSunDir, uSun, uSkyUp, uSkySide, uBounce, uFog, uFogSun;
/** Thickness of the air a metre, how fast it thins out with height, height it starts from, mist lying on the ground. */
uniform vec4 uAir;
out vec3 vAmb, vSun, vAir, vShine, vNear, vFar; out float vKeep;
void light(vec3 p, vec3 n, float sky, float shine) {
  vAmb = mix(uBounce, mix(uSkySide, uSkyUp, max(n.y, 0.)), clamp(n.y * .5 + .62, 0., 1.)) * sky;
  vSun = uSun * max(dot(n, uSunDir), 0.);
  vec3 to = p - uEye; float far = length(to); vec3 dir = to / max(far, 1e-3);
  float low = max(0., uAir.z + 7. - min(p.y, uEye.y)) / 7.;
  float air = 1. - exp(-far * (uAir.x * exp(-max(0., p.y - uAir.z) * uAir.y) + uAir.w * min(low, 1.)));
  float glow = max(dot(dir, uSunDir), 0.); glow *= glow; vAir = mix(uFog, uFogSun, glow * glow) * air; vKeep = 1. - air;
  vec3 r = reflect(dir, n); float edge = 1. - max(-dot(dir, n), 0.); edge *= edge; edge *= edge;
  float spot = max(dot(r, uSunDir), 0.); spot *= spot; spot *= spot; spot *= spot; spot *= spot;
  vShine = (mix(uSkySide, uSkyUp, clamp(r.y, 0., 1.)) * (.05 + .95 * edge) + uSun * spot * .6) * shine;
  // A little off the surface, so that it does not shade itself.
  vec3 off = p + n * .05; vNear = (uNear * vec4(off, 1.)).xyz; vFar = (uFar * vec4(p + n * .3, 1.)).xyz;
}`;

const SHADE = `
in vec3 vAmb, vSun, vAir, vShine, vNear, vFar; in float vKeep;
uniform sampler2DShadow uShadow; uniform float uExposure;
layout(location = 0) out vec4 color;
/** One lookup: the sharp map around the player where it reaches, the wide one elsewhere. Both lie in one texture. */
float sun() {
  vec2 e = abs(vNear.xy - .5);
  vec3 at = max(e.x, e.y) < .49 ? vec3(vNear.x * .5, (2. + vNear.y) / 3., vNear.z - .0006) : vec3(vFar.x, vFar.y / 1.5, vFar.z - .0016);
  return texture(uShadow, at);
}
/** Light to picture in one step: a film curve that has the screen's gamma in it. */
vec4 show(vec3 c) { c = max(c * uExposure, 0.); return vec4(c / (c + .155) * 1.019, 1.); }
vec3 lit(vec3 base) { return (base * (vAmb + vSun * sun()) + vShine) * vKeep + vAir; }`;

const DEPTH = `void main() {}`;

/** Houses, kerbs and cars. Cars come as instances: place, lean and paint from a table. */
const townVertex = `
layout(location = 0) in vec3 aPos; layout(location = 1) in uvec2 aSky; layout(location = 2) in vec3 aNormal; layout(location = 3) in float aShine; layout(location = 4) in vec2 aUv; layout(location = 5) in vec4 aTint;
uniform vec3 uCorner; uniform float uScale;
#ifdef CARS
uniform sampler2D uTable; uniform int uFirst;
#endif
#ifdef DEPTH
uniform mat4 uLight;
#else
${LIGHT}
uniform float uNight; out vec2 vUv; out vec3 vTint; flat out float vLayer; out vec3 vGlow;
#endif
void main() {
  vec3 p = aPos * uScale, n = aNormal; vec3 tint = aTint.rgb * aTint.rgb;
#ifdef CARS
  int row = uFirst + gl_InstanceID; vec4 a = texelFetch(uTable, ivec2(0, row), 0), b = texelFetch(uTable, ivec2(1, row), 0); vec3 paint = texelFetch(uTable, ivec2(2, row), 0).rgb;
  p.y += -p.z * b.x + p.x * b.y; float c = cos(a.w), s = sin(a.w);
  p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c) + a.xyz; n = vec3(n.x * c + n.z * s, n.y, -n.x * s + n.z * c);
  if (aSky.y == 254u) tint = paint;
#else
  p += uCorner;
#endif
#ifdef DEPTH
  gl_Position = uLight * vec4(p, 1.);
#else
  light(p, n, float(aSky.x) / 255., aShine); vUv = aUv / 1024.; vTint = tint; vLayer = float(aSky.y); vGlow = tint * aTint.a * uNight; gl_Position = uViewProj * vec4(p, 1.);
#endif
}`;
const townFragment = `${SHADE}
uniform sampler2DArray uWalls; in vec2 vUv; in vec3 vTint; flat in float vLayer; in vec3 vGlow;
void main() {
  vec3 base = vTint;
#ifndef CARS
  vec3 wall = texture(uWalls, vec3(vUv, min(vLayer, 60.))).rgb * 2.857; base *= vLayer < 200. ? wall : vec3(1.);
#endif
  color = show(lit(base) + vGlow * vKeep);
}`;

const groundVertex = `
layout(location = 0) in vec4 aPos; layout(location = 1) in vec4 aNormal;
uniform vec3 uCorner; uniform float uSide;
${LIGHT}
out vec2 vUv;
void main() { vec3 p = vec3(aPos.x, aPos.y, aPos.z) + uCorner; vUv = aPos.xz / uSide; light(p, aNormal.xyz, aNormal.w, 0.); gl_Position = uViewProj * vec4(p, 1.); }`;
const groundFragment = `${SHADE}
uniform sampler2DArray uGround; uniform float uLayer; uniform sampler2D uGrain; in vec2 vUv;
/** The second lookup is the only exception to the rule: without grain the ground at one's feet is a blur. */
void main() { color = show(lit(texture(uGround, vec3(vUv, uLayer)).rgb * (texture(uGrain, vUv * 24.).r * 2.))); }`;
/** Land beyond the pictures: a colour at every corner. */
const farVertex = `
layout(location = 0) in vec3 aPos; layout(location = 1) in vec3 aNormal; layout(location = 2) in vec3 aTint;
${LIGHT}
out vec3 vTint;
void main() { light(aPos, aNormal, 1., 0.); vTint = aTint; gl_Position = uViewProj * vec4(aPos, 1.); }`;
const farFragment = `${SHADE}
in vec3 vTint; void main() { color = show(vTint * (vAmb + vSun) * vKeep + vAir); }`;

/** Soldiers and the player. The pose is a row of a texture, the clothes are a row of another. */
const menVertex = `
layout(location = 0) in vec3 aPos; layout(location = 1) in uvec2 aBone; layout(location = 2) in vec3 aNormal; layout(location = 3) in float aSky; layout(location = 4) in float aMix; layout(location = 5) in uvec2 aKind; layout(location = 6) in float aWear; layout(location = 7) in vec4 aOwn;
uniform sampler2D uTable, uPoses; uniform sampler2D uDress; uniform int uFirst;
#ifdef DEPTH
uniform mat4 uLight;
#else
${LIGHT}
out vec3 vTint;
#endif
mat3x4 bone(uint b, int f) { int x = int(b) * 3; return mat3x4(texelFetch(uPoses, ivec2(x, f), 0), texelFetch(uPoses, ivec2(x + 1, f), 0), texelFetch(uPoses, ivec2(x + 2, f), 0)); }
void main() {
  int row = uFirst + gl_InstanceID; vec4 a = texelFetch(uTable, ivec2(0, row), 0), b = texelFetch(uTable, ivec2(1, row), 0); int f = int(b.z);
  mat3x4 m = bone(aBone.x, f);
#ifndef FAR
  if (aMix < .99) { mat3x4 o = bone(aBone.y, f); m = m * aMix + o * (1. - aMix); }
#endif
  vec4 rest = vec4(aPos * 2.730583, 1.); vec3 p = (rest * m) * a.w;
  p = vec3(p.x * b.x + p.z * b.y, p.y, -p.x * b.y + p.z * b.x) + a.xyz;
#ifdef DEPTH
  gl_Position = uLight * vec4(p, 1.);
#else
  vec3 n = vec4(aNormal, 0.) * m; n = normalize(vec3(n.x * b.x + n.z * b.y, n.y, -n.x * b.y + n.z * b.x));
  vec3 own = aOwn.rgb * aOwn.rgb; vec3 tint = aKind.x == 255u ? own : texelFetch(uDress, ivec2(int(aKind.x), int(b.w)), 0).rgb; tint *= aKind.x == 255u ? vec3(1.) : tint;
  uint k = aKind.y; float metal = k == 2u || k == 3u || k == 13u ? .85 : k == 1u ? .4 : 0.;
  // Mail is half shadow. Mud climbs from the feet, more on some than on others.
  if (k == 1u) tint *= .55; float mud = aKind.x == 255u ? 0. : clamp((.62 - aOwn.a * 2.55 + aWear * .15) * 1.7, 0., .85) * texelFetch(uTable, ivec2(2, row), 0).x; tint = mix(tint, vec3(.082, .058, .036), mud);
  light(p, n, aSky * .85 + .15, metal * (1. - mud)); vTint = tint * (1. - metal * .6); gl_Position = uViewProj * vec4(p, 1.);
#endif
}`;
const menFragment = `${SHADE}
in vec3 vTint; void main() { color = show(lit(vTint)); }`;

/** Trees. Close ones are meshes, the rest are pictures of them that turn to the camera. */
const plantVertex = `
layout(location = 0) in vec3 aPos; layout(location = 1) in vec4 aNormal; layout(location = 2) in vec2 aUv; layout(location = 3) in vec4 aInfo;
uniform sampler2D uTable; uniform int uFirst; uniform float uTime, uWind;
#ifdef DEPTH
uniform mat4 uLight;
#else
${LIGHT}
#endif
out vec2 vUv; flat out float vLayer;
void main() {
  int row = uFirst + gl_InstanceID; vec4 a = texelFetch(uTable, ivec2(0, row), 0), b = texelFetch(uTable, ivec2(1, row), 0); float c = cos(a.w), s = sin(a.w);
  vec3 p = aPos * vec3(b.x, b.y, b.x), n = normalize(aNormal.xyz); p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c); n = vec3(n.x * c + n.z * s, n.y, -n.x * s + n.z * c);
  p.xz += uWind * vec2(.8, .5) * p.y * p.y * .0016 * (sin(uTime * 1.3 + b.z * 40.) + 1.); p += a.xyz; vUv = aUv * UVS; vLayer = floor(aInfo.x * 255. + .5) - FIRST;
#ifdef DEPTH
  gl_Position = uLight * vec4(p, 1.);
#else
#ifdef LEAF
  // A leaf is lit from both sides.
  light(p, normalize(n + uSunDir * .6 + vec3(0., .5, 0.)), .55 + .45 * aInfo.z, 0.);
#else
  light(p, n, .85, 0.);
#endif
  gl_Position = uViewProj * vec4(p, 1.);
#endif
}`;
const plantFragment = `${SHADE}
uniform sampler2DArray uPlants; in vec2 vUv; flat in float vLayer;
void main() { vec4 t = texture(uPlants, vec3(vUv, vLayer));
#ifdef LEAF
  if (t.a < .42) discard;
#endif
  color = show(lit(t.rgb)); }`;
const plantDepth = `uniform sampler2DArray uPlants; in vec2 vUv; flat in float vLayer;
void main() {
#ifdef LEAF
  if (texture(uPlants, vec3(vUv, vLayer)).a < .42) discard;
#endif
}`;
/** Colours alone, for the pictures of trees. */
const plantPicture = `uniform sampler2DArray uPlants; in vec2 vUv; flat in float vLayer; layout(location = 0) out vec4 color;
void main() { vec4 t = texture(uPlants, vec3(vUv, vLayer));
#ifdef LEAF
  if (t.a < .4) discard;
#endif
  color = vec4(sqrt(t.rgb), 1.); }`;
const cardVertex = `
layout(location = 0) in vec4 aPlace; layout(location = 1) in vec4 aSize;
${LIGHT}
out vec2 vUv; uniform vec2 uCell;
void main() {
  vec2 k = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1)); vec3 to = normalize(vec3(aPlace.x - uEye.x, 0., aPlace.z - uEye.z)); vec3 side = vec3(-to.z, 0., to.x);
  vec3 p = aPlace.xyz + side * (k.x - .5) * aSize.x + vec3(0., k.y * aSize.y, 0.); light(p, normalize(uSunDir * .55 + vec3(0., .75, 0.) - to * .4), .5 + .4 * k.y, 0.);
  vUv = vec2((aSize.z + k.x) * uCell.x, (aSize.w + k.y) * uCell.y); gl_Position = uViewProj * vec4(p, 1.);
}`;
const cardFragment = `${SHADE}
uniform sampler2D uCards; in vec2 vUv;
void main() { vec4 t = texture(uCards, vUv); if (t.a < .4) discard; vec3 c = t.rgb / t.a; c *= c; color = show(c * (vAmb + vSun * .8) * vKeep + vAir); }`;

const skyVertex = `out vec2 vAt; void main() { vec2 k = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vAt = k * 2. - 1.; gl_Position = vec4(vAt, 1., 1.); }`;
/** The sky is a picture of the full renderer's sky for this hour and weather, all the way round. It is toned already. */
const skyFragment = `in vec2 vAt; uniform vec4 uLens; uniform mat3 uTurn; uniform sampler2D uSky; uniform vec4 uHaze; uniform float uGain; layout(location = 0) out vec4 color;
void main() { vec3 d = normalize(uTurn * vec3((vAt) * uLens.xy, -1.)); float up = asin(clamp(d.y, -1., 1.)) * .63662; vec2 uv = vec2(atan(d.x, -d.z) * .159155 + .5, (up + .15) / 1.15);
  // The picture was toned for another exposure. Undone, corrected, and toned again.
  vec3 c = textureLod(uSky, clamp(uv, .001, .999), 0.).rgb; c = min(c, .985); c = .155 * c / (1.019 - c) * uGain; c = c / (c + .155) * 1.019; color = vec4(mix(c, uHaze.rgb, uHaze.a * exp(-max(d.y, 0.) * 9.)), 1.); }`;

/** The last pass: enlarges the picture, sharpens what the enlarging softened, and darkens the corners. */
const lastFragment = `in vec2 vAt; uniform sampler2D uPicture; uniform vec2 uPixel; layout(location = 0) out vec4 color;
void main() { vec2 uv = vAt * .5 + .5; vec3 c = texture(uPicture, uv).rgb, l = texture(uPicture, uv - vec2(uPixel.x, 0.)).rgb, r = texture(uPicture, uv + vec2(uPixel.x, 0.)).rgb, u = texture(uPicture, uv + vec2(0., uPixel.y)).rgb, d = texture(uPicture, uv - vec2(0., uPixel.y)).rgb;
  vec3 lo = min(c, min(min(l, r), min(u, d))), hi = max(c, max(max(l, r), max(u, d))); c = clamp(c + (c * 4. - l - r - u - d) * .16, lo, hi);
  color = vec4(c * (1. - dot(vAt, vAt) * .09), 1.); }`;
/** A soft dark spot under feet and cars, where the shadow map is too coarse or there is no sun. */
const spotVertex = `
layout(location = 0) in vec4 aPlace; uniform mat4 uViewProj; out vec3 vAt3;
void main() { vec2 k = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1)) * 2. - 1.; vAt3 = vec3(k, 1.); gl_Position = uViewProj * vec4(aPlace.x + k.x * aPlace.w, aPlace.y + .03, aPlace.z + k.y * aPlace.w, 1.); }`;
const spotFragment = `in vec3 vAt3; layout(location = 0) out vec4 color; void main() { float d = max(0., 1. - dot(vAt3.xy, vAt3.xy)); color = vec4(0., 0., 0., d * .42); }`;

export const SHADERS = {
  town: [townVertex, townFragment, {}], cars: [townVertex, townFragment, { CARS: 1 }], ground: [groundVertex, groundFragment, {}], land: [farVertex, farFragment, {}],
  men: [menVertex, menFragment, {}], menFar: [menVertex, menFragment, { FAR: 1 }],
  bark: [plantVertex, plantFragment, { UVS: '16.', FIRST: '0.' }], leaf: [plantVertex, plantFragment, { LEAF: 1, UVS: '16.', FIRST: '16.' }], cards: [cardVertex, cardFragment, {}],
  sky: [skyVertex, skyFragment, {}], last: [skyVertex, lastFragment, {}], spots: [spotVertex, spotFragment, {}],
  townDepth: [townVertex, DEPTH, { DEPTH: 1 }], carsDepth: [townVertex, DEPTH, { DEPTH: 1, CARS: 1 }], menDepth: [menVertex, DEPTH, { DEPTH: 1, FAR: 1 }],
  barkDepth: [plantVertex, plantDepth, { DEPTH: 1, UVS: '16.', FIRST: '0.' }], leafDepth: [plantVertex, plantDepth, { DEPTH: 1, LEAF: 1, UVS: '16.', FIRST: '16.' }],
  barkPicture: [plantVertex, plantPicture, { DEPTH: 1, UVS: '16.', FIRST: '0.' }], leafPicture: [plantVertex, plantPicture, { DEPTH: 1, LEAF: 1, UVS: '16.', FIRST: '16.' }],
} as const satisfies Record<string, readonly [string, string, Record<string, number | string>]>;
export type ShaderName = keyof typeof SHADERS;
