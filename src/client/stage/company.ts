import type { ClientContext } from '../core/context.ts';
import type { Army, CrowdPose } from '../characters/army/index.ts';
import type { SimEvent, SoldierView } from '../../shared/types.ts';
import { ANIMS, UNITS } from '../../shared/constants.ts';
import { BOSSES, HOUSES_OF, stageForDay, packLook, bossLook } from '../../shared/look.ts';
import { direction } from './blocking.ts';
import { boss } from './lines.ts';
import type { Frame, Note } from './score.ts';
import { gather, heard, open, strike } from './people.ts';

type Pose = keyof typeof CrowdPose;
type ArmyAPI = typeof import('../characters/army/index.ts');
const slotCount = 16;
function castView(): SoldierView {
  const bytes = () => new Uint8Array(slotCount),
    floats = () => new Float32Array(slotCount);
  return {
    count: 0,
    id: new Uint16Array(slotCount),
    unit: bytes(),
    anim: bytes(),
    phase: floats(),
    x: floats(),
    y: floats(),
    z: floats(),
    yaw: floats(),
    look: new Uint16Array(slotCount),
    flags: bytes(),
    pose: bytes(),
  };
}
const characters = new Set<string>([...BOSSES, 'scribe', 'sleeper', 'survivor', 'soldier', 'netter']);
/** What a role is and does. `soldier` and `netter` are ordinary men on their feet: 'walk' and 'run' take their steps from the
 * distance covered, so the boots hold the ground at any speed, and everything else is standing. */
export function bearing(role: string, pose?: string): { unit: (typeof UNITS)[number]; anim: (typeof ANIMS)[number]; gesture: Pose } {
  if (role === 'soldier' || role === 'netter')
    return { unit: role === 'soldier' ? 'manAtArms' : 'netter', anim: pose === 'walk' || pose === 'run' ? pose : 'idle', gesture: 'snapshot' };
  const lead = BOSSES.some((b) => b === role);
  const gesture: Pose =
    role === 'survivor'
      ? 'kneel'
      : role === 'sleeper'
        ? 'sleep'
        : role === 'scribe'
          ? 'work'
          : pose === 'run'
            ? 'flee'
            : role === 'quartermaster'
              ? pose === 'eat' || pose === 'wrap' || pose === 'write'
                ? 'eat'
                : // On his feet, and down on one knee: the way from the fight to the floor.
                  pose === 'stand'
                  ? 'snapshot'
                  : pose === 'cower'
                    ? 'kneel'
                    : 'sit'
              : pose === 'wave'
                ? 'cheer'
                : 'talk';
  return { unit: lead ? 'boss' : role === 'survivor' ? 'manAtArms' : 'lantern', anim: pose === 'run' ? 'run' : 'idle', gesture };
}
/** Draw-only roles never enter a network snapshot. A live soldier always wins
 * over a stage double. Keep the private cast off the combat entity ID space. */
export class Company {
  private api?: ArmyAPI;
  private actors?: Army;
  private view = castView();
  private extra?: ClientContext;
  private live = new Map<number, Pose>();
  private frame = -1;
  private ids = new Map<string, number>();
  async init(ctx: ClientContext) {
    open(ctx);
    const mission = ctx.level?.mission.id ?? '';
    if (!/^0[34678]-|^1[025]-/.test(mission)) return;
    this.api = await import('../characters/army/index.ts');
    if (!/^0[347]-|^12-/.test(mission)) return;
    // At the end of mission 3 they stand half a metre from the lens.
    const close = mission.startsWith('03-') && ctx.tier === 'high';
    this.extra = { ...ctx, tier: close ? 'medium' : 'low', snapshot: null, previous: null, alpha: 1 };
    const actors = new this.api.Army();
    await actors.init(this.extra);
    this.actors = actors;
  }
  reset(ctx?: ClientContext) {
    if (ctx && this.api) for (const id of this.live.keys()) this.api.stageSoldier(ctx, id, 'snapshot');
    strike();
    this.live.clear();
    this.frame = -1;
    this.actors?.reset();
    this.view.count = 0;
  }
  private direct(f: Frame, ctx: ClientContext) {
    if (!this.api || this.frame === f.s.tick) return;
    this.frame = f.s.tick;
    const a = f.s.soldiers;
    const phase = f.s.bossPhase;
    const directing =
      phase === 'trial' ||
      (f.m.id === '08-command-performance' && f.is('queue', 'play', 'herald')) ||
      phase === 'king/guard' ||
      phase === 'king/passage' ||
      phase === 'supper' ||
      f.is(
        'Watch the roll call',
        'Hold down the buzzer',
        'Watch the west stand',
        'Look at the dam',
        'Bar the loading door',
        'Break up the trial',
      );
    if (!directing && !this.live.size) return;
    const next = new Map<number, Pose>();
    if (directing)
      for (let i = 0; i < a.count; i++) {
        const gesture = direction(f, i);
        if (!gesture) continue;
        const id = a.id[i];
        next.set(id, gesture);
        if (this.live.get(id) !== gesture) this.api.stageSoldier(ctx, id, gesture);
      }
    for (const id of this.live.keys()) if (!next.has(id)) this.api.stageSoldier(ctx, id, 'snapshot');
    this.live = next;
  }
  private add(n: Note, f: Frame) {
    const v = this.view,
      i = v.count++,
      role = n.role!;
    if (!this.ids.has(n.key)) this.ids.set(n.key, this.ids.size + 1);
    const id = this.ids.get(n.key)!;
    const which = BOSSES.findIndex((b) => b === role);
    v.id[i] = id;
    const { unit, anim, gesture } = bearing(role, n.pose);
    v.unit[i] = UNITS.indexOf(unit);
    const house = HOUSES_OF[f.m.contingent ?? 'household'][0];
    const era = stageForDay(f.m.day ?? 0);
    v.look[i] = which >= 0 ? bossLook(era, BOSSES[which]) : packLook(era, house, id * 31);
    v.x[i] = n.position[0];
    v.y[i] = n.position[1] + (role === 'sleeper' ? 0.009 * Math.sin(f.t * 1.8 + id) : 0);
    v.z[i] = n.position[2];
    v.yaw[i] = n.yaw;
    v.phase[i] = (f.t + id * 0.19) % 1;
    v.anim[i] = ANIMS.indexOf(anim);
    this.api!.stageSoldier(this.extra!, id, gesture);
  }
  /** Shots and explosions make everybody start. Loudness 0 to 1. */
  events(events: SimEvent[]) {
    for (const e of events) {
      if (e.type === 'explosion') heard(e.position, 1);
      else if (e.type === 'shot') heard(e.origin, 0.45);
    }
  }
  update(f: Frame, ctx: ClientContext, dt: number) {
    this.direct(f, ctx);
    gather(f, ctx, dt);
    const was = this.view.count;
    this.view.count = 0;
    f.notes = f.notes.filter((n) => {
      if (n.model !== 'actor' || !n.role || !characters.has(n.role)) return true;
      if (BOSSES.some((b) => b === n.role) && boss(f.s, n.role) >= 0) return false;
      if (!this.actors) return false;
      if (
        this.view.count < slotCount &&
        (n.position[0] - ctx.camera.position.x) ** 2 +
          (n.position[1] - ctx.camera.position.y) ** 2 +
          (n.position[2] - ctx.camera.position.z) ** 2 <
          45 ** 2
      )
        this.add(n, f);
      return false;
    });
    if (this.actors && this.extra && (was || this.view.count)) {
      this.extra.snapshot = { ...f.s, soldiers: this.view, birds: [] };
      this.extra.previous = this.extra.snapshot;
      this.extra.local = ctx.local; this.extra.film = ctx.film; // The player and a film, too: a copy from the time of loading knows neither, and nobody would go out of the lens's way.
      this.actors.update(dt, this.extra);
    }
  }
}
