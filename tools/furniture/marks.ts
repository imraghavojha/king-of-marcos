import type { Mission } from '../../src/sim/mission.ts';
import type { Vec3 } from '../../src/shared/types.ts';

// Declarative mission data. Do not treat a camera target, blast or an item on
// a desk as a place for feet. Scripted calls must also be checked during play.
export function marks(m: Mission) {
  const out: { at: Vec3; who: string; radius: number; settled: boolean }[] = [];
  function add(place: unknown, who: string, radius = 0.3, settled = false) {
    const at = typeof place === 'string' ? m.areas[place]?.center : place;
    if (Array.isArray(at) && at.length === 3 && at.every(Number.isFinite)) out.push({ at: at as Vec3, who, radius, settled });
  }
  add(m.start, 'start');
  m.starts?.forEach((p,i)=>add(p,'player '+i));
  function visit(o: any, name: string) {
    if (!o || typeof o !== 'object') return;
    if (Array.isArray(o)) {
      if (typeof o[0] !== 'number') o.forEach((v,i)=>visit(v,name+'['+i+']'));
      return;
    }
    if (o.resumeAt) add(o.resumeAt,name+' resume');
    for (const key of ['stand','late']) if (Array.isArray(o[key])) for (const p of o[key]) add(p,name+' '+key);
    if (o.person) for (const p of [o.at,o.to,o.hideAt]) add(p,name+' '+o.person,.27);
    if (o.unit || o.units || o.boss || ['patrol','camp','guard','looters','stragglers','prisoners','horses'].includes(o.kind)) {
      add(o.at,name+' '+(o.group??o.id??o.unit),.28,['sit','eat','work'].includes(o.pose));
    }
    if (Array.isArray(o.route)) for (const p of o.route) add(p,name+' route',.28);
    for (const [key,v] of Object.entries(o)) visit(v,name+'.'+key);
  }
  visit(m,m.id);
  return out;
}
