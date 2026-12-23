import type { MissionContext } from '../../../src/sim/mission.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, soundSources } from './places.ts';

// A quiet bolt carries seven metres. A heel on stone carries twelve.
// A snuffed bank removes the watcher who would relay the sound from this room.
export function footsteps(c: MissionContext) {
  const g = host(c);
  let loudest = c.noise;
  // Cold suppressor. A deliberate single pistol shot can wake nearby
  // brothers without reaching the bell. Rapid fire gives it away.
  if (loudest === 65) {
    const shots = g.events.filter((e) => e.type === 'shot' && e.weapon === 'pistol');
    const delay = since(c, 'alkek/shot');
    if (shots.length === 1 && (delay < 0 || delay > 2)) {
      loudest = 9;
      c.act({ signal: 'alkek/suppressed' });
    }
    g.s.counters['alkek/shot'] = c.tick;
  }
  for (const p of c.players) {
    if (!p.health || p.stance === 'air' || p.stance === 'mantle') continue;
    const speed = Math.hypot(p.velocity[0], p.velocity[2]);
    if (speed < 0.5) continue;
    const [x, y, z] = p.position;
    // The east approach is open air. A partner running up the outside
    // steps cannot ring a bell for someone already inside. Gunfire carries.
    if (x > areas.gallery.center[0] && y < areas.commons.center[1]) continue;
    const tile =
      y <= 4.5 &&
      ['seal', 'mats', 'coffee', 'lift', 'desk'].some((key) => {
        const a = areas[key as keyof typeof areas];
        return Math.hypot(x - a.center[0], z - a.center[2]) <= a.radius + 3;
      });
    const muffled = p.stance === 'crouch' || (tile ? c.used('wick/desk') : c.used('wick/lab'));
    loudest = Math.max(loudest, muffled ? 3 : tile ? speed * 2.55 : speed * 1.5);
  }
  return loudest;
}

// Movement masks the real tell. A second quill deliberately scratches off beat.
export function listen(c: MissionContext) {
  const cue = c.phase as keyof typeof soundSources;
  const at = soundSources[cue];
  if (!at) return;
  const g = host(c);
  mark(c, cue);
  const age = since(c, cue);
  const beat = Math.round(age * 30) % 120;
  // A brief echo on the ordinary objective marker after two missed
  // phrases also keeps the hunt playable without positional audio.
  if (g.s.objective) g.s.objective.target = age >= 8 && beat < 30 ? at : null;
  if (beat === 65 && !c.used('wick/desk')) c.act({ signal: 'alkek/false' });
  if ((beat !== 15 && !(cue === 'alkek/cough' && beat % 30 === 15)) || c.noise > 7) return;
  c.act({ signal: cue });
  for (const p of c.players) {
    if (!p.health || Math.hypot(p.velocity[0], p.velocity[2]) > 0.3) continue;
    if (g.world.boxes.length && Math.abs(p.position[1] - at[1]) > 2) continue;
    if (Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) > 3.5) continue;
    c.act({ advanceBoss: true });
    return;
  }
}
