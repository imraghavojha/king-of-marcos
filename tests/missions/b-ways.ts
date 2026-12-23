import type { Step } from './b-act.ts';
const gone = (g: { runtime: { boss(id: 'herald'): { health: number } | undefined } }) => !g.runtime.boss('herald')?.health;
const met = (g: { s: { people: { id: string; mode: string }[] } }) => g.s.people.filter((h) => /^cast/.test(h.id)).every((h) => h.mode === 'follow');
/** How people who were told nothing might play each mission. */
export const ways: Record<number, Record<string, Step[]>> = {
  8: {
    // Nothing planned: walks at whatever is shown and shoots.
    front: [{ go: 'westDoor' }, { go: 'wingL' }, { shoot: 'fly/0' }, { use: 'rig/deck' }, { use: 'rig/swing' }, { use: 'lever' }],
    loud: [{ shoot: 'fly/2', go: 'northBank', seconds: 25 }],
    coats: [{ go: 'southDoor', quiet: true }, { use: 'coats', quiet: true }, { go: 'wingL', quiet: true, wait: 2 }, { go: 'apron', quiet: true, crouch: true, wait: 26 }],
    booth: [{ go: 'northDoor', quiet: true }, { go: 'catwalkEast', quiet: true }, { go: 'booth', quiet: true }, { use: 'board', quiet: true }],
    lever: [{ go: 'eastDoor' }, { use: 'lever' }],
    swim: [{ go: [97, -38, 240] }, { go: [121, -35.3, 250] }, { go: 'lectern' }],
    leave: [{ go: 'westDoor' }, { go: 'dressingB', until: met }, { go: 'southBank' }, { go: 'busStop' }],
    idle: [{ wait: 200, seconds: 240 }],
  },
};
void gone;
/** What anybody tries sooner or later once the plan is used up, over and over, by act. */
export const habits: Record<number, Record<string, Step[]>> = {
  8: {
    herald: [{ use: 'rig/deck', seconds: 12 }, { go: 'crank', wait: 4, seconds: 14 }, { use: 'rig/swing', seconds: 12 }, { shoot: 'fly/1', go: 'wingR', seconds: 10 }, { use: 'rig/weight', seconds: 12 }, { shoot: 'fly/0', go: 'wingR', seconds: 10 }, { use: 'lever', seconds: 12 }, { shoot: 'tie/0', go: 'wingR', seconds: 8 }, { shoot: 'tie/1', go: 'wingR', seconds: 8 }, { shoot: 'tie/2', go: 'wingR', seconds: 8 }, { shoot: 'fly/2', go: 'wingR', seconds: 10 }],
    bridge: [{ go: 'dressingB', until: met, seconds: 40 }, { go: 'southBank', seconds: 45 }, { go: 'busStop', wait: 12, seconds: 40 }],
  },
};
