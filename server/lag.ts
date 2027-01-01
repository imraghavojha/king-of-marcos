import { TICK_RATE } from '../src/shared/constants.ts';
import type { PlayerId, Quat, SoldierView, Vec3, VehicleState } from '../src/shared/types.ts';
import type { RewindSource } from './sim-contract.ts';

/** Never rewind further than this, whatever the client claims. Covers 150 ms round trip plus its display buffer. */
export const MAX_REWIND_TICKS = Math.round(0.35 * TICK_RATE);
const SLOTS = MAX_REWIND_TICKS + 2;

interface Slot { tick: number; count: number; ids: Uint16Array; pose: Float32Array; indexOf: Uint16Array; rides: { id: number; position: Vec3; rotation: Quat }[] }

export class LagHistory implements RewindSource {
  private slots: Slot[] = Array.from({ length: SLOTS }, () => ({ tick: -1, count: 0, ids: new Uint16Array(0), pose: new Float32Array(0), indexOf: new Uint16Array(65536), rides: [] }));
  private newest = -1;
  private views = new Map<PlayerId, number>();

  record(tick: number, view: SoldierView, vehicles: readonly VehicleState[] = []) {
    const slot = this.slots[tick % SLOTS];
    if (slot.ids.length < view.count) { slot.ids = new Uint16Array(view.count * 2); slot.pose = new Float32Array(view.count * 8); }
    slot.tick = tick;
    slot.count = view.count;
    for (let i = 0; i < view.count; i++) {
      const o = i * 4;
      slot.ids[i] = view.id[i];
      slot.indexOf[view.id[i]] = i;
      slot.pose[o] = view.x[i]; slot.pose[o + 1] = view.y[i]; slot.pose[o + 2] = view.z[i]; slot.pose[o + 3] = view.yaw[i];
    }
    // Only one with somebody in it takes anybody along.
    slot.rides = vehicles.filter((v) => v.occupants.length).map((v) => ({ id: v.id, position: [...v.position], rotation: [...v.rotation] }));
    this.newest = tick;
  }

  /** `view` is the tick the client says it was showing; `delay` is what we measured, in ticks. */
  look(player: PlayerId, view: number, delay: number) {
    const limit = Math.min(MAX_REWIND_TICKS, Math.max(0, delay));
    this.views.set(player, Math.min(this.newest, Math.max(this.newest - limit, Number.isFinite(view) ? view : this.newest)));
  }
  forget(player: PlayerId) { this.views.delete(player); }
  /** Ticks this player's shots are currently rewound by. */
  depth(player: PlayerId) { return this.newest - (this.views.get(player) ?? this.newest); }

  rewind(player: PlayerId, soldierId: number, out: Float32Array | number[]): boolean {
    const view = this.views.get(player);
    if (view === undefined || this.newest < 0) return false;
    const early = Math.floor(view), a = this.find(early, soldierId);
    if (a < 0) return false;
    const A = this.slots[early % SLOTS].pose;
    out[0] = A[a]; out[1] = A[a + 1]; out[2] = A[a + 2]; out[3] = A[a + 3];
    const t = view - early, b = t > 0 ? this.find(early + 1, soldierId) : -1;
    if (b >= 0) {
      const B = this.slots[(early + 1) % SLOTS].pose;
      for (let i = 0; i < 3; i++) out[i] += (B[b + i] - out[i]) * t;
      const turn = B[b + 3] - out[3];
      out[3] += Math.atan2(Math.sin(turn), Math.cos(turn)) * t;
    }
    return true;
  }

  ride(player: PlayerId, vehicle: number) {
    const view = this.views.get(player);
    if (view === undefined || this.newest < 0) return null;
    const early = Math.floor(view), t = view - early, at = (tick: number) => { const slot = this.slots[((tick % SLOTS) + SLOTS) % SLOTS]; return slot.tick === tick ? slot.rides.find((v) => v.id === vehicle) : undefined; };
    const a = at(early), b = t > 0 ? at(early + 1) : a;
    if (!a || !b) return a ?? null;
    const flip = a.rotation.reduce((n, v, i) => n + v * b.rotation[i], 0) < 0 ? -1 : 1;
    return { position: a.position.map((v, i) => v + (b.position[i] - v) * t) as Vec3, rotation: a.rotation.map((v, i) => v + (b.rotation[i] * flip - v) * t) as Quat };
  }

  private find(tick: number, id: number) {
    if (tick < 0) return -1;
    const slot = this.slots[tick % SLOTS];
    if (slot.tick !== tick) return -1;
    const i = slot.indexOf[id];
    return i < slot.count && slot.ids[i] === id ? i * 4 : -1;
  }
}
