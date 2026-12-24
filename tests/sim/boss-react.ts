// Bots in a fight with each boss: they stand, walk at him, walk round him, sprint past him, go up to him when he is open and away again, and when he gives a
// sign they do the obvious thing after 0.25, 0.4 or 0.6 s: away from a blade or past its side, aside from a horse or a light, back when he strikes where they are going.
// They do not hurt him, so he goes on with the same phase for as long as it is played. How many of his attacks meet them?
//   node --experimental-strip-types --no-warnings tests/sim/boss-react.ts [attack] [easy|hard]      LAB_GAIT=1: the old way of moving
import { Button as B } from '../../src/shared/types.ts';
import { ATTACKS, solid, type Attack } from './boss-dodge.ts';
import { face, far, Ring, type Keys } from './boss-ring.ts';

const FOR = 60;
export function fight(a: Attack, late: number, dive: boolean, seed: number, difficulty?: 'easy' | 'hard') {
  let roll = seed * 7919 + 13;
  const any = () => (roll = (Math.imul(roll, 1664525) + 1013904223) >>> 0) / 4294967296;
  const him0 = a.him ?? [0, 0, -12], r = new Ring(a.run, 1, [[him0[0], 0, him0[2] + a.from[0] + 2]], {}, seed, difficulty);
  /** What he was doing when the sign came, and whether it met him. */
  const how: Record<string, [number, number]> = {};
  let state = '';
  let sign = -1, over = -999, mood = 0, until = 0, side = 1, out = 0, attacks = 0, hits = 0, hit = false, heavy = false;
  const line = /line|charge|light|tell\/cut/.test(a.sign);
  const end = () => { if (sign >= 0) { attacks++; if (hit) hits++; const h = (how[state] ??= [0, 0]); h[0]++; h[1] += hit ? 1 : 0; } sign = -1; hit = false; };
  r.play(FOR, (_, q): Keys => {
    const p = q.p(), him = q.slot >= 0 ? q.boss : him0, d = far(p.position, him), yaw = face(p.position, him), t = sign < 0 ? -1 : q.t - sign;
    if (t === late) {
      // Decided once. Whoever is moving across it goes on that way.
      const vx = p.velocity[0], vz = p.velocity[2], right = vx * Math.cos(yaw) - vz * Math.sin(yaw), fast = Math.hypot(vx, vz);
      side = Math.abs(right) > 1 ? Math.sign(right) : any() < 0.5 ? -1 : 1;
            // Coming at him one gets past his side sooner than back.
      const comes = -(vx * Math.sin(yaw) + vz * Math.cos(yaw)) > 1.2;
      // The blind one strikes where they are going, so back the way they came.
      out = a.past && fast > 1.2 ? Math.atan2(vx, vz) : line || a.past || (comes) ? yaw - (side * Math.PI) / 2 : a.id.includes('rush') || a.id.includes('stood') ? yaw - (side * Math.PI) / 2 : yaw + Math.PI;
    }
    if (t >= late) return { yaw: out, moveY: 1, buttons: B.sprint | (dive && t === late ? B.dive : 0) };
    // Up to him while he is open, a stab, and off again.
    if (q.t - over < 30) return d > 1.6 ? { yaw, moveY: 1, buttons: B.sprint } : { yaw };
    if (q.t - over < 60) return { yaw: yaw + Math.PI, moveY: 1, buttons: 0 };
    if (q.t >= until) { mood = Math.floor(any() * 4); until = q.t + 20 + Math.floor(any() * 40); side = any() < 0.5 ? -1 : 1; heavy = any() < 0.3; }
    if (d > (line ? 30 : 9)) return { yaw, moveY: 1, buttons: B.sprint };
    if (mood === 0) return { yaw };
    if (mood === 1) return d > 1.2 ? { yaw, moveY: 1 } : { yaw };
    if (mood === 2) return { yaw: yaw - side * 1.4, moveY: 1 };
    return { yaw: yaw - side * 0.6, moveY: 1, buttons: heavy ? B.sprint : 0 };
  }, (q) => {
    const p = q.p();
    // Only what comes from him or from above: his company and another blow of his in the meantime are not this attack.
    const his = (from: ArrayLike<number>) => q.slot < 0 || from[1] > 3 || far(from, q.boss) < 0.9;
    if (sign >= 0 && q.events.some((e) => e.type === 'playerHurt' && his(e.from)) && !q.said.some((x) => x.t === q.t && x.what.includes('/blow/') && x.what !== a.blow)) hit = true;
    p.health = 100;
    if (!line && q.slot >= 0) solid(p, q.boss);
    if (sign >= 0 && q.t > sign && q.when(a.blow).at(-1)! > sign && q.t > q.when(a.blow).at(-1)!) { over = q.t; end(); }
    if (sign < 0 && q.when(a.sign).at(-1) === q.t) {
      sign = q.t;
      const d = Math.max(0.1, far(p.position, q.boss)), to = (p.velocity[0] * (q.boss[0] - p.position[0]) + p.velocity[2] * (q.boss[2] - p.position[2])) / d, all = Math.hypot(p.velocity[0], p.velocity[2]);
      state = `${all < 0.6 ? 'stands' : to > all * 0.6 ? 'comes' : to < -all * 0.6 ? 'goes' : 'across'}${all > (process.env.LAB_GAIT === '1' ? 5.5 : 4.2) ? ' fast' : ''} ${d < 1.4 ? 'close' : 'far'}`;
    }
    return false;
  });
  return { attacks, hits, how };
}
if (process.argv[1]?.endsWith('boss-react.ts')) {
  const only = process.argv[2] ?? '', difficulty = process.argv[3] as 'easy' | 'hard' | undefined;
  for (const a of ATTACKS) if (a.id === only || !only) {
    const cells = [false, true].flatMap((dive) => [8, 12, 18].map((late) => {
      let attacks = 0, hits = 0;
      const how: Record<string, [number, number]> = {};
      for (let seed = 1; seed <= 10; seed++) { const f = fight(a, late, dive, seed, difficulty); attacks += f.attacks; hits += f.hits; for (const [k, [n, m]] of Object.entries(f.how)) { const h = (how[k] ??= [0, 0]); h[0] += n; h[1] += m; } }
      if (process.env.HOW && !dive) console.log('   ', late, Object.entries(how).map(([k, h]) => `${k} ${h.join(':')}`).join(', '));
      return `${attacks}:${hits}`;
    }));
    console.log(`${a.id.padEnd(28)} ${cells.join(' ')}`);
  }
}
