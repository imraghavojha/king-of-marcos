// Stable identities only. Losing sight of a body isn't losing the body. Keep its
// last location until we see that location again, even if the camera turned away.
export class Continuity {
  previous = new Map();
  missing = new Map();
  seen = new Map();
  faults = [];
  transfers = [];
  samples = {};
  returns = {};
  ready = false;
  reset() {
    this.previous.clear(); this.missing.clear(); this.seen.clear();
    this.ready = false;
  }
  // A rider and a free horse can be two views of the same mount. Only a
  // mission-owned identity can establish that link. Never match by proximity.
  mount(current, mounted, loose) {
    const b=current.get(loose);
    if(!b || b.type!=='horse' || current.has(mounted)) return;
    current.delete(loose);
    current.set(mounted,{...b,key:mounted,source:loose});
  }
  sample(tick, act, player, current, visible) {
    const distance = b => Math.hypot(b.at[0]-player[0], b.at[1]-player[1], b.at[2]-player[2]);
    const report = (kind, b, lost = tick, extra) => this.faults.push({
      kind, key:b.key, type:b.type, who:b.who, tick, act, lost,
      distance:+distance(b).toFixed(2), at:b.at.map(v=>+v.toFixed(2)), last:this.seen.get(b.key), ...extra,
    });
    for (const [key,b] of current) {
      const old = this.previous.get(key), last = this.seen.get(key);
      this.missing.delete(key);
      if (old && old.source!==b.source && distance(b)<=60) {
        const moved=Math.hypot(...b.at.map((v,i)=>v-old.at[i]));
        this.transfers.push({tick,from:old.source??key,to:b.source??key,moved:+moved.toFixed(3)});
        if (moved>0.7 && (visible(old)||visible(b))) report('jump at handoff',b);
      }
      // A persistent ID can still move between samples faster than the body
      // could travel. Count either end in sight, including a jump out of view.
      if (old && old.source===b.source && (distance(old)<=60 || distance(b)<=60)) {
        const moved=Math.hypot(b.at[0]-old.at[0],b.at[1]-old.at[1],b.at[2]-old.at[2]);
        if (moved>(b.type==='car'?7:3) && (visible(old)||visible(b)))
          report('jump',b,tick,{from:old.at.map(v=>+v.toFixed(2)),moved:+moved.toFixed(2)});
      }
      if (distance(b)>60 || !visible(b)) continue;
      this.samples[b.type] = (this.samples[b.type] ?? 0)+1;
      if (this.ready && !old) report('appears',b);
      else if (last !== undefined && tick-last > 8) this.returns[b.type]=(this.returns[b.type]??0)+1;
      this.seen.set(key,tick);
    }
    for (const [key,b] of this.previous) {
      if (current.has(key) || distance(b)>60) continue;
      if (visible(b)) report('vanishes',b);
      else if (this.seen.has(key)) this.missing.set(key,{b,tick});
    }
    for (const [key,item] of this.missing) {
      const {b,tick:lost}=item;
      if (distance(b)>60) this.missing.delete(key);
      else if (visible(b)) { report('absent on return',b,lost); this.missing.delete(key); }
    }
    this.previous = current; this.ready = true;
  }
}
