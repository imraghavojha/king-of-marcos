/**
 * Every shader of the lean renderer. The rules that keep it fast on a small chip: light, fog and shine are worked out per vertex, a pixel
 * reads one texture and one shadow, and the picture is toned where it is drawn, so that no pass has to go over it again but the last.
 */
/**
 * What is the same for everything in a picture, and the lamps that reach a thing. Both lie in buffers, so that a program is ready with one call
 * instead of thirty: on a laptop every call to the driver takes watts the chip would need. `LeanRenderer.tell` and `reachOf` fill them, in this order.
 */
const BLOCKS = `
layout(std140) uniform Frame {
  mat4 uViewProj, uNear, uFar;
  /** Thickness of the air a metre, how fast it thins out with height, height it starts from, haze. */
  vec4 uAir;
  /** Mist that lies on the ground like water: thickness a metre, height of its surface, how soft that is, how much lower the dense part begins. */
  vec4 uMist;
  /** uIndoor: 1 while the camera stands under a roof: mist stays outside, and what is close by gets no open sky. */
  vec3 uEye; float uIndoor; vec3 uSunDir; float uExposure; vec4 uSunAll, uSkyUpAll, uSkySideAll, uBounceAll, uFogAll, uFogSunAll, uRoomGainAll, uVolLow[4], uVolScale[4], uVolRows[4];
};
/** The nearest lamps, fires and flashes: place and reach, direction and edge of the cone (-2: all round), colour in the units of the sky, and the room they may not leave. */
layout(std140) uniform Near { vec4 uLampAt[8], uLampTo[8], uLampLight[8], uLampLow[8], uLampHigh[8]; };
/** Lamps worked out where they shine, and those after them that are soft enough to be worked out at the corners. */
uniform int uLamps, uSmooth;
#define uSun uSunAll.rgb
/** How wet and how white the weather has made what lies under the open sky. */
#define uWet uBounceAll.a
#define uWhite uFogAll.a
#define uSkyUp uSkyUpAll.rgb
#define uSkySide uSkySideAll.rgb
#define uBounce uBounceAll.rgb
#define uFog uFogAll.rgb
#define uFogSun uFogSunAll.rgb
#define uRoomGain uRoomGainAll.rgb
/** The soft light beside the lens. Of an hour before sunrise: how much brighter the sky lights things than it is itself, undone for mirrors, and how far such an hour counts here. */
#define uLens uSunAll.a
#define uMirror uSkyUpAll.a
#define uPrint uSkySideAll.a`;
/** The baked light of furnished rooms, exactly as the full game samples it: rgb, and in a how much of a place belongs to a room. */
const ROOM = `
uniform sampler3D uProbes; uniform int uVolumes, uVolFrom;
vec4 roomLight(vec3 p, vec3 n) {
  vec4 r = vec4(0.);
  for (int s = uVolFrom; s < uVolumes; s++) {
    vec3 at = (p + n * .25 - uVolLow[s].xyz) * uVolScale[s].xyz, room = min(at, uVolRows[s].xyz - 1. - at); float edge = min(room.x, min(room.y, room.z)) + .5; if (r.a > .99 || edge <= 0.) continue;
    at = (clamp(at, vec3(0.), uVolRows[s].xyz - 1.) + vec3(.5, uVolRows[s].w + .5, .5)) / vec3(192., 128., 64.); vec4 a = textureLod(uProbes, at, 0.), b = textureLod(uProbes, at + vec3(1. / 3., 0., 0.), 0.), c = textureLod(uProbes, at + vec3(2. / 3., 0., 0.), 0.);
    float share = min(edge * 2., 1.) * (1. - r.a); r += vec4(max(vec3(a.w + dot(a.xyz, n), b.w + dot(b.xyz, n), c.w + dot(c.xyz, n)), vec3(a.w, b.w, c.w) * .12) * uRoomGain * share, share);
  }
  return r;
}`;
/** A trace of light everywhere: a cellar at midnight is dark, not blank. The same as in the full game, there divided by pi. */
const TRACE = `
#define TRACE(n) (vec3(.024, .029, .038) * ((n).y * .35 + .65))`;
const LAMP = `
vec3 lamp(int i, vec3 p, vec3 n) {
  if (any(lessThan(p, uLampLow[i].xyz)) || any(greaterThan(p, uLampHigh[i].xyz))) return vec3(0.); vec3 l = uLampAt[i].xyz - p; float d2 = dot(l, l), r = uLampAt[i].w; if (d2 > r * r) return vec3(0.);
  float d = sqrt(d2), fade = d2 / (r * r); fade = 1. - fade * fade; fade *= fade; l /= max(d, .01); float cone = uLampTo[i].w < -1. ? 1. : smoothstep(uLampTo[i].w, mix(uLampTo[i].w, 1., .35), -dot(l, uLampTo[i].xyz));
  // Flames are metres wide and light no white spot into the wall beside them. Under a roof floor and walls give some of the light back, wherever one stands.
  return uLampLight[i].rgb * (fade * (cone * max(r > 30. ? dot(n, l) * .95 + .05 : dot(n, l) * .85 + .15, 0.) / max(d2 + uLampLight[i].w, .12) + uIndoor * uLampLow[i].w * .5 / (d2 + 10.)));
}`;
/** Adds the lamps from 0 to `uLamps`. Written out one by one: with a fixed number in the brackets the chip has the lamp at hand, in a loop it fetches it for every corner and every pixel. */
const each = (to: string, p: string, n: string): string => `${Array.from({ length: 8 }, (_, i) => `if (uLamps > ${i}) { ${to} += lamp(${i}, ${p}, ${n}); `).join('')}${'}'.repeat(8)}`;
export const LIGHT = `
${BLOCKS}
#if defined(FINE) && !defined(BARE)
out vec3 vPos, vNormal;
#endif
out vec3 vAmb, vSun, vAir, vShine, vNear, vFar; out float vKeep;
${TRACE}
${LAMP}
#ifndef FINE
${ROOM}
#ifndef WHO
#define WHO 0.
#endif
/** Whoever stands close to the camera never turns into a black shape. A film crew keeps this light above and beside the lens; it follows the exposure, so it is always the same small part of the picture. */
vec3 lens(vec3 n, vec3 dir, float far) {
  float lit = dot(n, normalize(vec3(dir.z, 0., -dir.x) * .5 + vec3(0., .62, 0.) - dir * .605)) * .5 + .5;
  return mix(vec3(.94, .98, 1.06), vec3(1.2, 1., .8), min(uPrint * 1.6, 1.)) * (max(lit * lit * 1.2, .08) * (1. - .7 * smoothstep(.8, .98, n.y)) * smoothstep(9., 2.2, far) * uLens * (1. + WHO * 1.6 * uPrint));
}
#endif
#ifdef PICKED
/** Whoever draws many at once names the lamps for each of them. */
ivec3 gLamps;
#endif
void light(vec3 p, vec3 n, float sky, float shine) {
  vec3 to = p - uEye; float far = length(to), close = uIndoor * (1. - smoothstep(9., 18., far));
  // Air under a roof is no morning mist, however far down the corridor.
  float seen = smoothstep(.02, .3, sky);
  // What the sky does not reach is lit a little by the ground outside, a ceiling most of all. Wet ground gives back less.
  vec3 back = uSkyUp * uMirror * vec3(.079, .072, .06) * ((1. - sky) * (1. - .45 * n.y) * (1. - .45 * uWet));
  // Before sunrise the sky reaches into yards and doorways further than it can be seen from there.
  sky = max(sky, min(uPrint * 4., 1.) * .3 * (smoothstep(0., .16, sky) * .75 + .25));
  vAmb = mix(uBounce, mix(uSkySide, uSkyUp, max(n.y, 0.)), clamp(n.y * .5 + .62, 0., 1.)) * sky + TRACE(n);
  vSun = uSun * max(dot(n, uSunDir), 0.);
#ifdef FINE
  vAmb += back;
#ifndef BARE
  vPos = p; vNormal = n;
#endif
  for (int i = uLamps; i < uLamps + uSmooth; i++) vAmb += lamp(i, p, n);
#else
  vAmb = vAmb * (1. - close * .6) + back; float within = close; vec3 dir = to / max(far, 1e-3);
  if (uVolumes > 0) { vec4 r = roomLight(p, n); vAmb = mix(vAmb, r.rgb * sky + TRACE(n), r.a); vSun *= 1. - r.a; within = max(within, r.a); }
#ifdef PICKED
  if (gLamps.x >= 0) { vAmb += lamp(gLamps.x, p, n); if (gLamps.y >= 0) { vAmb += lamp(gLamps.y, p, n); if (gLamps.z >= 0) vAmb += lamp(gLamps.z, p, n); } }
#else
  ${each('vAmb', 'p', 'n')}
#endif
  // The walls of a baked room have light of their own, with a direction. Even light from the lens would paint them one grey.
  vAmb += lens(n, dir, far) * (WHO > 0. ? 1. : 1. - .8 * within);
#endif
#ifdef FINE
  vec3 dir = to / max(far, 1e-3);
#endif
  float rise = (p.y - uEye.y) * uAir.y, start = exp(-max((uEye.y - uAir.z) * uAir.y, -1.)), depth = far * (uAir.x * start * (abs(rise) < 1e-3 ? 1. : (1. - exp(-clamp(rise, -60., 60.))) / rise) + uAir.w);
  if (uMist.x > 0.) {
    float a = (uEye.y - uMist.y) / uMist.z, up = (p.y - uEye.y) / uMist.z; if (abs(up) < .02) up = .02;
    for (int i = 0; i < 2; i++) { float h = i == 0 ? a : a + uMist.w / uMist.z, k = h + up; depth += max((k - (k > 20. ? k : log(exp(k) + 1.)) - h + (h > 20. ? h : log(exp(h) + 1.))) / up, 0.) * (i == 0 ? 1. : 1.3) * uMist.x * far * (far / (far + 24.)); }
  }
  depth *= mix(1., smoothstep(5., 26., far) * (.25 + .75 * seen), uIndoor); float air = 1. - exp(-depth);
  float glow = max(dot(dir, uSunDir), 0.); glow *= glow; vAir = mix(uFog, uFogSun, glow * glow) * air; vKeep = 1. - air;
  vec3 r = reflect(dir, n); float edge = 1. - max(-dot(dir, n), 0.); edge *= edge; edge *= edge;
  float spot = max(dot(r, uSunDir), 0.); spot *= spot; spot *= spot; spot *= spot; spot *= spot;
  vShine = (mix(uSkySide, uSkyUp, clamp(r.y, 0., 1.)) * uMirror * (.05 + .95 * edge) + uSun * spot * .6) * shine;
#ifndef FINE
  vShine *= 1. - within * .88;
#else
  vShine *= 1. - close * .8;
#endif
  // A little off the surface, so that it does not shade itself.
  vec3 off = p + n * .05; vNear = (uNear * vec4(off, 1.)).xyz; vFar = (uFar * vec4(p + n * .3, 1.)).xyz;
}`;

export const SHADE = `
in vec3 vAmb, vSun, vAir, vShine, vNear, vFar; in float vKeep;
uniform sampler2DShadow uShadow;
${BLOCKS}
layout(location = 0) out vec4 color;
/** One lookup: the sharp map around the player where it reaches, the wide one elsewhere. Both lie in one texture. */
float sun() {
  vec2 e = abs(vNear.xy - .5);
  vec3 at = max(e.x, e.y) < .49 ? vec3(vNear.x * .5, (2. + vNear.y) / 3., vNear.z - .0006) : vec3(vFar.x, vFar.y / 1.5, max(abs(vFar.x - .5), abs(vFar.y - .5)) < .495 ? vFar.z - .0016 : 0.);
  return texture(uShadow, at);
}
/** Light to picture in one step: a film curve that has the screen's gamma in it. */
vec4 show(vec3 c) { c = max(c * uExposure, 0.); return vec4(c / (c + .155) * 1.019, 1.); }
#if defined(FINE) && !defined(BARE)
/** Walls and ground have few corners, so lamps are worked out where they shine. BARE is for pieces that no lamp and no furnished room reaches, which is most of a street: a small chip runs a short program on twice as many pixels at a time. */
in vec3 vPos, vNormal;
#ifdef ROOMS
in float vSky;
${TRACE}
${ROOM}
#endif
${LAMP}
vec3 lamps() { vec3 c = vec3(0.); if (uLamps > 0) { vec3 n = normalize(vNormal); ${each('c', 'vPos', 'n')} } return c; }
/** Lamps and fires in wet ground: a long streak towards whoever looks. wide is how rough the water leaves it, squared. The flames of a house are metres wide, and so is their streak. */
vec3 glint(int i, vec3 n, vec3 way, float wide) {
  vec3 l = uLampAt[i].xyz - vPos; float d2 = dot(l, l), r = uLampAt[i].w; if (d2 > r * r) return vec3(0.); float d = sqrt(d2), fade = d2 / (r * r); fade = 1. - fade * fade; l /= max(d, .01);
  float cone = uLampTo[i].w < -1. ? 1. : smoothstep(uLampTo[i].w, mix(uLampTo[i].w, 1., .35), -dot(l, uLampTo[i].xyz)); vec3 h = normalize(l + way); float a = wide + uLampLight[i].w * .25 / max(d2, 1.), k = max(dot(h, n), 0.), e = k * k * (a - 1.) + 1., g = 1. - max(dot(h, way), 0.), g2 = g * g;
  return uLampLight[i].rgb * (cone * fade * fade * clamp(dot(n, l) * 8., 0., 1.) / max(d2 + uLampLight[i].w, .12) * (.04 + .96 * g2 * g2 * g) * min(wide / (e * e), 60.) * .25 / max(dot(n, way), .08));
}
vec3 glints(float wide) { vec3 c = vec3(0.), n = normalize(vNormal), way = normalize(uEye - vPos); for (int i = 0; i < min(uLamps + uSmooth, 8); i++) c += glint(i, n, way, wide); return c; }
#else
#define lamps() vec3(0.)
#define glints(w) vec3(0.)
#endif
#ifdef ROOMS
vec3 lit(vec3 base) { vec3 amb = vAmb; float out_ = 1.; if (uVolumes > 0) { vec3 n = normalize(vNormal); vec4 r = roomLight(vPos, n); amb = mix(amb, r.rgb * min(1., vSky * 2.7) + TRACE(n), r.a); out_ = 1. - r.a * .85; } return (base * (amb + lamps() + vSun * sun()) + vShine * out_) * vKeep + vAir; }
#else
vec3 lit(vec3 base) { return (base * (vAmb + lamps() + vSun * sun()) + vShine) * vKeep + vAir; }
#endif`;

const DEPTH = `void main() {}`;

/** Houses, kerbs and cars. Cars come as instances: place, lean and paint from a table. */
const townVertex = `
layout(location = 0) in vec3 aPos; layout(location = 1) in uvec2 aSky; layout(location = 2) in vec3 aNormal; layout(location = 3) in float aShine; layout(location = 4) in vec2 aUv; layout(location = 5) in vec4 aTint;
uniform vec3 uCorner; uniform float uScale;
#ifdef CARS
uniform sampler2D uTable; uniform int uFirst;
#endif
invariant gl_Position;
#ifdef DEPTH
uniform mat4 uLight;
#else
${LIGHT}
uniform float uNight; out vec2 vUv; out vec3 vTint;
#ifndef CARS
/** Which share of its windows each building has lit, and how bright a lit room and a lit shop are. */
uniform sampler2D uLit; uniform vec2 uPane;
#endif
#ifdef ROOMS
out float vSky;
#endif
 flat out float vLayer; out vec3 vGlow;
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
#ifdef ROOMS
  vSky = float(aSky.x) / 255.;
#endif
  float shine = aShine;
#ifndef CARS
  // Roofs, kerbs and streets, but no floor: only where most of the sky is seen.
  if (uWet + uWhite > .01) { float up = smoothstep(.6, .95, n.y) * smoothstep(.55, .85, float(aSky.x) / 255.); tint = mix(tint * (1. - .42 * uWet * up), vec3(.68, .71, .76), uWhite * up); shine = max(shine, uWet * up * .3 * (1. - uWhite)); }
#endif
  light(p, n, float(aSky.x) / 255., shine); vUv = aUv / 1024.; vTint = tint; vLayer = float(aSky.y); vGlow = tint * aTint.a * uNight; gl_Position = uViewProj * vec4(p, 1.);
#ifndef CARS
  // A pane carries a number of its own and its building's instead of a place in a picture. 0 is never lit.
  if (aSky.y == 253u) { int at = int(aUv.y); float seed = aUv.x / 65535., other = fract(seed * 17.37), shop = step(.5, aTint.a), on = seed > 0. ? step(seed, texelFetch(uLit, ivec2(at & 127, at >> 7), 0).r * .8) : 0.; vGlow = mix(vec3(1., .72, .43), vec3(.88, .94, 1.), max(step(.86, other), shop * step(.5, other))) * (on * mix(uPane.x, uPane.y, shop) * (.6 + .8 * fract(seed * 41.71))); }
#endif
#endif
}`;
const townFragment = `${SHADE}
uniform sampler2DArray uWalls; in vec2 vUv; in vec3 vTint; flat in float vLayer; in vec3 vGlow;
void main() {
  vec3 base = vTint;
#ifndef CARS
  vec3 wall = texture(uWalls, vec3(vUv, min(vLayer, 60.))).rgb * 2.857; base *= vLayer < 200. ? wall : vec3(1.);
#endif
#ifdef PANE
  // A pane one can look through: a little dirt, and the sky in it when seen at a slant.
  color = show(base * vAmb * vKeep + vShine * 1.4 * vKeep + vAir + vGlow * vKeep); color.a = clamp(.16 + dot(vShine, vec3(.33)) * uExposure * 2.2, 0., .92);
#else
  color = show(lit(base) + vGlow * vKeep);
#endif
}`;

const groundVertex = `
layout(location = 0) in vec4 aPos; layout(location = 1) in vec4 aNormal;
uniform vec3 uCorner; uniform float uSide;
${LIGHT}
out vec2 vUv;
void main() { vec3 p = vec3(aPos.x, aPos.y, aPos.z) + uCorner; vUv = aPos.xz / uSide; light(p, aNormal.xyz, aNormal.w, uWet * smoothstep(.93, .995, aNormal.y)); gl_Position = uViewProj * vec4(p, 1.); }`;
const groundFragment = `${SHADE}
uniform sampler2DArray uGround, uOpen; uniform float uLayer, uOpenLayer; uniform sampler2D uGrain; in vec2 vUv;
/** The second lookup is the only exception to the rule: without grain the ground at one's feet is a blur. */
void main() {
  // The foot of a wall, the ground under a roof and a narrow yard see less of the sky.
  float open = texture(uOpen, vec3(vUv, uOpenLayer)).r; vec3 base = texture(uGround, vec3(vUv, uLayer)).rgb * (texture(uGrain, vUv * 24.).r * 2.);
  vec3 shine = vec3(0.);
  // The first water turns level ground dark. More of it stands in the hollows and shows the sky.
  // Paving is grey, grass and earth have a colour. They drink the rain: dark, with hardly a glint.
  // Only what lies under a roof stays dry: a narrow yard sees little of the sky, but is as wet as the street.
  if (uWet > .01) {
    float out_ = smoothstep(.3, .45, open), w = min(uWet * (1.5 - .5 * uWet), 1.) * out_, most = max(base.r, max(base.g, base.b)), soil = smoothstep(.3, .55, (most - min(base.r, min(base.g, base.b))) / max(most, 1e-4));
    float pool = smoothstep(1.1 - .16 * uWet, 1.17 - .16 * uWet, texture(uGrain, vUv * 1.7).r + texture(uGrain, vUv * .39).r) * smoothstep(.15, .5, uWet) * (1. - .92 * soil) * out_;
    base *= (1. - .56 * w) * mix(vec3(1.), vec3(.52, .5, .46), pool * .8); shine = vShine * open * open * mix(.1 - .08 * soil, .75, pool) + glints(mix(.05, .012, pool)) * w * (1. - .85 * soil);
  }
  if (uWhite > .01) { float w = smoothstep(1. - uWhite, 1.35 - uWhite, texture(uGrain, vUv * 3.1).r * .75 + .3) * smoothstep(.35, .8, open); base = mix(base, vec3(.7, .73, .78), w); shine *= 1. - w; }
  color = show((base * (vAmb * open + lamps() * (open * .5 + .5) + vSun * sun() * min(1., open * 1.6)) + shine) * vKeep + vAir);
}`;
/** Land beyond the pictures: a colour at every corner. */
const farVertex = `
layout(location = 0) in vec3 aPos; layout(location = 1) in vec4 aNormal; layout(location = 2) in vec4 aTint; uniform vec3 uCorner;
${LIGHT}
out vec3 vTint; out vec2 vUv;
void main() { vec3 p = aPos + uCorner; light(p, aNormal.xyz, 1., 0.); vTint = mix(aTint.rgb * aTint.rgb * (1. - .42 * uWet), vec3(.7, .73, .78), min(1., uWhite * 1.3) * smoothstep(.8, .95, aNormal.y)); vUv = aPos.xz / 64.; gl_Position = uViewProj * vec4(p, 1.); }`;
const farFragment = `${SHADE}
in vec3 vTint; in vec2 vUv; uniform sampler2D uGrain; void main() { color = show(lit(vTint * (texture(uGrain, vUv * 24.).r * 2.))); }`;

/** Soldiers and the player. The pose is a row of a texture, the clothes are a row of another. */
const menVertex = `
layout(location = 0) in vec3 aPos; layout(location = 1) in uvec2 aBone; layout(location = 2) in vec3 aNormal; layout(location = 3) in float aSky; layout(location = 4) in float aMix; layout(location = 5) in uvec2 aKind; layout(location = 6) in float aWear; layout(location = 7) in vec2 aCloth; layout(location = 8) in float aHigh;
uniform sampler2D uTable, uPoses, uLive; uniform sampler2D uDress;
#ifdef DRAWS
uniform int uFirst[DRAWS];
#define FIRST uFirst[gl_DrawID]
#else
uniform int uFirst;
#define FIRST uFirst
#endif
#ifdef DEPTH
uniform mat4 uLight;
#else
${LIGHT}
out vec3 vTint;
#ifndef FAR
out vec2 vCloth; flat out int vMade;
#endif
#endif
mat3x4 bone(uint b, int f) { int x = int(b) * 3; if (f < 0) return mat3x4(texelFetch(uLive, ivec2(x, -1 - f), 0), texelFetch(uLive, ivec2(x + 1, -1 - f), 0), texelFetch(uLive, ivec2(x + 2, -1 - f), 0)); return mat3x4(texelFetch(uPoses, ivec2(x, f), 0), texelFetch(uPoses, ivec2(x + 1, f), 0), texelFetch(uPoses, ivec2(x + 2, f), 0)); }
void main() {
  int row = FIRST + gl_InstanceID; vec4 a = texelFetch(uTable, ivec2(0, row), 0), b = texelFetch(uTable, ivec2(1, row), 0); int f = int(b.z);
  mat3x4 m = bone(aBone.x, f);
#ifndef FAR
  if (aMix < .99) { mat3x4 o = bone(aBone.y, f); m = m * aMix + o * (1. - aMix); }
#endif
  vec4 rest = vec4(aPos * 2.730583, 1.); vec3 p = (rest * m) * abs(a.w);
  if (a.w < 0. && f < 0) {
    // Live bones have already turned. Catch only the hanging cloth.
    if (aBone.x != 30u && aBone.x != 31u) p.y = max(p.y, a.y + dot(b.xy, p.xz - a.xz) - .01);
    b.xy = vec2(1., 0.);
  } else {
    p = vec3(p.x * b.x + p.z * b.y, p.y, -p.x * b.y + p.z * b.x) + a.xyz;
    if (a.w < 0.) {
      float code = floor(b.w / 2048.); b.w = mod(b.w, 2048.);
      vec2 grade = (vec2(mod(code, 64.), floor(code / 64.)) - 32.) / 28.;
      p.y = max(p.y, a.y - .01) + dot(grade, p.xz - a.xz);
    }
  }
#ifdef DEPTH
  gl_Position = uLight * vec4(p, 1.);
#else
  vec3 n = vec4(aNormal, 0.) * m; n = normalize(vec3(n.x * b.x + n.z * b.y, n.y, -n.x * b.y + n.z * b.x));
  vec3 tint = texelFetch(uDress, ivec2(int(aKind.x), int(b.w)), 0).rgb; tint *= tint;
  uint k = aKind.y; float metal = k == 2u || k == 3u || k == 13u ? .85 : k == 1u ? .4 : 0.;
  // Mail is half shadow. Mud climbs from the feet, more on some than on others.
  if (k == 1u) tint *= .55; float mud = clamp((.62 - aHigh * 2.55 + aWear * .15) * 1.7, 0., .85) * texelFetch(uTable, ivec2(2, row), 0).x; tint = mix(tint, vec3(.082, .058, .036), mud);
  gLamps = ivec3(texelFetch(uTable, ivec2(2, row), 0).yzw);
#ifdef FAR
  gLamps.z = -1;
#endif
  light(p, n, aSky * .85 + .15, metal * (1. - mud)); vTint = tint * (1. - metal * .6);
#ifndef FAR
  vCloth = aCloth; vMade = aKind.x == 6u ? 100 : int(k);
#endif
  gl_Position = uViewProj * vec4(p, 1.);
#endif
}`;
const menFragment = `${SHADE}
in vec3 vTint;
#ifndef FAR
in vec2 vCloth; flat in int vMade; uniform sampler2D uGrain;
#endif
void main() {
  vec3 t = vTint;
#ifndef FAR
  // Close by, wool has folds and threads, mail has rings, and plate has scratches. Skin is only a little uneven.
  float broad = texture(uGrain, vCloth * 1.3).r, fine = texture(uGrain, vCloth * 9.).r;
  if (vMade == 1) { vec2 q = vCloth * 95.; q.x += floor(q.y) * .5; vec2 e = fract(q) - .5; t *= .45 + 1.1 * smoothstep(.5, .28, abs(length(e) - .3) * 3.2); } else if (vMade == 100) t *= .82 + broad * .24 + fine * .12; else t *= .34 + broad * .72 + fine * .6;
#endif
  color = show(lit(t));
}`;

/** Trees. Close ones are meshes, the rest are pictures of them that turn to the camera. */
const plantVertex = `
layout(location = 0) in vec3 aPos; layout(location = 1) in vec4 aNormal; layout(location = 2) in vec2 aUv; layout(location = 3) in vec4 aInfo; layout(location = 4) in float aGirth;
uniform sampler2D uTable; uniform int uFirst; uniform float uTime, uWind;
#ifdef DEPTH
uniform mat4 uLight;
#else
${LIGHT}
#endif
out vec2 vUv; flat out float vLayer;
void main() {
  int row = uFirst + gl_InstanceID; vec4 a = texelFetch(uTable, ivec2(0, row), 0), b = texelFetch(uTable, ivec2(1, row), 0); float c = cos(a.w), s = sin(a.w);
  vec3 p = aPos * vec3(b.x, b.y, b.x), n = normalize(aNormal.xyz);
#ifndef LEAF
  // As in the full material: a wide crown has no fat limbs, and a low tree no trunk like a grown one. The whole part of b.z says how much of it is left, see slim().
  p += normalize(aNormal.xyz / vec3(b.x, b.y, b.x)) * aGirth * (min(sqrt(b.x * b.y), b.x * (b.z < 1. ? 1. : floor(b.z) / 255.)) - b.x);
#endif
  p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c); n = vec3(n.x * c + n.z * s, n.y, -n.x * s + n.z * c);
  // Same walk clearance as the full vegetation material, also in the shadow pass.
  if (b.w > 0.) {
    float y = max(p.y, 0.), rise = 2.95 * max(0., 1. - y * b.w);
#ifdef LEAF
    p.y = y + rise;
#else
    p.y += rise * clamp(y * 2., 0., 1.);
#endif
  }
  p.xz += uWind * vec2(.8, .5) * p.y * p.y * .0016 * (sin(uTime * 1.3 + fract(b.z) * 40.) + 1.); p += a.xyz; vUv = aUv * UVS; vLayer = floor(aInfo.x * 255. + .5) - FIRST;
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
  // What hangs right before the lens makes room for it, as the whole plant does on the other levels (aside() in world/vegetation): from a boat in the reeds nothing else was seen. Leaves alone: bark that could be left out would be drawn without the early test of depth.
  if (smoothstep(.55, 1.25, 1. / gl_FragCoord.w) < fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))) discard;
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
const skyFragment = `in vec2 vAt; uniform vec4 uLens; uniform mat3 uTurn; uniform sampler2D uSky, uSky2; uniform vec4 uAir, uMist; uniform vec3 uGain, uFog, uFogSun, uSunDir; uniform float uHigh; layout(location = 0) out vec4 color;
void main() { vec3 d = normalize(uTurn * vec3((vAt) * uLens.xy, -1.)); float up = asin(clamp(d.y, -1., 1.)) * .63662; vec2 uv = vec2(atan(d.x, -d.z) * .159155 + .5, (up + .15) / 1.15);
  // The picture was toned for another exposure. Undone, corrected, and toned again.
  uv = clamp(uv, .001, .999); vec3 c = min(textureLod(uSky, uv, 0.).rgb, .985); c = .155 * c / (1.019 - c) * uGain.x; if (uGain.z > .004) { vec3 o = min(textureLod(uSky2, uv, 0.).rgb, .985); c = mix(c, .155 * o / (1.019 - o) * uGain.y, uGain.z); } 
  // The mist between here and there. Whoever stands in it sees the sky only overhead.
  float steep = max(d.y, .004), depth = (uMist.x * (max(uMist.y - uHigh, 0.) + 1.3 * max(uMist.y - uMist.w - uHigh, 0.)) + uAir.x * .35 / uAir.y) / steep, glow = max(dot(d, uSunDir), 0.); glow *= glow;
  c = mix(c, mix(uFog, uFogSun, glow * glow), 1. - exp(-depth)); color = vec4(c / (c + .155) * 1.019, 1.); }`;

/** Colours a side of the table with the film in it. With 48 it is 0.3 of 255 steps off on average. */
export const CURVE = 48;
/** The last pass: enlarges the picture, sharpens what the enlarging softened, and darkens the corners. The film is looked up in a table that is only made when the look of the mission changes: worked out for every dot it was more than half of this pass. */
const lastFragment = `in vec2 vAt; uniform sampler2D uPicture; uniform vec2 uPixel, uShare; uniform vec4 uFilm, uPull; uniform vec3 uGainBy, uShadows, uHighlights; uniform vec4 uTint; uniform float uCalm, uSeed; uniform int uPlain; uniform sampler3D uCurve; layout(location = 0) out vec4 color;
float luma(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }
/** The full game's own film: the same curve, contrast, colours of shade and sun, and the mission's grade. */
vec3 film(vec3 light) {
  // A picture pushed to blue keeps its warm lamps: pushed with it, firelight turns pink.
  light *= mix(uTint.rgb, luma(uTint.rgb) * vec3(1.04, 1.055, .724), smoothstep(1.8, 3.5, light.r / max(light.b, 1e-5)) * uTint.a);
  float near = max(luma(light), .0015); light *= pow(max(near / .5, 1.), -uPull.z) * pow(min(near / .06, 1.), -uPull.w);
  vec3 x = clamp((log2(max(mat3(.842479, .0423282, .0423757, .0784336, .8784686, .0784336, .0792237, .0791661, .879143) * light, 1e-10)) + 12.47393) / 16.5, 0., 1.), x2 = x * x, x4 = x2 * x2;
  vec3 y = max(x4 * x2 * 15.5 - x4 * x * 40.14 + x4 * 31.96 - x2 * x * 6.868 + x2 * .4298 + x * .1191 - .00232, 0.); y = pow(y, mix(vec3(uFilm.y), vec3(uFilm.x), smoothstep(.04, .34, y)) * 1.12);
  vec3 s = clamp(mat3(1.196879, -.0528969, -.0529716, -.0980209, 1.151903, -.0980435, -.0990297, -.0989612, 1.151074) * mix(vec3(luma(y)), y, uFilm.z * 1.12), 0., 1.); float b = luma(s);
  s = mix(s, vec3(.93, 1., 1.13) * b, smoothstep(.4, .03, b) * uPull.x); float warm = max(s.r - s.b, 0.) * uPull.y; s += vec3(warm * .06, warm * .01, warm * smoothstep(.4, .85, b) * .36);
  return s + uShadows * pow(1. - b, 3.) + uHighlights * b * b;
}
#ifdef BAKE
void main() { vec3 c = vec3(gl_FragCoord.xy - .5, uSeed) / (${CURVE}. - 1.) * 1.012; color = vec4(film(.155 * c / (1.019 - c)), 1.); }
#else
void main() { vec2 uv = min((vAt * .5 + .5) * uShare, uShare - uPixel); vec3 c = texture(uPicture, uv).rgb, l = texture(uPicture, uv - vec2(uPixel.x, 0.)).rgb, r = texture(uPicture, uv + vec2(uPixel.x, 0.)).rgb, u = texture(uPicture, uv + vec2(0., uPixel.y)).rgb, d = texture(uPicture, uv - vec2(0., uPixel.y)).rgb;
  vec3 lo = min(c, min(min(l, r), min(u, d))), hi = max(c, max(max(l, r), max(u, d))); c = clamp(c + (c * 4. - l - r - u - d) * .16, lo, hi);
  // Brighter or darker without leaving the scale the picture is kept in, which is also the scale of the table.
  c = min(c, 1.012) / 1.019; vec3 k = uGainBy * (1. - smoothstep(.35, .85, length(vAt * vec2(.5, .4))) * uFilm.w); c = k * c / (1. + (k - 1.) * c) * 1.019;
  if (uPlain == 0) c = texture(uCurve, min(c, 1.012) / 1.012 * ((${CURVE}. - 1.) / ${CURVE}.) + .5 / ${CURVE}.).rgb; else c = .155 * c / (1.019 - min(c, 1.012));
  float grain = fract(sin(dot(gl_FragCoord.xy + uSeed, vec2(12.9898, 78.233))) * 43758.5453) - .5, b = luma(c); color = vec4(c + grain * (uCalm * .028 * (b * (1. - b) * 2.4 + .12) + .004), 1.); }
#endif`;
/** How bright the picture is at sixty spots, ten across and six up. Each is the mean of a patch, as a power of two in two bytes. */
const meterFragment = `uniform sampler2D uPicture; uniform vec2 uShare; layout(location = 0) out vec4 color;
void main() { vec2 cell = floor(gl_FragCoord.xy); float sum = 0.; for (int i = 0; i < 16; i++) { vec3 c = min(textureLod(uPicture, (cell + (vec2(i & 3, i >> 2) + .5) / 4.) / vec2(10., 6.) * uShare, 0.).rgb, .985); c = .155 * c / (1.019 - c); sum += dot(c, vec3(.2126, .7152, .0722)); }
  float v = clamp((log2(max(sum / 16., 1e-4)) + 14.) / 18., 0., .9999) * 256.; color = vec4(floor(v) / 255., fract(v), 0., 1.); }`;
/** A soft dark spot under feet and cars, where the shadow map is too coarse or there is no sun. */
const spotVertex = `
layout(location = 0) in vec4 aPlace; uniform mat4 uViewProj; out vec3 vAt3;
void main() { vec2 k = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1)) * 2. - 1.; vAt3 = vec3(k, 1.); gl_Position = uViewProj * vec4(aPlace.x + k.x * aPlace.w, aPlace.y + .03, aPlace.z + k.y * aPlace.w, 1.); }`;
const spotFragment = `in vec3 vAt3; layout(location = 0) out vec4 color; void main() { float d = max(0., 1. - dot(vAt3.xy, vAt3.xy)); color = vec4(0., 0., 0., d * .42); }`;

/** Rivers, ponds and the lake: the sky in it at a slant, brown green below, and ripples that run with the wind. */
const waterVertex = `
layout(location = 0) in vec4 aPos; uniform vec3 uCorner;
${LIGHT}
out vec3 vAt; out float vDeep;
void main() { vec3 p = aPos.xyz + uCorner; light(p, vec3(0., 1., 0.), 1., 0.); vAt = p; vDeep = aPos.w; gl_Position = uViewProj * vec4(p, 1.); }`;
const waterFragment = `${SHADE}
in vec3 vAt; in float vDeep; uniform sampler2D uGrain; uniform float uTime;
void main() {
  vec2 a = vAt.xz * .11 + vec2(uTime * .02, uTime * .013), b = vAt.xz * .037 - vec2(uTime * .011, -uTime * .017); vec3 n = normalize(vec3((texture(uGrain, a).r + texture(uGrain, b).r - 1.) * .9, 1., (texture(uGrain, a.yx + .4).r + texture(uGrain, b.yx + .7).r - 1.) * .9));
  vec3 to = normalize(vAt - uEye), r = reflect(to, n); float edge = 1. - max(-dot(to, n), 0.); edge = .03 + .97 * edge * edge * edge * edge * edge; float spot = pow(max(dot(r, uSunDir), 0.), 180.);
  vec3 c = vec3(.05, .055, .035) * (vAmb + lamps() + vSun * sun()) * (1. - edge) + mix(uSkySide, uSkyUp, clamp(r.y, 0., 1.)) * uMirror * edge + uSun * spot * 6. * sun();
  color = show(c * vKeep + vAir); color.a = clamp(.35 + vDeep * .9 + edge, 0., .97) * smoothstep(0., .12, vDeep);
}`;
/** Marks on walls and ground: holes, cracks, blood, soot, mud. Flat pictures made of noise, lying a finger's breadth above what they are on. */
const markVertex = `
layout(location = 0) in vec4 aAt; layout(location = 1) in vec4 aTurn; layout(location = 2) in vec4 aWhat;
${LIGHT}
out vec2 vUv; flat out vec4 vWhat;
vec3 turn(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main() { vec2 k = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1)) * 2. - 1.; vec3 n = turn(aTurn, vec3(0., 0., 1.)), p = aAt.xyz + turn(aTurn, vec3(k, 0.)) * aAt.w + n * .012; float far = length(aAt.xyz - uEye); p += (uEye - p) * .004;
  light(p, n, .9, aWhat.x == 2. || aWhat.x == 3. || aWhat.x > 6. ? .35 : 0.); vUv = k; vWhat = aWhat; gl_Position = aAt.w * 260. < far || aAt.w <= 0. ? vec4(2., 2., 2., 1.) : uViewProj * vec4(p, 1.); }`;
const markFragment = `${SHADE}
in vec2 vUv; flat in vec4 vWhat; uniform sampler2D uGrain;
void main() {
  float r = length(vUv), k = vWhat.x; vec2 s = vec2(vWhat.y * .137, vWhat.y * .311); float n = texture(uGrain, vUv * .11 + s).r, m = texture(uGrain, vUv * .4 + s.yx).r, a; vec3 c;
  if (k == 0.) { float hole = smoothstep(.3, .2, r + (m - .5) * .25); a = max(hole * .95, smoothstep(.95, .3, r + (m - .5) * 1.1) * .55); c = mix(vec3(.34, .31, .28), vec3(.012), hole); }
  else if (k == 1.) { float t = atan(vUv.y, vUv.x) * 1.6 + vWhat.y, line = abs(fract(t + (m - .5) * .5) - .5); a = smoothstep(.09, .02, line * r) * smoothstep(1., .5, r) * .8; c = vec3(.03); }
  else if (k == 2. || k == 3.) { a = smoothstep(.62, .5, r * (k == 3. ? 1. : 1.5) + (n - .5) * 2.4 + (m - .5) * (k == 3. ? .6 : 1.4)) * smoothstep(1., .9, r) * .93; c = vec3(.09, .005, .0035); }
  else if (k > 6.) {
    // Thrown along it, run down, dragged: its way is upwards in the picture.
    float v = vUv.y * .5 + .5; c = vec3(.09, .005, .0035);
    if (k == 7.) { float f = vUv.x / (.16 + .62 * v), d = texture(uGrain, vUv * vec2(.62, .24) + s).r; a = smoothstep(0., .08, (d - .5) * 2. + (n - .5) * .8 + .34 * (1. - f * f) - .5 * v) * smoothstep(1., .8, abs(f)) * smoothstep(1., .8, v) * .93; }
    else if (k == 8.) { float x = vUv.x * 5.5, id = floor(x), h = fract(sin(id * 12.9 + vWhat.y) * 437.58); a = smoothstep(.14, .09, abs(fract(x) - .5 + (n - .5) * .3)) * step(1. - v, h * h * .9) * step(abs(id + .5), 1.6) * .9; }
    else { float d = texture(uGrain, vUv * vec2(.55, .05) + s).r; a = smoothstep(0., .3, (d - .5) * 1.6 + .5 - v * .6) * smoothstep(0., .25, .5 * (1. - .35 * v) + (n - .5) * .7 - abs(vUv.x)) * smoothstep(0., .12, v) * smoothstep(1., .7, v) * .88; }
  }
  else if (k == 5.) { a = smoothstep(.8, .4, r + (n - .5) * 1.8) * .8; c = vec3(.075, .052, .034); }
  else { a = smoothstep(1., .15, r + (n - .5) * 1.1) * .86; c = vec3(.014, .012, .011); }
  a *= clamp(vWhat.z, 0., 1.); if (a < .02) discard; color = vec4(show(lit(c)).rgb, a);
}`;

/** Rain (0), its splashes (1) and snow (2): cards around the camera, each worked out from its number and the time. No buffers. */
const fallVertex = `
uniform int uKind; uniform sampler2D uRoofs; /** Wind, time, and how many metres high a pixel is at a distance of one. */ uniform vec4 uFall;
${LIGHT}
out vec2 vAt; out vec4 vLook;
float dice(float n) { uint x = uint(gl_InstanceID) * 1973u + uint(n) * 9277u + 26699u; x = (x << 13u) ^ x; x = x * (x * x * 15731u + 789221u) + 1376312589u; return float(x & 0xffffffu) / 16777216.; }
float roof(vec2 p) { ivec2 c = ivec2(floor(p)) & 31; return texelFetch(uRoofs, c, 0).r; }
void main() {
  const vec3 BOX = vec3(26., 15., 26.); vAt = vec2(gl_VertexID & 1, gl_VertexID >> 1); vec2 q = vAt - .5; float t = uFall.z; vec3 p, at, way = vec3(0., 1., 0.), seed = vec3(dice(1.), dice(2.), dice(3.)) * BOX; float long_, wide, a; bool out_;
  if (uKind == 1) {
    float beat = t * (dice(6.) * 1.2 + 2.6) + dice(7.) * 9., age = fract(beat), turn = mod(floor(beat), 4096.); p.xz = (vec2(dice(turn + 17.), dice(turn + 5011.)) - .5) * 17. + uEye.xz; p.y = roof(p.xz); out_ = abs(p.y - uEye.y) > 9.;
    long_ = (age * .05 + .018) * (dice(8.) * .8 + .6); wide = long_ * 1.7; p.y += long_ * .5; a = 1. - age;
  } else {
    vec3 fall = uKind == 0 ? vec3(uFall.x * .9, -8.5 - dice(4.) * 3., uFall.y * .9) : vec3(uFall.x * .7, -.8 - dice(8.) * .6, uFall.y * .7);
    p = seed + fall * t; if (uKind == 2) p += vec3(sin(t * (dice(4.) + .6) + dice(5.) * 6.), 0., cos(t * (dice(6.) + .5) + dice(7.) * 6.)) * .22;
    p = (fract((p - uEye) / BOX + .5) - .5) * BOX + uEye; out_ = roof(p.xz) > p.y; float far = length(p - uEye);
    if (uKind == 0) { way = normalize(fall); long_ = dice(5.) * .4 + .34; wide = .0056; a = smoothstep(.7, 3.2, far); } else { float r = dice(9.); long_ = wide = max(r * r * .02 + .011, far * 2.6 * uFall.w) * 2.; a = smoothstep(.4, 1.4, far); }
  }
  vec3 to = uEye - p; float far = length(to); wide = max(wide, far * 1.4 * uFall.w); at = p + normalize(cross(way, to)) * q.x * wide + way * q.y * long_;
  // Falling water catches light from all round, and a headlight from anywhere.
  light(p, normalize(to), 1., 0.); vLook = vec4(uSkySide * .5 + uSkyUp * .35 + vAmb * .35, a); gl_Position = out_ ? vec4(2., 2., 2., 1.) : uViewProj * vec4(at, 1.);
}`;
const fallFragment = `
precision highp int;
in vec2 vAt; in vec4 vLook; in vec3 vAir; in float vKeep; uniform int uKind; uniform float uRain; ${BLOCKS}
layout(location = 0) out vec4 color;
void main() {
  vec3 c = max((vLook.rgb * vKeep + vAir) * uExposure, 0.); float a;
  if (uKind == 0) { float e = abs(vAt.y - .5) * 2.; a = (uRain * .14 + .12) * (1. - e * e * e); }
  else if (uKind == 1) { float x = abs(vAt.x - .5), rise = pow(x * 2., .7) * .85; a = smoothstep(.24, .04, abs(vAt.y - rise)) * smoothstep(.5, .42, x) * (uRain * .3 + .2); }
  else a = smoothstep(.5, .15, length(vAt - .5)) * .8;
  color = vec4(c / (c + .155) * 1.019, a * vLook.a);
}`;

export const SHADERS = {
  fall: [fallVertex, fallFragment, {}],
  water: [waterVertex, waterFragment, {}], pane: [townVertex, townFragment, { PANE: 1 }], marks: [markVertex, markFragment, {}],
  town: [townVertex, townFragment, { FINE: 1, ROOMS: 1 }], townLamps: [townVertex, townFragment, { FINE: 1 }], townBare: [townVertex, townFragment, { FINE: 1, BARE: 1 }], cars: [townVertex, townFragment, { CARS: 1 }], ground: [groundVertex, groundFragment, { FINE: 1 }], groundBare: [groundVertex, groundFragment, { FINE: 1, BARE: 1 }], land: [farVertex, farFragment, { FINE: 1 }],
  men: [menVertex, menFragment, { PICKED: 1, WHO: '1.' }], menFar: [menVertex, menFragment, { FAR: 1, PICKED: 1, WHO: '1.' }],
  bark: [plantVertex, plantFragment, { UVS: '16.', FIRST: '0.' }], leaf: [plantVertex, plantFragment, { LEAF: 1, UVS: '16.', FIRST: '16.' }], cards: [cardVertex, cardFragment, {}],
  sky: [skyVertex, skyFragment, {}], last: [skyVertex, lastFragment, {}], curve: [skyVertex, lastFragment, { BAKE: 1 }], meter: [skyVertex, meterFragment, {}], spots: [spotVertex, spotFragment, {}],
  townDepth: [townVertex, DEPTH, { DEPTH: 1 }], carsDepth: [townVertex, DEPTH, { DEPTH: 1, CARS: 1 }], menDepth: [menVertex, DEPTH, { DEPTH: 1, FAR: 1 }],
  barkDepth: [plantVertex, plantDepth, { DEPTH: 1, UVS: '16.', FIRST: '0.' }], leafDepth: [plantVertex, plantDepth, { DEPTH: 1, LEAF: 1, UVS: '16.', FIRST: '16.' }],
  barkPicture: [plantVertex, plantPicture, { DEPTH: 1, UVS: '16.', FIRST: '0.' }], leafPicture: [plantVertex, plantPicture, { DEPTH: 1, LEAF: 1, UVS: '16.', FIRST: '16.' }],
} as const satisfies Record<string, readonly [string, string, Record<string, number | string>]>;
export type ShaderName = keyof typeof SHADERS;
