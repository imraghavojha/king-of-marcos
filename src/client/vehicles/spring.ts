/** A value on a spring. */
export class Spring {
  at = 0; speed = 0;
  step(target: number, hz: number, damping: number, dt: number): void {
    const k = 2 * Math.PI * hz, steps = Math.max(1, Math.ceil(dt / 0.008)), h = dt / steps;
    for (let i = 0; i < steps; i++) { this.speed += ((target - this.at) * k * k - 2 * damping * k * this.speed) * h; this.at += this.speed * h; }
  }
}
