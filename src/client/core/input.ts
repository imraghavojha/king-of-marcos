import { Button as B } from '../../shared/types.ts';
import { anchor, type Pack } from '../../shared/pockets.ts';
import { settings } from './settings.ts';

// Ctrl is left alone on purpose: Ctrl+W would close the tab in the middle of a fight.
const KEYS: Record<string, number> = {
  Space: B.jump, ShiftLeft: B.sprint, ShiftRight: B.sprint, KeyC: B.crouch, KeyX: B.dive, KeyR: B.reload,
  KeyB: B.bag, KeyF: B.melee, KeyE: B.use, KeyG: B.throwItem, KeyQ: B.swapShoulder,
};
const PAD: [button: number, action: number][] = [
  [0, B.jump], [1, B.crouch], [2, B.reload], [3, B.use], [4, B.throwItem], [5, B.melee], [6, B.aim], [7, B.fire],
  [10, B.sprint], [11, B.swapShoulder], [12, B.dive], [13, B.bag],
];
const RADIANS_PER_PIXEL = 0.0021;

export class Input {
  moveX = 0;
  moveY = 0;
  packing = false;
  /** Ignore weapon requests while steering a vehicle that needs both
   * hands. A wheel event must not cause a surprise change on exit. */
  handsBusy = false;
  pack?: Pack;
  private wheelPixels = 0;
  private wheelAt = 0;
  private number(code: string) {
    if (this.handsBusy || !/^Digit[1-9]$/.test(code)) return;
    const slot = Number(code[5]) - 1;
    if (!this.packing) return this.select(slot);
    const bag = this.pack;
    if (!bag || slot >= bag.loops.length) return;
    // With three loops any other one is a single turn away. Both halves
    // of a brick select the same item. Selection alone never uses it.
    const to = anchor(bag, slot);
    if (to !== bag.slot) this.latchPocket((to - bag.slot + 3) % 3 === 1 ? B.nextPocket : B.prevPocket);
  }
  private selecting = 0;
  private latchPocket(button: number) { this.latched |= button; }
  slot = 0;
  slots = 1;
  enabled = true;
  usingPad = false;
  /** Set by automated play instead of keys. */
  scripted: { moveX: number; moveY: number; yaw: number; pitch: number } | null = null;
  private held = 0;
  private latched = 0;
  private padHeld = 0;
  private keys = new Set<string>();
  /** Keys pressed since the last frame. A quick sidestep must count even when it is over before anyone looks. */
  private tapped = new Set<string>();
  private lookX = 0;
  private lookY = 0;
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    window.addEventListener('keydown', (e) => {
      if (!this.active) {
        // Nobody has clicked here yet: he came in with his friends, straight out of the last mission. The first key takes the mouse, and counts.
        if (!e.repeat && !e.defaultPrevented && e.code !== 'Escape' && !e.metaKey && !e.ctrlKey && !e.altKey && this.enabled && this.eager()) {
          e.preventDefault();
          this.early.add(e.code);
          void this.capture().then(() => {
            if (!this.active || !this.early.delete(e.code)) return;
            this.usingPad = false;
            this.keys.add(e.code);
            this.number(e.code);
            if (e.code in KEYS) this.press(KEYS[e.code]);
          });
        }
        return;
      }
      if (e.repeat) return;
      if (this.packing && ['ArrowLeft', 'ArrowRight', 'Enter'].includes(e.code)) {
        e.preventDefault();
        this.latchPocket(e.code === 'Enter' ? B.fire : e.code === 'ArrowLeft' ? B.prevPocket : B.nextPocket);
        return;
      }
      if (e.code in KEYS || e.code === 'Tab') e.preventDefault();
      this.usingPad = false;
      this.keys.add(e.code);
      this.tapped.add(e.code);
      if (e.code in KEYS) this.press(KEYS[e.code]);
      this.number(e.code);
    });
    window.addEventListener('keyup', (e) => { this.early.delete(e.code); this.keys.delete(e.code); if (e.code in KEYS) this.release(KEYS[e.code]); });
    window.addEventListener('blur', () => this.clear());
    document.addEventListener('pointerlockchange', () => { if (!this.active) this.clear(); });
    canvas.addEventListener('mousedown', (e) => {
      if (!this.enabled) return;
      if (!this.active) { this.capture(); return; }
      this.press(e.button === 2 ? B.aim : e.button === 0 ? B.fire : 0);
    });
    window.addEventListener('mouseup', (e) => this.release(e.button === 2 ? B.aim : e.button === 0 ? B.fire : 0));
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('mousemove', (e) => { if (this.active) { this.lookX += e.movementX; this.lookY += e.movementY; } });
    window.addEventListener('wheel', (e) => { if (this.active && e.deltaY) {
      if (this.handsBusy || e.ctrlKey || e.metaKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      // A trackpad emits a stream of tiny deltas, including after release.
      // Keep full mouse notches immediate, ignore the inertial tail.
      if (e.timeStamp - this.wheelAt > 160 || this.wheelPixels * e.deltaY < 0) this.wheelPixels = 0;
      this.wheelAt = e.timeStamp;
      this.wheelPixels += e.deltaY * (e.deltaMode ? 48 : 1);
      if (Math.abs(this.wheelPixels) < 48) return;
      this.wheelPixels = 0;
      this.usingPad = false;
      if (this.packing) this.latchPocket(e.deltaY < 0 ? B.prevPocket : B.nextPocket);
      else if (this.slots) this.select((this.slot + Math.sign(e.deltaY) + this.slots) % this.slots); } }, { passive: true });
  }

  /** Whether a key may take the mouse now. The game says so (game.ts). */
  eager = () => false;
  /** Pressed, and the mouse is not here yet. */
  private readonly early = new Set<string>();

  get active() { return this.enabled && document.pointerLockElement === this.canvas; }

  /** Raw mouse movement where the browser offers it. */
  async capture() {
    try { await this.canvas.requestPointerLock({ unadjustedMovement: true }); } catch { try { await this.canvas.requestPointerLock(); } catch { /* The player can click again. */ } }
  }

  select(slot: number) { if (slot >= 0 && slot < this.slots) this.slot = slot; }
  press(button: number) { this.held |= button; this.latched |= button; }
  release(button: number) { this.held &= ~button; }
  clear() {
    this.held = this.latched = this.padHeld = this.padShift = this.selecting = 0;
    this.moveX = this.moveY = this.lookX = this.lookY = this.wheelPixels = 0;
    this.keys.clear(); this.tapped.clear(); this.early.clear();
  }

  /** What the mouse has turned since the last `poll`, without taking it away. For a picture that is drawn later than it was worked out. */
  since(zoom: number): [yaw: number, pitch: number] {
    const scale = settings.sensitivity * (1 + (settings.aimSensitivity - 1) * zoom); return this.scripted || this.packing ? [0, 0] : [-this.lookX * RADIANS_PER_PIXEL * scale, -this.lookY * RADIANS_PER_PIXEL * scale * (settings.invertY ? -1 : 1)];
  }

  /** Once per frame, before the camera. Returns the turn in radians. */
  poll(dt: number, zoom: number): [yaw: number, pitch: number] {
    if (this.scripted) {
      const { moveX, moveY, yaw, pitch } = this.scripted;
      this.moveX = moveX; this.moveY = moveY; this.scripted.yaw = this.scripted.pitch = 0;
      return [yaw, pitch];
    }
    const down = (code: string) => (this.keys.has(code) || this.tapped.has(code) ? 1 : 0);
    this.moveX = down('KeyD') + down('ArrowRight') - down('KeyA') - down('ArrowLeft');
    this.moveY = down('KeyW') + down('ArrowUp') - down('KeyS') - down('ArrowDown');
    this.tapped.clear();
    const scale = settings.sensitivity * (1 + (settings.aimSensitivity - 1) * zoom), flip = settings.invertY ? -1 : 1;
    let yaw = -this.lookX * RADIANS_PER_PIXEL * scale, pitch = -this.lookY * RADIANS_PER_PIXEL * scale * flip;
    this.lookX = this.lookY = 0;
    const pad = this.enabled ? navigator.getGamepads?.().find((p) => p?.mapping === 'standard') : null;
    if (pad) {
      const stick = (x: number, y: number) => { const n = Math.hypot(x, y); return n < 0.14 ? [0, 0] : [x / n, y / n].map((v) => v * Math.min(1, (n - 0.14) / 0.82)); };
      const [mx, my] = stick(pad.axes[0] || 0, pad.axes[1] || 0), [lx, ly] = stick(pad.axes[2] || 0, pad.axes[3] || 0);
      let now = 0;
      for (const [index, action] of PAD) if (pad.buttons[index]?.value > 0.35) now |= action;
      if (mx || my || lx || ly || now) this.usingPad = true;
      if (this.usingPad) {
        if (mx || my) { this.moveX = mx; this.moveY = -my; }
        const rate = 4.1 * scale * dt;
        yaw -= lx * Math.abs(lx) * rate;
        pitch -= ly * Math.abs(ly) * rate * 0.7 * flip;
      }
      const fresh = now & ~this.padHeld;
      if (fresh) this.press(fresh);
      if (this.padHeld & ~now) this.release(this.padHeld & ~now);
      this.padHeld = now;
      const shift = Number(pad.buttons[15]?.pressed ?? 0) - Number(pad.buttons[14]?.pressed ?? 0);
      if (shift) this.usingPad = true;
      if (this.packing) {
        const side = shift || (Math.abs(lx) > 0.65 ? Math.sign(lx) : 0);
        if (side && this.selecting !== side) this.latchPocket(side < 0 ? B.prevPocket : B.nextPocket);
        this.selecting = side;
      } else if (!this.handsBusy && this.slots && shift && this.padShift !== shift) this.select((this.slot + shift + this.slots) % this.slots);
      this.padShift = shift;
    }
    // Its cable came out or its battery is empty. What it held down it holds no longer, or he would shoot for ever.
    else if (this.padHeld || this.usingPad) { this.release(this.padHeld); this.padHeld = this.padShift = 0; this.usingPad = false; }
    if (this.packing) return [0, 0];
    this.selecting = 0;
    return [yaw, pitch];
  }
  private padShift = 0;

  /** Buttons for one simulation step. A tap shorter than a step still counts. */
  take() {
    const buttons = this.held | this.latched;
    this.latched = 0;
    return this.handsBusy ? buttons & ~(B.fire | B.aim | B.reload | B.throwItem | B.bag | B.melee | B.swapShoulder) : buttons;
  }
  isHeld(button: number) { return (this.held & button) !== 0; }
}
