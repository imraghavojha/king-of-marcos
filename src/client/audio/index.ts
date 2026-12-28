import type { ClientContext, ClientModule } from '../core/context.ts';
import type { Combat } from '../combat/index.ts';
import { Scene } from './engine.ts';

/** The combat module, once the game has made it. There is no door between modules yet, so this looks in the game's own list. */
function combat(ctx: ClientContext): Combat | undefined {
  const modules = (ctx as { modules?: ClientModule[] }).modules ?? (window as unknown as { __game?: { modules: ClientModule[] } }).__game?.modules;
  return modules?.find((m) => m.name === 'combat') as Combat | undefined;
}

/** Starts the sound again whenever it stands still and somebody could hear it. Safari calls it 'interrupted' when the system took it away. */
export function waker(context: Pick<AudioContext, 'resume'> & { state: string }, hidden: () => boolean) {
  let asking = false;
  return () => {
    if (asking || hidden() || context.state === 'running' || context.state === 'closed') return;
    asking = true;
    // Before the first click the browser refuses, or answers only after it. Both are no reason to stop asking.
    const free = () => { asking = false; };
    setTimeout(free, 1000);
    context.resume().then(free, free);
  };
}

/** Sound for the game. `?audio=file` sends nothing to the speakers and lets tools/audio/listen.mjs read the output. */
export function create(): ClientModule {
  let scene: Scene | null = null, ac: AudioContext | null = null, shown: ClientContext | null = null;
  return {
    name: 'audio',
    async init(ctx) {
      if (typeof AudioContext === 'undefined' || ctx.params.get('audio') === 'off') return;
      ac = new AudioContext({ sampleRate: 48000, latencyHint: 'interactive' });
      const context = ac, wake = waker(context, () => document.hidden);
      // Headphones that go, another output, a laptop that wakes: the browser stops the sound, and says so only here.
      context.addEventListener('statechange', () => setTimeout(wake, 300));
      navigator.mediaDevices?.addEventListener?.('devicechange', () => setTimeout(wake, 300));
      addEventListener('focus', wake);
      // Browsers wait for a click or a key before they allow sound.
      for (const type of ['pointerdown', 'keydown'] as const) addEventListener(type, wake, { capture: true, passive: true });
      document.addEventListener('visibilitychange', () => { if (document.hidden) context.suspend().catch(() => {}); else wake(); });
      const opened = new Scene(context, ctx);
      let end: AudioNode = context.destination;
      if (ctx.params.get('audio') === 'file') {
        end = new GainNode(context);
        end.connect(new GainNode(context, { gain: 0 })).connect(context.destination);
        Object.assign(window, { __audio: { scene: opened, end, context } });
      }
      try { await opened.open(end); } catch (error) { console.warn('Playing without sound:', error); return; }
      scene = opened;
      wake();
      // The stage tells who speaks and where. Without it lines come from the speaker's own position.
      shown = ctx;
      void import('../characters/army/land.ts').then((army) => { army.onFallContact(ctx, opened.touch.landed); opened.touch.grounded = true; }, () => {});
      void import('../world/buildings/debris.ts').then((debris) => { debris.knocks.add(opened.touch.knock); }, () => {});
      void import('../stage/lines.ts').then((stage) => { stage.onStageLine((line) => opened.cues.staged(line)); stage.onStageCut((line) => { if (line) opened.cues.silenced(line); }); stage.onStageSound((sound) => opened.film.hear(sound)); }, () => {});
    },
    events(events, _ctx, shown=events) { scene?.events(shown); },
    fired(shots) { scene?.events(shots); },
    update(dt) {
      if (scene && !scene.touch.linked && shown) { const moments = combat(shown)?.fx?.moments; if (moments) { moments.add(scene.touch.moment); scene.touch.linked = true; } }
      scene?.update(dt);
    },
    reset() { scene?.reset(); },
  };
}
