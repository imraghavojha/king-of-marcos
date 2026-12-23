import { clamp, face, mix, type Score } from '../score.ts';
export const topDown: Score = (f) => {
  const top = f.at('roofA'),
    gone = f.is('complete') || f.has('kellam/fall/6');
  if (gone) {
    // Separate low mounds leave the walk out and the camera unobstructed.
    for (const [i, p] of ['lobbyStair', 'screen', 'counter', 'canopy'].entries()) {
      f.put('mound' + i, 'scree', f.at(p, 0, i === 3 ? -0.93 : -0.27), { yaw: 1.78 * i, size: i === 3 ? 0.48 : 1.12 });
    }
    for (let i = 0; i < 14; i++) {
      const t = (i * 0.68 + f.t) % 9;
      f.put(
        'sheet' + i,
        'leaf',
        f.at('canopy', Math.sin(i * 41) * 14 + t * 0.61, 14 - t * 1.53, Math.cos(i * 87) * 8 + t * 1.8),
        { pitch: t * 2 + i, roll: t, yaw: i },
      );
    }
    return;
  }
  if (f.recent('stone/loose', 3)) {
    const time = f.age('stone/loose'),
      v = clamp(time / 3);
    const p = mix(f.at('engineWest', 0, 7), f.at('gap', 0, 1.52), v);
    f.put('shot', 'rock', f.at(p, 0, 30 * v * (1 - v)), { size: 1.72, roll: time * 6 });
  }
  if (f.is('Cross the roof'))
    f.put('guild', 'flag', f.at('plantWest', 0, 1.16), { yaw: 1.8, roll: 0.075 * Math.sin(7 * f.t) });
  if (f.is('Cross the banquet hall', 'Get off the roof')) {
    for (let i = 0; i < 4; i++) f.put('place' + i, 'banquet', f.at('banquet', 2.63 * (i - 1.5), 0), { yaw: 0.142 });
  }
  if (f.recent('stone/hit', 3.2)) {
    const p = f.s.players[0]?.position;
    const t = f.age('stone/hit');
    if (p && p[1] < 6)
      for (let i = 0; i < 3; i++)
        f.put('lamp' + i, 'lamp', f.at(p, i * 2 - 1.92, 2.6, -1.26), { roll: 0.46 * Math.sin(t * 6) * Math.exp(-t) });
  }
  if (f.is('Clear the tenth floor'))
    for (const p of ['ten', 'tenWest', 'tenEast']) f.light(p, f.at(p, 0, 1.34), 188, 5);
  if (f.recent('nine/knock', 3.6)) {
    const knock = f.age('nine/knock') % 1.2;
    f.put('knockDoor', 'door', f.at('nineWest', 0.68, 0, -0.45), {
      yaw: 1.94,
      roll: 0.013 * Math.sin(knock * 27) * Math.exp(-6 * knock),
    });
  }
  if (f.is('Find who is knocking', 'Wait for his keys')) {
    // The guard's wait area is also where the party stops. He steps
    // towards the desk, turns, and offers the cup back across the aisle.
    const mark = f.s.people?.find((p) => p.id === 'guard')?.position ?? f.at('nineWest');
    const hall = face(mark, f.at('nine'));
    const guard = f.at(mark, 0.22, 0, -1.56, hall);
    const yaw = hall + Math.PI;
    const at = (x: number, y: number, z: number) => f.at(guard, x, y, z, yaw);
    const wait = f.is('Wait for his keys'),
      keys = f.has('guard/keys'),
      pour = wait ? clamp((f.elapsed - 1) / 3) - clamp((f.elapsed - 5) / 1.4) : 0;
    const bottle = at(keys ? 0.42 : -0.26 - 0.087 * pour, keys ? 0.77 : 1.14 + 0.172 * pour, -0.384);
    const lid = at(0.18 - 0.209 * pour, keys ? 0.77 : 1.106, -0.384);
    const attempt = Math.min(4, Math.max(0, f.age('guard/keys')) / 4);
    const turn = Math.sin((attempt % 1) * Math.PI);
    const ring = at(-0.14 - 0.39 * turn, 0.976 + 0.064 * turn, -0.31 - 0.23 * turn);
    const roll = -1.64 * pour;
    f.actor(
      'guard',
      'owner',
      guard,
      keys ? 'work' : wait ? 'read' : 'wait',
      keys ? yaw + 0.83 : yaw,
      !wait
        ? {}
        : keys
          ? { leftHand: ring }
          : {
              leftHand: f.at(bottle, -0.06 * Math.sin(roll), 0.06 * Math.cos(roll), 0.035, yaw),
              rightHand: f.at(lid, 0.053, 0.051, 0.021, yaw),
            },
    );
    f.put('stop', 'door', at(-1.46, 0, -0.64), {
      yaw: yaw + (keys ? clamp((f.age('guard/keys') - 16) / 2) * 1.46 : 0.016 * Math.sin(f.t * 12)),
    });
    if (wait) {
      f.put('flask', 'flask', bottle, { yaw, roll });
      f.put('lid', 'cup', lid, { yaw });
      if (pour > 0.97) f.put('stream', 'stream', f.at(bottle, 0.316, -0.02, 0, yaw), { yaw });
      if (keys) {
        f.put('stool', 'crate', at(0.31, 0.26, -0.53));
        f.put('ring', 'keys', ring, { yaw, roll: Math.sin(attempt * 6.28) * 0.7, size: 1.51 });
      }
    }
    f.light('guardLight', at(0.63, 1.91, -0.74), 378, 4, 0xffd69a);
  }
  if (f.is('Send him over the bridge')) {
    const u = clamp(f.elapsed / 22);
    f.actor(
      'guard',
      'owner',
      mix(f.at('hillDoor'), f.at('hillStair'), u),
      f.has('hill/wave') ? 'wave' : 'walk',
      face(f.at('hillDoor'), f.at('hillStair')) + (u === 1 ? 3.14 : 0),
    );
    if (f.recent('hill/fog', 8))
      for (let i = 0; i < 3; i++)
        f.put('fog' + i, 'dust', f.at('hillStair', Math.sin(i + f.t) * 3, 1 + i * 0.74, 1.2 * i), { size: 1.14 });
    f.light('exit', f.at('hillDoor', 0, 0.42), 414, 4, 0xc2d5eb);
  }
  if (f.recent('sling/cut', 2)) {
    const t = clamp(f.age('sling/cut') / 1.4);
    f.put('loose', 'rope', f.at('engineHill', 0, 3.9 * (1 - t * t)), { roll: 1.55 * t, size: 1.86 });
  }
  if (f.active('sling')) {
    f.put('sling', 'rope', f.at('sling', 0, 0.56), { size: 2.3, roll: 0.35 });
    f.put('rag', 'band', f.at('sling', 0, 2.1), { size: 1.47 });
    f.light('slingLight', f.at('sling', 0, 2.6), 1250, 5);
  }
  if (f.has('nine/crack') && !f.has('kellam/fall/3')) f.put('crack', 'wire', f.at('nine', 0, 2.8), { yaw: 1.6 });
  if (f.recent('stone/hit', 2) || f.recent('lobby/pillars', 2)) {
    const p = f.s.players[0]?.position ?? top;
    f.put('powder', 'dust', f.at(p, 0, 2.4 - (f.t % 1.2) * 2, -1.21), { yaw: f.t });
  }
};
