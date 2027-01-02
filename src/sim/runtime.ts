import { announce } from './blow.ts';
import { dread } from './dread.ts';
import { inWorld } from './rest.ts';
import { applyHeroSets } from './hero-sets.ts';
import { inside } from './region.ts';
import { appoint } from './officers.ts';
import { sendPerson } from './errands.ts';
import { alarm, enlist, resume } from './population.ts';
import { pose, changeRole, bossIndex, nearest } from './roles.ts';
import type { Boss } from '../shared/look.ts';
import type { Posture, TrucePose } from './mission.ts';
import { Button, type SimEvent, type Vec3 } from '../shared/types.ts';
import { spawn } from './army.ts';
import { bandGroup, orderGroup } from './bands.ts';
import { habitOf } from './habits.ts';
import type { HabitId } from '../shared/habits.ts';
import { startHerd, stopHerd } from './herd.ts';
import { comeIn, leads, unseenNear } from './entrance.ts';
import { GONE } from './body.ts';
import { hurlAt, openCourse, openPiece, pieceDone, removePiece, runs, startPiece, sweepOff } from './heave.ts';
import { explode, wound } from './combat.ts';
import type { Game } from './index.ts';
import type { Action, Area, MissionContext } from './mission.ts';
import { anim, dist, unit } from './state.ts';
import { addVehicle } from './vehicles.ts';
import { give } from './players.ts';

/** Cosine of half the picture's width, with a little more for somebody who is just turning. */
const WIDE = Math.cos((58 * Math.PI) / 180);
export class Runtime implements MissionContext {
  private g: Game;
  constructor(g: Game) {
    this.g = g;
  }
  get counters() {
    return this.g.s.counters;
  }
  get projectiles() {
    return this.g.s.missiles;
  }
  vehicle(tag: string) {
    return this.g.s.vehicles.find((v) => v.tag === tag);
  }
  prop(id: string) {
    return this.g.s.props.find((p) => p.id === id);
  }
  /** Takes him away. If a player sees him he runs off first (entrance.ts), unless `now`: somebody of the stage goes on in his place. */
  retire(soldier: number, now = false) {
    const s = this.g.s,
      a = s.army,
      b = a.view,
      i = b.id.indexOf(soldier);
    if (i < 0 || i >= b.count || !a.hp[i] || !soldier) return false;
    if (!now && leads(this.g, i)) return true;
    if (s.duel?.soldier === soldier) s.duel = null;
    // Leave the id reserved so references from shots and replay never alias a new actor.
    a.hp[i] = a.wind[i] = a.special[i] = a.burn[i] = a.boss[i] = a.drag[i] = 0;
    b.anim[i] = anim.death;
    b.phase[i] = 1;
    b.pose[i] = 0;
    b.flags[i] = 0;
    return true;
  }
  posture(player: number): Posture {
    const s = this.g.s,
      i = this.g.playerIndex(player),
      p = s.players[i],
      k = s.kit[i];
    if (!p) return 'lowered';
    return k.meleeTick === s.time
      ? 'melee'
      : k.fireTick === s.time
        ? 'fire'
        : p.reloading
          ? 'reload'
          : p.aiming
            ? 'aim'
            : 'lowered';
  }
  melee(player?: number) {
    return this.g.s.players.some((p) => (player === undefined || p.id === player) && this.posture(p.id) === 'melee');
  }
  nearest(at: Vec3 | string) {
    const { g } = this,
      to = g.point(at),
      found = nearest(g, to);
    if (found || !g.land || !g.world.inThing(...to)) return found;
    // The place is a thing with a body, a roll of cloth or a crate: no way leads into it, so the square beside it is asked.
    const k = g.land.near(to, 3);
    return k < 0 ? undefined : nearest(g, [g.land.x[k], g.land.y[k], g.land.z[k]]);
  }
  habit(id: HabitId) {
    return habitOf(this.g, id).share;
  }
  person(id: string) {
    return this.g.s.people.find((h) => h.id === id);
  }
  boss(id: Boss) {
    const i = bossIndex(this.g, id),
      a = this.g.s.army;
    return i < 0
      ? undefined
      : { id: a.view.id[i], health: a.hp[i], role: a.view.flags[i] & 8 ? ('mounted' as const) : ('foot' as const) };
  }
  get tick() {
    return this.g.s.time;
  }
  get elapsed() {
    return (this.tick - this.g.s.since) / 30;
  }
  get id() {
    return this.g.s.objective?.id ?? '';
  }
  get players() {
    return this.g.s.players;
  }
  get kills() {
    return this.g.s.kills - this.g.s.baseline;
  }
  get noise() {
    return this.g.s.noise;
  }
  get phase() {
    return this.g.mission.objectives[this.g.s.step]?.phases?.[this.g.s.phase]?.id ?? '';
  }
  alive(group?: string) {
    const a = this.g.s.army,
      code = group === undefined ? -1 : a.groups.indexOf(group);
    let n = 0;
    for (let i = 0; i < a.view.count; i++)
      if (!a.exiting[i] && a.hp[i] > 0 && inWorld(a.view, i) && !(a.view.flags[i] & 16) && (group === undefined || a.group[i] === code)) n++;
    // Men who still wait for a place out of sight are not dead.
    for (const w of this.g.s.acts.pending) if (w.act === this.g.s.step && w.name === group) n += w.count;
    return n;
  }
  get seen() {
    return this.g.s.acts.seen;
  }
  get intensity() {
    return Math.max(0, ...Object.values(this.g.s.acts.heat));
  }
  near(at: Vec3 | string, radius: number) {
    const [x, y, z] = this.g.point(at);
    return this.players.find(
      ({ health, position: p }) =>
        health > 0 && Math.abs(p[1] - y) < 2.5 && (p[0] - x) ** 2 + (p[2] - z) ** 2 <= radius ** 2,
    );
  }
  sees(at: Vec3 | string, distance: number) {
    const [x, y, z] = this.g.point(at), w = this.g.world;
    return this.players.find((p) => {
      if (p.stance === 'dead') return false;
      const [px, py, pz] = p.position, sin = Math.sin(p.yaw), cos = Math.cos(p.yaw);
      // From the head, and from the lens behind it.
      return [0, 2.6].some((back) => {
        const X = px + sin * back, Z = pz + cos * back, dx = x - X, dz = z - Z, d = Math.hypot(dx, dz);
        if (d > distance || (d > 1 && -dx * sin - dz * cos < d * WIDE)) return false;
        return !w.covered(X, py + 1.7, Z, x, y + 1.6, z) || !w.covered(X, py + 1.7, Z, x, y + 0.3, z);
      });
    });
  }
  looks(at: Vec3 | string, distance: number) {
    const [x, y, z] = this.g.point(at);
    return this.players.find((p) => {
      const eye = p.position[1] + 1.6,
        dx = x - p.position[0],
        dy = y + 1 - eye,
        dz = z - p.position[2],
        d = Math.sqrt(dx * dx + dy * dy + dz * dz),
        level = Math.cos(p.pitch);
      return (
        p.health > 0 &&
        d <= distance &&
        -dx * Math.sin(p.yaw) * level + dy * Math.sin(p.pitch) - dz * Math.cos(p.yaw) * level > d * 0.9 &&
        !this.g.world.covered(p.position[0], eye, p.position[2], x, y + 1, z)
      );
    });
  }
  work(prop: string) {
    const seconds = this.g.mission.props?.find((p) => p.id === prop)?.work;
    if (seconds && this.used(prop) && !this.prop(prop)?.active) return 1;
    return seconds ? Math.min(1, (this.counters['work/' + prop] ?? 0) / (seconds * 30)) : 0;
  }
  get big() {
    const { acts, step } = this.g.s, b = acts.big;
    return !b || b.step < 0 ? '' : b.over ? 'over' : this.g.mission.acts![step].big!.steps[b.step].id;
  }
  piece(id: string) {
    const c = this.g.world.course;
    return c ? c.age(c.piece(id), this.tick) : 0;
  }
  used(id: string) {
    return this.g.s.used.includes(id);
  }
  usedBy(id: string): number | undefined {
    return this.g.s.counters['by/' + id];
  }
  private enterPhase() {
    const { s, mission } = this.g;
    const phase = mission.objectives[s.step]?.phases?.[s.phase];
    if (mission.props)
      for (let i = 0; i < mission.props.length; i++) {
        const def = mission.props[i];
        if (def.phase) s.props[i].active = def.phase === phase?.id;
      }
    if (phase) {
      this.act({ signal: phase.id });
      this.run(phase.enter);
    }
  }
  guardBoss() {
    const s = this.g.s,
      phase = this.g.mission.objectives[s.step]?.phases?.[s.phase];
    if (!phase) return false;
    if (s.blockedAt < 0 || s.time - s.blockedAt >= 30) {
      s.blockedAt = s.time;
      this.run(phase.blocked);
    }
    return true;
  }
  private advancePhase() {
    const g = this.g,
      s = g.s,
      phases = g.mission.objectives[s.step]?.phases;
    if (!phases?.[s.phase] || s.advancing) return;
    s.advancing = true;
    this.run(phases[s.phase].finish);
    s.phase++;
    s.blockedAt = -1;
    this.enterPhase();
    if (s.phase === phases.length) {
      const a = s.army;
      for (let i = 0; i < a.view.count; i++)
        if (a.view.unit[i] === unit.boss && a.hp[i] > 0) wound(g, i, a.hp[i], [0, -4, 0], 'crush');
    }
    s.advancing = false;
  }
  /** `by`: the player who did it. */
  activate(index: number, apply = true, by?: number) {
    const g = this.g,
      s = g.s,
      prop = s.props[index],
      def = g.mission.props?.[index];
    if (!prop?.active || !def) return false;
    if (def.bossIn) {
      const b = s.army.view,
        area = g.mission.areas[def.bossIn];
      let valid = false;
      for (let j = 0; j < b.count; j++)
        if (b.unit[j] === unit.boss && s.army.hp[j] > 0 && inside(area, b.x[j], b.y[j], b.z[j])) valid = true;
      if (!valid) return false;
    }
    if (!apply) return true;
    if (!def.repeat) prop.active = false;
    // Switched on again later, the work begins again too.
    delete s.counters['work/' + prop.id];
    if (!this.used(prop.id)) s.used.push(prop.id);
    if (by === undefined) delete s.counters['by/' + prop.id]; else s.counters['by/' + prop.id] = by;
    this.act({ signal: prop.id });
    this.run(def.actions);
    return true;
  }
  interact(pos: Vec3, via: 'use' | 'vehicle', apply = true) {
    const { s, mission, world } = this.g;
    for (let i = 0; i < s.props.length; i++) {
      const def = mission.props![i],
        p = s.props[i];
      if (
        p.active &&
        def.via === via &&
        dist(p.position, pos) < (def.radius ?? 2) ** 2 &&
        !world.covered(pos[0], pos[1] + 1, pos[2], ...p.position) &&
        // Work takes as long as it takes. acts.ts counts it.
        (def.work || def.hold ? true : !def.heavy && this.activate(i, apply))
      )
        return true;
    }
    return false;
  }
  get bossHealth() {
    const a = this.g.s.army,
      v = a.view;
    let max = 0;
    for (let i = 0; i < v.count; i++) if (v.unit[i] === unit.boss) max = Math.max(max, a.hp[i] / a.max[i]);
    return max;
  }
  private present(p: import('../shared/types.ts').PlayerState, a: Area) {
    if (!p.health || !inside(a, ...p.position)) return false;
    const [x, y, z] = p.position,
      w = this.g.world;
    // An authored height can deliberately span floors. Otherwise a floor
    // between the marker and the player's feet excludes the other storey.
    if (
      a.height === undefined &&
      w.columns &&
      Math.abs(y - a.center[1]) > 1.7 &&
      w.covered(x, y + 0.5, z, x, a.center[1] + 0.5, z)
    )
      return false;
    return true;
  }
  canWork(p: import('../shared/types.ts').PlayerState) {
    const g = this.g,
      o = g.mission.objectives[g.s.step];
    if (!o || !p.health) return false;
    if (o.area && o.kind === 'interact' && this.present(p, g.mission.areas[o.area])) return true;
    // The library's trolley is held, not pressed, and its mission reads the button itself.
    if (g.mission.id !== '12-quiet-floor' || (o.id !== 'Wheel the books south' && o.id !== 'Bring the cart through')) return false;
    const cart = this.prop('cart');
    return !!cart?.active && dist(p.position, cart.position) < 9;
  }
  canCarry(p: import('../shared/types.ts').PlayerState, at: Vec3) {
    return (
      p.health > 0 &&
      !p.carrying &&
      dist(at, p.position) <= 6.25 &&
      !this.g.world.covered(p.position[0], p.position[1] + 1, p.position[2], at[0], at[1] + 0.6, at[2])
    );
  }
  inside(area: string) {
    const a = this.g.mission.areas[area];
    for (const p of this.players) if (this.present(p, a)) return true;
    return false;
  }
  remaining(group?: string, area?: Area) {
    const a = this.g.s.army,
      b = a.view;
    const code = group === undefined ? -1 : a.groups.indexOf(group);
    let n = 0;
    for (let i = 0; i < b.count; i++)
      if (
        a.hp[i] > 0 &&
        !a.exiting[i] &&
        inWorld(b, i) &&
        !b.pose[i] &&
        !(b.flags[i] & 16) &&
        // Whoever has given up is nobody to be beaten any more.
        !(a.maimed[i] & GONE) &&
        (group === undefined || code === a.group[i]) &&
        (!area || inside(area, b.x[i], b.y[i], b.z[i]))
      )
        n++;
    return n;
  }
  act(action: Action) {
    const g = this.g,
      s = g.s;
    if ('heroSets' in action) applyHeroSets(g.world, g.cityIndex, s.heroSets, action.heroSets);
    else if ('cars' in action) s.softCars = action.cars === 'soft';
    // Before 'pace', which a herd may have as well.
    else if ('herd' in action) {
      if (action.way) startHerd(g, action.herd, action.way.map((at) => g.point(at)), action);
      else stopHerd(g, action.herd);
    } else if ('piece' in action) {
      if (action.do === 'open' || action.do === 'shut') openPiece(g, action.piece, action.do === 'open' ? 1 : 0);
      else if (action.do === 'remove') removePiece(g, action.piece, 'in' in action ? action.in : undefined);
      else if (action.do === 'done') pieceDone(g, action.piece);
      else startPiece(g, action.piece, 'in' in action ? action.in : undefined, action.do === 'then');
    } else if ('dread' in action) dread(g, action);
    else if ('blow' in action) announce(g, g.point(action.blow), action);
    else if ('gaze' in action) {
      const state = g.world.course!.state;
      if (action.gaze) state.gaze = action.gaze;
      else delete state.gaze;
    } else if ('course' in action) openCourse(g, action.course, action.open);
    else if ('sweep' in action) sweepOff(g, action.sweep, action.near === undefined ? undefined : g.point(action.near), action.radius);
    else if ('throw' in action) hurlAt(g, action.throw, action.near === undefined ? undefined : g.point(action.near), action);
    else if ('stream' in action) runs(g, action.stream, action);
    else if ('hang' in action) {
      const h = this.person(action.person);
      if (!g.world.course?.def.edges?.some((e) => e.id === action.hang)) throw new Error('No such edge: ' + action.hang);
      if (h) {
        delete s.errands[h.id];
        h.mode = 'wait';
        h.hang = action.hang;
      }
    } else if ('weaponsLowered' in action) {
      s.weaponsLowered = action.weaponsLowered;
      s.allowRaise = action.allowRaise ?? true;
    } else if ('throttle' in action) {
      const v = this.vehicle(action.throttle);
      if (v) v.throttleLocked = !action.enabled;
    } else if ('patrol' in action) {
      const v = this.vehicle(action.patrol);
      if (v) {
        v.route = action.route.map((at) => g.point(at));
        v.waypoint = 0;
        v.cruise = action.speed ?? 2.5;
      }
    } else if ('turnBoss' in action) {
      const i = bossIndex(g, action.turnBoss);
      if (i >= 0) {
        const [x, , z] = g.point(action.toward);
        s.army.turnX[i] = x;
        s.army.turnZ[i] = z;
        s.army.orders[i] = action.charge ? 2 : 1;
      }
    } else if ('moveProp' in action) {
      const p = this.prop(action.moveProp);
      if (p) p.position = [...g.point(action.at)];
    } else if ('target' in action) {
      if (s.objective) s.objective.target = action.target === null ? null : [...g.point(action.target)];
    } else if ('retire' in action) this.retire(action.retire);
    else if ('pose' in action && action.pose === 'resume') resume(g, action.group);
    else if ('pose' in action || 'divers' in action) {
      const group = s.army.groups.indexOf('pose' in action ? action.group : action.divers);
      for (let i = 0; i < s.army.view.count; i++)
        if (s.army.group[i] === group) {
          if ('pose' in action) pose(g, i, action.pose as TrucePose | 'join');
          else s.army.diver[i] = action.submerged ? 2 : 1;
        }
    } else if ('boss' in action) changeRole(g, bossIndex(g, action.boss), action.role, action.at);
    else if ('ladder' in action) {
      const key = action.ladder,
        i = typeof key === 'number' ? key : (g.mission.ladders?.findIndex((l) => l.id === key) ?? -1);
      if (i >= 0 && i < s.ladders.length) {
        s.ladders[i] = action.state === 'enable' ? 0 : action.state === 'disable' ? 1 : 2;
        g.world.revision++;
        this.act({ signal: 'ladder/' + key + '/' + action.state });
      }
    } else if ('person' in action) {
      if ('to' in action) sendPerson(g, action.person, g.point(action.to), action.pace !== 'walk');
      else if ('kind' in action) {
        if (!this.person(action.person))
          s.people.push({
            id: action.person,
            kind: action.kind,
            position: [...((action.unseen && s.time && unseenNear(g, g.point(action.at))) || g.point(action.at))],
            mode: 'wait',
            hideAt: action.hideAt !== undefined ? g.point(action.hideAt) : undefined,
          });
      } else {
        const h = this.person(action.person);
        if (!h) return;
        delete s.errands[h.id];
        const p = action.player === undefined ? this.nearest(h.position) : s.players[g.playerIndex(action.player)];
        if (action.mode === 'carry' && (!p || !this.canCarry(p, h.position))) return;
        for (const q of s.players)
          if (q.carrying === h.id) {
            delete q.carrying;
            h.position = [...q.position];
          }
        h.mode = action.mode === 'drop' ? 'wait' : action.mode;
        h.player = action.player;
        if (action.mode === 'carry' && p) {
          h.player = p.id;
          p.carrying = h.id;
        }
      }
    } else if ('flood' in action) {
      if (s.flood) Object.assign(s.flood, action.flood);
    } else if ('advanceBoss' in action) this.advancePhase();
    else if ('director' in action) {
      s.director.enabled = action.director === true;
      s.director.noWaves = action.director === 'no waves';
      if (s.acts) s.acts.stillAt = s.time;
    }
    else if ('pace' in action) s.stroll = action.pace === 'walk';
    else if ('setProp' in action) {
      for (const p of s.props) if (p.id === action.setProp) p.active = action.active;
    } else if ('spawn' in action) {
      const first = s.army.view.count,
        { wakes, pose } = action.spawn;
      spawn(g, action.spawn);
      if (!action.spawn.stays) comeIn(g, first);
      if (g.mission.acts && s.army.view.count > first) appoint(g, first, s.army.view.count - first);
      if (wakes && pose && g.mission.acts && s.army.view.count > first) {
        enlist(g, first, s.step, { calm: wakes === 'hurt' });
        if (wakes === 'hurt') s.army.calm.fill(1, first, s.army.view.count);
      }
    }
    else if ('vehicle' in action) {
      const at = g.point(action.at);
      const position: Vec3 = action.parked ? [at[0], g.world.groundHeight(at[0], at[2], at[1] + 0.7), at[2]] : at;
      addVehicle(g, action.vehicle, position, action.yaw, action.tag);
      if (action.parked) Object.assign(s.vehicles.at(-1)!, action.parked);
    }
    else if ('weather' in action) {
      s.weather = action.weather;
      s.hour = action.hour ?? s.hour;
    } else if ('line' in action) g.events.push({ type: 'line', speaker: action.speaker, id: action.line, ...(action.must && { must: true }) });
    else if ('collapse' in action) g.world.collapse(g, action.collapse, action.panels, action.alone);
    else if ('blast' in action)
      explode(g, g.point(action.blast), action.radius, action.kind ?? 'boulder', action.damage);
    else if ('give' in action) give(g, action.give, action.by, g.point(action.at));
    else if ('reward' in action) s.pickups.push({ reward: action.reward, position: g.point(action.at), ...(action.hint && { hint: action.hint }) });
    else if ('band' in action) bandGroup(g, action.plan, action.band, action);
    else if ('orders' in action) orderGroup(g, action.orders, action);
    else if ('encounter' in action) s.acts.asked.push({ ...action.encounter, at: s.time });
    else if ('send' in action) {
      if (action.horn) g.events.push({ type: 'mission', id: g.mission.id, phase: 'horn', at: [...g.point(action.from)] });
      s.acts.sends.push({
        at: s.time + (action.horn ? 75 : 0),
        units: action.send,
        ...(action.atDoor && { atDoor: true }),
        ...(action.quick && { quick: action.quick }),
        from: [...g.point(action.from)],
        contingent: action.contingent,
        group: action.group ?? 'sent',
        plan: action.plan,
      });
    } else if ('alert' in action) {
      s.army.passive.fill(action.alert ? 0 : 1, 0, s.army.view.count);
      if (action.alert) alarm(g);
    }
    else if ('signal' in action) {
      if (action.signal === 'truce/lower') this.act({ weaponsLowered: true });
      if (action.signal === 'truce/broken' || action.signal === 'truce/over') this.act({ weaponsLowered: false });
      if (action.signal === 'class/fluorescents')
        this.act({ weaponsLowered: true, allowRaise: false });
      if (
        g.mission.id === '05-still-water' &&
        action.signal === 'patrol/oars' &&
        g.mission.areas.skiff &&
        g.mission.areas.patrol
      )
        this.act({ patrol: 'watch', route: ['skiff', 'patrol'], speed: 1.55 });
      if (g.mission.id === '05-still-water' && (action.signal === 'motor/dead' || action.signal === 'motor/start'))
        this.act({ throttle: 'glass', enabled: action.signal === 'motor/start' });
      g.events.push({ type: 'mission', id: g.mission.id, phase: action.signal });
    } else if ('checkpoint' in action) s.checkpoint = true;
    else if ('goto' in action) s.next = action.goto;
  }
  run(actions?: Action[]) {
    if (!actions) return;
    const g = this.g;
    for (const a of actions) g.safe('action ' + Object.keys(a)[0], () => {
      if (actions !== g.mission.setup || !('collapse' in a)) return this.act(a);
      // These openings predate the first picture. Resolve supports now,
      // with no falling bodies, delayed impacts, dust or breaking sounds.
      const events: SimEvent[] = [];
      g.world.collapse({ events, random: () => g.random(), crush() {} }, a.collapse, a.panels, a.alone);
      const gone = events.flatMap(e => e.type === 'panelBreak' ? [e.panel] : e.type === 'collapse' ? e.panels : []);
      if (gone.length) g.events.push({ type: 'walls', building: a.collapse, gone, back: [] });
    });
  }
  begin(index: number) {
    const g = this.g,
      s = g.s,
      o = g.mission.objectives[index];
    s.step = index;
    s.since = s.time;
    s.held = 0;
    s.baseline = s.kills;
    s.fired = [];
    s.objective = o ? { id: o.id, target: o.area ? g.point(o.area) : null, progress: 0 } : null;
    s.phase = o?.phases?.length ? 0 : -1;
    s.blockedAt = -1;
    if (o) this.run(o.start);
    this.enterPhase();
    if (o?.checkpoint) s.checkpoint = true;
    g.events.push({ type: 'mission', id: g.mission.id, phase: o?.id ?? 'complete' });
  }
  advance() {
    const g = this.g,
      s = g.s,
      objectives = g.mission.objectives,
      o = objectives[s.step],
      status = s.objective;
    if (!o || !status) return;
    if (o.triggers)
      for (let i = 0; i < o.triggers.length; i++) {
        if (s.fired[i]) continue;
        const t = o.triggers[i];
        if (
          (t.posture !== undefined && !s.players.some((p) => p.health && this.posture(p.id) === t.posture)) ||
          (t.melee !== undefined && t.melee !== this.melee()) ||
          (t.phase !== undefined && t.phase !== this.phase) ||
          (t.used !== undefined && !this.used(t.used)) ||
          (t.after !== undefined && this.elapsed < t.after) ||
          (t.enter && !this.inside(t.enter)) ||
          (t.noise !== undefined && s.noise < t.noise) ||
          (t.kills !== undefined && this.kills < t.kills) ||
          (t.bossBelow !== undefined && this.bossHealth > t.bossBelow) ||
          (t.cleared && this.remaining(t.cleared))
        )
          continue;
        s.fired[i] = true;
        this.run(t.actions);
      }
    o.update?.(this);
    const area = o.area ? g.mission.areas[o.area] : undefined;
    const here = !!o.area && this.inside(o.area);
    const car = o.vehicle ? s.vehicles.find((v) => v.tag === o.vehicle) : undefined;
    const duration = o.seconds ?? 30;
    let success = false;
    switch (o.kind) {
      case 'clear':
        success = !this.remaining(o.group, area);
        break;
      case 'boss':
        success = o.phases?.length ? s.phase === o.phases.length : this.bossHealth <= 0;
        break;
      case 'reach':
      case 'stealth':
        success = here;
        break;
      case 'interact':
        success = s.players.some((p, j) => this.canWork(p) && s.kit[j].frame.buttons & Button.use);
        break;
      case 'survive':
        status.progress = Math.min(1, this.elapsed / duration);
        success = this.elapsed >= duration;
        break;
      case 'defend':
        if (here) s.held++;
        status.progress = Math.min(1, s.held / (duration * 30));
        success = status.progress >= 1;
        break;
      case 'escort':
      case 'chase':
        success =
          !!area &&
          !!car &&
          inside(area, ...car.position) &&
          s.players.some(
            (p) => p.health && (o.kind === 'escort' ? dist(p.position, car.position) < 144 : p.vehicle === car.id),
          );
        break;
    }
    if (!success && o.readyEarly && !s.next && o.seconds !== undefined) {
      const rule = o.readyEarly === true ? undefined : o.readyEarly;
      const zone = rule?.area ? g.mission.areas[rule.area] : area;
      // The terminal timer in passage() is the only pending trigger
      // that can be skipped. Never discard an authored encounter or line.
      const work = o.triggers?.some(
        (trigger, i) =>
          !s.fired[i] &&
          !(
            trigger.after === o.seconds &&
            trigger.enter === o.area &&
            Object.keys(trigger).every((key) => key === 'after' || key === 'enter' || key === 'actions') &&
            trigger.actions.length === 1 &&
            trigger.actions.every((a) => 'goto' in a && a.goto === o.next)
          ),
      );
      if (
        zone &&
        !work &&
        (!o.phases || s.phase >= o.phases.length) &&
        this.elapsed >= (rule?.after ?? 0) &&
        s.players.length &&
        s.players.every((p) => this.present(p, zone)) &&
        !this.remaining(undefined, zone) &&
        !s.missiles.some((m) => m.enemy && inside(zone, ...m.position)) &&
        !s.falls.some((f) => {
          const base = g.world.panelBase(f.building);
          return base !== undefined && f.panels.some((i) => inside(zone, ...g.world.boxes[base + i].panel.center));
        }) &&
        (!rule?.used || rule.used.every((id) => this.used(id))) &&
        (!rule?.when || rule.when(this))
      ) {
        status.progress = 1;
        success = true;
      }
    }
    const failed =
      (o.timeout !== undefined && this.elapsed >= o.timeout && !success) ||
      (o.kind === 'stealth' && s.noise > (o.noiseLimit ?? 15)) ||
      car?.health === 0;
    if (!s.next) {
      if (failed) {
        if (!o.failTo) {
          s.retry = true;
          return;
        }
        s.next = o.failTo;
      } else if (success) {
        this.run(o.finish);
        s.next = s.next || o.next || objectives[s.step + 1]?.id || 'complete';
      } else return;
    }
    const next = s.next;
    s.next = '';
    const index = next === 'complete' ? objectives.length : objectives.findIndex((q) => q.id === next);
    if (index < 0) throw new Error('Unknown objective ' + next);
    this.begin(index);
  }
}
