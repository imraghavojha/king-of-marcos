import type { ClientContext } from '../core/context.ts';
import type { Army, CrowdPose } from '../characters/army/index.ts';
import type { SoldierView } from '../../shared/types.ts';
import { ANIMS, UNITS } from '../../shared/constants.ts';
import { BOSSES, HOUSES_OF, stageForDay, packLook, bossLook } from '../../shared/look.ts';
import { direction } from './blocking.ts';
import { boss } from './lines.ts';
import type { Frame, Note } from './score.ts';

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
const characters = new Set<string>([...BOSSES, 'scribe', 'sleeper', 'survivor']);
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
    const mission = ctx.level?.mission.id ?? '';
    if (!/^0[34678]-|^1[025]-/.test(mission)) return;
    this.api = await import('../characters/army/index.ts');
    if (!/^0[347]-|^12-/.test(mission)) return;
    this.extra = { ...ctx, tier: 'low', snapshot: null, previous: null, alpha: 1 };
    const actors = new this.api.Army();
    await actors.init(this.extra);
    this.actors = actors;
  }
  reset(ctx?: ClientContext) {
    if (ctx && this.api) for (const id of this.live.keys()) this.api.stageSoldier(ctx, id, 'snapshot');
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
      phase === 'play' ||
      f.is('Play the part') ||
      phase === 'act/two' ||
      phase === 'act/three' ||
      phase === 'king/guard' ||
      phase === 'king/passage' ||
      phase === 'supper' ||
      f.is(
        'Watch the roll call',
        'Hold down the buzzer',
        'Watch the west stand',
        'Sit out the interval',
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
    v.unit[i] = UNITS.indexOf(which >= 0 ? 'boss' : role === 'survivor' ? 'manAtArms' : 'lantern');
    const house = HOUSES_OF[f.m.contingent ?? 'household'][0];
    const era = stageForDay(f.m.day ?? 0);
    v.look[i] = which >= 0 ? bossLook(era, BOSSES[which]) : packLook(era, house, id * 31);
    v.x[i] = n.position[0];
    v.y[i] = n.position[1] + (role === 'sleeper' ? 0.009 * Math.sin(f.t * 1.8 + id) : 0);
    v.z[i] = n.position[2];
    v.yaw[i] = n.yaw;
    v.phase[i] = (f.t + id * 0.19) % 1;
    v.anim[i] = n.pose === 'run' ? ANIMS.indexOf('run') : 0;
    const gesture: Pose =
      role === 'survivor'
        ? 'kneel'
        : role === 'sleeper'
          ? 'sleep'
          : role === 'scribe'
            ? 'work'
            : n.pose === 'run'
              ? 'flee'
              : role === 'quartermaster'
                ? n.pose === 'eat' || n.pose === 'wrap' || n.pose === 'write'
                  ? 'eat'
                  : 'sit'
                : n.pose === 'wave'
                  ? 'cheer'
                  : 'talk';
    this.api!.stageSoldier(this.extra!, id, gesture);
  }
  update(f: Frame, ctx: ClientContext, dt: number) {
    this.direct(f, ctx);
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
      this.actors.update(dt, this.extra);
    }
  }
}
