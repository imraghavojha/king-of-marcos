import { connect, type ConnectOptions, type NetTransport } from '../../src/client/core/transport.ts';
import { Button, type SimEvent, type Snapshot } from '../../src/shared/types.ts';

/** A headless player: walks in a circle, aims at the nearest soldier on its own screen and shoots. */
export class Bot {
  net!: NetTransport;
  last: Snapshot | null = null;
  previous: Snapshot | null = null;
  snapshots = 0;
  events: SimEvent[] = [];
  keepEvents = true;
  /** Snapshots that did not follow the one before. */
  skips = 0;
  longestGapMs = 0;
  statuses: string[] = [];
  shooting = true;
  onSnapshot: ((s: Snapshot) => void) | null = null;
  private seq = 0;
  private at = 0;
  private timer: ReturnType<typeof setInterval> | undefined;

  async join(options: ConnectOptions) {
    this.net = await connect(options);
    this.net.onStatus((s, reason) => { this.statuses.push(reason ? `${s}:${reason}` : s); });
    this.net.onSnapshot((s) => {
      const now = performance.now();
      if (this.last && s.tick !== this.last.tick + 1) this.skips++;
      if (this.at) this.longestGapMs = Math.max(this.longestGapMs, now - this.at);
      this.at = now; this.previous = this.last ?? s; this.last = s; this.snapshots++;
      this.onSnapshot?.(s);
    });
    this.net.onEvents((e) => { if (this.keepEvents) this.events.push(...e); });
    let next = performance.now();
    this.timer = setInterval(() => { const now = performance.now(); if (now - next > 300) next = now; while (next <= now) { this.act(); next += 1000 / 30; } }, 5);
    return this;
  }
  /** What the player would see at this moment: a blend of the last two snapshots. */
  private act() {
    this.seq++;
    let yaw = this.seq / 60, pitch = 0, fire = 0;
    const s = this.last, p = this.previous, me = this.net.self;
    if (this.shooting && s && p && me) {
      const alpha = Math.min(1, (performance.now() - this.at) / (1000 / 30)), v = s.soldiers;
      let best = 1e9;
      for (let i = 0; i < v.count; i++) {
        const d = Math.hypot(v.x[i] - me.position[0], v.z[i] - me.position[2]);
        if (d < 12 || d >= best) continue;
        let j = i < p.soldiers.count && p.soldiers.id[i] === v.id[i] ? i : -1;
        if (j < 0) for (let k = 0; k < p.soldiers.count; k++) if (p.soldiers.id[k] === v.id[i]) { j = k; break; }
        if (j < 0) continue;
        best = d;
        const w = p.soldiers, x = w.x[j] + (v.x[i] - w.x[j]) * alpha - me.position[0], y = w.y[j] + (v.y[i] - w.y[j]) * alpha + 1.2 - me.position[1] - 1.6, z = w.z[j] + (v.z[i] - w.z[j]) * alpha - me.position[2];
        yaw = Math.atan2(-x, -z); pitch = Math.atan2(y, Math.hypot(x, z)); fire = Button.fire | Button.aim;
      }
    }
    this.net.send({ seq: this.seq, moveX: 0, moveY: 0, yaw, pitch, buttons: this.seq % 5 === 0 ? fire : fire & Button.aim, weaponSlot: 1 });
  }
  stop() { clearInterval(this.timer); this.net?.close(); }
}
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
