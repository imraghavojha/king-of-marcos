import { clamp, face, mix, type Frame, type Model } from './score.ts';
import type { Snapshot, Vec3 } from '../../shared/types.ts';
import { facing, type Pose } from './people.ts';
import { hands, help, helping } from './hand.ts';
/** Who hangs at an edge with both hands, or has just come up over it: where the lip is and which way he looks, and when he let go of it. */
const hanging = new Map<string, { t: number; lip: Vec3; along: [number, number]; yaw: number; from: number; up: number | null }>();
const DOWN = 1.92, HALFWAY = 0.95, OVER = 0.85;
/** True as long as he is drawn here and nowhere else. */
function hangs(f: Frame, p: NonNullable<Snapshot['people']>[number], at: Vec3, alpha: number, course: typeof hands.course) {
  const key = 'person:' + p.id, on = p.hang && course ? course.def.edges!.findIndex((e) => e.id === p.hang) : -1;
  let h = hanging.get(key);
  if (h && f.t < h.t) h = void hanging.delete(key);
  if (on >= 0) {
    const e = course!.edge(on), u = e.length / 2, helper = f.s.players.find((q) => q.stunt?.kind === 'grip' && q.stunt.on === on);
    // Whoever has him by the wrist takes half of it. The rest he does himself.
    const pulled = helper ? smooth(0, 40, helper.stunt!.t + alpha) : 0;
    h = { t: f.t, lip: [e.a[0] + e.tx * u, e.a[1] + e.ty * u, e.a[2] + e.tz * u], along: [e.tx, e.tz], yaw: Math.atan2(e.ox, e.oz), from: DOWN + (HALFWAY - DOWN) * pulled, up: null };
    hanging.set(key, h);
  } else if (!h) return false;
  else h.up ??= f.t;
  const k = h.up === null ? 0 : clamp((f.t - h.up) / OVER), rise = smooth(0, 0.7, k), into = smooth(0.35, 1, k);
  if (k >= 1) return hanging.delete(key), false;
  h.t = f.t;
  const out: Vec3 = [h.lip[0] + Math.sin(h.yaw) * 0.3, h.lip[1] - h.from * (1 - rise), h.lip[2] + Math.cos(h.yaw) * 0.3], grip = (side: number): Vec3 => [h.lip[0] + h.along[0] * side - Math.sin(h.yaw) * 0.06, h.lip[1] + 0.02, h.lip[2] + h.along[1] * side - Math.cos(h.yaw) * 0.06];
  const side = Math.sign(h.along[0] * Math.cos(h.yaw) - h.along[1] * Math.sin(h.yaw)) || 1;
  f.actor(key, p.kind, mix(out, [at[0], Math.max(at[1], out[1]), at[2]], into), 'wait', h.yaw, { pitch: -0.5 * Math.sin(Math.PI * rise) * (1 - into), roll: h.up === null ? 0.05 * Math.sin(f.t * 1.9) : 0, ...(k < 0.6 && { leftHand: grip(-0.24 * side), rightHand: grip(0.24 * side) }) });
  return true;
}
const smooth = (a: number, b: number, v: number) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export function common(f: Frame, previous: Snapshot | null, alpha: number, course = hands.course) {
  f.m.ladders?.forEach((l, i) => {
    const { foot, height } = l;
    if (f.s.ladders?.[i] === 1 || f.m.id === '03-dine-in') return; // Steel hatch ladder is part of the Tapo interior.
    const age = Math.max(
      i === 0 ? f.age('ladder/fall') : -1,
      f.age('ladder/' + (f.m.ladders?.[i].id ?? i) + '/topple'),
    );
    const fallen = f.s.ladders?.[i] === 2 || age >= 0;
    const v = fallen ? (age >= 0 ? clamp(age / 0.92) : 1) : 0;
    // Upright, a hand's reach in front of whoever climbs: he goes straight up, and a lean would carry the rungs through him at its
    // foot and away from him at its top. The hooks go over the edge. Shoved over, it falls away from the wall.
    const yaw = l.face ?? (f.m.yaw ?? 0) + Math.PI;
    f.put('ladder' + i, 'ladder', f.at(foot, 0, 0, -(l.off ?? 0.32), yaw), { height, pitch: 1.5 * v * v, yaw });
    if (!fallen) f.light('ladderLight' + i, f.at(foot, 0, height - 0.21, 0.55), 82, 4);
  });
  for (const p of f.s.people ?? []) {
    if (p.id === 'swimmer' && p.mode !== 'carry') {
      const caught = clamp(f.age('rope/caught') / 10);
      const bank = f.at('bank'),
        east = f.at('eastSteps'),
        yaw = face(east, bank);
      f.actor(
        'person:swimmer',
        'survivor',
        f.at(p.position, 0, -0.63 * (1 - caught), 0.51 * (1 - caught), yaw),
        'hide',
        yaw,
      );
      continue;
    }
    if (
      f.m.id === '06-home-court' &&
      !f.shown('strahan', 'prison') &&
      p.mode === 'wait' &&
      ['coach', 'nurse', 'janitor', 'student'].includes(p.id)
    )
      continue;
    if (p.id === 'actor' && f.is('Cut the actors loose')) continue;
    if (p.id === 'witness' && (f.s.bossPhase === 'trial' || f.from('Let the snow settle'))) continue;
    if (
      p.id === 'guard' &&
      f.is(
        'Find who is knocking',
        'Wait for his keys',
        'Send him over the bridge',
        'Clear the lobby',
        'Get out from under it',
        'Look back',
        'complete',
      )
    )
      continue;
    if (p.id === 'litter') {
      if (!f.is('Hold the rope') || (f.s.objective?.progress ?? 0) >= 0.65) continue;
      f.actor('patient', 'prisoner', f.at(p.position, -0.71, 1.15), 'wait', 1.57, { roll: -1.57 });
      continue;
    }
    const before = previous?.people?.find((q) => q.id === p.id)?.position ?? p.position;
    const walk = Math.hypot(p.position[0] - before[0], p.position[2] - before[2]) > 0.002;
    const carried = p.mode === 'carry',
      hidden = p.mode === 'hide';
    if (carried) {
      const carrier = f.s.players.find((actor) => actor.id === p.player || actor.carrying === p.id);
      if (carrier) {
        f.actor('person:' + p.id, p.id === 'boy' ? 'student' : 'prisoner', carrier.position, 'wait', carrier.yaw, {
          carrier: carrier.id,
        });
        continue;
      }
    }
    // On his back, his collar in the hand of whoever drags him, his heels in the grass.
    const holder = p.mode === 'drag' ? f.s.players.find((actor) => actor.dragging === p.id) : undefined;
    if (holder) {
      const at = mix(before, p.position, alpha),
        away = face(holder.position, at);
      f.actor('person:' + p.id, p.kind === 'wounded' ? 'prisoner' : p.kind, [at[0] - Math.sin(away) * 0.75, at[1] + 0.08, at[2] - Math.cos(away) * 0.75], 'wait', away, { pitch: 1.2 });
      continue;
    }
    // He has somebody by the wrist: at the edge, his face to it, in the pose of hand.ts.
    const held = p.grip === undefined ? undefined : f.s.players.find((q) => q.id === p.grip);
    if (held?.stunt && hands.course) {
      const e = hands.course.edge(held.stunt.on), u = held.stunt.u, up = held.stunt.kind === 'lift' ? clamp((held.stunt.t + alpha) / held.stunt.n) : 0;
      help('person:' + p.id, held.id, [e.a[0] + e.tx * u, e.a[1] + e.ty * u, e.a[2] + e.tz * u], up);
      f.actor('person:' + p.id, p.kind, mix(before, p.position, alpha), 'wait', Math.atan2(-e.ox, -e.oz));
      continue;
    }
    if (hangs(f, p, p.position, alpha, course)) continue;
    // His step is backwards, still facing the friend he just pulled up.
    if (p.id === 'lee' && f.m.id === '13-bus-loop' && hands.course && helping('person:lee')) {
      const e = hands.course.edge(0);
      f.actor('person:lee', p.kind, mix(before, p.position, alpha), 'wait', Math.atan2(-e.ox, -e.oz));
      continue;
    }
    const pose: Pose =
      p.id === 'incoming' && f.recent('class/crossing', 4)
        ? 'wave'
        : p.id === 'porter-chair'
          ? 'sit'
          : f.m.id === '06-home-court' &&
              f.recent('rollcall/names', 8) &&
              f.age('rollcall/names') > ['coach', 'nurse', 'janitor', 'student'].indexOf(p.id) * 1.28
            ? 'wave'
            : walk
              ? 'run'
              : p.kind === 'wounded'
                ? 'floor'
                : hidden
                  ? 'hide'
                  : 'wait';
    const pos = mix(before, p.position, alpha);
    if (p.id === 'ybarra') {
      f.actor('person:ybarra', 'shawl', pos, walk ? 'run' : 'wave', walk ? face(before, p.position) : facing('person:ybarra', pos), { ground: true });
      continue;
    }
    if (p.id.startsWith('held') && f.m.id === '10-epiphany') {
      const k = Number(p.id.slice(4));
      const listening = f.is('Open the waiting room') && k % 3 === 0;
      f.actor(
        'person:' + p.id,
        ['student', 'owner', 'neighbour', 'prisoner', 'roommate', 'mechanic'][k % 6],
        pos,
        walk ? 'walk' : listening ? 'wave' : p.mode === 'wait' ? 'hide' : 'wait',
        walk ? face(before, p.position) : face(pos, f.at('waiting')),
      );
      continue;
    }
    if (f.m.id === '04-new-year') {
      // They do not all stand and stare. Most of them have found a wall to sit against and something else to look at.
      const k = [...p.id].reduce((n, c) => n + c.charCodeAt(0), 0),
        still = !walk && p.mode === 'wait';
      f.actor('person:' + p.id, 'held' + (k % 8), pos, walk ? pose : still ? (['sit', 'hide', 'sit', 'wait', 'sit'] as const)[k % 5] : 'wait', walk ? face(before, p.position) : k * 2.1 + 0.18 * Math.sin(f.t * 0.23 + k));
      continue;
    }
    if (p.id === 'resident' && f.is('Help next door')) continue;
    if (p.id === 'resident' && !walk && p.mode === 'wait' && f.active('door')) pos[1] -= 0.8;
    f.actor(
      'person:' + p.id,
      p.id === 'coach'
        ? 'owner'
        : p.id === 'nurse'
          ? 'neighbour'
          : p.id === 'janitor'
            ? 'mechanic'
            : p.id === 'student'
              ? 'roommate'
              : p.id === 'cook'
                ? 'cook'
                : p.id === 'incoming' || p.id === 'late' || p.id === 'witness'
                  ? 'roommate'
                  : p.kind === 'wounded'
                    ? 'prisoner'
                    : p.kind,
      pos,
      pose,
      // Nobody turns to the player with the whole body. Who comes close is looked at, see folk/mind.ts.
      walk ? face(before, p.position) : facing('person:' + p.id, pos),
      // Released in a jump, the drop mark still has the airborne player's
      // height until the next errand. He lands on the roof under that mark.
      p.id === 'wallHurt' ? { ground: true } : {},
    );
  }
  const used = new Map<string, number>();
  for (const { position, reward } of f.s.pickups ?? []) {
    const key = position.join(','),
      n = used.get(key) ?? 0;
    used.set(key, n + 1);
    const id = 'pickup' + key + ':' + n;
    const at = f.at(position, n * 0.75, 0.028);
    const simple: Model | null =
      reward === 'heal'
        ? 'aid'
        : reward === 'ammo'
          ? 'ammo'
          : reward === 'repair'
            ? 'tools'
            : reward === 'firework'
              ? 'rockets'
              : reward === 'propane'
                ? 'bottle'
                : reward === 'bottle'
                  ? 'junkBottle'
                  : reward === 'brick'
                    ? 'junkBrick'
                    : reward === 'phone'
                      ? 'junkPhone'
                      : null;
    if (simple) f.put(id, simple, at, { ground: true, gives: true });
    else {
      const distance = Math.min(
        ...f.s.players.map((p) => Math.hypot(p.position[0] - at[0], p.position[1] - at[1], p.position[2] - at[2])),
      );
      f.put(id, 'case', at);
      f.put(id + 'lid', 'lid', f.at(at, 0, 0.217, -0.221), { pitch: -clamp((7 - distance) / 3) * 1.93 });
      const weapon =
        reward === 'crossbow'
          ? 'bow'
          : reward === 'pistol' || reward === 'revolver'
            ? 'pistol'
            : reward === 'knife'
              ? 'knife'
              : reward === 'poleaxe'
                ? 'hatchet'
                : reward === 'pumpShotgun' || reward === 'doubleBarrel' || reward === 'autoShotgun'
                  ? 'shotgun'
                  : reward === 'grenade' || reward === 'dynamite'
                    ? 'ammo'
                    : 'rifle';
      f.put(id + 'gun', weapon, f.at(at, 0, 0.208), { size: reward === 'crossbow' ? 0.69 : 1, gives: true });
    }
    f.light(id + 'work', f.at(at, 0, 0.64), 12, 1.55, 0xffe2a6);
  }
  // It rings: twice a second the picture lights up, and in the last second it does not stop.
  for (const p of f.s.phones ?? []) {
    const left = p.until - f.s.tick,
      on = left < 30 || left % 15 < 8;
    f.put('phone' + p.id, 'junkPhone', f.at(p.position, 0, on ? 0.02 : 0), { yaw: on ? left * 0.9 : 0 });
    if (on) f.light('phone' + p.id, f.at(p.position, 0, 0.35), left < 30 ? 160 : 80, 9, left < 30 ? 0xff5540 : 0x9fd4ff);
  }
  const d = f.s.duel;
  if (d) {
    if (!d.accepted) f.put('challenge', 'glove', f.at(d.center, 0, 0.041), { pitch: -1.57 });
    f.light('ring', f.at(d.center, 0, 2.42), d.accepted ? 230 : 130, d.radius + 1);
  }
}
