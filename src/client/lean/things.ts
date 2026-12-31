import palette from '../world/buildings/palette.json' with { type: 'json' };
import { LIGHT, SHADE } from './shaders.ts';

/**
 * Kinds of things that need more than a colour. The full renderer has a shader for each; here they are variants of one, and each reads the
 * same attributes as the original. The number is the KIND the shader is built for.
 */
export const KIND = { plain: 0, smoke: 1, spark: 2, plume: 3, burst: 4, fireball: 5, dust: 6, flame: 7, steam: 8, cloth: 9, car: 10, carGlass: 11, carShade: 12, glow: 13, skin: 14, hair: 15, wall: 16, breath: 17, puff: 18, banner: 19, hole: 20, arrow: 21, sigh: 22, prop: 23, rank: 24, beam: 25 } as const;
export type Kind = (typeof KIND)[keyof typeof KIND];

/** Materials that need nothing but their name. Everything else says it in `userData.lean`. */
export const BY_NAME: Record<string, Kind> = { particles: KIND.smoke, 'hot particles': KIND.spark, glare: KIND.spark };
/** The same for things whose material has no name. */
export const BY_THING: Record<string, Kind> = { breath: KIND.sigh };

const METRES = palette.layers.map((l) => ((l as { metres?: number }).metres ?? 1).toFixed(3));
const VERTEX = `
#if KIND == 16
const float METRES[${METRES.length}] = float[](${METRES.join(', ')});
#endif
layout(location = 0) in vec4 aPos; layout(location = 1) in vec4 aNormal; layout(location = 2) in vec2 aUv; layout(location = 3) in vec4 aColor; layout(location = 4) in vec4 aJoint; layout(location = 5) in vec4 aWeight;
layout(location = 6) in mat4 aPlace; layout(location = 10) in vec3 aTint; layout(location = 11) in vec4 aA; layout(location = 12) in vec4 aB; layout(location = 13) in vec3 aC;
uniform mat4 uModel;
#ifdef DEPTH
uniform mat4 uLight;
#else
#define WHO 1.
${LIGHT}
#endif
uniform sampler2D uBones, uMorphs; uniform mat4 uBind, uUnbind; uniform int uMorphRows, uMorphCount; uniform vec4 uMorphA; uniform vec2 uMorphB;
uniform vec4 uColor; uniform vec2 uPower; uniform vec3 uShine, uEmit, uRight, uUp; uniform float uSide, uAdditive;
#if KIND >= 10 && KIND <= 12 || KIND == 20 || KIND == 21
uniform sampler2D uRows, uRig, uLooks; uniform int uLive;
#endif
out vec4 vTint; out vec2 vUv, vUv2; out vec3 vGlow;
#if KIND == 19
uniform float uTime;
#endif
flat out float vLayer; out vec4 vExtra;
mat4 joint(float i) { int r = int(i + .5); return mat4(texelFetch(uBones, ivec2(0, r), 0), texelFetch(uBones, ivec2(1, r), 0), texelFetch(uBones, ivec2(2, r), 0), texelFetch(uBones, ivec2(3, r), 0)); }
void main() {
  vec3 p = aPos.xyz, n = aNormal.xyz; vec4 tint = vec4(1.); float shine = uShine.x * uShine.x * (.35 + .65 * uShine.y); vGlow = uEmit; vUv = aUv; vUv2 = aUv; vLayer = 255.; vExtra = vec4(0.);
#ifdef MORPH
  for (int k = 0; k < uMorphCount; k++) { float w = k < 4 ? uMorphA[k] : uMorphB[k - 4]; if (abs(w) > .003) p += w * texelFetch(uMorphs, ivec2(gl_VertexID & 1023, (gl_VertexID >> 10) + k * uMorphRows), 0).xyz; }
#endif
#ifdef SKIN
  mat4 b = joint(aJoint.x) * aWeight.x; if (aWeight.y > 0.) b += joint(aJoint.y) * aWeight.y; if (aWeight.z > 0.) b += joint(aJoint.z) * aWeight.z; if (aWeight.w > 0.) b += joint(aJoint.w) * aWeight.w;
  b /= max(dot(aWeight, vec4(1.)), 1e-4); p = (uUnbind * (b * (uBind * vec4(p, 1.)))).xyz; n = mat3(b) * n;
#endif
#ifdef VCOLOR
  tint = aColor;
#endif
#ifdef PIECE
  // A loose piece of a house: colour, layer and true size per piece. The texture lies along its flattest side.
  { vec3 q = p * aB.xyz, a = abs(n); vLayer = aA.a; vUv = (a.x > max(a.y, a.z) ? q.zy : a.y > a.z ? q.xz : q.xy) * .5 + aA.x * 9.;
    // Where it broke it shows its inside, which has no picture. Dirty from the fall, and small ones are dirt all over: see world/buildings/debris.ts.
    float dirt = smoothstep(.05, .22, length(aB.xyz)) * .5 + .5; tint = vec4(aA.rgb * .82 * dirt, 1.); vExtra = vec4(aColor.rgb * dirt, aColor.a); }
#endif
#ifdef FINISH
  shine = (1. - aC.x) * (1. - aC.x) * (.35 + .65 * aC.y); vGlow += tint.rgb * aC.z;
#endif
#if KIND == 6
  { float c = cos(aColor.w), s = sin(aColor.w); vec2 q = vec2(p.x * c - p.y * s, p.x * s + p.y * c) * aA.w; p = aA.xyz + uRight * q.x + uUp * q.y; tint = vec4(vec3(.62, .57, .5) * aColor.z, 1.); vExtra.x = aColor.x; n = uSunDir; }
#endif
#if KIND == 3
  vExtra = aA; tint = vec4(aB.xyz, 1.);
#endif
#if KIND == 4 || KIND == 5
  vExtra = aA; tint = vec4(aB.xyz, aC.z); vUv2 = aC.xy;
#endif
#if KIND == 17
  p = aA.xyz + (uRight * p.x * .38 + uUp * p.y * .28) * (aA.w + .36); tint = vec4(.73, .76, .8, (1. - aA.w) * smoothstep(0., .15, aA.w) * .16); n = uSunDir;
#elif KIND == 18
  { float a = aB.x * 6.283; vec2 k = p.xy * aA.w; k = vec2(k.x * cos(a) - k.y * sin(a), k.x * sin(a) + k.y * cos(a)); p = aA.xyz + (aB.y > .5 ? vec3(k.x, 0., k.y) : uRight * k.x + uUp * k.y); tint = aColor; vExtra = aB; n = uSunDir; }
#elif KIND == 19
  // Cloth on a pole: waves run out to its free end, which hangs when the wind lets go of it.
  { float x = p.x, a = uTime * 5.1 + aA.x, slow = sin(uTime * .7 + aA.x) * .5 + .5, way = x * 7.5 - a; float wave = (sin(way) * .085 + sin(x * 13. - a * 1.45 + p.y * 2.4) * .034) * pow(x, .8);
    float X = (x * mix(.86, .97, slow) + p.y * .05 * x) * 1.5 * aA.z, Y = (p.y - x * x * mix(.42, .08, slow)) * aA.z, Z = wave * aA.z, c = cos(aB.w), s = sin(aB.w); p = aB.xyz + vec3(X * c + Z * s, Y, Z * c - X * s); float lean = -cos(way) * .5; n = normalize(vec3(lean * c + s, .1, c - lean * s)); vUv.y = (vUv.y + 3. - aA.y) / 4.; }
#elif KIND == 20 || KIND == 21
  // Holes and arrows ride along on whatever part of a car they hit.
  { vec3 k = normalize(aB.xyz), side = normalize(cross(k, abs(k.y) > .9 ? vec3(1., 0., 0.) : vec3(0., 1., 0.))), up = cross(side, k); int row = int(aA.w + .5), o = uLive == 1 ? 16 + int(aB.w) * 7 : 5;
#if KIND == 20
    vec3 l = aA.xyz + (side * p.x + up * p.y) * fract(aB.w) + k * .004; vUv2 = p.xy; n = k;
#else
    vec3 l = aA.xyz + side * p.x + k * p.y + up * p.z; n = up;
#endif
    vec4 a = texelFetch(uRows, ivec2(o, row), 0), b = texelFetch(uRows, ivec2(o + 1, row), 0), c = texelFetch(uRows, ivec2(o + 2, row), 0), q = vec4(l, 1.); p = vec3(dot(a, q), dot(b, q), dot(c, q)); n = vec3(dot(a.xyz, n), dot(b.xyz, n), dot(c.xyz, n)); if (uLive == 1 && texelFetch(uRows, ivec2(o + 6, row), 0).x >= 100.) p = vec3(0., -9999., 0.); }
#elif KIND == 7 || KIND == 8
  // Upright pictures that turn to the lens. The height is the scale of the thing.
#ifdef INSTANCED
  vec3 at = aA.xyz; float h = abs(aA.w) * 1.75;
#else
  vec3 at = uModel[3].xyz; float h = length(uModel[1].xyz);
#endif
  { vec3 to = uEye - at; vec3 side = normalize(vec3(to.z, 0., -to.x));
    p = at + side * p.x * h * (KIND == 7 ? (aUv.x > 1.5 ? .62 : .62 + .58 * smoothstep(.45, 1.6, h)) : 1.) + vec3(0., p.y * h, 0.);
    vExtra = vec4(at.x * 3.7 + at.z * 2.3, h, 0., 0.); n = vec3(0., 1., 0.); }
#elif KIND == 25
  // The path of a lamp through dirty air: the cone as a sheet through its middle that turns to the lens. Along it 0 at the lamp, 1 at the end.
  { vec3 axis = normalize(uModel[1].xyz), side = normalize(cross(axis, uModel[3].xyz - uEye)); float wide = length(p.xz), across = aUv.x * 2. - 1.; vExtra = vec4(wide, abs(dot(axis, normalize((uModel * vec4(0., p.y, 0., 1.)).xyz - uEye))), 0., 0.); vUv2 = vec2(across, p.y < -.001 ? 1. : 0.); p = (uModel * vec4(0., p.y, 0., 1.)).xyz + side * across * wide; n = vec3(0., 1., 0.); }
#elif KIND == 24
  // A man of the far ranks: an outline that turns to the lens, with what he carries over it. The colours of his cloth in whole steps, those of his house in what is left.
  { float l = (p.y + 1.45) * aB.z, load = floor(aB.y / 16.), body = aB.y - load * 16., row = floor(load / 8.); n = vec3(-uRight.z, .18, uRight.x); p = aA.xyz + uRight * p.x * aColor.w + vec3(0., l * (1. - aA.w) + aA.w * .18, 0.) + vec3(uRight.z, 0., -uRight.x) * (l - .9) * aA.w;
    float plane = floor(aB.x / 8.); vec2 grade = (vec2(mod(plane, 256.), floor(plane / 256.)) - 128.) * .01;
    p.y += aA.w * dot(p.xz - aA.xz, grade);
    vUv = (aUv + vec2(mod(aB.x, 8.), 9. - body)) / vec2(8., 10.); vUv2 = (aUv + vec2(load - row * 8., 1. - row)) / vec2(8., 10.); tint = vec4(floor(aColor.rgb) / 255., aB.w); vExtra = vec4(fract(aColor.rgb), 0.); }
#elif KIND >= 10 && KIND <= 12
  {
    int row = int(aA.x + .5);
#if KIND == 12
    vec4 u = aB; p = vec3(p.x * 2. * (u.x + .45), .035, p.z * 2. * (u.y + .45) + u.z); tint = vec4(0., 0., 0., u.w); vUv2 = aUv * 2. - 1.; vec4 q = vec4(p, 1.); int o = uLive == 1 ? 16 : 5;
    p = vec3(dot(texelFetch(uRows, ivec2(o, row), 0), q), dot(texelFetch(uRows, ivec2(o + 1, row), 0), q), dot(texelFetch(uRows, ivec2(o + 2, row), 0), q)); n = vec3(0., 1., 0.);
#else
    int part = int(aColor.w * 255. + .5), mat_ = int(aColor.x * 255. + .5); p *= 16.; n = normalize(n); vec3 rest = p, own = n; float gone = 0.;
    if (mat_ != 5 && mat_ != 6 && texelFetch(uRows, ivec2(8, row), 0).w > 0.) for (int i = 0; i < 4; i++) {
      vec4 d = texelFetch(uRows, ivec2(8 + i, row), 0); if (d.w <= .001) continue; vec3 q = p - d.xyz; float t = min(length(q) / d.w, 1.), soft = 1. - t * t; vec3 inward = normalize(vec3(0., .62, clamp(d.z, -1.1, 1.1)) - d.xyz);
      p += inward * d.w * .3 * soft * soft * (.85 + .3 * sin(q.x * 17. + q.y * 23. + q.z * 13.)); n = normalize(n + vec3(sin(q.y * 29.), sin(q.z * 23.), sin(q.x * 27.)) * soft * .22);
    }
    vec4 q = vec4(p, 1.);
    if (uLive == 1) {
      int o = 16 + part * 7; vec4 a = texelFetch(uRows, ivec2(o, row), 0), b2 = texelFetch(uRows, ivec2(o + 1, row), 0), c = texelFetch(uRows, ivec2(o + 2, row), 0); gone = texelFetch(uRows, ivec2(o + 6, row), 0).x;
      p = vec3(dot(a, q), dot(b2, q), dot(c, q)); n = vec3(dot(a.xyz, n), dot(b2.xyz, n), dot(c.xyz, n));
    } else {
      gone = texelFetch(uRows, ivec2(12 + part / 4, row), 0)[part & 3]; int model = int(texelFetch(uRows, ivec2(4, row), 0).w / 4.); vec4 hinge = texelFetch(uRig, ivec2(part * 2, model), 0); int lead = int(floor(hinge.w + .5)), which = lead >= 0 ? lead : part;
      float swing = lead >= 0 ? texelFetch(uRows, ivec2(12 + lead / 4, row), 0)[lead & 3] : KIND == 11 ? 0. : gone;
      if (swing >= 100.) gone = 100.; else if (abs(swing) > .001) { vec3 at = texelFetch(uRig, ivec2(which * 2, model), 0).xyz, k = texelFetch(uRig, ivec2(which * 2 + 1, model), 0).xyz; float s = sin(swing), c = cos(swing); vec3 v = p - at; p = v * c + cross(k, v) * s + k * dot(k, v) * (1. - c) + at; n = n * c + cross(k, n) * s + k * dot(k, n) * (1. - c); }
      q = vec4(p, 1.); vec4 a = texelFetch(uRows, ivec2(5, row), 0), b2 = texelFetch(uRows, ivec2(6, row), 0), c = texelFetch(uRows, ivec2(7, row), 0); p = vec3(dot(a, q), dot(b2, q), dot(c, q)); n = vec3(dot(a.xyz, n), dot(b2.xyz, n), dot(c.xyz, n));
    }
    if (gone >= 100.) p = vec3(0., -9999., 0.);
    vec4 paint = texelFetch(uRows, ivec2(0, row), 0), second = texelFetch(uRows, ivec2(1, row), 0), grime = texelFetch(uRows, ivec2(2, row), 0), lamps = texelFetch(uRows, ivec2(3, row), 0), misc = texelFetch(uRows, ivec2(4, row), 0);
    vec4 base = texelFetch(uLooks, ivec2(mat_, 0), 0); vec3 c = base.rgb; float up = own.y, low = smoothstep(.75, .25, rest.y);
    if (mat_ < 2) { vec3 o = mat_ == 0 ? paint.rgb : second.rgb; float tired = paint.w * (smoothstep(.35, .95, up) * .85 + .15) * .8; c = mix(o, o * .72 + dot(o, vec3(.3, .5, .2)) * .16 + .05, tired); shine = .3 * (1. - tired); } else shine = (1. - base.w) * (1. - base.w) * .9;
    if (mat_ == 14) c = vec3(.4); float metal = mat_ < 3 ? .8 : 0.;
    float rust = smoothstep(.2, .75, second.w + low * second.w * .4 + grime.w * .5) * metal, dust = clamp((grime.y * (smoothstep(-.1, .9, up) * .42 + low * .62 + .08)) * .85, 0., .8), mud = smoothstep(0., .3, grime.x * 1.25 - rest.y * .72 - .1) * step(.01, grime.x);
    c = mix(c, vec3(.115, .042, .017), rust); c = mix(c, vec3(.05, .045, .042), grime.w * .7); c = mix(c, vec3(.27, .218, .15), dust * .78); c = mix(c, vec3(.08, .053, .031), mud * .9); shine *= 1. - max(max(rust, dust), max(mud, grime.w));
    tint = vec4(c * (aColor.y * .45 + .55), 1.); float left = step(rest.x, 0.), front = step(rest.z, 0.), blink = mix(lamps.w, lamps.z, left);
    // Lamps: 20 and 25 in front, 21 and 26 behind, 22 and 27 to the side.
    if (mat_ == 20 || (mat_ == 25 && front > .5)) vGlow = vec3(1., .86, .66) * lamps.x * (mat_ == 20 ? 60000. : 1700.); else if (mat_ == 21 || mat_ == 26) vGlow = vec3(1., .035, .02) * lamps.y * (mat_ == 21 ? 9000. : 2600.); else if (mat_ == 22 || mat_ == 27) vGlow = vec3(1., .36, .04) * blink * 5000.;
#if KIND == 11
    tint = mat_ == 24 ? vec4(.012, .017, .016, .42) : mat_ == 26 ? vec4(.42, .012, .01, .8) : mat_ == 27 ? vec4(.55, .17, .01, .8) : vec4(.3, .3, .3, .2); tint = mix(tint, vec4(.2, .17, .12, .6), grime.y * .4); shine = 1.;
#endif
#endif
  }
#else
#ifdef INSTANCED
  p = (aPlace * vec4(p, 1.)).xyz; n = mat3(aPlace) * n; tint.rgb *= aTint;
#endif
#if KIND == 22
  vExtra = aA;
#elif KIND == 23
  // Furniture: which picture, metal, how open it lies, and whose current makes it glow.
  tint = vec4(aColor.rgb * aColor.rgb * 4. * mix(.5, 1., aA.z), 1.); vLayer = floor(aA.x * 255. + .5); shine = aA.y * .5; { int f = int(aA.w * 255. + .5); vExtra.x = aColor.a * aColor.a * 1200. * (((f & 1) > 0 ? uPower.x : 0.) + ((f & 2) > 0 ? uPower.y : 0.) + ((f & 32) > 0 ? 1. : 0.)); }
#endif
#if KIND != 6 && KIND != 24 && (KIND < 17 || KIND >= 22)
  p = (uModel * vec4(p, 1.)).xyz; n = mat3(uModel) * n;
#endif
#endif
#if KIND == 9 || KIND == 14 || KIND == 15
  // Players: their colours are stored as they look on screen.
  tint = vec4(pow(aColor.rgb, vec3(2.2)), 1.); vExtra = aA; vUv2 = aUv; shine = KIND != 14 ? .03 : abs(aA.x * 255. - 14.) < .5 && aA.y > .3 ? 0. : .16 * smoothstep(.01, .12, tint.r) + .01; // none on teeth between closed lips nor on the scalp
#endif
#if KIND == 16
  // Walls of the game's own houses, on their way somewhere.
  { int l = int(aColor.w * 255. + .5); vLayer = float(l); vUv = aUv * 255.996 / (l < METRES.length() ? METRES[l] : 1.); tint = vec4(aColor.rgb * aColor.rgb * (1. - aA.y * .22), 1.); }
#endif
#ifdef DEPTH
  gl_Position = uLight * vec4(p, 1.);
#else
  n = normalize(n + vec3(0., 1e-5, 0.)); if (uSide > .5 && dot(n, uEye - p) < 0.) n = -n;
#if KIND == 19
  light(p, n, 1., 0.); vSun = uSun * (abs(dot(n, uSunDir)) * .7 + .1);
#else
  light(p, n, 1., shine);
#endif
  // Additive light fades with distance (vKeep). The background has
  // already contributed the air colour, even under a black map texel.
  vAir *= 1. - uAdditive;
#if KIND == 14
  { float open_ = smoothstep(.04, .35, aColor.a); vSun *= open_; vShine *= open_; } // the sun does not reach behind the lips or into the ear
#endif
  vTint = tint * vec4(uColor.rgb, 1.); gl_Position = uViewProj * vec4(p, 1.);
#endif
}`;

const FRAGMENT = `
#ifdef DEPTH
in vec2 vUv; in vec4 vTint; uniform sampler2D uMap; uniform float uCut;
void main() {
#ifdef CUT
  if (texture(uMap, vUv).a < uCut) discard;
#endif
}
#else
${SHADE}
uniform sampler2D uMap, uMap2; uniform sampler2DArray uWalls, uLayers; uniform vec4 uColor; uniform float uCut, uGlow, uTime, uSunSide; uniform int uSpot;
in vec4 vTint; in vec2 vUv, vUv2; in vec3 vGlow; flat in float vLayer; in vec4 vExtra;
/** Light on smoke and dust: from all around, and the sun where nothing is in its way. */
vec3 cloud(vec3 c, float through) { return (c * (vAmb * .62 + uSun * sun() * through) * vKeep + vAir) * uExposure; }
vec4 screen(vec3 c, float a) { return vec4(c / (c + .155) * 1.019, a); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
void main() {
  vec4 t = vTint; float a = t.a * uColor.a;
#ifdef MAP
  vec4 m = texture(uMap, vUv); t.rgb *= m.rgb; a *= m.a;
#endif
#if defined(CUT) && KIND != 24
  if (a < uCut) discard;
#endif
#if KIND == 1
  float gone = (1. - vTint.a) * .42; a = smoothstep(gone, gone + .55, m.a) * vTint.a; color = screen(cloud(t.rgb, .3), a); if (a < .01) discard;
#elif KIND == 2
  // Added by what is not bright yet, see the bridge. Flames are many of these on top of one another, and added up plainly they are a white sheet.
  color = screen(t.rgb * a, 1.);
#elif KIND == 3
  { float f = floor(vExtra.x); vec2 st = vec2((vUv.x - .5) * vExtra.w + .5, vUv.y), at = vec2(mod(f, 8.), 5. - floor(f / 8.)); vec4 gas = texture(uMap, (clamp(st, .008, .992) + at) / vec2(8., 6.)); float through = mix(gas.r, gas.g, uSunSide * vExtra.w + .5), q = smoothstep(.06, .8, through);
    vec3 c = cloud(vTint.rgb, q * q * .75) + vec3(1., .14, .012) * pow(gas.b * vExtra.y, 1.65) * 1.8; float g = (1. - vExtra.z) * .62; a = smoothstep(g, g + .38, gas.a) * gas.a * min(vExtra.z * 1.6, 1.); if (a < .01) discard; color = screen(c, a); }
#elif KIND == 4 || KIND == 5
  { float f = floor(vExtra.x), flip = sign(vExtra.w); vec2 st = clamp(vec2((vUv.x - .5) * flip * vUv2.x + .5, vUv.y * vUv2.x), .006, .994), at = vec2(mod(f, 8.), 7. - floor(f / 8.)); vec4 gas = texture(uMap, (st + at) / 8.); float fine = noise(vUv * 26. + f), through = mix(gas.r, gas.g, uSunSide * flip + .5) + (fine - .5) * .3, q = smoothstep(-.05, .62, through) * .86 + .14;
    vec3 c = cloud(vTint.rgb, q * q * .75);
#if KIND == 5
    float h = gas.b * vExtra.y; c += vec3(pow(h, 1.5) * 5.2, pow(h, 2.5) * 3.3, pow(h, 4.6) * 2.4);
#endif
    float g = 1. - vExtra.z, thick = clamp(gas.a - (1. - fine) * (1. - gas.a) * 1.1, 0., 1.); a = smoothstep(g * .7, g * .7 + .3, thick) * thick * vTint.a * smoothstep(0., .05, vUv.y); if (a < .01) discard; color = screen(c, a); }
#elif KIND == 6
  { float d = length(vUv - .5) * 2., life = vExtra.x; a = smoothstep(1., .15, d + (1. - noise(vUv * 6. + life * 3.)) * .5) * smoothstep(0., .05, life) * pow(max(1. - life, 0.), 1.6) * .5; if (a < .01) discard; color = screen(cloud(vTint.rgb, .3), a); }
#elif KIND == 7
  if (vUv.x > 1.5) { // The calm flame of a wick: src/client/stage/sprites.ts, 'flame'.
    float y = vUv.y, o = vExtra.x, bent = (vUv.x - 2.5) * 2. + (noise(vec2(uTime * .9 + o, y * .8 - uTime * 1.3)) - .5) * .6 * y * y, up = clamp(y / (.86 + .12 * noise(vec2(uTime * 2.2, o))), 0., 1.);
    float body = smoothstep(0., .17, pow(up, .6) * pow(1. - up, 1.15) * 1.08 - abs(bent)), foot = smoothstep(.04, .34, y); if (body < .01) discard;
    vec3 c = mix(vec3(.16, .3, 1.) * 130., mix(vec3(1., .36, .07), vec3(1., .7, .33), smoothstep(.25, 1., body)) * (body * 2100. + 500.), foot); color = vec4((c * uExposure) / (c * uExposure + .155) * 1.019, body); }
  else { // A wide fire has many rising tongues in the same draw as a torch.
    float x = (vUv.x - .5) * 2., y = vUv.y, o = fract(vExtra.x), broad = smoothstep(.45, 1.6, vExtra.y);
    float span = clamp(vExtra.y * (.62 + .58 * broad), .38, 4.), t = uTime * .83 + o * 9.;
    float curl = noise(vec2(x * span * 2.5 + o, y * 3.4 - t * 4.9)) - .5, bent = x + curl * .54 * y;
    float ragged = curl + (noise(vec2(bent * span * 5.5 - o, y * 5.5 - t * 8.7)) - .5) * 1.3;
    float fuel = .86 - abs(bent) * mix(1.42, .94, broad) - y * 1.25 + ragged * (.26 + y * .82 + broad * .42);
    float body = smoothstep(-.08, .24, fuel) * smoothstep(1., .72, abs(x)) * smoothstep(1., .76, y) * smoothstep(0., .07, y);
    float core = smoothstep(.14, .84, fuel) * (1. - .6 * y);
    color = vec4(mix(vec3(.88, .16, .03), vec3(1., .72, .24), core * core), body); }
#elif KIND == 8
  if (vUv.x > 1.5) {
    vec2 p = vec2(vUv.x - 2.5, vUv.y - .5) * 2.;
    float rim = max(0., 1. - dot(p, p)), drops = noise(p * vec2(17., 9.) - vec2(0., uTime * 12.));
    a = smoothstep(.38, .82, drops + .14 * rim) * smoothstep(0., .68, rim) * .67;
    if (a < .01) discard;
    color = screen(vec3(.78, .89, .98) * (.65 + drops), a);
  } else { float x = (vUv.x - .5) * 2., y = vUv.y; float r = max(0., 1. - length(vec2(x, (y - .5) * 2.))); a = smoothstep(.12, 1.1, r * 1.5 + (noise(vec2(x * 1.7 + vExtra.x, y * 2.8 - uTime * .5)) - .5) * 1.1) * .5; if (a < .01) discard; color = screen(cloud(vec3(.6, .58, .55), .3), a); }
#elif KIND == 17
  a = smoothstep(.5, .07, length(vUv - .5)) * vTint.a; if (a < .004) discard; color = screen(cloud(vTint.rgb, .3), a);
#elif KIND == 22
  a = smoothstep(1., .1, length(vUv - .5) * 2.) * (noise(vUv * 5. + vExtra.x * 40.) * .6 + .4) * vExtra.x; if (a < .004) discard; color = screen(cloud(vec3(.8, .82, .85), .3), a);
#elif KIND == 18
  { vec2 at = (vUv - .5) * 2.; float k = noise(vUv * 3.5 + vExtra.x * 19. + uTime * .15) * .65 + noise(vUv * 8. + vExtra.x * 7.) * .35; a = smoothstep(1., .15, length(at) + (k - .5) * .9) * smoothstep(.1, .6, k + .2) * vTint.a; if (a < .01) discard; color = screen(mix(cloud(vTint.rgb, .3), mix(vec3(1., .2, .02), vec3(1., .62, .22), k) * 26000. * uExposure * .3, vExtra.z), a); }
#elif KIND == 25
  // How much of the shaft the eye looks through, thick in the middle and nothing at the rim. The same numbers as in stage/bowl/air.ts.
  { float u = clamp(vUv2.y, 0., 1.), rim = max(1. - vUv2.x * vUv2.x, 0.), k = uColor.a / max(vExtra.x, .1); float seen = pow(rim, 2.5) * 1.07 * vExtra.x / max(sqrt(1. - vExtra.y * vExtra.y), .25) * k * k * smoothstep(0., .09, u) * pow(1. - u, 1.6) * (.45 + .8 * noise(vec2(u * 7. - uTime * .02, vUv2.x * 1.5))) * uGlow * .2 * min(uExposure, .02); if (seen < .002) discard; vec3 c = vec3(.8, .9, 1.) * seen / (seen * 2. + 1.); color = screen(c, 1.); }
#elif KIND == 12
  { float d = max(0., 1. - dot(vUv2, vUv2)); color = vec4(0., 0., 0., min(1., d * 1.6) * vTint.a * .6); }
#elif KIND == 13
  { float r = length(vUv - .5) * 2.; vec3 c = t.rgb * uGlow * (smoothstep(.16, .02, r) * 6. + pow(max(1. - r, 0.), 3.) * .35) * uExposure; color = vec4(c / (c + .155) * 1.019, clamp(1. - r, 0., 1.)); }
#elif KIND == 11
  color = vec4(show((t.rgb * vAmb + vShine * .8) * vKeep + vAir + vGlow).rgb, clamp(t.a + dot(vShine, vec3(.33)) * uExposure * .5, 0., 1.));
#else
#if KIND == 23
  { vec4 m = texture(uLayers, vec3(vUv, vLayer)); if (m.a < uCut) discard; t.rgb = clamp(t.rgb * m.rgb, .012, .86); color = vec4(show(lit(t.rgb) + t.rgb * vExtra.x * vKeep).rgb, 1.); return; }
#endif
#if KIND == 24
  { vec4 load = texture(uMap, vUv2); if (max(m.a, load.a) < .38 || fract(52.982 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) >= vTint.a) discard; a = 1.;
    t.rgb = vec3(.036, .028, .022) + mix(vTint.rgb * m.r + vec3(.2, .115, .07) * m.b, vExtra.rgb * load.r + vec3(.6, .34, .1) * load.b, load.a) + vec3(.2, .2, .195) * mix(m.g, load.g, load.a); }
#endif
#if KIND == 9
  // Creases of the cloth: one lookup.
  t.rgb *= .62 + texture(uMap2, vUv2 * 1.9).b * .72;
#elif KIND == 20
  { float r = length(vUv2) * 2. + sin(atan(vUv2.y, vUv2.x) * 8. + vLayer) * .06; if (r > .95) discard; t.rgb = r < .34 ? vec3(.004) : r < .5 ? vec3(.36) : vec3(.07); }
#elif KIND == 15
  if (m.a < .3) discard; a = 1.; t.rgb = vTint.rgb * (m.r * 1.7 + .2);
#elif KIND == 14
  // Under the clothes there is a body that nobody should see. The eyes are the same mesh with another number.
  if (vExtra.z > .9) discard; a = 1.;
  if (abs(vExtra.x * 255. - 14.) < .5 && vExtra.y > .3) t.rgb = vTint.rgb * .12; // teeth and tongue: between closed lips they are in shade
  else if (abs(vExtra.x * 255. - 14.) < .5) { float r = length(vUv); t.rgb = r < .17 ? vec3(.004) : r < .48 ? vTint.rgb * .8 : vec3(.44, .36, .32); } else t.rgb = pow(m.rgb, vec3(2.2)) * vTint.rgb;
#endif
#if defined(PIECE) || KIND == 16
  t.rgb *= vLayer < 200. ? texture(uWalls, vec3(vUv, vLayer)).rgb * 2.857 : vec3(1.);
#endif
#ifdef PIECE
  t.rgb = mix(t.rgb, vExtra.rgb, vExtra.a);
#endif
#ifdef GLOW
  { vec3 c = t.rgb * (uGlow > 0. ? uGlow : 1. / uExposure * .3) * vKeep + vAir; if (uSpot == 1) a *= clamp(1. - length(vUv - .5) * 2., 0., 1.); color = vec4(show(c).rgb, a); }
#else
  color = vec4(show(lit(t.rgb) + vGlow * vKeep).rgb, a);
#endif
#endif
}
#endif`;
export const THING_SHADERS = [VERTEX, FRAGMENT] as const;
