// Build-time for both page and worker. A Node host must start with the same flags.
declare const __KOM_WALKER__: string;
declare const __KOM_WHEELS__: string;
const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
export const trials = {
  walker: typeof __KOM_WALKER__ === 'undefined' ? env?.KOM_WALKER : __KOM_WALKER__,
  wheels: typeof __KOM_WHEELS__ === 'undefined' ? env?.KOM_WHEELS : __KOM_WHEELS__,
};
