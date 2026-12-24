// Runs in the page, for look.mjs: stands people side by side in the real game, beside a player if there is one, and points the camera.
import * as THREE from 'three/webgpu';
import { render } from '../../../src/client/render/api.ts';
import { count, heard, performer } from '../../../src/client/stage/people.ts';
import { around, type Pose } from '../../../src/client/stage/folk/mind.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

type One = { id: string; pose: Pose; x: number; z: number; yaw: number; speed: number; actor: ReturnType<typeof performer> };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function stand(game: any, o: { ids: string[]; poses: string[]; gap: number; fire: boolean; columns?: number }) {
  const { ctx } = game, cam = ctx.camera as THREE.PerspectiveCamera, home = [...ctx.local.position] as Vec3, ground = (x: number, z: number) => ctx.level.world.groundHeight(x, z, home[1] + 1.5) as number;
  const list: One[] = o.ids.map((id, i) => ({ id, pose: (o.poses[i % o.poses.length] || 'wait') as Pose, x: home[0] + ((o.columns ? i % o.columns : i) + 1) * o.gap, z: home[2] + (o.columns ? Math.floor(i / o.columns) * 1.5 : 0), yaw: 0, speed: 0, actor: performer(id) }));
  for (const [i, p] of list.entries()) { p.actor.mesh.name = `stage/look${i}/${p.id}`; ctx.scene.add(p.actor.mesh); }
  const lamp = render.lights.add({ position: home, candela: 0, radius: 9, shadow: true }), fill = render.lights.add({ position: home, candela: 0, radius: 12 });
  let look: { eye: Vec3; at: Vec3; lens: number } | null = null; const draw = ctx.draw as () => void; let last = performance.now();
  ctx.draw = () => {
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (o.fire) around.sights.push({ at: [home[0] - 14, home[1] + 6, home[2] - 12], pull: 1, fear: 0.2, kind: 'fire' });
    for (const [i, p] of list.entries()) {
      const m = p.actor.mesh; if (p.speed) { p.z -= p.speed * dt; if (home[2] - p.z > 12) p.z = home[2]; }
      m.position.set(p.x, ground(p.x, p.z), p.z); m.rotation.set(0, p.yaw, 0); p.actor.animate(p.pose, 0, false); void i;
    }
    if (look) { cam.position.fromArray(look.eye); cam.lookAt(...look.at); cam.fov = look.lens; cam.near = 0.05; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
    draw();
  };
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < 200 && !count().cast.length; i++) await wait(100);
  return {
    count,
    /** Only the first `n` stay on stage, for measuring. */
    only: (n: number) => list.forEach((p, i) => { if (i < n) ctx.scene.add(p.actor.mesh); else p.actor.mesh.removeFromParent(); }),
    crowd() { const y = ground(home[0], home[2]), middle = home[0] + ((o.columns! + 1) * o.gap) / 2; look = { eye: [middle, y + 1.7, home[2] - 5], at: [middle, y + 1.1, home[2] + 6], lens: 60 }; render.cut(); },
    bang: () => heard([home[0], home[1], home[2] - 6], 1),
    set: (i: number, change: Partial<One>) => Object.assign(list[i], change),
    /** `row`: everybody from the front; a number: one face close up; `body<n>`: one whole figure. */
    async view(name: string) {
      const y = ground(home[0], home[2]), middle = home[0] + (list.length * o.gap) / 2, wide = (list.length + 1) * o.gap; let warm: Vec3, cool: Vec3, power = 26;
      if (name === 'row' || name === 'back') { const s = name === 'row' ? -1 : 1, d = wide / 2 / Math.tan((34 * Math.PI) / 360) / 1.72 + 0.6; look = { eye: [middle, y + 1.45, home[2] + s * d], at: [middle, y + 0.92, home[2]], lens: 34 }; warm = [middle - wide * 0.35, y + 2.6, home[2] + s * 3.2]; cool = [middle + wide * 0.5, y + 3, home[2] + s * 1.5]; power = 70; }
      else { const whole = name.startsWith('body'), i = Number(name.replace(/\D/g, '')), x = i < 0 || name.includes('player') ? home[0] : list[i].x, h = whole ? 0.95 : 1.56, d = whole ? 2.9 : 0.72; look = { eye: [x + 0.15, y + h + (whole ? 0.45 : 0.04), home[2] - d - 0.1], at: [x, y + h, home[2]], lens: whole ? 40 : 28 }; warm = [x - 0.9, y + h + 0.5, home[2] - 1.1]; cool = [x + 1.3, y + h + 0.6, home[2] - 0.4]; power = whole ? 18 : 6; }
      lamp.set({ position: warm!, color: 0xffb877, candela: power }); fill.set({ position: cool!, color: 0x7f9fd0, candela: power * 0.32 }); render.cut(); await wait(700);
    },
  };
}
