import { ANIMS, UNITS } from '../../src/shared/constants.ts';
import { Button as B, type InputFrame, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import type { Mission } from '../../src/sim/mission.ts';
import { batteries } from '../../content/missions/14-office-hours/places.ts';
import { soundSources } from '../../content/missions/12-quiet-floor/places.ts';

const distance = (a: Vec3, b: Vec3) => Math.hypot(a[0]-b[0], a[2]-b[2]);
const toward = (a: Vec3, b: Vec3) => Math.atan2(a[0]-b[0], a[2]-b[2]);
const clamp = (x: number) => Math.max(-1, Math.min(1, x));

// Input only. Listen to the same prop and sound cues as the party.
// The fast encounter sweep uses open lanes, so doesn't need a pathfinder.
export function pilot(m: Mission, skill: number, seed: number) {
  const number = Number(m.id.slice(0,2)), at = (key:string) => m.areas[key].center;
  let old = '', since = 0, route: Vec3[] = [], released = false;
  const walls = new Set<string>(), aim: number[] = [], slots: number[] = [];
  const quiet = number === 12 && (seed % 2 === 1);
  const paths: Record<string,string[]> = {
    'Drive to the kitchens': ['exit','bend','creek'],
    'Choose a crossing': [seed % 2 ? 'stands':'turn'],
    'Reach the Square': seed % 2 ? ['crest','arena','river','theatre','eastGate'] : ['bridge','eastGate'],
    'Run for the bus loop': ['turnNorth','uphill','bendWest','hill','gate','loop'],
    'Drive out of the loop': ['bend','west','pullout','junction'],
    'Take the relief bus': ['west','pullout','junction'],
  };
  return {
    signal(key: string) {
      if (key.startsWith('wall/')) walls.add(key.substring(5));
      if (key === 'restore') { old = ''; walls.clear(); }
    },
    input(s: Snapshot, i: number): InputFrame {
      const p = s.players[i], pos = p.position, v = s.soldiers;
      const id = s.objective?.id ?? '', obj = m.objectives.find(o=>o.id===id);
      const f = {seq:s.tick+1,moveX:0,moveY:0,yaw:p.yaw,pitch:0,buttons:0,weaponSlot:slots[i]??0};
      if (!p.health) { f.buttons=B.use;return f; }
      if (old!==id) {
        old=id; since=s.tick; route=(paths[id]??[]).map(at); released=false;
      }
      const age = s.tick-since, pulse = s.tick%6===0?B.use:0;
      const driving = obj?.kind==='chase' || number===11 && !['Open the trunk','Pack the cold box','Load the fuel'].includes(id);
      let target = s.objective?.target??pos;
      const vehicle = s.vehicles.find(c=>c.health>0) ?? s.vehicles[0];
      if (driving && vehicle) {
        if (p.vehicle===null) {
          target=vehicle.position;
          if (distance(pos,target)<2.6) f.buttons|=pulse;
        } else {
          if (vehicle.occupants[0]!==p.id || id==='Get back behind wheels' || id==='Take the blue sedan') return f;
          if (s.players.some(q=>q.health && q.vehicle===null && distance(q.position,pos)<12) && age<120) return f;
          if (route.length&&distance(pos,route[0])<13) route.shift();
          if (route.length) target=route[0];
          const error = 2*Math.atan2(vehicle.rotation[1],vehicle.rotation[3])-toward(pos,target);
          const angle = Math.atan2(Math.sin(error),Math.cos(error));
          const max = Math.abs(angle)>.32?4:Math.min([13,19,26][skill],distance(pos,target)*.6+3);
          const speed = Math.hypot(vehicle.velocity[0],vehicle.velocity[2]);
          f.moveX=clamp(angle*3);f.moveY=speed<max?1:0;f.yaw=toward(pos,target);
          if (speed>max+1.3) f.buttons=B.crouch;
          return f;
        }
      } else if (p.vehicle!==null) {
        if (Math.hypot(p.velocity[0],p.velocity[2])>1) f.buttons=B.crouch;
        else f.buttons=pulse;
        return f;
      }
      if (id==='Climb the hill' && seed%2===0) target=at('east');
      if (id==='Enter the library'&&seed%3===0) target=at('gallery');
      if (id==='Open a way upstairs'&&seed%2===0) target=at('bowl');
      if (id==='Flank the siege line'&&seed%2===0) target=pos[0] < -265 ? at('trail') : at('dorm');
      if (id==='Follow the scratching') target=soundSources[s.bossPhase as keyof typeof soundSources]??pos;
      const siege = id==='Turn the trebuchets';
      const b = siege ? batteries.find((_,j)=>!walls.has(batteries[(j+seed)%3].name)) : undefined;
      const cast = b ? batteries[(batteries.indexOf(b)+seed)%3] : null;
      if (cast) {
        target=at(cast.cast);
        for(let j=0;j<v.count;j++) if (v.engine?.[j]===1 && Math.hypot(v.x[j]-target[0],v.z[j]-target[2])<4 && v.anim[j]===ANIMS.indexOf('death')) target=at(cast.wall);
      }
      if (id==='Face the remaining captains') target=at('eastCast');
      const end = number===15 && ['Lower your weapon','Hold the rope','Let go','Go back downstairs','Pick up the papers','Make room'].includes(id);
      if (id==='Lower your weapon') {
        const n=v.count-1;
        if(n>=0) target=[v.x[n],v.y[n],v.z[n]];
      }
      const down=s.players.find(q=>q.stance==='downed' && distance(q.position,pos)<8);
      if (down) target=down.position;
      const d=distance(pos,target), heading=toward(pos,target);
      f.yaw=heading;f.moveY=d>.95?1:0;
      if (d<1.95 && down) {f.buttons=B.use;return f;}
      if (d<2.2 && (obj?.kind==='interact' || id==='Stop the sappers')) f.buttons|=pulse;
      if (id==='Hold the rope'&&d<2) f.buttons=B.use;
      if (end) return f;
      const usable=s.pickups?.find(x=>distance(pos,x.position)<1.85 && (x.reward==='heal' && p.health<85 || x.reward==='ammo' || x.reward==='repair' || x.reward===m.weapons?.[0]));
      if(usable) f.buttons|=pulse;
      if (number===13 && id==='Shepherd them past the bays' && d<1.5 && age<1750) {
        f.moveX=Math.sin(age/28);
        f.moveY=Math.cos(age/28);
      }
      if (quiet && obj?.kind==='stealth') { f.buttons=B.crouch;return f; }
      if (cast && d<2.4 && (i===0 || !s.players[0].health)) {
        f.yaw=toward(pos,at(cast.wall));f.buttons=pulse;
        if (pulse) released=true;
        if (!released || age%110<7 || age<120) return f;
      }
      if (cast && age>650 && d<2.5) {
        f.yaw=toward(pos,at(cast.wall));f.buttons=pulse;
        if(d<2.5) return f;
      }
      let n=-1,best=[22,32,48][skill];
      for(let j=0;j<v.count;j++) {
        if(v.anim[j]===ANIMS.indexOf('death') || v.engine?.[j]===1) continue;
        if (number===12 && (UNITS[v.unit[j]]==='boss' || (quiet && !s.bossPhase))) continue;
        const r=Math.hypot(v.x[j]-pos[0],v.z[j]-pos[2]);
        if(r<best) {best=r;n=j;}
      }
      if(n<0) return f;
      if(best<5 && p.weapon!=='poleaxe' && s.tick%18===0) f.buttons|=B.melee;
      const unit=UNITS[v.unit[n]];
      if (s.tick%[9,5,2][skill]===0||aim[i]===undefined) {
        aim[i]=Math.atan2(pos[0]-v.x[n],pos[2]-v.z[n])+
          Math.sin(23*seed+s.tick*1.19+i*7)*[.035,.016,.005][skill];
      }
      if (!p.ammo&&!p.reserve&&!p.reloading) slots[i]=number===12?2:number===14?2:1;
      if (number===12 && !quiet && best<15) slots[i]=2;
      f.yaw=aim[i];
      const low=unit==='dog' || unit==='manAtArms' || unit==='porter' || unit==='pavise';
      f.pitch=Math.atan2(v.y[n]-pos[1]+(low?-1.19:unit==='knight'||unit==='boss'?.06:-.35),best);
      const move = f.moveY;
      f.moveX=Math.sin(f.yaw-heading)*move;
      f.moveY=Math.cos(f.yaw-heading)*move;
      f.buttons|=B.aim;
      if (age>[18,10,5][skill] && s.tick%6<3 && !(number===12 && quiet && best>1.6)) f.buttons|=B.fire;
      return f;
    },
  };
}
