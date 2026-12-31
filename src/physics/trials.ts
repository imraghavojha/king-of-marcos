/** What is being compared before it is decided (docs/REUSE.md). KOM_WALKER=rapier: the slide along walls is Rapier's own character controller. In a browser: ?walker=rapier. */
const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
export const trials: { walker?: string; wheels?: string } = { walker: env?.KOM_WALKER };
