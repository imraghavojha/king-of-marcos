/** A mistake nobody caught closes no games. Each is written down once, and a hundred at most. */
export function outlive(log: (line: string) => void = console.error) {
  const seen = new Set<string>();
  const note = (error: unknown) => {
    const text = error instanceof Error ? error.stack ?? error.message : String(error);
    if (seen.size < 100 && !seen.has(text)) { seen.add(text); log(`The server goes on after: ${text}`); }
  };
  process.on('uncaughtException', note);
  process.on('unhandledRejection', note);
}

/** How long a room may say nothing. Building a mission keeps its thread busy, on a slow laptop for longer than a broken room is waited for. */
export class Patience {
  private heard: number; private building = true;
  constructor(now: number) { this.heard = now; }
  hear(what: string, now: number) { this.heard = now; if (what === 'building') this.building = true; else if (what === 'built') this.building = false; }
  over(now: number) { return now - this.heard > (this.building ? 180_000 : 30_000); }
}
