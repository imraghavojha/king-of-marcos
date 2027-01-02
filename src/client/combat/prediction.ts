import { TICK_RATE } from '../../shared/constants.ts';
import { canUseWeaponInSeat, seatEye } from '../../shared/boards.ts';
import { eyeHeight } from '../../shared/movement.ts';
import { noHand, oneHand } from '../../shared/stunts.ts';
import { Button, type InputFrame, type SimEvent, type WeaponId } from '../../shared/types.ts';
import { startingWeapons, WEAPON_STATS } from '../../shared/weapons.ts';
import type { ClientContext } from '../core/context.ts';

type Shot=Extract<SimEvent,{type:'shot'}>;
type Emit=(shot:Shot)=>void;

class Entry {
  readonly shot:Shot={type:'shot',weapon:'pistol',shooter:0,origin:[0,0,0],direction:[0,0,-1],seed:0};
  seq=-1;
  expires=0;
  pending=false;
}

const states=new WeakMap<ClientContext,Prediction>();
export function prediction(ctx:ClientContext) {
  let state=states.get(ctx);
  if(!state) {state=new Prediction();states.set(ctx,state);}
  return state;
}

export class Prediction {
  private readonly entries=Array.from({length:32},()=>new Entry());
  private cursor=0;
  private seq=-1;
  private buttons=0;
  private cooldown=0;
  private lob=0;
  private readonly filtered:SimEvent[]=[];
  private readonly loadout:WeaponId[]=[];
  driven=false;
  echo?: (shot:Shot)=>void;

  reset() {
    for(const entry of this.entries){entry.pending=false;entry.seq=-1;}
    this.buttons=this.cursor=this.cooldown=this.lob=0;
    this.seq=-1;
    this.loadout.length=this.filtered.length=0;
  }

  private equip(ctx:ClientContext) {
    if(this.loadout.length)return;
    const mission=ctx.level?.mission;
    this.loadout.push(...startingWeapons(mission?.weapons, !!mission?.acts));
  }
  pickup(ctx:ClientContext,weapon:WeaponId) {
    this.equip(ctx);
    if(!this.loadout.includes(weapon))this.loadout.push(weapon);
  }

  predict(ctx:ClientContext,frame:InputFrame,emit:Emit) {
    const p=ctx.local?.state;
    if(!p || frame.seq<=this.seq)return;
    this.equip(ctx);
    const pressed=frame.buttons&~this.buttons;
    this.buttons=frame.buttons;
    this.cooldown=this.cooldown>0?Math.max(-.999,this.cooldown-(frame.seq-this.seq)):0;
    this.seq=frame.seq;
    // A grenade is never guessed: the arm goes back first (sim/players.ts), and the host says when it flies. Until then no gun goes off here either.
    if (pressed&Button.throwItem && p.stance!=='downed' && p.vehicle===null && !p.holding && !oneHand(p) && p.dragging===undefined && p.hooked===undefined) this.lob=7;
    if (this.cooldown>0 || p.stance==='dead') return;
    if (this.lob>0) { if(--this.lob===0 && p.arming) this.cooldown+=TICK_RATE*60/WEAPON_STATS.grenade.rpm; return; }
    const ride = p.vehicle === null ? undefined : ctx.snapshot?.vehicles?.find(v => v.id === p.vehicle);
    if (p.vehicle !== null && p.deck === undefined && (!ride || ride.settles || !canUseWeaponInSeat(p.id, ride))) return;
    if (noHand(p) || p.unarmed || p.floored || p.carrying || p.holding === 'tray' || ctx.snapshot?.weaponsLowered) return;
    // One hand is on a friend's collar, on the rope or on the edge. The host puts the pistol into the other.
    const single=oneHand(p) || p.dragging!==undefined || p.hooked!==undefined;
    // With something off the street in his hand the key throws that, and it is no shot.
    const grenade=!!(pressed&Button.throwItem) && p.vehicle!==null && p.stance!=='downed' && !single && !p.holding;
    if(!grenade && (!(frame.buttons&Button.fire)||pressed&(Button.melee|Button.reload)))return;
    const weapon=grenade?'grenade':p.stance==='downed'||single?p.weapon:this.loadout[frame.weaponSlot]??p.weapon;
    const spec=WEAPON_STATS[weapon];
    if(!grenade && weapon===p.weapon) {
      if(p.reloading && !(spec.perShell && p.ammo))return;
      if(spec.reload.length) {
        let available=p.ammo;
        // The predictor advances ackSeq with movement. Only the server's self snapshot
        // tells us which local rounds are already included in its ammo count.
        const self='self' in ctx.transport ? (ctx.transport as {self:typeof p|null}).self : null;
        const ack=self?.ackSeq??ctx.snapshot?.players.find(q=>q.id===p.id)?.ackSeq??-1;
        for(const q of this.entries)if(q.seq>ack&&q.shot.weapon===weapon)available--;
        if(available<=0)return;
      }
    }
    this.cooldown+=TICK_RATE*60/spec.rpm;
    const q=this.entries[this.cursor];
    this.cursor=(this.cursor+1)%this.entries.length;
    q.seq=frame.seq;q.pending=true;
    q.expires=performance.now()+Math.max(450,ctx.transport.latencyMs*2+320);
    const e=q.shot;
    e.shooter=p.id;e.weapon=weapon;e.seed=(Math.imul(frame.seq,2654435761)^p.id)>>>0;
    e.origin[0]=p.position[0];e.origin[1]=p.position[1]+(seatEye(ride) ?? eyeHeight(p))-.09;e.origin[2]=p.position[2];
    const cp=Math.cos(frame.pitch);
    e.direction[0]=-Math.sin(frame.yaw)*cp;e.direction[1]=Math.sin(frame.pitch);e.direction[2]=-Math.cos(frame.yaw)*cp;
    emit(e);
  }

  consume(ctx:ClientContext,event:Shot) {
    if(event.shooter!==ctx.transport.playerId)return false;
    const now=performance.now();
    for(let i=0;i<this.entries.length;i++) {
      const q=this.entries[(this.cursor+i)%this.entries.length];
      if(!q.pending || q.shot.weapon!==event.weapon)continue;
      q.pending=false;
      if(q.expires<now)continue;
      this.echo?.(event);
      return true;
    }
    return false;
  }

  filter(ctx:ClientContext,events:SimEvent[]) {
    this.filtered.length=0;
    for(const e of events) {
      if(e.type==='shot' && this.consume(ctx,e))continue;
      this.filtered.push(e);
    }
    return this.filtered;
  }
}

/** Net clients only. Queue alongside the other frame events before dispatch to camera and audio. */
export function predictLocalShot(ctx:ClientContext,frame:InputFrame,emit:Emit) {
  const state=prediction(ctx);
  state.driven=true;
  state.predict(ctx,frame,emit);
}

/** Only the local shot is suppressed. Impacts, hit reactions and damage always come from the host. */
export function filterLocalEchoes(ctx:ClientContext,events:SimEvent[]) {
  return prediction(ctx).filter(ctx,events);
}
