import type { Object3D } from 'three/webgpu';
import type { SimEvent, Vec3, WeaponId } from '../../shared/types.ts';

type Shot = Extract<SimEvent,{type:'shot'}>;
const aligned = Math.cos(8*Math.PI/180);

/** The displayed muzzle of one on-foot player, shared with the event dispatcher. */
export class FireLine {
  weapon: WeaponId | null = null;
  direction = new Float32Array(3);
  target: Vec3 | null = null;
  sprint = false;
  near = false;

  matches(d: Vec3) {
    const v = this.direction;
    return v[0]*d[0]+v[1]*d[1]+v[2]*d[2] >= aligned;
  }
}

/** Keep the host's hits on their original tick. Only the shot presentation
 * waits for the drawn arms. This runs after local echo suppression. */
export class ShotQueue {
  private waiting: { shot: Shot; line: FireLine; remaining: number }[] = [];

  reset() {
    for (const entry of this.waiting) entry.line.target = null;
    this.waiting.length = 0;
  }

  collect(events: SimEvent[], scene: Object3D) {
    if (!events.some(e=>e.type==='shot')) return events;
    return events.filter(e=>{
      if (e.type !== 'shot') return true;
      const line: FireLine | undefined = scene.getObjectByName('weaponMount:'+e.shooter)?.userData.line;
      if (line?.weapon !== e.weapon) return true;
      line.target ??= e.direction;
      this.waiting.push({ shot:e, line, remaining:line.sprint ? .15 : .08 });
      return false;
    });
  }

  // Called immediately after posing, before combat and sound draw this frame.
  release(dt: number) {
    if (!this.waiting.length) return;
    const ready: Shot[] = [];
    for (let i=0;i<this.waiting.length;) {
      const item = this.waiting[i], {line,shot} = item;
      item.remaining -= dt;
      if (line.weapon === shot.weapon && !line.matches(shot.direction) && item.remaining > 1e-6) {
        i++;
        continue;
      }
      ready.push(shot);
      this.waiting.splice(i,1);
      line.target = this.waiting.find(q=>q.line===line)?.shot.direction ?? null;
    }
    return ready;
  }
}
