import type { Scene } from './engine.ts';

/** The pots of the soldiers: smoke that wells up has a breath of its own, near the nearest two of them. What it hides is louder than it. */
export class Pots {
  private readonly scene: Scene;
  private readonly near = [{ d: 0, i: -1, who: -1 }, { d: 0, i: -1, who: -1 }]; private wait = 0;
  constructor(scene: Scene) { this.scene = scene; }
  update() {
    const { ctx, mixer } = this.scene, smoke = ctx.snapshot?.smoke; if (!smoke?.length || --this.wait > 0) return;
    this.wait = 3;
    const [a, b] = this.near; a.d = b.d = 26; a.i = b.i = a.who = b.who = -1;
    // One man leaves several clouds behind him. The nearest of each counts.
    for (let i = 0; i < smoke.length; i++) {
      const s = smoke[i], d = mixer.distance(...s.position);
      if (s.soldier === a.who) { if (d < a.d) { a.d = d; a.i = i; } } else if (d < a.d) { b.d = a.d; b.i = a.i; b.who = a.who; a.d = d; a.i = i; a.who = s.soldier; } else if (d < b.d) { b.d = d; b.i = i; b.who = s.soldier; }
    }
    for (const n of this.near) if (n.i >= 0) { const { position: [x, y, z], ticks } = smoke[n.i]; mixer.hold(`pot:${n.who}`, 'pot.smoke', x, y + 0.6, z, Math.min(0, ticks / 15 - 6)); }
  }
}
