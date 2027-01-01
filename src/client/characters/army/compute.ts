import { BONES, FRAME_WORDS, STORED } from './data.ts';
import { LEG_WORDS, planted } from '../motion/crowd.wgsl.ts';
import { ANKLE, KNEES, LEANS, OVER, SHIN, THIGH } from './seated.ts';

/** Words per pose command. See `pose` below for the layout. */
export const COMMAND_WORDS = 43 + LEG_WORDS;
/** Where the words of clear.ts begin; the wall is word 35. */
export const CLEAR = 36 + LEG_WORDS;
// The 40-joint chain has high register pressure. Small groups let a nearby crowd occupy more cores.
export const POSE_GROUP = 8;
export const BONE_WORDS = BONES * 12;

const common = /* wgsl */ `
const BONES = ${BONES}u;
fn qmul(a: vec4f, b: vec4f) -> vec4f { return vec4f(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz)); }
fn qrot(q: vec4f, v: vec3f) -> vec3f { let t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
fn qinv(q: vec4f) -> vec4f { return vec4f(-q.xyz, q.w); }
fn qmix(a: vec4f, b: vec4f, t: f32) -> vec4f { return normalize(mix(a, select(b, -b, dot(a, b) < 0.0), t)); }
fn turn(axis: vec3f, angle: f32) -> vec4f { return vec4f(axis * sin(angle * 0.5), cos(angle * 0.5)); }
fn between(a: vec3f, b: vec3f) -> vec4f { let d = dot(a, b); if (d < -0.9999) { return vec4f(0.0, 1.0, 0.0, 0.0); } return normalize(vec4f(cross(a, b), 1.0 + d)); }
`;

/**
 * Works out every bone of every moving soldier: blends clips, lays the arm pose over the legs, leans, looks, flinches,
 * plants feet on the slope and swings cloth. Bones are 3 rows of a 3x4 matrix, already multiplied by the inverse rest pose.
 */
export const poseShader = /* wgsl */ `${common}
struct Frame { dt: f32, time: f32, count: u32, now: u32, wind: vec4f, camera: vec4f };
@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(1) var<storage, read> frames: array<u32>;
@group(0) @binding(2) var<storage, read> commands: array<u32>;
@group(0) @binding(3) var<storage, read> rest: array<vec4f>;
@group(0) @binding(4) var<storage, read_write> bones: array<vec4f>;
@group(0) @binding(5) var<storage, read_write> cloth: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> appearance: array<u32>;

const STORED = array<u32, 30>(${STORED.map((b) => `${b}u`).join(', ')});
var<private> L: array<vec4f, ${BONES}>;
var<private> G: array<vec4f, ${BONES}>;
var<private> P: array<vec3f, ${BONES}>;
var<private> skeleton: u32;

fn restAt(b: u32) -> vec3f { return rest[skeleton * BONES + b].xyz; }
fn parentOf(b: u32) -> i32 { return i32(rest[skeleton * BONES + b].w); }
fn sampleQ(at: u32, k: u32) -> vec4f { let o = at * ${FRAME_WORDS}u + k * 2u; return vec4f(unpack2x16snorm(frames[o]), unpack2x16snorm(frames[o + 1u])); }
fn sampleP(at: u32) -> vec3f { let o = at * ${FRAME_WORDS}u + 60u; return vec3f(bitcast<f32>(frames[o]), bitcast<f32>(frames[o + 1u]), bitcast<f32>(frames[o + 2u])); }
fn half2(w: u32) -> vec2f { return unpack2x16float(w); }

/** Bends a leg so the ankle lands on goal, keeping the knee where it was pointing. */
fn plant(hip: u32, goal: vec3f) {
  let a = P[hip]; let k = P[hip + 1u]; let f = P[hip + 2u]; let l1 = distance(a, k); let l2 = distance(k, f);
  let d = goal - a; let len = clamp(length(d), abs(l1 - l2) + 0.01, (l1 + l2) * 0.998); let x = normalize(d); let old = k - a;
  var pole = old - x * dot(old, x); let ahead = qrot(G[hip + 2u], vec3f(0.0, 0.0, -1.0)); pole = pole + (ahead - x * dot(ahead, x)) * 0.02; pole = normalize(pole);
  let along = (l1 * l1 + len * len - l2 * l2) / (2.0 * len); let knee = a + x * along + pole * sqrt(max(l1 * l1 - along * along, 0.0)); let foot = a + x * len;
  G[hip] = qmul(between(normalize(k - a), normalize(knee - a)), G[hip]); G[hip + 1u] = qmul(between(normalize(f - k), normalize(foot - knee)), G[hip + 1u]); P[hip + 1u] = knee; P[hip + 2u] = foot;
}
// A folded knee can be 28 cm below the authored floor. Roll it out on
// its circle about the hip-to-ankle line, keeping both bone lengths.
fn restKnee(i: u32) {
  let h = P[i-1u]; let k = P[i]; let a = P[i+1u];
  if (k.y >= 0.055 || distance(h,a) < 0.001) { return; }
  let axis = normalize(a-h); let centre = h + axis*dot(k-h,axis);
  let side = cross(axis,vec3f(0.,1.,0.)); let s = length(side);
  if (s < 0.001) { return; }
  let r = distance(k,centre); let y = clamp((0.055-centre.y)/s,-r,r);
  let d = select(-1.,1.,dot(k-centre,side)>=0.)*sqrt(max(0.,r*r-y*y));
  let next = centre + (side*d + cross(side,axis)*y)/s;
  G[i-1u] = qmul(between(normalize(k-h),normalize(next-h)),G[i-1u]);
  G[i] = qmul(between(normalize(a-k),normalize(a-next)),G[i]);
  P[i] = next;
}
${planted.functions}
// The prop axes come from rig.py. The weapon is modelled along the first knuckle line.
const shaftR = vec3f(-0.38009, 0.44920, -0.80855);
const shaftL = vec3f( 0.38009, 0.44920, -0.80855);

fn swingArm(upper:u32, wrist:vec3f, handRotation:vec4f) {
  let fore=upper+1u; let hand=upper+2u;
  let a=P[upper]; let b=P[fore]; let c=P[hand];
  let l1=distance(a,b); let l2=distance(b,c);
  let axis=normalize(wrist-a);
  let len=clamp(distance(wrist,a),0.04,(l1+l2)*0.997);
  let along=(l1*l1-l2*l2+len*len)/(2.0*len);
  let hint=b-a+vec3f(select(0.068,-0.068,upper==7u),-0.045,0.035);
  let elbow=a+axis*along+normalize(hint-axis*dot(axis,hint))*sqrt(max(0.0,l1*l1-along*along));
  let end=a+axis*len;
  G[upper]=qmul(between(normalize(b-a),normalize(elbow-a)),G[upper]);
  G[fore]=qmul(between(normalize(c-b),normalize(end-elbow)),G[fore]);
  let delta=qmul(handRotation,qinv(G[hand]));
  P[fore]=elbow; P[hand]=end; G[hand]=handRotation;
  for(var i=hand+1u;i<=hand+3u;i++){
    P[i]=end+qrot(delta,P[i]-c); G[i]=qmul(delta,G[i]);
  }
}

fn attackGrip(style:u32, drive:f32, seed:f32, preload:f32, spread:f32) {
  let pole=style==2u;
  let great=style==3u;
  let shieldSpear=style==4u;
  let mid=(P[7]+P[14])*0.5;
  let bob=sin(frame.time*8.4+seed*32.0)*0.03;
  let lift=0.18+0.39*seed;
  var aim=vec3f(0.24-seed*0.25,0.94,-0.38+seed*0.71);
  var anchor=vec3f(0.315+seed*0.10,lift-0.23+bob,-0.21);
  if(pole) {
    aim=vec3f(-0.57,seed*0.73+0.39,-0.78);
    anchor=vec3f(0.18,-0.19+bob,0.079);
  } else if(great){
    aim=vec3f(-0.05,0.9,-0.43); anchor=vec3f(0.065,0.05+bob,-0.32);
  } else if(shieldSpear){
    aim=vec3f(-0.11,0.05+seed*.18,-1.0); anchor=vec3f(0.27,-0.09+bob,-0.095);
  }
  // A high wind-up withdraws the elbow and rolls the blade back before the strike.
  let direction=qrot(G[30],shaftR);
  let desired=normalize(mix(mix(direction,normalize(aim),drive),normalize(vec3f(.1,1.,.46)),preload));
  let delta=between(direction,desired);
  let grip=mix(mix(P[30],mid+anchor,drive),mid+vec3f(.32,.28,.08),preload);
  let hand=qmul(delta,G[16]);
  let offset=qrot(hand,restAt(30u)-restAt(16u));
  swingArm(14u,grip-offset,hand);
  P[30]=P[16]+offset; G[30]=qmul(delta,G[30]);
  if(pole || great){
    // Slide the supporting palm along the haft when the reach would hyperextend the elbow.
    let palm=qmul(between(qrot(G[9],shaftL),desired),G[9]);
    let offsetL=qrot(palm,(restAt(10u)-restAt(9u))*0.65);
    let base=P[30]-offsetL-P[7]+qrot(G[3],vec3f(spread,0.,0.));
    let projection=dot(base,desired);
    let range=sqrt(max(0.,0.507*0.507-dot(base,base)+projection*projection));
    let slide=clamp(select(0.49,-0.125,great),-projection-range,-projection+range);
    swingArm(7u,P[7]+base+desired*slide,palm);
  }
}

/** Moves the lowest joint of a horse's leg. The whole leg turns with it, then both joints between share what is left, so neither of them jumps where the leg passes through the straight line. */
fn stretch(hip: u32, goal: vec3f) {
  let a = P[hip]; let b = P[hip + 1u]; let k = P[hip + 2u]; let f = P[hip + 3u]; let l1 = distance(a, b); let l2 = distance(b, k); let l3 = distance(k, f);
  let q = between(normalize(f - a), normalize(goal - a)); var p1 = a + qrot(q, b - a); var p2 = a + qrot(q, k - a);
  for (var i = 0u; i < 5u; i++) { p2 = goal + normalize(p2 - goal) * l3; p1 = p2 + normalize(p1 - p2) * l2; p1 = a + normalize(p1 - a) * l1; p2 = p1 + normalize(p2 - p1) * l2; }
  let p3 = p2 + normalize(goal - p2) * l3;
  G[hip] = qmul(between(normalize(b - a), normalize(p1 - a)), G[hip]); G[hip + 1u] = qmul(between(normalize(k - b), normalize(p2 - p1)), G[hip + 1u]); G[hip + 2u] = qmul(between(normalize(f - k), normalize(p3 - p2)), G[hip + 2u]);
  P[hip + 1u] = p1; P[hip + 2u] = p2; P[hip + 3u] = p3;
}
/**
 * A hoof that is down stays where it came down, whatever the trunk does: another gait, a bend, a push. In the air it finds back to the clip.
 * When the leg cannot reach that place any more, or the horse stands and has a hoof far from where it belongs, it takes a step of its own.
 * A horse wears no cloth, so its places there keep the hooves: where it stands (x, z), how far that is from the clip (x, z), then whether it is down and how much of a step is done.
 */
fn hooves(keep: u32, floorAt: f32, tall: f32, fresh: bool, idle: bool, dt: f32) {
  var busy = false; for (var h = 0u; h < 4u; h++) { busy = busy || cloth[keep + 4u + h].y > 0.0; }
  for (var h = 0u; h < 4u; h++) {
    let hip = select(select(24u, 20u, h == 2u), select(14u, 7u, h == 0u), h < 2u); let foot = hip + 3u; let r = restAt(foot); let sole = P[foot] + qrot(G[foot], vec3f(0.0, -r.y, -0.06)) * tall;
    var stood = cloth[keep + h]; var was = cloth[keep + 4u + h].x; var pace = cloth[keep + 4u + h].y; let height = sole.y - floorAt; let down = height < select(0.035, 0.05, was > 0.5) * tall;
    if (fresh) { stood = vec4f(sole.xz, 0.0, 0.0); was = 0.0; pace = 0.0; }
    var off = stood.zw;
    if (down && pace <= 0.0) {
      if (was < 0.5) { stood = vec4f(sole.xz + off, off); } off = stood.xy - sole.xz; was = 1.0;
      let far = distance(P[foot] + vec3f(off.x, max(0.0, -height), off.y), P[hip]) - distance(P[hip], P[hip + 1u]) - distance(P[hip + 1u], P[hip + 2u]) - distance(P[hip + 2u], P[foot]);
      if (far > 0.015 * tall || length(off) > 0.34 * tall || (idle && !busy && length(off) > 0.1 * tall)) { pace = 0.001; busy = true; }
    } else if (!down) { was = 0.0; }
    var lift = max(0.0, -height);
    if (pace > 0.0) { let before = 1.0 - smoothstep(0.12, 0.88, pace); pace += dt / select(0.24, 0.4, idle); off = off * (1.0 - smoothstep(0.12, 0.88, pace)) / max(before, 0.001); lift += 0.09 * tall * sin(3.14159 * min(pace, 1.0)); was = 0.0; if (pace >= 1.0) { pace = 0.0; } }
    else if (!down) { off = off * exp(-9.0 * dt); }
    cloth[keep + h] = vec4f(select(sole.xz + off, stood.xy, was > 0.5), off); cloth[keep + 4u + h] = vec4f(was, pace, 0.0, 0.0);
    if (dot(off, off) + lift * lift > 0.000001) { stretch(hip, P[foot] + vec3f(off.x, lift, off.y)); }
  }
}

/** Puts an arm where the hand is wanted, with the elbow where it was. With nothing to do it changes nothing. */
fn follow(upper: u32, wrist: vec3f, handRotation: vec4f) {
  let fore = upper + 1u; let hand = upper + 2u; let a = P[upper]; let b = P[fore]; let c = P[hand]; let l1 = distance(a, b); let l2 = distance(b, c);
  let axis = normalize(wrist - a); let len = clamp(distance(wrist, a), 0.12, (l1 + l2) * 0.999); let along = (l1 * l1 - l2 * l2 + len * len) / (2.0 * len);
  var out = b - a - axis * dot(axis, b - a); if (dot(out, out) < 0.0004) { out = vec3f(select(0.05, -0.05, upper == 7u), -0.05, 0.0); out = out - axis * dot(axis, out); }
  let elbow = a + axis * along + normalize(out) * sqrt(max(0.0, l1 * l1 - along * along)); let end = a + axis * len;
  G[upper] = qmul(between(normalize(b - a), normalize(elbow - a)), G[upper]); G[fore] = qmul(between(normalize(c - b), normalize(end - elbow)), G[fore]);
  let delta = qmul(handRotation, qinv(G[hand])); P[fore] = elbow; P[hand] = end; G[hand] = handRotation;
  for (var i = hand + 1u; i <= hand + 3u; i++) { P[i] = end + qrot(delta, P[i] - c); G[i] = qmul(delta, G[i]); }
}

/**
 * Turns the weapon away from up to four men and a wall, and draws the shield back from them: clear.ts says where they are. Everything here is still in his own frame.
 * Raised before a wall, turned past a comrade, by no more than it needs. Where that would jump, because the blade has come to the other side of the man
 * or another wall is nearer, it goes there at the speed of an arm: how far it has given way is kept from picture to picture in the last numbers of his cloth.
 */
fn toward(at: u32, goal: vec3f, dt: f32, most: f32) -> vec3f {
  let last = vec3f(cloth[at].w, cloth[at + 1u].w, cloth[at + 2u].w); let way = (goal - last) * (1.0 - exp(-30.0 * dt)); let next = last + way * min(1.0, most * dt / max(length(way), 0.00001));
  cloth[at].w = next.x; cloth[at + 1u].w = next.y; cloth[at + 2u].w = next.z; return next;
}
fn giveWay(w: u32, wall: u32, keep: u32, dt: f32, slope: vec2f) {
  let ends = half2(commands[w]); let plane = half2(wall); let n = vec3f(cos(plane.x), 0.0, sin(plane.x)); let Y = vec3f(0.0, 1.0, 0.0);
  // The shield first, it hangs on the other arm.
  var held = vec3f(0.0); let boss = P[31]; /* On a stair the next man stands higher or lower. */
  let steps = vec4f(half2(commands[w + 5u]), half2(commands[w + 6u]));
  for (var s = 0u; s < 2u; s++) {
    if (commands[w + 1u + s] == 0u) { continue; }
    let at = half2(commands[w + 1u + s]); let off = boss.xz + held.xz - at; let l = max(length(off), 0.02);
    held += vec3f(off.x, 0.0, off.y) / l * clamp(0.36 - l, 0.0, 0.14);
  }
  if (wall != 0u) { held -= n * clamp(dot(boss + held, n) + 0.12 - plane.y, 0.0, 0.3); }
  if (ends.x > 0.0) {
    let aimed = ends.y < 0.0; let tip = ends.x; let butt = abs(ends.y); let start = P[30]; let first = qrot(G[30], select(shaftR, vec3f(0.397, -0.570, -0.719), aimed)); var dir = first; var grip = start;
    if (butt > 0.5 && !aimed) {
      // A pole that lies across him passes beside his trunk and his head, on the side of the hand that holds it, and not through them. He is a line from the hips to the crown.
      let foot = P[0]; let tall = P[5] + (P[5] - P[4]) * 0.8 - foot; let to = grip - foot; let b = dot(dir, tall); let e = dot(tall, tall); let c = dot(dir, to); let f = dot(tall, to);
      let u = clamp((f - b * c) / max(e - b * b, 0.001), 0.0, 1.0); let t = clamp(b * u - c, -butt, tip); let v = clamp((b * t + f) / e, 0.0, 1.0); let off = to + dir * t - tall * v; let l = length(off);
      if (l < 0.17 && abs(t) > 0.1) {
        let out = to - tall * (f / e); let away = normalize(off + out * 0.12 + vec3f(0.001, 0.0, 0.0)); let lack = 0.17 - max(0.0, dot(off, away));
        dir = normalize(dir + away * clamp(lack / max(abs(t), 0.25), 0.0, 0.7) * select(-1.0, 1.0, t > 0.0)); grip += away * min(lack, 0.1) * (1.0 - smoothstep(0.0, 0.5, abs(t)));
      }
    }
    for (var s = 0u; s < 4u; s++) {
      if (commands[w + 1u + s] == 0u) { continue; }
      let at = half2(commands[w + 1u + s]);
      // The part of the weapon that is as high as a man, and of that the place nearest to him.
      var low = -butt; var high = tip;
      let stair = steps[s];
      if (abs(dir.y) > 0.05) { let t0 = (0.75 + stair - grip.y) / dir.y; let t1 = (1.72 + stair - grip.y) / dir.y; low = max(low, min(t0, t1)); high = min(high, max(t0, t1)); }
      else if (grip.y > 1.75 + stair || grip.y < 0.7 + stair) { continue; }
      if (low >= high) { continue; }
      let t = clamp(dot(at - grip.xz, dir.xz) / max(dot(dir.xz, dir.xz), 0.01), low, high); let off = grip.xz + dir.xz * t - at; let l = length(off);
      if (l >= 0.25) { continue; }
      var side = vec2f(-dir.z, dir.x); side = side / max(length(side), 0.02); if (l > 0.02) { side = off / l; }
      let lack = 0.25 - l; let away = vec3f(side.x, 0.0, side.y);
      dir = normalize(dir + away * clamp(lack / max(abs(t), 0.3), 0.0, 0.7) * select(-1.0, 1.0, t > 0.0)); grip += away * min(lack, 0.12) * (1.0 - smoothstep(0.0, 0.5, abs(t)));
    }
    // Its point stops at the ground: who kneels leans on his blade and does not push it half a metre in. It slides out before him.
    let floorAt = (0.02 + dot(slope, grip.xz + dir.xz * tip) - grip.y) / tip;
    if (dir.y < floorAt && floorAt < 0.0) { let out = normalize(vec2f(dir.x, dir.z - 0.05)); dir = vec3f(out.x, 0.0, out.y) * sqrt(1.0 - floorAt * floorAt) + Y * floorAt; }
    if (wall != 0u) {
      grip -= n * clamp(dot(grip, n) + 0.06 - plane.y, 0.0, 0.25); let room = plane.y - 0.03 - dot(grip, n); let part = dot(dir, n); let front = part * tip - room; let rear = -part * butt - room;
      if (max(front, rear) > 0.0) {
        let turned = rear > front; let v = select(dir, -dir, turned); let k = clamp(room / select(tip, butt, turned), 0.0, 1.0);
        // Up, unless it hung low already. The other end goes down.
        let up = clamp((v.y - select(-0.35, 0.2, turned)) * 6.0, -1.0, 1.0); let u = normalize(v - n * dot(v, n) + Y * up * 0.6 * smoothstep(0.0, 0.3, max(front, rear)) + Y * 0.001);
        var clearOf = n * k + u * sqrt(max(0.0, 1.0 - k * k)); let deep = (0.02 - grip.y) / select(tip, butt, turned);
        // Downwards only as far as the ground, and the rest along the wall.
        if (clearOf.y < deep) { let along = vec3f(-n.z, 0.0, n.x); clearOf = n * k + Y * deep + along * select(-1.0, 1.0, dot(v, along) > 0.0) * sqrt(max(0.0, 1.0 - k * k - deep * deep)); clearOf = normalize(clearOf); }
        dir = select(clearOf, -clearOf, turned);
        // Raised, its other end would stand in the ground: he lifts the hand.
        if (butt > 0.5 && !aimed) { grip.y += clamp(0.02 - min(grip.y - dir.y * butt, grip.y + dir.y * tip), 0.0, 0.22) * smoothstep(0.3, 0.6, start.y); }
      }
    }
    // And so does its other end. A pole held level tilts for it, one held upright slides up through his hands, below.
    if (butt > 0.5 && !aimed && dir.y > 0.0) {
      let most = clamp((grip.y - 0.02 - dot(slope, grip.xz - dir.xz * butt)) / butt, 0.0, 1.0); let y = mix(min(dir.y, most), dir.y, smoothstep(0.25, 0.5, dir.y));
      if (y < dir.y) { let flat = dir.xz / max(length(dir.xz), 0.0001) * sqrt(1.0 - y * y); dir = vec3f(flat.x, y, flat.y); }
    }
    let wanted = between(first, dir); let bent = length(wanted.xyz); let turned = toward(keep, wanted.xyz * (2.0 * atan2(bent, wanted.w) / max(bent, 0.00001)), dt, 9.0); let angle = length(turned);
    let delta = turn(turned / max(angle, 0.00001), angle); let shift = toward(keep + 3u, grip - start, dt, 2.0); grip = start + shift;
    if (dot(delta.xyz, delta.xyz) > 0.000001 || dot(shift, shift) > 0.000001) {
      // A left hand that lies on the weapon stays on it.
      let lies = P[10] - start; let on = 1.0 - smoothstep(0.10, 0.17, length(lies - first * dot(lies, first)));
      let left = mix(P[9], grip + qrot(delta, P[9] - start), on); let palm = qmix(G[9], qmul(delta, G[9]), on);
      let hand = qmul(delta, G[16]); let offset = qrot(delta, P[16] - start); follow(14u, grip + offset, hand); P[30] = P[16] - offset; G[30] = qmul(delta, G[30]);
      if (on > 0.0) { follow(7u, left, palm); }
    }
    let now = qrot(delta, first);
    if (butt > 0.5 && !aimed && now.y > 0.0) {
      let end = P[30] - now * butt; let under = 0.02 + dot(slope, end.xz) - end.y;
      P[30] += now * clamp(under / max(now.y, 0.3), 0.0, 0.45);
    }
  }
  held = toward(keep + 6u, held, dt, 2.0);
  if (dot(held, held) > 0.000001) { let was = P[9]; follow(7u, was + held, G[9]); P[31] += P[9] - was; }
}

@compute @workgroup_size(${POSE_GROUP})
fn main(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= frame.count) { return; }
  let c = id.x * ${COMMAND_WORDS}u;
  let place = vec3f(bitcast<f32>(commands[c]), bitcast<f32>(commands[c + 1u]), bitcast<f32>(commands[c + 2u])); let yaw = bitcast<f32>(commands[c + 3u]);
  let fa = commands[c + 4u]; let fb = commands[c + 5u]; let ua = commands[c + 6u]; let ub = commands[c + 7u];
  let t0 = unpack2x16unorm(commands[c + 8u]); let t1 = unpack2x16unorm(commands[c + 9u]); let w0 = unpack2x16unorm(commands[c + 10u]); let bend = half2(commands[c + 11u]);
  let look = half2(commands[c + 12u]); let lean = half2(commands[c + 13u]); let flinch = vec3f(half2(commands[c + 14u]), half2(commands[c + 15u]).x); let twist = half2(commands[c + 15u]).y;
  let slope = half2(commands[c + 16u]); let slotFlags = commands[c + 17u]; let slot = slotFlags & 0x1fffu; let fresh = (slotFlags & 0x2000u) != 0u; let near = (slotFlags & 0x4000u) != 0u; let grounded = (slotFlags & 0x8000u) != 0u; skeleton = (slotFlags >> 16u) & 3u;${planted.flag}
  let size = half2(commands[c + 18u]); let speed = half2(commands[c + 19u]); let gaze = half2(commands[c + 20u]);

  appearance[slot*64u+60u] = commands[c+24u];
  appearance[slot*64u+45u] = commands[c+25u];
  appearance[slot*64u+46u] = commands[c+26u];
  // Blend the clips. w0.x is body B over A, w0.y arms over body, bend.x arms B over arms A.
  for (var k = 0u; k < 30u; k++) {
    let b = STORED[k];
    var q = qmix(sampleQ(fa & 0xffffu, k), sampleQ(fa >> 16u, k), t0.x);
    if (w0.x > 0.0) { q = qmix(q, qmix(sampleQ(fb & 0xffffu, k), sampleQ(fb >> 16u, k), t0.y), w0.x); }
    if (w0.y > 0.0 && ((b >= 6u && b <= 19u) || b >= 30u)) {
      var u = qmix(sampleQ(ua & 0xffffu, k), sampleQ(ua >> 16u, k), t1.x);
      if (bend.x > 0.0) { u = qmix(u, qmix(sampleQ(ub & 0xffffu, k), sampleQ(ub >> 16u, k), t1.y), bend.x); }
      q = qmix(q, u, w0.y);
    }
    L[b] = q;
  }
  var root = mix(sampleP(fa & 0xffffu), sampleP(fa >> 16u), t0.x);
  if (w0.x > 0.0) { root = mix(root, mix(sampleP(fb & 0xffffu), sampleP(fb >> 16u), t0.y), w0.x); }
  for (var b = 28u; b < BONES; b++) { if (b != 30u && b != 31u) { L[b] = vec4f(0.0, 0.0, 0.0, 1.0); } }

  // In a prepared fall the client integrates the root. Remove the authored
  // horizontal translation so it cannot fight the impact direction.
  if(skeleton==0u && speed.x>0.0){root=vec3f(root.x*w0.x,root.y,root.z*w0.x);}
  // Posture, lean, flinch and a turn of the hips against the shoulders when stepping sideways.
  let X = vec3f(1.0, 0.0, 0.0); let Y = vec3f(0.0, 1.0, 0.0); let Z = vec3f(0.0, 0.0, 1.0);
  if (skeleton == 0u) {
    L[0] = qmul(turn(Y, twist), L[0]);${planted.back}
    let push = qmul(turn(X, -lean.x + flinch.z), qmul(turn(Z, -lean.y - flinch.x), turn(Y, -twist * 0.8 + flinch.y)));
    let third = normalize(mix(vec4f(0.0, 0.0, 0.0, 1.0), push, 0.34)); L[1] = qmul(third, L[1]); L[2] = qmul(third, L[2]); L[3] = qmul(third, L[3]);
    let part = qmul(turn(Y, look.x * 0.5), turn(X, look.y * 0.5)); L[4] = qmul(L[4], part); L[5] = qmul(L[5], part);
    L[28] = qmul(turn(Y, gaze.x), turn(X, gaze.y)); L[29] = L[28];
  } else { L[4] = qmul(L[4], turn(Y, look.x * 0.5)); L[5] = qmul(L[5], turn(Y, look.x * 0.5)); }

  let kick=half2(commands[c+29u]);let stumble=half2(commands[c+30u]);
  L[5]=qmul(turn(X,kick.x),L[5]);
  let struck=select(7u,14u,kick.y>0.);
  L[struck]=qmul(turn(Z,kick.y),L[struck]);
  if(skeleton!=0u && commands[c+32u]!=0u) {
    // When a new mesh arrives before its clips, articulate its real joint chain.
    for(var b=0u;b<BONES;b++){L[b]=vec4f(0.,0.,0.,1.);}
    let dog=skeleton==2u;let phase=bitcast<f32>(commands[c+31u])*6.283;
    let travel=speed.x*(1.-speed.y);
    root=vec3f(0.,abs(sin(phase))*travel*select(.066,.035,dog)-speed.y*select(.99,.48,dog),0.);
    L[0]=turn(Z,1.56*speed.y);L[3]=turn(X,-.08*travel*cos(phase*2.));L[5]=turn(Y,.11*sin(frame.time*2.+f32(slot)));
    L[11]=turn(Z,.25*sin(phase+frame.time));L[12]=turn(X,-.6*travel);
    for(var i=0u;i<4u;i++){
      let front=i<2u;let leg=select(20u+4u*(i%2u),7u+7u*i,front);
      let tick=phase+select(0.,3.14159,i%2u==1u)+select(2.9,0.,front);
      let lift=max(0.,cos(tick))*travel;
      L[leg]=turn(X,sin(tick)*.48*travel+.17*lift);
      L[leg+1u]=turn(X,select(-.71,-.5,front)*lift);
      L[leg+2u]=turn(X,select(.64,-.54,front)*lift);
    }
  }
  let sits = commands[c+22u]; let seat = sits & 255u;
  let beat=frame.time*(2.5+bend.y)+bend.y*41.0;
  let passive=seat!=0u && seat!=7u && commands[c+23u]==0u;
  if(passive) {
    if(seat==2u) {
      let spoon=smoothstep(-.6,.72,sin(beat));
      L[14]=qmul(turn(X,.4*spoon),L[14]);L[15]=qmul(turn(X,1.1*spoon),L[15]);
    }
    if(seat==5u || seat==6u) {
      L[4]=qmul(turn(Y,sin(beat*.42)*.46),L[4]);
      L[5]=qmul(turn(X,.1*sin(beat)),L[5]);
      if(seat==5u){L[15]=qmul(turn(X,.4+.32*sin(beat)),L[15]);}
    }
    if(seat==10u) {
      root=vec3f(0.,-.782,0.);
      L[0]=qmul(turn(Y,bend.y*.7-.35),turn(Z,select(-1.57,1.57,bend.y>.5)));
      L[3]=turn(X,-.28);L[4]=turn(X,-.17);
      L[20]=turn(X,.61);L[21]=turn(X,-.88);
      L[24]=turn(X,.28);L[25]=turn(X,-.64);
    }
  }
  if ((seat==1u || seat==2u || seat==6u) && passive) {
    // seated.ts: hips on the seat, soles on the floor, and the knees where both leave them.
    let high = f32((sits >> 8u) & 4095u) / 4095.0 * 1.2; let floorAt = f32(sits >> 20u) / 4095.0 - 0.5;
    let hangs = acos(clamp((high + ${OVER} - floorAt - ${ANKLE} - ${SHIN}) / ${THIGH}, -.85, .97)) - ${KNEES};
    let leans = ${LEANS} * (1.0 + sin(beat*.32));
    root = vec3f(0.0, high + ${OVER} - restAt(20u).y, 0.0);
    L[0]=turn(X,leans);
    for(var leg=20u;leg<=24u;leg+=4u) {
      L[leg]=turn(X,hangs-leans); L[leg+1u]=turn(X,-hangs); L[leg+2u]=turn(X,0.0);
    }
  }
  G[0] = L[0]; P[0] = restAt(0u) + root;
  for (var b = 1u; b < BONES; b++) { let p = u32(parentOf(b)); G[b] = qmul(G[p], L[b]); P[b] = P[p] + qrot(G[p], restAt(b) - restAt(p)); }

  // Feet follow the ground instead of a flat floor: lower the hips to the lower foot, then solve each leg.
  ${planted.legs}if (grounded && skeleton == 0u) {
    let left=P[22];let right=P[26];
    let dl=dot(slope,left.xz);let dr=dot(slope,right.xz);
    let low=min(left.y,right.y);
    let correction=clamp(.072-low,-.034,.06)*(1.-smoothstep(.105,.17,low));
    let sink=min(min(dl,dr),0.)+correction-stumble.x;
    for(var i=0u;i<BONES;i++){P[i].y+=sink;}
    let normal=normalize(vec3f(-slope.x,1.,-slope.y));
    for(var s=0u;s<2u;s++){
      let foot=22u+4u*s;
      let start=select(left,right,s==1u);
      let contact=1.-smoothstep(.087,.157,start.y);
      let elevation=select(dl,dr,s==1u);
      let stepUp=select(0.,stumble.y*.19,(s==0u)==(bend.y>.5));
      let height=mix(start.y+correction,.073,contact)+elevation+stepUp;
      plant(foot-2u,vec3f(start.x,height,start.z));
      let flat=between(qrot(G[foot],Y),normal);
      G[foot]=qmul(qmix(vec4f(0.,0.,0.,1.),flat,contact),G[foot]);
      G[foot+1u]=qmix(G[foot+1u],G[foot],contact);
      P[foot+1u]=P[foot]+qrot(G[foot],restAt(foot+1u)-restAt(foot));
    }
  }
  if(skeleton==0u && commands[c+32u]!=0u){
    let act=half2(commands[c+32u]);
    if(act.x>0.0){swingArm(7u,mix(P[9],P[3]+vec3f(.07,.02,-.24),act.x),G[9]);}
    if(act.y>0.0){
      let sway=sin(frame.time*3.4+bend.y*8.);
      swingArm(14u,mix(P[16],P[3]+vec3f(.21,.22+sway*.095,-.41),act.y),G[16]);
      G[5]=qmul(turn(X,-.26*act.y),G[5]);
    }
  }
  let gripMode=commands[c+27u];
  if(gripMode!=0u) {
    let effort=half2(commands[c+28u]);
    attackGrip(gripMode,effort.x,bend.y,effort.y,(size.y-1.0)*.34);
  }
  let planted = bitcast<f32>(commands[c+33u]);
  if(planted>0.0) {
    // kit_gear's pavise has a 28 cm strap drop and a 62 cm half-height.
    P[31]=mix(P[31],vec3f(-.145,.905,-.615),planted);
    G[31]=qmix(G[31],normalize(vec4f(-.069,.7213,-.5156,-.4573)),planted);
  }
  if(commands[c+34u]!=0u){
    // Keep the bird upright when the handler turns his forearm.
    let wrist=qmix(G[9],vec4f(0.,0.,0.,1.),.90);
    swingArm(7u,vec3f(-.31,1.31,-.366),wrist);
  }
  if (skeleton == 0u && near && commands[c + 35u] != 0xffffffffu) {
    let keep = slot * 16u; if (fresh || planted > 0.0) { for (var i = 0u; i < 9u; i++) { cloth[keep + i].w = 0.0; } }
    if (planted <= 0.0) { giveWay(c + ${CLEAR}u, commands[c + 35u], keep, select(min(frame.dt, 0.05), 1.0, fresh), slope); }
  }
  // Into the world. Height scales everything, girth widens the trunk and limbs.
  let drop = bitcast<f32>(commands[c+23u]);
  var face = turn(Y, yaw); let tall = size.x;
  if (skeleton == 0u && drop > 0.0) {
    // Catch hands, toes and folded knees that already dip below the
    // authored floor, then carry that floor, with the whole pose, uphill.
    restKnee(21u); restKnee(25u);
    for (var b = 0u; b < 28u; b++) { P[b].y = max(P[b].y, 0.035); }
  }
  if ((skeleton == 0u && drop > 0.0) || (skeleton != 0u && speed.y > 0.0)) {
    face = qmul(between(Y,normalize(vec3f(-slope.x,1.,-slope.y))),face);
  }
  for (var b = 0u; b < BONES; b++) { P[b] = place + qrot(face, P[b] * tall); G[b] = qmul(face, G[b]); }
  if (skeleton == 1u && commands[c + 35u] != 0u) { hooves(slot * 16u, place.y, tall, fresh, commands[c + 35u] == 2u, min(frame.dt, 0.05)); }

  if(skeleton==0u && speed.y>0.0){
    let hips=P[0].xz;
    for(var b=0u;b<BONES;b++){
      if(b!=30u && b!=31u){
        P[b].y+=speed.y*(1.-smoothstep(.37,1.02,distance(P[b].xz,hips)));
      }
    }
  }
  if(passive && (seat==1u||seat==2u||seat==5u||seat==6u||seat==8u||seat==10u)){
    // Put carried weapons at rest next to the seat. The audience keeps its hands free.
    P[30]=place+qrot(face,vec3f(.35,.09,.08));G[30]=qmul(face,between(shaftR,Z));
    P[31]=place+qrot(face,vec3f(-.36,.38,.1));G[31]=face;
    // A pavise is as high as he is when he sits: laid down like the others it lay across him and his neighbour. It stands on its foot behind his seat.
    if(planted>0.0){P[31]=place+qrot(face,vec3f(0.,.905,.47)*tall);G[31]=qmul(face,normalize(vec4f(-.069,.7213,-.5156,-.4573)));}
  }
  if(drop>0.0) {
    for(var b=30u;b<=31u;b++) {
      let side=select(1.0,-1.0,b==31u);
      let toss=select(.93,.72,b==31u);
      let t=clamp(speed.x/toss,0.,1.);
      let air=4.*t*(1.-t);
      let spread=.44+bend.y*.61;
      let offset=vec3f(side*spread,select(.045,.074,b==31u),side*(.17+.58*bend.y));
      var targetP = qrot(face,offset);
      var targetQ = qmul(face,select(between(shaftR,Z),between(normalize(vec3f(-.73,.68,.05)),Y),b==31u));
      if (skeleton == 0u && commands[c+28u] == 1u) {
        let start = c + ${CLEAR}u;
        let item = start + (b-30u)*3u;
        let xz = half2(commands[item+2u]);
        targetP = vec3f(xz.x,half2(commands[start+6u])[b-30u],xz.y);
        targetQ = normalize(vec4f(half2(commands[item]),half2(commands[item+1u])));
      }
      P[b]=mix(P[b],place+targetP,select(drop*drop,t,speed.x>0.)) + Y*air*toss*.75;
      G[b]=qmix(G[b],targetQ,select(drop,t,speed.x>0.));
      G[b]=qmul(turn(X,air*side*2.4),G[b]);
    }
  }
  // Cloth bones are pendulums with weight and drag. Tips live in the world, so they lag behind on their own.
  if (skeleton == 0u && near) {
    for (var i = 0u; i < 8u; i++) {
      let b = 32u + i; let p = u32(parentOf(b)); let o = (slot * 8u + i) * 2u; let down = select(0.36, 0.42, i < 4u) * tall; let anchor = P[p] + qrot(G[p], restAt(b) - restAt(p)) * tall; P[b] = anchor;
      var hang = vec3f(0.0, -1.0, 0.0); if (i >= 4u && i < 7u) { hang = normalize(vec3f(0.0, -1.0, 0.16)); } if (i == 7u) { hang = vec3f(0.0, -1.0, 0.0); }
      var home = anchor + qrot(G[p], hang) * down;
      if(i<4u && drop==0.) {
        let forward=qrot(face,-Z);let side=qrot(face,X);
        let kl=dot(P[21]-P[20],forward);
        let kr=dot(P[25]-P[24],forward);
        let bendL=select(kr,kl,i==2u);
        let swing=select(select(min(0.0,min(kl,kr)),max(kl,kr),i==0u),bendL,i>=2u);
        let gait=bitcast<f32>(commands[c+31u])*6.283;
        let flutter=sin(gait*2.+f32(i)*2.1+beat*.33)*.033;
        let flare=select(-1.,1.,i==3u)*(.04+.17*abs(swing));
        home+=forward*(swing*.92+flutter)+side*select(.013*sin(beat+f32(i)),flare,i>=2u);
      } var tip = cloth[o].xyz; var last = cloth[o + 1u].xyz;
      if (fresh || !near || distance(tip, anchor) > 2.0) { tip = home; last = home; }
      let step = min(frame.dt, 0.033); let gust = frame.wind.xyz * (0.55 + 0.45 * sin(frame.time * 2.3 + place.x * 0.7 + place.z * 0.9 + f32(i)));
      var next = tip + (tip - last) * select(0.93, exp(-2.76 * step), i >= 4u && i < 7u) + (vec3f(0.0, -9.8, 0.0) + (home - tip) * select(26.0, 60.0, i < 4u || i == 7u) + gust * select(1.6, 0.25, i < 4u || i == 7u)) * step * step;
      if (i<4u && drop==0.) {
        // Limit cloth lag in a sprint. The front hem clears the leading thigh.
        let drift=next-home;
        next=home+drift*min(1.,.125/max(.001,length(drift)));
        if(i==0u) {
          let forward=qrot(face,-Z);
          let knee=max(dot(P[21]-anchor,forward),dot(P[25]-anchor,forward));
          next+=forward*max(0.,knee+.09-dot(next-anchor,forward));
        }
      }
      // Cloaks stay behind the back as it is, bent or not. Below the hips they and the back of a coat stay behind the legs, at the height where they hang. Straight back from the neck to behind the knees they stood over a bent man like a tent.
      // Running lifts a cloak, it does not fly: the lower end of his pointed at the sky.
      if (i >= 4u && i < 7u) { next.y = min(next.y, anchor.y - 0.55 * down); }
      if (i >= 4u && i < 7u) { let spine = qrot(G[select(0u, 3u, i == 4u)], Z); next += spine * max(0.0, dot(anchor - next, spine) - 0.02); }
      if ((i == 1u && drop == 0.0) || i == 5u || i == 6u) {
        let back = qrot(face, Z); var legs = -1e9;
        for (var k = 20u; k <= 24u; k += 4u) {
          let low = select(k, k + 1u, next.y < P[k + 1u].y); let fall = P[low].y - P[low + 1u].y;
          legs = max(legs, dot(mix(P[low], P[low + 1u], clamp((P[low].y - next.y) / max(fall, 0.05), 0.0, 1.0)), back));
        }
        next += back * max(0.0, legs + 0.1 - dot(next, back));
      }
      let d = normalize(next - anchor); next = anchor + d * down; cloth[o] = vec4f(next, cloth[o].w); cloth[o + 1u] = vec4f(tip, cloth[o + 1u].w);
      let was = select(normalize(home - anchor), qrot(G[p], hang), i == 1u); G[b] = qmul(between(was, d), G[p]);
      if (i >= 4u && i < 6u) { P[b + 1u] = anchor + qrot(G[b], restAt(b + 1u) - restAt(b)) * tall; }
    }
  }

  let base = (frame.now + slot * BONES) * 3u; let wide = size.y;
  for (var b = 0u; b < BONES; b++) {
    let q = G[b]; var x = qrot(q, X); var y = qrot(q, Y); var z = qrot(q, Z); var g = vec3f(tall);
    if (skeleton == 0u) {
      if (b <= 3u || (b >= 32u && b != 39u)) { g = vec3f(wide, 1.0, 1.0 + (wide - 1.0) * 1.35) * tall; }
      else if (b == 4u) { g = vec3f(1.0 + (wide - 1.0) * 0.6, 1.0, 1.0 + (wide - 1.0) * 0.6) * tall; }
      else if ((b >= 20u && b <= 21u) || (b >= 24u && b <= 25u)) { g = vec3f(1.0 + (wide - 1.0) * 0.8, 1.0, 1.0 + (wide - 1.0) * 0.8) * tall; }
      else if ((b >= 7u && b <= 8u) || (b >= 14u && b <= 15u)) { g = vec3f(1.0 + (wide - 1.0) * 0.6) * tall; }
      if (b >= 6u && b <= 19u) { let out = qrot(G[3], X) * ((wide - 1.0) * 0.17 * tall * select(1.0, -1.0, b <= 12u)); P[b] += out; } if (b == 30u) { P[b] += qrot(G[3], X) * ((wide - 1.0) * 0.17 * tall); } if (b == 31u) { P[b] -= qrot(G[3], X) * ((wide - 1.0) * 0.17 * tall); }
    }
    x *= g.x; y *= g.y; z *= g.z; let r = restAt(b); let t = P[b] - (x * r.x + y * r.y + z * r.z);
    let a = vec4f(x.x, y.x, z.x, t.x); let h = vec4f(x.y, y.y, z.y, t.y); let j = vec4f(x.z, y.z, z.z, t.z);
    let dest = base + b * 3u;
    bones[dest] = a; bones[dest + 1u] = h; bones[dest + 2u] = j;
    if (fresh || commands[c + 21u] != 0u) {
      let other = (u32(frame.camera.w) + slot * BONES + b) * 3u;
      bones[other] = a; bones[other + 1u] = h; bones[other + 2u] = j;
    }
  }
}
`;

/** Arrows and other things fixed to a soldier's bone: parent matrix times a local one. */
export const attachShader = /* wgsl */ `
struct Frame { count: u32, now: u32, pad0: u32, pad1: u32 };
@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(1) var<storage, read> items: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> bones: array<vec4f>;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= frame.count) { return; }
  let o = id.x * 4u; let link = vec4u(bitcast<vec4u>(items[o]));
  let p = (frame.now + link.x * ${BONES}u + link.y) * 3u; let c = (frame.now + link.z * ${BONES}u + link.w) * 3u;
  let a = mat3x4f(bones[p], bones[p + 1u], bones[p + 2u]);
  for (var r = 0u; r < 3u; r++) { bones[c + r] = vec4f(dot(a[r].xyz, vec3f(items[o + 1u].x, items[o + 2u].x, items[o + 3u].x)), dot(a[r].xyz, vec3f(items[o + 1u].y, items[o + 2u].y, items[o + 3u].y)), dot(a[r].xyz, vec3f(items[o + 1u].z, items[o + 2u].z, items[o + 3u].z)), dot(a[r].xyz, vec3f(items[o + 1u].w, items[o + 2u].w, items[o + 3u].w)) + a[r].w); }
}
`;

/**
 * Writes the triangle list. Each entry is one soldier at one level of detail; every part he wears is copied into place with
 * his slot and the part's place in his kit packed into the vertex number, so the whole army is a single draw.
 */
export const indexShader = /* wgsl */ `
struct Batch { first: u32, count: u32, cards: u32, pad: u32 };
@group(0) @binding(0) var<uniform> batch: Batch;
@group(0) @binding(1) var<storage, read> entries: array<vec2u>;
@group(0) @binding(2) var<storage, read> dress: array<u32>;
@group(0) @binding(3) var<storage, read> parts: array<vec4u>;
@group(0) @binding(4) var<storage, read> source: array<u32>;
@group(0) @binding(5) var<storage, read_write> result: array<u32>;
@group(0) @binding(6) var<storage, read> verts: array<u32>;
fn indexAt(s: u32) -> u32 { return (source[s >> 1u] >> ((s & 1u) * 16u)) & 0xffffu; }
fn side(base: u32, i: u32, mask: u32) -> u32 {
  let joint = verts[(base + i) * 6u + 3u] & 255u;
  return (mask >> min(joint,31u)) & 1u;
}
@compute @workgroup_size(64)
fn main(@builtin(workgroup_id) group: vec3u, @builtin(local_invocation_index) lane: u32) {
  let at = group.x + group.y * 32768u; if (at >= batch.count) { return; }
  let e = entries[batch.first + at]; let slot = e.x & 0xfffu; let level = (e.x >> 13u) & 3u; var to = e.y;
  for (var k = 0u; k < 32u; k++) {
    let word = dress[slot * 64u + k]; if (word == 0u) { break; }
    if (((word >> 16u) & 1u) != select(batch.cards,0u,(e.x & 32768u)!=0u)) { continue; }
    let list = parts[(word & 0xffffu) * 3u + 1u + (level >> 1u)]; let firstIndex = select(list.x, list.z, (level & 1u) == 1u); let n = select(list.y, list.w, (level & 1u) == 1u);
    let tag = (e.x << 19u) | (k << 14u); let hidden = (word & 0x80000000u) != 0u;
    let mask = dress[slot * 64u + 63u];
    if (mask == 0u) {
      for (var i = lane; i < n; i += 64u) { result[to + i] = select(tag | indexAt(firstIndex + i), tag, hidden); }
    } else {
      let base = parts[(word & 0xffffu) * 3u].x;
      for (var i = lane * 3u; i < n; i += 192u) {
        let a = indexAt(firstIndex+i); let b = indexAt(firstIndex+i+1u); let c = indexAt(firstIndex+i+2u);
        let sum = side(base,a,mask) + side(base,b,mask) + side(base,c,mask);
        let omit = hidden || (sum > 0u && sum < 3u);
        result[to+i] = select(tag | a,tag,omit); result[to+i+1u] = select(tag | b,tag,omit); result[to+i+2u] = select(tag | c,tag,omit);
      }
    }
    to += n;
  }
}
`;
