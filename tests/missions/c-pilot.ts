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
export function pilot(m: Mission, skill: number, seed: number, city=false, path?: ReturnType<typeof import('./c-path.ts').navigator>) {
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
  // In city mode follow surveyed centreline bends, brake before sharp turns
  // and use the correct ramp of Loop 82. The car still has full collision.
  const road: Record<string,number[][]> = {
    'Drive to the kitchens': [[3421,-389],[3364,-341],[3281,-259],[3228,-204],[3199,-178],[3166,-162],[3133,-157],[3098,-165],[3032,-196],[2965,-230],[2900,-269],[2843,-312],[2786,-362],[2757,-382],[2724,-396]],
    'Take Thorpe or Aquarena': [[2594,-413],[2467,-421],[2375,-416],[2224,-406]],
    'Choose a crossing': seed%2 ? [[1990,-385],[1787,-371],[1673,-374],[1599,-358]]:[[2003,-382],[2001,-350],[1989,-327],[1958,-295],[1890,-227],[1736,-73]],
    'Cross the high bridge': [[1599,-358],[1456,-348]],
    'Cut through the market': [[1555,106],[1419,241],[1348,309]],
    'Reach the Square': seed%2 ? [[1299,-338],[1210,-320],[1154,-292],[1017,-211],[912,-152],[791,-91],[697,-35],[652,-10],[602,12],[548,22],[442,32],[422,36],[349,124],[282,219],[224,326],[215,368],[98,386],[-25,405],[-158,424],[-139,546],[-120,674]] :
       [[1260,400],[1050,367],[828,436],[608,563],[360,591],[206,624],[-120,674]],
    'Cross Hopkins under fire': [[-120,674],[54,648],[206,624],[293,606],[360,591]],
    'Find the stalled ambulance': [[608,563],[828,436],[1050,367],[1053,353],[1012,274],[938,203],[863,128],[818,84]],
    'Run for the bus loop': [[697,-35],[602,12],[519,25],[422,36],[395,-33],[333,-84],[258,-115],[154,-157],[31,-204],[-51,-255],[-142,-224],[-236,-238],[-372,-303],[-521,-335],[-659,-280],[-726,-191],[-804,-134],[-849,-112],[-789,-32],[-736,-53],[-683,-76],[-636,-102],[-603,-62],[-591,-42]],
    'Comanche': [[-246,693],[-370,710],[-478,709],[-508,485],[-544,239],[-551,201],[-622,128],[-789,-32],[-736,-53],[-683,-76],[-636,-102],[-603,-62],[-591,-42]],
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
        old=id; since=s.tick; released=false;
        if (!['Bring fuel downtown','Carry the cold box','Carry fuel west','Borrow the pickup'].includes(id))
          route=(paths[id]??[]).map(at);
        if(city && road[id]) route=road[id].map(([x,z])=>[x,0,z]);
      }
      const age = s.tick-since, pulse = s.tick%6===0?B.use:0;
      const driving = obj?.kind==='chase' || number===11 && obj?.kind!=='interact';
      let target = s.objective?.target??pos;
      const vehicle = s.vehicles.find(c=>c.health>0 && (p.vehicle===c.id || c.id===0)) ??
        s.vehicles.filter(c=>c.health>0).sort((a,b)=>distance(a.position,pos)-distance(b.position,pos))[0];
      if (driving && vehicle) {
        if (p.vehicle===null) {
          target=vehicle.position;
          if (distance(pos,target)<2.6) f.buttons|=pulse;
        } else {
          if (vehicle.occupants[0]!==p.id || id==='Get back behind wheels' || id==='Take the blue sedan') return f;
          if (s.players.some(q=>q.health && q.vehicle===null && distance(q.position,pos)<12) && age<120) return f;
          while (route.length&&distance(pos,route[0])<(city?6:13)) route.shift();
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
      const casualty=s.players.find(q=>q.stance==='downed' && distance(q.position,pos)<8);
      const down=casualty && !s.players.some(q=>q.health && q.id<p.id && distance(q.position,casualty.position)<8)?casualty:undefined;
      if (down) target=down.position;
      const cart=id==='Wheel the books south'||id==='Bring the cart through';
      if(cart && distance(pos,target)<3.2 && Math.abs(pos[1]-target[1])<2) {
        f.yaw=toward(pos,target); f.buttons=B.use;
        f.moveY=distance(pos,target)>1.6?.55:0;
        return f;
      }
      if(cart) target=at(id==='Wheel the books south'?'railNorth':'bridge');
      const d=distance(pos,target);
      const via = path && number!==11 && !down && id!=='Lower your weapon' && !end
        ? path(pos,target,id,i, obj?.kind==='reach'?Math.min(2.1,(m.areas[obj.area!]?.radius??3)-.5):1.1) : target;
      const heading=toward(pos,via);
      f.yaw=heading;f.moveY=via!==target||d>.95?1:0;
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
        if(v.pose?.[j] || v.anim[j]===ANIMS.indexOf('death') || v.engine?.[j]===1) continue;
        if (number===12 && (UNITS[v.unit[j]]==='boss' || Math.abs(v.y[j]-pos[1])>2.2 || (quiet && obj?.kind==='stealth'))) continue;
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
