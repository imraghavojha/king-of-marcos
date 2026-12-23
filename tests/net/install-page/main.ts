// A page with only the installer and the solo simulation, so the install test needs no GPU.
import { InstallError, openAssets, type InstalledAssets } from '../../../src/client/core/assets.ts';
import { localTransport } from '../../../src/client/core/transport.ts';

const api = {
  version: 'VERSION', assets: null as InstalledAssets | null, progress: [0, 0], failed: '',
  async open(tier: 'low' | 'medium' | 'high' = 'medium') {
    try { this.assets = (await openAssets(tier)) as InstalledAssets; } catch (e) { this.failed = e instanceof InstallError ? e.reason : String(e); throw e; }
    return { mode: this.assets.mode, build: this.assets.build, update: this.assets.update?.bytes ?? null, missing: await this.assets.missing() };
  },
  install() { return this.assets!.ensureAll((done, total) => { this.progress = [done, total]; }).then(() => 'ok', (e) => (e instanceof InstallError ? `${e.reason}:${e.needed > 0}` : String(e))); },
  async sum(path: string) { const data = await this.assets!.buffer(path); return [data.byteLength, [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))].map((b) => b.toString(16).padStart(2, '0')).join('')]; },
  solo() {
    return new Promise<number>((resolve) => {
      const t = localTransport({ mission: 'none', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] });
      t.onSnapshot((s) => { if (s.tick >= 10) { t.close(); resolve(s.tick); } });
    });
  },
};
Object.assign(window, { api });
