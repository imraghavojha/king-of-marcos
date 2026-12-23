import type { PlayerState, Vec3, VehicleId } from '../shared/types.ts';
import { Button as B } from '../shared/types.ts';
import { unit, dist } from './state.ts';
import type { Game } from './index.ts';
import {carryDeck} from './water.ts';
import { wound } from './combat.ts';

interface Handling {
  max: number;
  accel: number;
  turn: number;
  hp: number;
  seats: number;
  width: number;
  length: number;
}
function car(max: number, accel: number, turn: number, hp: number, seats: number, width: number, length: number) {
  return { max, accel, turn, hp, seats, width, length };
}
export const handling: Record<VehicleId, Handling> = {
  pickup: car(32, 9, 1.75, 540, 4, 1, 2.45),
  sedan: car(38, 10, 1.96, 350, 4, 0.9, 2.2),
  suburban: car(31, 8, 1.6, 660, 4, 1.06, 2.65),
  golfCart: car(15, 7, 2.6, 135, 4, 0.69, 1.35),
  dirtBike: car(39, 14, 2.9, 110, 2, 0.36, 1),
  bus: car(24, 5, 1.04, 1050, 4, 1.29, 5.2),
  glassBoat: car(14, 4, 0.93, 315, 4, 1.36, 3.2),
  horse: car(13, 8, 2.54, 150, 1, 0.46, 1.22),
};
export function addVehicle(g: Game, kind: VehicleId, at: Vec3, yaw = 0, tag?: string) {
  g.s.vehicles.push({
    id: g.s.vehicles.length,
    kind,
    tag,
    position: [...at],
    yaw,
    speed: 0,
    steer: 0,
    wheelSpin: 0,
    velocity: [0, 0, 0],
    rotation: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)],
    health: handling[kind].hp,
    occupants: [],
  });
}
export function enter(g: Game, p: PlayerState) {
  if (p.vehicle !== null || !p.health) return;
  let best = Infinity;
  for (const v of g.s.vehicles) {
    const h = handling[v.kind],
      d = dist(p.position, v.position);
    if (
      v.health > 0 &&
      v.occupants.length < h.seats &&
      d < (h.width + 2.1) ** 2 &&
      d < best &&
      !g.world.covered(p.position[0], p.position[1] + 1, p.position[2], v.position[0], v.position[1] + 1, v.position[2])
    ) {
      p.vehicle = v.id;
      best = d;
    }
  }
  if (p.vehicle !== null) {
    g.s.vehicles[p.vehicle].occupants.push(p.id);
    p.stance = 'driving';
  }
}
export function exit(g: Game, p: PlayerState) {
  if (p.vehicle === null) return;
  const v = g.s.vehicles[p.vehicle],
    h = handling[v.kind];
  const index = v.occupants.indexOf(p.id);
  if (index >= 0) v.occupants.splice(index, 1);
  if(v.kind==='glassBoat'&&v.health){
    p.position=[v.position[0],v.position[1]+.45,v.position[2]];p.deck=v.id;
    p.vehicle=null;p.stance='stand';p.velocity=[0,0,0];return;
  }
  for (let side = -1; side <= 1; side += 2) {
    const x = v.position[0] + side * (h.width + 0.58) * Math.cos(v.yaw);
    const z = v.position[2] - side * (h.width + 0.58) * Math.sin(v.yaw);
    const y = g.world.groundHeight(x, z, v.position[1] + 0.4);
    if (!g.world.blocked(x, y, z, 0.31, 1.75)) {
      p.position = [x, y, z];
      break;
    }
  }
  p.vehicle = null;
  p.stance = 'stand';
  p.velocity = [0, 0, 0];
}
export function drive(g: Game) {
  const s = g.s,
    a = s.army,
    b = a.view,
    W = g.world;
  for (const v of s.vehicles) {
    const h = handling[v.kind],
      p = v.position,
      boat = v.kind === 'glassBoat';
    const oldX=p[0],oldZ=p[2],oldYaw=v.yaw;
    const driver = g.playerIndex(v.occupants[0]),
      f = driver < 0 ? null : s.kit[driver].frame;
    const gas = f && v.health > 0 ? f.moveY : 0;
    v.speed += (gas * h.accel * (v.speed * gas < 0 ? 2.4 : 1)) / 30;
    const brake=!!(f&&f.buttons&B.crouch);
    const drift=brake&&!boat&&v.kind!=='horse'&&Math.abs(v.speed)>5&&Math.abs(f?.moveX??0)>.15;
    v.speed *= drift?.976:brake?.85:gas?.996:boat?.968:.982;
    v.speed = Math.max(-h.max * 0.36, Math.min(v.speed, h.max));
    v.steer += ((f?.moveX ?? 0) - v.steer) * 0.29;
    v.yaw -=
      (v.steer * h.turn * (drift?1.62:1) * Math.min(1, Math.abs(v.speed) / 3) * Math.sign(v.speed)) / (30 + Math.abs(v.speed) * 0.86);
    const dx = -Math.sin(v.yaw),
      dz = -Math.cos(v.yaw);
    // Rotate the old momentum into the new wheel frame, then bleed
    // lateral speed slowly under handbrake and quickly when grip returns.
    const turn=v.yaw-oldYaw;
    v.slip=((v.slip??0)*Math.cos(turn)+v.speed*Math.sin(turn))*(drift?.963:boat?.83:.68);
    const vx=dx*v.speed-dz*v.slip,vz=dz*v.speed+dx*v.slip;
    const x=p[0]+vx/30,z=p[2]+vz/30;
    const water = W.waterHeight(x, z),
      floor = W.groundHeight(x, z, p[1] + 0.64);
    const front = Math.sign(v.speed) * Math.max(0, h.length - h.width);
    const blocked=()=>W.blocked(x+dx*front,p[1],z+dz*front,h.width,1.5);
    if(blocked()&&Math.abs(v.speed)>4){
      const sign=Math.sign(v.speed);
      for(let edge=0;edge<3;edge++){
        const offset=(edge===0?0:edge===1?-.8:.8)*h.width;
        const j=W.ray(p[0]-dz*offset,p[1]+.7,p[2]+dx*offset,dx*sign,0,dz*sign,h.length+1.5);
        if(j<0)continue;
        const panel=W.boxes[j].panel;
        const loss=panel.surface==='glass'?.96:panel.kind==='rail'||panel.surface==='wood'?.86:.66;
        if(W.damage(g,j,v.speed*v.speed,[vx,2,vz],panel.center)){
          v.health=Math.max(0,v.health-Math.abs(v.speed)*(1-loss)*3);
          v.speed*=loss;
        }
      }
    }
    if((boat&&W.ground&&water<=floor)||(!boat&&floor>p[1]+.64)||blocked()){
      if(Math.abs(v.speed)>4)v.health=Math.max(0,v.health-v.speed*v.speed*.28);
      v.speed*=-.21;v.slip=0;
    }else{
      p[0] = x;
      p[2] = z;
      v.velocity[1] -= 0.5;
      p[1] = Math.max(p[1] + v.velocity[1] / 30, boat ? Math.max(floor, water) : floor);
      if (p[1] <= Math.max(floor, boat ? water : -Infinity)) v.velocity[1] = 0;
      if (!boat && water > p[1] + 0.65) v.speed *= 0.89;
    }
    if(boat)carryDeck(g,v,oldX,oldZ,oldYaw);
    v.velocity[0]=(p[0]-oldX)*30;v.velocity[2]=(p[2]-oldZ)*30;
    let load=0;
    for(let i=0;i<b.count;i++)if(a.drag[i]===v.id+1){
      const side=a.dragSide[i],fore=(h.length+.15)*Math.sign(v.speed)-.25*load;
      const tx=p[0]+dx*fore-dz*side,tz=p[2]+dz*fore+dx*side;
      if(!a.dragTime[i]--||Math.abs(v.speed)<2||W.blocked(tx,p[1],tz,.24,.6)){
        a.drag[i]=a.dragTime[i]=0;a.pile[i]=90;continue;
      }
      b.x[i]=tx;b.z[i]=tz;b.y[i]=p[1]+Math.min(.42,.085*load++);
    }
    v.speed*=Math.max(.9,1-.006*load);
    v.wheelSpin += v.speed / 10.5;
    v.rotation[1] = Math.sin(v.yaw / 2);
    v.rotation[3] = Math.cos(v.yaw / 2);
    if (Math.abs(v.speed) > 3) {
      s.noise = Math.max(s.noise, Math.abs(v.speed) * 2);
      for (let i = 0; i < b.count; i++) {
        if (a.drag[i]||a.deck[i]||a.stun[i]||(!a.hp[i]&&!a.pile[i])||Math.abs(b.y[i]-p[1])>1.8)continue;
        const u = b.x[i] - p[0],
          t = b.z[i] - p[2];
        if (Math.abs(u * dz - t * dx) > h.width + 0.32 || Math.abs(u * dx + t * dz) > h.length + 0.35) continue;
        if (b.unit[i] === unit.spearman && Math.cos(b.yaw[i] - v.yaw) * Math.sign(v.speed) < -0.3) {
          v.speed = 0;
          v.health = Math.max(0, v.health - 100);
          break;
        }
        if(!a.hp[i]){v.speed*=.94;a.pile[i]=0;continue}
        if(b.unit[i]===unit.pavise&&b.shield[i]){
          v.speed*=.68;v.health=Math.max(0,v.health-28);b.shield[i]=0;b.flags[i]&=~1;
        }
        const speed = v.speed;
        wound(g, i, Math.abs(speed) * 11, [dx * speed, Math.abs(speed) * 0.58, dz * speed], 'vehicle');
        if(!a.hp[i]){
          a.pile[i]=90;
          if(Math.abs(u*dz-t*dx)<h.width*.74&&load<5){
            a.drag[i]=v.id+1;a.dragTime[i]=10+b.look[i]%18;a.dragSide[i]=t*dx-u*dz;load++;
          }
        }
        v.speed*=v.kind==='bus'?.979:v.kind==='pickup'||v.kind==='suburban'?.925:.875;
        if(Math.abs(v.speed)<3)break;
      }
    }
    for (let j = v.occupants.length - 1; j >= 0; j--) {
      const rider = s.players[g.playerIndex(v.occupants[j])];
      if (!rider) continue;
      if (!v.health) {
        exit(g, rider);
        continue;
      }
      const side = h.width * (j % 2 ? 1 : -1) * 0.48,
        fore = j > 1 ? -0.7 : 0.4;
      rider.position[0] = p[0] - dz * side + dx * fore;
      rider.position[2] = p[2] + dx * side + dz * fore;
      rider.position[1] = p[1] + 0.15;
      for (let k = 0; k < 3; k++) rider.velocity[k] = v.velocity[k];
    }
  }
}
