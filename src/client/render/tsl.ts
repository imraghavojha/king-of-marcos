import * as TSL from 'three/tsl';

// The published node types reject many valid graphs and slow the checker down, so shader code is untyped.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Node = any;
export const tsl = TSL as unknown as Record<string, Node>;
