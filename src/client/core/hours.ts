/** Hours from one time of day to another, the shorter way round: from 23.7 to 0 it is 0.3, not -23.7. */
export const hoursTo = (from: number, to: number): number => { const d = (to - from) % 24; return d > 12 ? d - 24 : d < -12 ? d + 24 : d; };
/** A time of day so many hours later, always from 0 up to 24. */
export const hourAfter = (hour: number, by: number): number => (((hour + by) % 24) + 24) % 24;
