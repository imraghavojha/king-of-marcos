import * as T from 'three/webgpu';
import type { ClientModule, ClientContext } from '../core/context.ts';
import type { SimEvent } from '../../shared/types.ts';
import { render, type LocalLight } from '../render/api.ts';
import { vehicles } from '../vehicles/api.ts';
import { reach } from './reach.ts';
import { shoulderPose } from './carry.ts';
import { Canopy } from './canopy.ts';
import { loadTransport, transport } from './transport.ts';
import { piece } from './kit.ts';
import { ladder, models } from './props.ts';
import { spring } from './spring.ts';
import { crossing } from './crossing.ts';
import { business } from './business.ts';
import { effects } from './effects.ts';
import { street } from './street.ts';
import { supplies } from './supplies.ts';
import { performer, wardrobe } from './people.ts';
import { Timeline, type Note } from './score.ts';
import { common } from './common.ts';
import { Company } from './company.ts';
import { locate, publish } from './lines.ts';
import { Venues } from './venues.ts';
import { scores } from './missions.ts';
export { onStageLine, type Speech } from './lines.ts';
const catalogue = { ...models, ...supplies, ...street, ...effects, ...business, ...crossing };
interface Item {
  signature: string;
  seen: number;
  offset?: number;
  object?: T.Object3D;
  light?: LocalLight;
  actor?: ReturnType<typeof performer>;
}
function drop(item: Item) {
  item.object?.removeFromParent();
  item.light?.remove();
  item.actor?.mesh.skeleton.dispose();
}
function make(n: Note, signature: string): Item {
  if (n.model === 'spring') return { signature, seen: 0, object: spring(n.key === 'otherSide') };
  if (n.model === 'sedan') return { signature, seen: 0, object: transport(n.model) };
  if (n.model === 'light')
    return {
      signature,
      seen: 0,
      light: render.lights.add({ position: n.position, candela: n.cd!, radius: n.radius!, color: n.color }),
    };
  if (n.model === 'actor') {
    const actor = performer(n.role!);
    let seed = 0;
    for (const c of n.key) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0;
    return { signature, seen: 0, actor, offset: (seed % 19) * 0.23, object: actor.mesh };
  }
  const object =
    n.model === 'ladder' ? piece(signature, (p) => ladder(p, n.height!)) : piece(n.model, catalogue[n.model]);
  return { signature, seen: 0, object };
}

export function create(): ClientModule {
  const group = new T.Group(),
    items = new Map<string, Item>(),
    timeline = new Timeline(),
    company = new Company(),
    canopy = new Canopy(),
    venues = new Venues();
  const speech = new Map<string, number>();
  let soldierPose: typeof import('../characters/army/index.ts').soldierPose | undefined;
  let openTrunk: number | undefined;
  let hatch = 'trunk';
  function trunk(id?: number, door = 'trunk') {
    if (openTrunk === id && hatch === door) return;
    if (openTrunk !== undefined) vehicles.openDoor(openTrunk, hatch, false);
    openTrunk = id;
    hatch = door;
    if (id !== undefined) vehicles.openDoor(id, hatch, true);
  }
  let pending: SimEvent[] = [],
    serial = 0,
    ready = false,
    army = false;
  function reset(broken: Record<number, number[]> = {}, ctx?: ClientContext) {
    company.reset(ctx);
    timeline.reset();
    venues.reset(broken);
    canopy.reset();
    trunk();
    pending = [];
    speech.clear();
    publish(null);
    for (const i of items.values()) drop(i);
    items.clear();
  }
  function present(n: Note, ctx: ClientContext, time: number) {
    const eye = ctx.camera.position,
      [x, y, z] = n.position;
    const range =
      n.model === 'light'
        ? (n.key.startsWith('rake') ? 102 : 68) + (n.radius ?? 0)
        : n.model === 'actor' && ctx.tier === 'low'
          ? 38
          : 76;
    if ((eye.x - x) ** 2 + (eye.z - z) ** 2 + (eye.y - y) ** 2 > range * range || (n.model === 'actor' && !ready))
      return;
    const signature = n.model + (n.role ?? '') + (n.height ?? '');
    let item = items.get(n.key);
    if (!item || item.signature !== signature) {
      if (item) drop(item);
      item = make(n, signature);
      items.set(n.key, item);
      if (item.object) {
        item.object.name = 'stage/' + n.key;
        group.add(item.object);
      }
    }
    item.seen = serial;
    if (item.light) item.light.set({ position: n.position, candela: n.cd, color: n.color, radius: n.radius });
    const obj = item.object;
    if (!obj) return;
    if (n.model === 'flag') obj.visible = (x - eye.x) ** 2 + (z - eye.z) ** 2 > 2.4 ** 2 || Math.abs(eye.y - y) > 3.62;
    obj.position.fromArray(n.position);
    // Survey heights on the open road may sit below the current terrain pack.
    if (ctx.level && n.ground) {
      const floor = ctx.level.world.groundHeight(x, z, y + 0.65);
      if (Math.abs(floor - y) < 2.5) obj.position.y = floor + 0.015;
    }
    obj.rotation.set(n.pitch ?? 0, n.yaw, n.roll ?? 0, 'YXZ');
    if (n.carrier !== undefined) {
      const carrier = ctx.snapshot?.players.find((p) => p.id === n.carrier);
      if (carrier) shoulderPose(ctx, carrier, obj);
    }
    if (!item.actor) obj.scale.setScalar(n.size ?? 1);
    else item.actor.mesh.castShadow = ctx.tier !== 'low' || (eye.x - x) ** 2 + (eye.z - z) ** 2 < 18 * 18;
    item.actor?.animate(
      n.pose ?? 'wait',
      time + (item.offset ?? 0),
      (speech.get(n.key) ?? 0) > time,
      n.carrier !== undefined,
      n.fall,
    );
    if (item.actor && n.leftHand) reach(item.actor.mesh, -1, n.leftHand);
    if (item.actor && n.rightHand) reach(item.actor.mesh, 1, n.rightHand);
  }
  return {
    name: 'stage',
    async init(ctx) {
      if (!ctx.level) return;
      army = !!ctx.scene.getObjectByName('Army') || !!ctx.scene.getObjectByName('Army hair');
      if (army) ({ soldierPose } = await import('../characters/army/index.ts'));
      group.name = 'Stage';
      ctx.scene.add(group);
      const day = Number(ctx.level.mission.id.slice(0, 2));
      const car = day === 1 || day === 2 ? 'sedan' : null;
      await Promise.all([
        car && loadTransport(ctx.assets, car).catch((e) => console.warn('Stage transport', e)),
        wardrobe()
          .then(() => {
            ready = true;
          })
          .catch((e) => console.warn('Stage wardrobe', e)),
        company.init(ctx).catch((e) => console.warn('Stage actors', e)),
        venues.init(ctx).catch((e) => console.warn('Stage venue', e)),
      ]);
    },
    reset,
    events(events, ctx) {
      for (const e of events) {
        if (e.type === 'mission' && e.id === ctx.level?.mission.id) {
          if (e.phase === 'restore') timeline.reset();
          pending.push(e);
        } else if (e.type === 'line' || e.type === 'panelBreak' || e.type === 'collapse') pending.push(e);
      }
    },
    update(dt, ctx) {
      if (!ctx.level || !ctx.snapshot) return;
      const f = timeline.read(ctx.level.mission, ctx.snapshot, pending);
      if (f.m.id === '05-still-water') canopy.update(ctx);
      venues.prepare(f);
      common(f, ctx.previous, ctx.alpha);
      scores[f.m.id]?.(f);
      if (f.m.id === '11-last-mile') trunk(f.cargo?.id, f.cargo?.kind === 'sedan' ? 'trunk' : 'tailgate');
      for (const e of pending)
        if (e.type === 'line') {
          const line = locate(e, f);
          if (line.source === 'soldier' && typeof line.entity === 'number') {
            const pose = soldierPose?.(ctx, line.entity);
            if (pose) line.position = [...pose.head];
          }
          publish(line);
          if (line.source === 'actor') speech.set(String(line.entity), f.t + line.duration);
        }
      company.update(f, ctx, dt);
      venues.receive(pending);
      venues.update(f, dt);
      pending.length = 0;
      serial++;
      for (const n of f.notes) present(n, ctx, f.t);
      for (const [key, item] of items)
        if (item.seen !== serial) {
          drop(item);
          items.delete(key);
        }
    },
  };
}
