import { TICK_RATE } from './constants.ts';
import type { SurfaceId } from './types.ts';

/** 'ground' keeps the road below a bridge, 'top' includes decks. Pass the
 * character's current foot Y to choose the highest reachable floor. */
export type GroundLayer = 'ground' | 'top' | 'terrain' | 'tunnel' | number;
export const GROUND_PATH = 'city/ground/height.bin';
export const materials = ['grass','grass','foliage','dirt','mud','grass','dirt','limestone',
  'asphalt','concrete','brick','dirt','wood','metal','water','tile'] as const satisfies readonly SurfaceId[];
export const solidKinds = ['deck','stair','kerb','walk','rail','support','barrier','tunnel','girder','stop'] as const;
export type SolidKind = typeof solidKinds[number];
export interface GroundSample {
  height: number;
  /** angle from horizontal, radians */
  slope: number;
  surface: SurfaceId;
  depth: number;
}
export interface Grid {
  x: number; z: number; width: number; height: number; step: number;
  values: Int16Array;
}
export interface Flood {
  /** San Marcos River only. Southward distance in world coordinates. */
  startZ: number; endZ: number;
  /** Y change in the drained reach, m. Set frontZ below startZ to hold it dry. */
  drawdown: number; frontZ: number; crest: number;
}
/** Derive both worlds from the same committed simulation tick. Null holds
 * the dam closed. Omit the release tick entirely outside this encounter. */
export function sewellStage(out:Flood,tick:number,releaseTick:number|null){
  out.startZ=42;out.endZ=265;
  out.frontZ=releaseTick===null?32:32+Math.max(0,tick-releaseTick)*12/TICK_RATE;
  const settled=out.frontZ>=out.endZ+4;
  out.drawdown=settled?0:3;
  out.crest=settled?0:1.35;
  return out;
}
export function floodOffset(z: number, f: Flood): number {
  const edge = Math.max(0, Math.min(1, (z - f.startZ) / 8, (f.endZ - z) / 8));
  const t = Math.min(1, Math.max(0, (z - f.frontZ + 4) / 8));
  return edge * (4 * t * (1 - t) * f.crest - t * f.drawdown);
}

// Same diagonal as the ground mesh. A bilinear lookup can put a wheel above a steep bank.
function gridHeight(g: Grid, x: number, z: number) {
  const u = Math.max(0, Math.min(g.width - 1, (x - g.x) / g.step));
  const v = Math.max(0, Math.min(g.height - 1, (z - g.z) / g.step));
  const i = Math.min(u | 0, g.width - 2), j = Math.min(v | 0, g.height - 2);
  const k = i + j * g.width, dx = u - i, dz = v - j;
  const a = g.values[k], b = g.values[k+1], c = g.values[k+g.width], d = g.values[k+g.width+1];
  return .01 * (dx + dz <= 1 ? a + dx*(b-a) + dz*(c-a) : d + (1-dx)*(c-d) + (1-dz)*(b-d));
}

// Packed solids: top vertices A B C D (clockwise perimeter), vertical
// extrusion depth, kind, material, tint index. Top face split AC.
export const STRIDE = 16;
function triangle(a: Float32Array, p: number, q: number, r: number, x: number, z: number) {
  const u = a[q]-a[p], v = a[q+2]-a[p+2], s = a[r]-a[p], t = a[r+2]-a[p+2];
  const det = u*t-v*s;
  if (Math.abs(det) < 1e-9) return -Infinity;
  const b = ((x-a[p])*t-(z-a[p+2])*s)/det, c = ((z-a[p+2])*u-(x-a[p])*v)/det;
  return b < -1e-6 || c < -1e-6 || b+c > 1.000001 ? -Infinity :
    a[p+1]+b*(a[q+1]-a[p+1])+c*(a[r+1]-a[p+1]);
}
function cell(x: number, z: number) { return Math.floor(x / 16) + Math.floor(z / 16) * 65536; }

export class HeightField {
  readonly fine: Grid;
  readonly skirt: Grid;
  readonly solids: Float32Array;
  readonly cover: Uint8Array;
  readonly water: Int16Array;
  readonly flood: Flood = { startZ: 42, endZ: 265, drawdown: 0, frontZ: 0, crest: 0 };
  private readonly buckets = new Map<number,number[]>();
  private readonly rows: Uint32Array;
  private readonly spans: Uint32Array;

  constructor(data: ArrayBufferLike) {
    const h = new Int32Array(data, 0, 16);
    if (h[0] !== 0x31444d53 || h[1] !== data.byteLength) throw new Error('Invalid ground file');
    let offset = 64;
    const grid = (i: number): Grid => {
      const [x,z,width,height,step] = h.subarray(i,i+5);
      const values = new Int16Array(data, offset, width*height);
      offset += values.byteLength;
      return { x,z,width,height,step,values };
    };
    this.fine = grid(2);
    this.skirt = grid(7);
    const n = this.fine.values.length;
    if(h[14]) {
      const wet=new Uint16Array(data,offset,h[14]*2);
      this.water=new Int16Array(n);
      let index=0;
      for(let p=0;p<wet.length;p+=2) {
        this.water.fill(wet[p+1],index,index+wet[p]);
        index+=wet[p];
      }
      if(index!==n) throw new Error('Invalid water runs');
      offset+=wet.byteLength;
    } else {
      this.water = new Int16Array(data, offset, n);
      offset+=2*n;
    }
    this.cover = new Uint8Array(data, offset, n);
    offset = Math.ceil((offset+n)/4)*4;
    this.rows = new Uint32Array(data, offset, h[12]);
    offset+=this.rows.byteLength;
    if(h[14]){
      const packed=new Uint16Array(data,offset,h[13]);
      this.spans=new Uint32Array(h[13]);
      for(let j=0;j<this.rows.length-1;j++){
        let x=0;
        for(let i=this.rows[j];i<this.rows[j+1];i++){
          x+=packed[i]>>>4;
          this.spans[i]=(x<<8)|(packed[i]&15);
        }
      }
      offset+=Math.ceil(packed.byteLength/4)*4;
    }else{
      this.spans=new Uint32Array(data,offset,h[13]);
      offset+=this.spans.byteLength;
    }
    this.solids = new Float32Array(data, offset);
    if (this.solids.length % STRIDE) throw new Error('Truncated ground solids');
    const a = this.solids;
    for (let p=0; p<a.length; p+=STRIDE) {
      const x0 = Math.floor(Math.min(a[p],a[p+3],a[p+6],a[p+9])/16);
      const x1 = Math.floor(Math.max(a[p],a[p+3],a[p+6],a[p+9])/16);
      const z0 = Math.floor(Math.min(a[p+2],a[p+5],a[p+8],a[p+11])/16);
      const z1 = Math.floor(Math.max(a[p+2],a[p+5],a[p+8],a[p+11])/16);
      for (let z=z0; z<=z1; z++) for (let x=x0; x<=x1; x++) {
        const key = x+65536*z;
        let list = this.buckets.get(key);
        if (!list) this.buckets.set(key,list=[]);
        list.push(p);
      }
    }
  }

  terrainHeight(x: number, z: number) {
    const g = this.fine;
    return gridHeight(x < g.x || z < g.z || x > g.x+(g.width-1)*g.step ||
      z > g.z+(g.height-1)*g.step ? this.skirt : g, x, z);
  }

  /** Nearby offsets into solids, for raycasts and physics chunk construction. */
  nearby(x: number,z: number): readonly number[] { return this.buckets.get(cell(x,z)) ?? empty; }

  solidHeight(p: number,x: number,z: number) {
    const a = this.solids;
    const y = triangle(a,p,p+3,p+6,x,z);
    return y === -Infinity ? triangle(a,p,p+6,p+9,x,z) : y;
  }

  /**
   * Does a way from here to there go over a railing or a low wall that is higher than a step and not above the head? These are narrower than any distance
   * between two looks along the way, so their four edges are asked and nothing is sampled. Only what `floor` leaves out: everything wide is ground, and is found there.
   */
  fenced(x: number,y: number,z: number,X: number,Y: number,Z: number,step: number,tall: number) {
    const a = this.solids, dx = X-x, dz = Z-z;
    let last = empty;
    for (const at of [0,.5,1]) {
      const list = this.nearby(x+dx*at,z+dz*at);
      if (list === last) continue;
      last = list;
      for (const p of list) {
        const kind = a[p+13];
        if (kind <= 3 || kind === 7 || kind === 9) continue;
        for (let k = 0; k < 4; k++) {
          const q = p+k*3, r = p+((k+1)%4)*3, ex = a[r]-a[q], ez = a[r+2]-a[q+2], turn = dx*ez-dz*ex;
          if (Math.abs(turn) < 1e-9) continue;
          const t = ((a[q]-x)*ez-(a[q+2]-z)*ex)/turn, u = ((a[q]-x)*dz-(a[q+2]-z)*dx)/turn;
          if (t < 0 || t > 1 || u < 0 || u > 1) continue;
          const top = a[q+1]+(a[r+1]-a[q+1])*u, feet = y+(Y-y)*t;
          if (top > feet+step && top-a[p+12] < feet+tall) return true;
        }
      }
    }
    return false;
  }

  private floor(x: number,z: number,layer: GroundLayer) {
    if (layer === 'terrain') return -1;
    const limit = typeof layer === 'number' ? layer + .4 : Infinity;
    let best = -Infinity, index = -1;
    for (const p of this.nearby(x,z)) {
      const kind = this.solids[p+13];
      if (kind > 3 && kind !== 7 && kind !== 9) continue;
      if (layer==='tunnel' && kind!==7) continue;
      if (kind===0 && layer==='ground') continue;
      // An actor standing over a tunnel must stay on the roof. Follow the
      // tunnel only below grade, or when entering at a raised portal.
      if (kind===7 && layer!=='tunnel' && (typeof layer!=='number'||!Number.isFinite(layer))) continue;
      const y = this.solidHeight(p,x,z);
      if (y <= limit && y > best) {
        if(kind===7 && typeof layer==='number' && layer-y>.4 && this.terrainHeight(x,z)<=limit) continue;
        best = y; index = p;
      }
    }
    return index;
  }

  heightAt(x: number,z: number,layer: GroundLayer='top') {
    const p = this.floor(x,z,layer);
    return p < 0 ? this.terrainHeight(x,z) : this.solidHeight(p,x,z);
  }
  groundHeight(x: number,z: number,layer: GroundLayer='top') { return this.heightAt(x,z,layer); }

  /** Quarter-metre run-length encoded pavement and path mask. */
  materialAt(x: number,z: number) {
    const g = this.fine, i = Math.round((x-g.x)*4), j = Math.round((z-g.z)*4);
    if (i < 0 || j < 0 || j >= this.rows.length-1 || i > (g.width-1)*8) return 0;
    let lo = this.rows[j], hi = this.rows[j+1];
    while (lo+1<hi) {
      const mid = (lo+hi)>>>1;
      if ((this.spans[mid]>>>8) <= i) lo = mid;
      else hi = mid;
    }
    return this.spans[lo]&255;
  }
  /** Rasterize one row of a near-field material tile without per-texel searches. */
  paintRow(x: number,z: number,out: Uint32Array,palette: Uint32Array) {
    const i=Math.round((x-this.fine.x)*4), j=Math.round((z-this.fine.z)*4);
    if(j<0||j>=this.rows.length-1) return out.fill(palette[0]);
    let lo=this.rows[j],hi=this.rows[j+1];
    while(lo+1<hi) {
      const mid=(lo+hi)>>>1;
      if((this.spans[mid]>>>8)<=i) lo=mid;
      else hi=mid;
    }
    let pos=0;
    for(let p=lo;pos<out.length && p<this.rows[j+1];p++){
      const end=p+1===this.rows[j+1]?out.length:(this.spans[p+1]>>>8)-i;
      out.fill(palette[this.spans[p]&255],pos,end);
      pos=end;
    }
    return out;
  }

  surfaceAt(x: number,z: number,layer: GroundLayer='top'): SurfaceId {
    const p = this.floor(x,z,layer);
    if (p >= 0) return materials[this.solids[p+14]];
    return this.waterLevel(x,z) > this.terrainHeight(x,z) ? 'water' : materials[this.materialAt(x,z)];
  }
  slopeAt(x: number,z: number,layer: GroundLayer='top') {
    const y = this.heightAt(x,z,layer);
    const near = layer === 'top' ? y : layer;
    return Math.atan(2 * Math.hypot(this.heightAt(x+.25,z,near)-this.heightAt(x-.25,z,near),
      this.heightAt(x,z+.25,near)-this.heightAt(x,z-.25,near)));
  }
  waterLevel(x: number,z: number) {
    const g = this.fine, i = Math.round((x-g.x)/g.step), j = Math.round((z-g.z)/g.step);
    if (i < 0 || j < 0 || i >= g.width || j >= g.height) return -Infinity;
    const v = this.water[i+j*g.width];
    if(v===-32768)return -Infinity;
    if(x<=270||x>=760)return v*.01;
    // Stage is linear across the same two-metre rows as the drawn surface.
    const row=Math.floor((z-g.z)/g.step),z0=g.z+row*g.step,t=(z-z0)/g.step;
    const a=this.water[i+row*g.width],b=this.water[i+(row+1)*g.width];
    const base=a===-32768||b===-32768?v:a+(b-a)*t;
    return base*.01+(1-t)*floodOffset(z0,this.flood)+t*floodOffset(z0+g.step,this.flood);
  }

  /** Southward drift in m/s during the foaming front. Apply as an external
   * velocity during collision resolution, not a per-tick impulse. */
  wavePush(x:number,footY:number,z:number){
    const f=this.flood;
    if(f.crest<=0||x<=270||x>=760)return 0;
    const pulse=Math.max(0,1-Math.abs(z-f.frontZ+1.6)/2.4);
    if(!pulse)return 0;
    const depth=this.waterLevel(x,z)-footY;
    return 6*pulse*Math.max(0,Math.min(1,(depth-.08)/.62,(z-f.startZ)/8,(f.endZ-z)/8));

  }
  waterDepth(x: number,z: number,layer: GroundLayer='ground') {
    return Math.max(0,this.waterLevel(x,z)-this.heightAt(x,z,layer));
  }
  sample(x: number,z: number,layer: GroundLayer='top'): GroundSample {
    return { height:this.heightAt(x,z,layer), slope:this.slopeAt(x,z,layer),
      surface:this.surfaceAt(x,z,layer), depth:this.waterDepth(x,z,layer) };
  }
}
const empty: readonly number[] = [];
export function loadHeight(data: ArrayBufferLike) { return new HeightField(data); }
