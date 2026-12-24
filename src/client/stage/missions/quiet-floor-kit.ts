import { tar, type Part } from '../kit.ts';

export const quietFloorKit = {
  /** A torch the size of a thumb, in the hand. It looks along -z: from behind there is nothing bright on it. */
  handLamp(p: Part) {
    p.box(tar, [0, 0, 0.012], [0.036, 0.036, 0.1], undefined, 0.008);
    p.box(0x4a4d52, [0, 0, -0.042], [0.05, 0.05, 0.022], undefined, 0.01);
    p.box(0xfff1d6, [0, 0, -0.0545], [0.036, 0.036, 0.003], undefined, 0, 1);
  },
};
