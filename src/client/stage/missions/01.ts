import { clamp, face, mix, type Frame, type Score } from '../score.ts';
// Route on the surveyed switchbacks and through the two openings in the fence.
function along(f: Frame, path: string[], fraction: number) {
  const at = clamp(fraction) * (path.length - 1),
    k = Math.min(Math.floor(at), path.length - 2);
  const p = f.at(path[k]),
    q = f.at(path[k + 1]);
  return { point: mix(p, q, at - k), bearing: face(p, q) };
}
const balconyRun = [
  'stairDoor',
  'stair',
  'upperTurn',
  'upperReturn',
  'landing',
  'middle',
  'lowerTurn',
  'lowerReturn',
  'bottom',
  'corridor',
  'passage',
  'out',
];
const evacuation = ['grill', 'gateApproach', 'gateIn', 'turn', 'gateOut', 'gateDeck', 'deck', 'clinic'];
export const quietHours: Score = (f) => {
  const yaw = (f.m.yaw ?? 0) - Math.PI;
  const resident = f.s.people?.find((p) => p.id === 'resident');
  const opened = f.has('neighbours/stairs') || resident?.mode === 'follow' || f.is('Brace the frame');
  const a = f.age('neighbours/stairs');
  const door = f.at('door', -0.48, -0.8, -0.01, yaw);
  const knock = f.is('Help next door') && f.elapsed % 3 < 0.6 ? 0.015 * Math.sin(f.t * 39) : 0;
  f.put('jamb', 'sill', f.at(door, 0.48, 0, 0, yaw), {
    yaw,
    roll: f.is('Brace the frame') && !f.has('door/free') ? 0.068 : 0,
  });
  const hit = f.age('stone/window');
  if (f.is('Get out') && hit < 0) {
    const left = Math.max(0, 1.2 - f.elapsed);
    f.put('stone', 'rock', f.at('wall', -left * 3, left * 7, 26 * left, yaw), { roll: -left * 8, size: 1.5 });
  } else if (hit >= 0 || f.from('Help next door')) {
    const slide = hit >= 0 ? clamp(hit / 0.78) : 1;
    const p = mix(f.at('wall'), f.at('stone'), 1 - (1 - slide) ** 2);
    p[1] += 0.27 * Math.abs(Math.sin(slide * Math.PI * 2)) * (1 - slide);
    f.put('stone', 'rock', p, { roll: slide * 8, size: 1.5 });
    if (hit >= 0 && hit < 2.9) {
      const drift = hit / 2.9;
      for (let i = 0; i < 3; i++)
        f.put(
          'fineDust' + i,
          'dust',
          f.at('wall', Math.sin(i * 2) * 0.57, 0.4 - 0.84 * drift, -0.27 - hit * (0.41 + 0.31 * i), yaw),
          { yaw: i + hit * 0.4, size: (0.23 + 0.2 * i) * (1 - drift) },
        );
      f.light('breachSky', f.at('wall', 0, 0.59, -1.33, yaw), 217 * (1 - drift), 4.8, 0xb9d6ff);
    }
    if (hit >= 0 && hit < 1.2) {
      for (let i = 0; i < 11; i++) {
        const t = hit * (1 + i * 0.039);
        const shard = f.at(
          'wall',
          Math.sin(i * 16) * t * 1.84,
          Math.max(-1.16, (i % 4) * t - 5 * t * t),
          -t * (1.6 + i * 0.15),
          yaw,
        );
        f.put('plaster' + i, 'rock', shard, { size: 0.11 + 0.04 * (i % 4), roll: t * i, pitch: t * (11 - i) });
      }
    }
  }
  // The first hand up the invading ladder belongs to a resident.
  // The broken wall lets the Christmas lights snag on the top rung.
  if(hit>0 && !f.from('Take the stairs')){
    const coming=clamp((hit-.85)/1.45);
    const pull=f.age('Back away from the window');
    const t=pull>=0?clamp(pull/2.5):f.from('Help next door')?1:0;
    const lip=f.at('sill',0,0,-.35,yaw);
    const top=f.at(lip,.46, -.97+coming*.75+Math.sin(f.t*3)*.04,.18,yaw);
    const safe=f.at('strand',.39,0,.72,yaw);
    const p=mix(top,safe,t);
    p[1]+=.28*Math.sin(t*Math.PI);
    if(t<1)f.actor('upstairs','roommate',p,t>0?'vault':'wave',yaw);
    else f.actor('upstairs','roommate',safe,'hide',yaw);
    const drop=clamp(hit/.78);
    for(let i=0;i<9;i++){
      const u=i/9;
      const sag=Math.sin(Math.PI*u);
      const cord=f.at(lip,.46+.22*Math.sin(hit*4+u*2)*sag*(1-t),
        2.56-drop*(.97+.64*u+(.84-.72*t)*sag),-i*.48,yaw);
      f.put('bulb'+i,'festive',cord,{yaw,pitch:drop*(-.15-(.56-.48*t)*Math.cos(Math.PI*u))});
      if(i===0||i===6)f.light('snag'+i,cord,46+18*Math.cos(5*hit),2.4,0xffbc57);
    }
    if(f.is('Catch her hand'))f.light('help',f.at(top,-.15,1.92,-.6,yaw),154,3,0xffe2b2);
  }
  if (f.is('Get out','Catch her hand','Back away from the window')) {
    f.light('softWindow', f.at('wall', 0, 0.28, -0.63, yaw), hit < 0 ? 95 : 310, 6, 0x92b6f8);
    f.light('exit', f.at('front', 0, 1.74, -0.5, yaw), hit < 0 ? 24 : 180, 4, 0xffcb83);
  }
  if (f.is('Help next door', 'Brace the frame')) {
    f.light('neighborSpill', f.at('mat', 0, 0.44), 85 + 38 * Math.cos(4 * f.t), 3, 0xffb25b);
    f.light('hallCorner', f.at('landingLight', 0, 1.96), 100, 5);
  }
  f.put('front', 'door', door, { yaw: yaw + knock - (opened ? 1.52 * (a < 0 ? 1 : clamp(a * 1.55)) : 0) });
  f.light('hallway', f.at('door', 0, 1.19, 0.38, yaw), f.active('door') ? 112 : 39, 5);
  if (f.is('Brace the frame')) {
    f.actor('helper', 'student', f.at('door', 0.68, -0.8, 0, yaw), f.has('door/free') ? 'wave' : 'work', yaw);
    if (f.has('door/wedge')) f.put('wedge', 'boot', f.at(door, 0.1, 0.013, -0.76, yaw), { yaw: yaw + 0.73 });
  }
  if (f.recent('stone/window', 0.24)) f.light('impact', 'wall', 520, 6, 0xffcf91);
  if (f.active('unhook')) f.put('hook', 'latch', 'unhook', { yaw: yaw + Math.PI });
  if (f.is('Take the stairs', 'Get downstairs', 'Watch the balconies')) {
    f.light('stairwell', f.at('rail', 0, 0.88, 0.66, yaw), 215, 5, 0xffcd86);
    const age = f.age('Get downstairs');
    if (age < 0) {
      f.actor('guide', 'roommate', f.at('stairDoor', 0.8, 0, 0, yaw), 'wave', yaw + 1.57);
      f.light('guideLamp', f.at('stairDoor', 0, 1.12), 210);
    } else if (age < 8) {
      const { point, bearing } = along(f, balconyRun, (age + 0.88) / 8.8);
      f.actor('guide', 'roommate', point, 'run', bearing);
      f.light('guideLamp', f.at(point, 0, 1), 145, 3.8, 0xffca85);
    }
    for (const mark of ['upperTurn', 'lowerTurn', 'corridor']) {
      f.light('turn' + mark, f.at(mark, 0, 0.66), 90, 3, 0xffb56c);
    }
  }
  if (f.is('Silence the car alarm', 'Get him clear')) {
    const wreck = f.at('sedan', -2.12);
    f.put('wreck', 'sedan', wreck, { ground: true });
    if (f.active('car/trapped')) {
      for (const side of [-1, 1])
        if (Math.sin(f.t * 10) > 0)
          f.put('blinker' + side, 'flame', f.at(wreck, side * 0.77, 0.69, -2.33), { size: 0.58 });
      f.light('indicator', f.at('bonnet', 0, 0.5), Math.sin(f.t * 10) > 0 ? 380 : 14, 5, 0xff761e);
      f.put('keys', 'keys', f.at(wreck, 0.59, 0.94, -1.42));
    } else if (f.active('belt')) f.light('reading', f.at(wreck, 0.62, 1.38, 0.23), 92, 2.2, 0xffdbb6);
    if (!f.has('car/cut')) {
      // The parked sedan uses opaque windows. Seat him against the
      // passenger sill with the strap still caught around his chest.
      f.put('belt', 'band', f.at(wreck, 1.29, 0.81, 0.26), { yaw: 1.57, roll: -0.57, size: 0.63 });
      f.actor('trapped', 'student', f.at(wreck, 1.1, 0.01, 0.27), 'sit', -1.57);
    }
    if (!f.has('car/cut') && (f.has('car/trapped') || f.active('belt')))
      f.actor('rescue', 'student', f.at('bonnet', -1.94, -0.8, 1.31), 'work');
  }
  if (f.is('Choose a crossing', 'Cut through parking')) {
    if (f.is('Choose a crossing')) f.actor('fork', 'roommate', f.at('gap', 1), 'wave', 0.98);
    for (let i = 0; i < 3; i++) {
      const pos = f.at('carport', 2.43 * i, 0, i === 1 ? clamp(f.age('cars/roll') / 7) * 4 : 0);
      f.put('parked' + i, 'sedan', pos, { ground: true });
      if (Math.sin(4 * f.t - i) > 0) f.light('tail' + i, f.at(pos, 0, 0.7, 2.4), 150, 4, 0xff3c21);
    }
  }
  if (
    f.is(
      'Keep the passage clear',
      'Swing the stretcher round',
      'Open the pool gate',
      'Draw them off',
      'Carry him to cover',
    )
  ) {
    const u = f.has('stretcher/lift') || !f.is('Keep the passage clear');
    const start = f.is('Keep the passage clear') ? 'fence' : f.is('Swing the stretcher round') ? 'paving' : 'grill';
    const end = f.is('Keep the passage clear') ? 'paving' : f.is('Swing the stretcher round') ? 'grill' : 'clinic';
    const waiting = f.is('Open the pool gate', 'Draw them off');
    const { point: pos, bearing } = along(
      f,
      start === 'grill' ? evacuation : [start, end],
      waiting ? 0 : (f.elapsed - (start === 'fence' ? 17 : 0)) / (start === 'grill' ? 27 : 18),
    );
    // The handles run along local Z. Keep the casualty horizontal and
    // attached to the litter while the turn at the court carries it round.
    f.notes = f.notes.filter((n) => n.key !== 'person:passenger');
    f.actor('passenger', 'student', f.at(pos, 0, u ? 1.21 : 0.27, -0.82, bearing), 'wait', bearing, {
      pitch: Math.PI / 2,
    });
    f.put('cot', 'litter', f.at(pos, 0, u ? 1.01 : 0.07), { yaw: bearing });
    for (const s of [-1, 1])
      f.actor(
        'porter' + s,
        s === 1 ? 'owner' : 'roommate',
        f.at(pos, 0, 0, s * 1.42, bearing),
        u ? 'carry' : 'hide',
        bearing,
      );
  }
  if (f.is('Use the covered walk') && f.has('crossing/shade')) {
    f.actor('screen', 'student', 'fence', 'read');
    f.put('blanket', 'sheet', f.at('fence', 0, 1.2, -0.5));
  }
  if (f.has('shutters/open')) f.light('shutter', f.at('paving', 0, 1.42), 174);
  if (f.is('Open the pool gate') && f.active('gateLatch')) {
    f.light('brass', f.at('gateLatch', 0.12, 0.32), 130 + 45 * Math.cos(4 * f.t), 3, 0xffbc55);
    f.put('gateChain', 'chain', f.at('gateLatch', -1, 0.13), { roll: 1.57 });
    f.put('pool', 'latch', 'gateLatch', { size: 1.6 });
    f.put('gate', 'rail', f.at('hose', 0, -0.4));
  }
  if (f.is('Open the pool gate', 'Draw them off')) {
    const p = f.at('gateApproach', 2.5, 0, 0.32);
    f.actor(
      'witness',
      'student',
      p,
      f.is('Open the pool gate') && f.elapsed < 6 ? 'wave' : 'hide',
      face(p, f.at('west')),
    );
    f.light('files', f.at('west', 0, 2), 700, 12, 0xff9e53);
    for (let i = 0; i < 6; i++) {
      const v = f.at('road', -2 * (i % 2), 0, i * 3.55 - 5);
      f.put('standard' + i, 'flag', v, { yaw: -1.52, roll: Math.sin(f.t * 2 + i) * 0.07 });
      if (i % 2 === 0) f.light('fileLamp' + i, f.at(v, 0, 2.16), 330, 8, 0xff8f46);
    }
  }
  if (f.is('Draw them off', 'Carry him to cover', 'Get everyone inside')) {
    f.light('openGate', f.at('gateOut', 0, 0.63), 195, 5, 0xffb475);
    if (!f.is('Draw them off')) f.actor('runner', 'student', f.at('gateDeck', 1.2), 'wave', 0.8);
  }
  if (f.from('Carry him to cover')) {
    const latched = f.is('complete') || f.has('clubhouse/latched');
    f.put('clinic', 'door', f.at('clubDoor', -0.48, 0, 0, yaw), {
      yaw:
        yaw +
        (latched ? 1.52 * (1 - clamp(f.age('clubhouse/latched') < 0 ? 1 : f.age('clubhouse/latched') * 2)) : 1.52),
    });
    if (!latched) f.put('propChair', 'chair', f.at('clinic', -0.26, 0, -0.45), { yaw: 0.56 });
    else f.put('bolt', 'latch', f.at('clinic', 0.26, 0.93, -0.76));
    f.actor('nurse', 'roommate', f.at('clinic', 1.03, 0, -0.38), f.is('Carry him to cover') ? 'work' : 'wave', -0.55);
    f.light('porch', f.at('clinic', 0, 2), f.recent('evacuation/signal', 1) && Math.sin(12 * f.t) > 0 ? 580 : 125);
    if (f.has('clinic/treat') || f.is('Hold the courtyard')) f.put('bandages', 'aid', f.at('clinic', 1.23, 0, 0.32));
    if (f.is('Hold the courtyard')) {
      for (let i = 0; i < 6; i++) {
        const u = (f.elapsed - i * 19) / 10;
        if (u < 0 || u >= 1) continue;
        const { point, bearing } = along(f, i % 2 ? evacuation.slice(3) : evacuation, u);
        if (i === 3) f.actor('pair', 'owner', f.at(point, -0.52, 0, 0, bearing), 'carry', bearing);
        f.actor('escape' + i, i % 2 ? 'prisoner' : 'student', point, i === 3 ? 'carry' : 'run', bearing);
      }
    }
  }
};
