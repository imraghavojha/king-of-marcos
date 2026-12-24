// legsPlanted of legs.ts for the pose shader of the army (src/client/characters/army/compute.ts). It uses that shader's own functions and its
// arrays P, G and the clip's skeleton. The numbers of crowd.ts come in eight words of the command, two half floats each.
// Compared once with legs.ts in a browser with software WebGPU (48 poses, 0.42 mm), a check that was not allowed: see STATUS.md. Never on a real graphics chip.

import { on } from './switch.ts';

/** Words this adds to a command: none while the switch is off. */
export const LEG_WORDS = on.ranks ? 8 : 0;
/** Bones of the shader stay as they are; call `legsPlanted(first word)` in place of the block "Feet follow the ground". */
export const legsShader = /* wgsl */ `
fn legsPlanted(w: u32) {
  let hips = half2(commands[w + 5u]); let air = half2(commands[w + 6u]); let lock = half2(commands[w + 7u]).x; let tilts = half2(commands[w + 4u]);
  var aim: array<vec3f, 2>; var was: array<vec3f, 2>; var knee: array<vec3f, 2>; var lower = 0.0;
  for (var s = 0u; s < 2u; s++) {
    let foot = 22u + 4u * s; let hip = foot - 2u; let place = half2(commands[w + s * 2u]); let more = half2(commands[w + s * 2u + 1u]); let up = select(air.x, air.y, s == 1u);
    let high = smoothstep(0.004, 0.05, up); let rest0 = restAt(foot); let rest1 = restAt(foot + 1u);
    let roll = smoothstep(0.02, 0.05, P[foot].y - P[foot + 1u].y - rest0.y + rest1.y);
    was[s] = P[foot] - P[hip]; knee[s] = P[hip + 1u] - P[hip];
    var side = qrot(G[foot], vec3f(1.0, 0.0, 0.0)); let facing = atan2(-side.z, side.x); let gap = (more.y - facing) / 6.2831853; let q = turn(vec3f(0.0, 1.0, 0.0), (gap - floor(gap + 0.5)) * 6.2831853 * lock);
    G[foot] = qmul(q, G[foot]); G[foot + 1u] = qmul(q, G[foot + 1u]);
    side = qrot(G[foot], vec3f(1.0, 0.0, 0.0)); let level = normalize(vec3f(side.x, 0.0, side.z));
    let flat = qmul(turn(level, select(tilts.x, tilts.y, s == 1u)), turn(vec3f(0.0, 1.0, 0.0), atan2(-level.z, level.x)));
    G[foot] = qmix(G[foot], flat, (1.0 - high) * (1.0 - roll)); G[foot + 1u] = qmix(G[foot + 1u], flat, 1.0 - high);
    let ball = vec3f(place.x, more.x + rest1.y, place.y); let from0 = P[hip] + vec3f(0.0, hips.x, 0.0); var lifted = 0.0; var short = 0.0; var back = vec3f(0.0);
    for (var k = 0u; k < 4u; k++) {
      back = qrot(G[foot], rest0 - rest1); let d = ball + back - from0; let len = length(d); short = len - 0.862; if (short < 0.002 || k == 3u || high > 0.5) { break; }
      let near = dot(cross(level, back), d) / len; if (near < 0.02) { break; } let a = min(min(short / near, 0.45), 1.1 - lifted); if (a <= 0.0) { break; }
      lifted += a; G[foot] = qmul(turn(level, -a), G[foot]);
    }
    let under = max(0.0, rest1.y - back.y - qrot(G[foot], vec3f(0.0, -rest0.y, 0.055)).y) * smoothstep(0.0, 0.02, up); aim[s] = ball + back + vec3f(0.0, under, 0.0);
    if (short > 0.0) { lower = max(lower, short * 1.1 * (1.0 - high)); }
    else if (high > 0.5) { let far = min(length(aim[s].xz - from0.xz), 0.3879); let y = from0.y - sqrt(0.185761 - far * far); if (aim[s].y > y) { aim[s].y = max(y, min(aim[s].y, hips.x + 0.12)); } }
  }
  let drop = hips.x - min(lower, 0.16); for (var i = 0u; i < BONES; i++) { P[i].y += drop; }
  for (var s = 0u; s < 2u; s++) {
    let foot = 22u + 4u * s; let hip = foot - 2u; let q = between(normalize(was[s]), normalize(aim[s] - P[hip]));
    G[hip] = qmul(q, G[hip]); G[hip + 1u] = qmul(q, G[hip + 1u]); P[hip + 1u] = P[hip] + qrot(q, knee[s]); P[foot] = P[hip] + qrot(q, was[s]);
    plant(hip, aim[s]); P[foot + 1u] = P[foot] + qrot(G[foot], restAt(foot + 1u) - restAt(foot));
  }
}
`;

/** What compute.ts puts into its text, in the order of the text. With the switch off all of it is empty, and the shader is the one it always was, to the letter. */
export const planted = on.ranks ? {
  functions: legsShader,
  flag: '\n  let planned = half2(commands[c + 43u]).y > 0.5;',
  // The hips may be behind the eyes. The back makes up for it, so that he looks and strikes where the snapshot says.
  back: '\n    if (planned) { let round = turn(Y, half2(commands[c + 41u]).y / 3.0); L[1] = qmul(round, L[1]); L[2] = qmul(round, L[2]); L[3] = qmul(round, L[3]); }',
  legs: 'if (planned && skeleton == 0u) { legsPlanted(c + 36u); } else ',
} : { functions: '', flag: '', back: '', legs: '' };
