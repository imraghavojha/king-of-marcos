import type { RosterEntry } from './net-protocol.ts';

// From one mission to the next the page begins anew. Nobody should see it: the next page starts with the card on which this one ended.

const KEY = 'kom-onward';
export function passOn(mission: string) { try { sessionStorage.setItem(KEY, mission); } catch { /* Then the name comes with the room's answer. */ } }
/** The mission whose card stood there last. Only once. */
export function passedOn() {
  try { const mission = sessionStorage.getItem(KEY) ?? ''; sessionStorage.removeItem(KEY); return mission; } catch { return ''; }
}

/** Whether there would be sound without another click. A page keeps that right from the one before it at the same address, in the app always. */
export async function soundIsFree(): Promise<boolean> {
  if (typeof AudioContext === 'undefined' || navigator.userActivation?.hasBeenActive) return true;
  const probe = new AudioContext(), runs = () => probe.state === 'running';
  try {
    if (!runs()) await new Promise<void>((done) => { probe.onstatechange = () => done(); setTimeout(done, 400); });
    return runs();
  } finally { void probe.close().catch(() => {}); }
}

/** Whom everybody waits for, by name. */
export function waitingFor(roster: readonly RosterEntry[], me: number): string {
  const names = roster.filter((r) => r.loading && r.id !== me).map((r) => r.name);
  if (!names.length) return '';
  return `Waiting for ${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]}…`;
}
