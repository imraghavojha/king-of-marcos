/**
 * Host save data. Pass a snapshot to lastMile(), officeHours() or firstDay()
 * before creating the sim. Commit only on mission completion, after discarding
 * signals on a rolled-back timeline. No shared mutable state across sessions.
 * Omitted values give a standalone run the previously liberated stops and all
 * four captains. A captain who died OR accepted terms is off the field.
 */
export type Captain = 'pilgrims' | 'redBoar' | 'orsola' | 'guild';
export interface Campaign {
  freed?: Partial<Record<'kitchen' | 'stadium' | 'square', boolean>>;
  captains?: Partial<Record<Captain, 'fighting' | 'dead' | 'paroled'>>;
  bus?: 'loop' | 'relief';
  car?: 'home' | 'lost';
}

export function record(state: Campaign, signal: string): Campaign {
  switch (signal) {
    case 'car/home': return { ...state, car: 'home' };
    case 'car/lost': return { ...state, car: 'lost' };
    case 'bus/loop': return { ...state, bus: 'loop' };
    case 'bus/relief': return { ...state, bus: 'relief' };
    case 'orsola/paroled': return { ...state, captains: { ...state.captains, orsola: 'paroled' } };
    default: return state;
  }
}
