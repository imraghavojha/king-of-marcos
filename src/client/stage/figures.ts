/** Seven bars to a figure, in the usual order: top, two right, bottom, two left, middle. One bit each. */
export const figures = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];
/** In half widths and half heights from the middle of the figure. */
export const bars: [x: number, down: number, upright: boolean][] = [[0, -1, false], [0.5, -0.5, true], [0.5, 0.5, true], [0, 1, false], [-0.5, 0.5, true], [-0.5, -0.5, true], [0, 0, false]];
