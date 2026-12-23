import { Button, type Vec3 } from '../shared/types.ts';
import { spawn } from './army.ts';
import { explode, wound } from './combat.ts';
import type { Game } from './index.ts';
import type { Action, Area, MissionContext } from './mission.ts';
import { dist, unit } from './state.ts';
import { addVehicle } from './vehicles.ts';

function inside(a: Area, x: number, y: number, z: number) {
  return (
    (a.center[0] - x) ** 2 + (a.center[2] - z) ** 2 <= a.radius ** 2 &&
    Math.abs(y - a.center[1]) <= (a.height ?? Infinity)
  );
}
export class Runtime implements MissionContext {
  private g: Game;
  constructor(g: Game) {
    this.g = g;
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
  used(id: string) {
    return this.g.s.used.includes(id);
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
  activate(index: number) {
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
    if (!def.repeat) prop.active = false;
    if (!this.used(prop.id)) s.used.push(prop.id);
    this.act({ signal: prop.id });
    this.run(def.actions);
    return true;
  }
  interact(pos: Vec3, via: 'use' | 'vehicle') {
    const { s, mission, world } = this.g;
    for (let i = 0; i < s.props.length; i++) {
      const def = mission.props![i],
        p = s.props[i];
      if (
        p.active &&
        def.via === via &&
        dist(p.position, pos) < (def.radius ?? 2) ** 2 &&
        !world.covered(pos[0], pos[1] + 1, pos[2], ...p.position) &&
        this.activate(i)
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
  inside(area: string) {
    const a = this.g.mission.areas[area];
    for (const p of this.players) if (p.health && inside(a, ...p.position)) return true;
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
        !(b.flags[i] & 16) &&
        (group === undefined || code === a.group[i]) &&
        (!area || inside(area, b.x[i], b.y[i], b.z[i]))
      )
        n++;
    return n;
  }
  act(action: Action) {
    const g = this.g,
      s = g.s;
    if ('advanceBoss' in action) this.advancePhase();
    else if ('director' in action) s.director.enabled = action.director;
    else if ('setProp' in action) {
      for (const p of s.props) if (p.id === action.setProp) p.active = action.active;
    } else if ('spawn' in action) spawn(g, action.spawn);
    else if ('vehicle' in action) addVehicle(g, action.vehicle, g.point(action.at), action.yaw, action.tag);
    else if ('weather' in action) {
      s.weather = action.weather;
      s.hour = action.hour ?? s.hour;
    } else if ('line' in action) g.events.push({ type: 'line', speaker: action.speaker, id: action.line });
    else if ('collapse' in action) g.world.collapse(g, action.collapse, action.panels);
    else if ('blast' in action) explode(g, g.point(action.blast), action.radius, 'boulder');
    else if ('reward' in action) s.pickups.push({ reward: action.reward, position: g.point(action.at) });
    else if ('alert' in action) s.army.passive.fill(action.alert ? 0 : 1, 0, s.army.view.count);
    else if ('signal' in action) g.events.push({ type: 'mission', id: g.mission.id, phase: action.signal });
    else if ('checkpoint' in action) s.checkpoint = true;
    else if ('goto' in action) s.next = action.goto;
  }
  run(actions?: Action[]) {
    if (actions) for (const a of actions) this.act(a);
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
        success =
          !!area &&
          s.players.some((p, j) => p.health && inside(area, ...p.position) && s.kit[j].frame.buttons & Button.use);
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
