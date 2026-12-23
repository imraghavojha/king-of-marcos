export interface Move { turn: number; tilt: number; moveX: number; moveY: number; buttons: number }
export function makeBot(): (
  player: { position: readonly number[]; yaw: number; pitch: number; reloading: boolean },
  soldiers: { count: number; x: Float32Array; y: Float32Array; z: Float32Array; anim: Uint8Array },
  buttons: Record<'sprint' | 'dive' | 'aim' | 'fire' | 'melee', number>,
  death?: number,
) => Move;
