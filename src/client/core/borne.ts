// What a player carries level in both hands, and where his body has it in this picture. The body writes it while it is drawn, the stage reads it right after: placed by where
// the game has him and which way he looks, a tray hung in the air behind his shoulder as soon as he walked off another way than he looked (mission 3).
import type { Vec3 } from '../../shared/types.ts';

export interface Borne { position: Vec3; yaw: number; pitch: number; roll: number }
/** By player. Nobody is in it whose hands are not under something. */
export const borne = new Map<number, Borne>();
