import { TileRoot } from '../tile-root.ts';
import * as T from 'three/webgpu';
import { releasePixels } from '../texture-array.ts';
import { discardUploaded } from '../immutable.ts';
import { outside } from '../inside.ts';
import { tsl } from '../../render/tsl.ts';
import { Mask } from './mask.ts';
import { soils } from './soil.ts';
import { api,asClass,finish,perturb,moved,sampleGround,shared,type Scans } from './finish.ts';
import { dig } from './relief.ts';
import { trodden as feetAt,troddenRange } from '../vegetation/trodden.ts';
import { damp,greenAt,greenAtPlain,shadedAt,troddenAt } from './turf.ts';
import { drained,inLot,nearestLot,slabTone,wheels } from './lots.ts';
import { Arena,type Lane,type Piece } from '../arena.ts';
const {Fn,If,vec4,attribute,cameraPosition,float,mix,normalWorldGeometry,positionLocal,positionWorld,texture,materialColor,vec2,vec3}=tsl;
import type { HeightField } from '../../../shared/height.ts';
import type { ClientContext } from '../../core/context.ts';

// Winter turf, rye, oak duff, caliche, alluvium, verge, red cut, shelf,
// asphalt, poured walk, campus aggregate, ballast, wood, steel, water, tile.
const colours = [0xab995e,0x65723f,0x75603e,0xb79c75,0x67533d,0x959051,0xa76443,0xbcae92,
  0x52514e,0xb7afa2,0xb7896d,0x796e68,0x736454,0x666563,0x467972,0xb8a691];
const farPalette=colours.map(c=>new T.Color(c)),blend=new T.Color(),around=[0,0,0,0];
const palette = Uint32Array.from(colours,c=>0xff000000|((c&255)<<16)|(c&0xff00)|(c>>16));
export const span=(ctx:ClientContext)=>ctx.tier==='low'?32:ctx.tier==='medium'?48:64;

// The back wall of the Vault runs diagonally across the two-metre
// height grid. Triangles from the hillside poke through the wood floor
// along its inner face. Clip only above the floor on the indoor side.
// LBJ model coordinates: x -22.56..28.63, y -31.30..-28.30.
const c = Math.cos(0.78761), s = Math.sin(0.78761);
export const vaultCut = new T.Matrix4().set(
  c / 25.595, 0, s / 25.595, (554.092 * c - 7.464 * s - 3.035) / 25.595,
  0, 1 / 2.1, 0, -7.2 / 2.1,
  s / 1.5, 0, -c / 1.5, (554.092 * s + 7.464 * c - 1.5) / 1.5,
  0, 0, 0, 1,
);

// A sphere around a 64 m square can extend 45 m above a flat road.
// The coarse endpoint is the average of two heights on this same tile,
// so both ends of the LOD blend fit in its box. Allow for float rounding.
export function boundPavement(mesh:T.Mesh) {
  const local=mesh.geometry.boundingBox!.clone().expandByScalar(.05), world=local.clone(), matrix=new T.Matrix4();
  mesh.intersectsFrustum=function(frustum) {
    if(!matrix.equals(this.matrixWorld)) world.copy(local).applyMatrix4(matrix.copy(this.matrixWorld));
    return frustum.intersectsBox(world);
  };
}

interface Wanted {key:string;u:number;v:number;s:number;quad:boolean;/** Metres from the camera. */d:number}
export class Land {
  private h:HeightField;
  private mask:Mask;
  private lows:Uint8Array;
  private cache = new Map<string,{mesh?:T.Mesh,piece?:Piece|null,centre:T.Vector3,stamp:number,local?:T.CanvasTexture}>();
  // Everything beyond the near ring has one material and is drawn together.
  private arena:Arena;private lane:Lane;
  private group=new TileRoot();
  private tick=0;
  private lastX=Infinity;
  private lastZ=Infinity;
  private global:T.DataTexture;
  private tone:Uint8Array;
  private detail:Scans;
  private far:T.MeshStandardNodeMaterial;
  private near:T.MeshStandardNodeMaterial;
  private ppm:number;
  /** Real depth in mud close to the camera, on High. */
  private deep:boolean;
  private tile:number;

  private readonly mudBed:boolean;
  constructor(ctx:ClientContext,h:HeightField,mask:Mask,tone:ArrayBuffer,detail:Scans,lows:Uint8Array){
    this.h=h; this.mask=mask; this.detail=detail;this.lows=lows;
    this.tile=span(ctx);
    // Mission 7 plays on the bed itself, with the river held back. Under water it is green gravel; without it that green read as a mown lawn, and it is mud.
    this.mudBed=ctx.level?.mission.id==='07-high-water';
    this.ppm=ctx.tier==='high'?20:16;this.deep=shared&&ctx.tier==='high';
    const g=h.fine;
    const base=Uint32Array.from(h.cover,i=>palette[i]);
    this.global=new T.DataTexture(new Uint8Array(base.buffer),g.width,g.height);
    this.global.colorSpace=T.SRGBColorSpace;
    this.global.generateMipmaps=true;
    this.global.minFilter=T.LinearMipmapLinearFilter;
    this.global.magFilter=T.LinearFilter;
    releasePixels(this.global);
    this.global.needsUpdate=true;
    this.tone=new Uint8Array(tone);
    damp.at=(x,z)=>{const i=Math.min(g.width-1,Math.max(0,Math.round((x-g.x)*.5)))+Math.min(g.height-1,Math.max(0,Math.round((z-g.z)*.5)))*g.width,t=Math.min(1,Math.max(0,(lows[i]/255-.12)/.48));return t*t*(3-2*t);};
    this.far=this.material(false);
    this.near=this.material(true, ctx.level?.mission.id === '13-bus-loop');
    this.group.name='Survey and pavement';
    this.arena=new Arena(ctx.renderer,[['position',3],['normal',3],['morph',2],['climate',2],['distant',3]].map(([name,size])=>({name:name as string,size:size as number,type:Float32Array})),'Far ground',0);
    this.lane=this.arena.lane({material:this.far,layer:shared?api.Layer.fixed:0,name:'Far ground'});
    this.group.add(this.arena.group);
    ctx.scene.add(this.group);
  }
  private material(local:boolean, vault = false){
    const mat=new T.MeshStandardNodeMaterial();
    const morph=attribute('morph','vec2');
    const d=positionLocal.xz.sub(cameraPosition.xz).length().div(morph.y);
    mat.positionNode=positionLocal.add(vec3(0,morph.x.mul(d.smoothstep(3.15,3.37)),0));
    const p=positionWorld.xz;
    const g=this.h.fine;
    const st=p.sub(vec2(g.x,g.z)).div(vec2((g.width-1)*g.step,(g.height-1)*g.step));
    // Keep two fragment bindings free for the deferred renderer. Close
    // tiles only use the coarse survey for their LOD fade.
    const broad=local?attribute('distant','vec3'):texture(this.global,st).rgb;
    const climate=attribute('climate','vec2');
    const macro=climate.y.mul(.46).add(.83);
    const dist=p.sub(cameraPosition.xz).length();
    if(!local){
      mat.colorNode=broad.mul(macro).clamp(.02,.85);
      mat.roughnessNode=float(.86);
      return finish(mat,float(.6),.78,0);
    }
    const mask=materialColor.rgb;
    const hard=mask.r.greaterThan(.5);
    const paint=mask.b.smoothstep(.36,.69).mul(hard.select(1,0));
    const yellow=mask.g.mul(paint).smoothstep(.008,.021);
    const code=mask.g.mul(255/42).round();
    const soft=hard.select(0,1);
    const stain=texture(this.detail.macro,p.mul(.052));
    const wear=texture(this.detail.macro,p.mul(.311));
    // Where two grounds mix, noise moves the line between them by up to a metre, in lumps of two metres and in crumbs.
    const lumps=vec4(stain.a,stain.a.oneMinus(),stain.r,stain.g).sub(.5).mul(1.2).add(vec4(wear.a,wear.a.oneMinus(),wear.r,wear.g).sub(.5).mul(.7));
    const mixes=(w:any)=>w.mul(w.oneMinus()).mul(4);
    const evenCoverage=mask.r.mul(255/64).clamp();
    const ownCoverage=evenCoverage.add(mixes(evenCoverage).mul(stain.a.sub(.5).mul(.9).add(wear.a.sub(.5).mul(.5)))).clamp().toConst();
    // Leaf litter, gravel, river mud, pale rock. The strongest lies on top and the second shows through where they are nearly even.
    const shares=attribute('soilWeights','vec4');
    const weights=shares.add(mixes(shares).mul(lumps)).max(0).toConst();
    const lo=weights.x.max(weights.y),hi=weights.z.max(weights.w);
    const loId=weights.x.greaterThanEqual(weights.y).select(1,2),hiId=weights.z.greaterThanEqual(weights.w).select(3,4);
    const low=lo.greaterThanEqual(hi),least=low.select(weights.x.min(weights.y),weights.z.min(weights.w)),other=lo.min(hi);
    const soilId=low.select(loId,hiId).toConst();
    const nextId=least.greaterThan(other).select(low.select(float(3).sub(loId),float(7).sub(hiId)),low.select(hiId,loId)).toConst();
    const first=lo.max(hi),second=least.max(other);
    const meeting=first.sub(second).div(first.add(second).max(.01)).smoothstep(0,.45).oneMinus().mul(.5).mul(second.smoothstep(0,.08)).toConst();
    // Rain and dew turn bare patches of the turf to mud. It uses the soil blend that is there anyway, so it costs no further reads.
    const soaked=shared?api.environment.wetness.smoothstep(.22,.8).mul(positionWorld.y.smoothstep(api.environment.bed.sub(.1),api.environment.bed)):float(0);
    // Where people and horses went. Only close by, and only on ground that gives way.
    const steps=Fn(()=>{const w=vec4(0).toVar();If(soft.greaterThan(.5).and(dist.lessThan(troddenRange*1.42)),()=>{w.assign(feetAt(p));});return w;})().toConst();
    // Torn in lumps, in the same span in which the blades come out.
    const torn=steps.x.add(wear.a.sub(.5).mul(.34)).add(stain.a.sub(.5).mul(.12)).smoothstep(.42,.8).mul(steps.x.smoothstep(.05,.3)).toConst();
    const rained=soft.mul(soaked).mul(stain.a.mul(.72).add(wear.a.mul(.28)).add(soaked.mul(.07)).add(steps.x.mul(.22)).smoothstep(.55,.65)).mul(mask.g.smoothstep(.05,.5).mul(.25).oneMinus());
    const mud=rained.max(torn).toConst();
    // Below two hundredths nothing is blended, so mud may not be chosen there, or its edge shows as a dark line.
    const terrainId=mud.greaterThan(ownCoverage.max(.02)).select(3,ownCoverage.greaterThan(.02).select(soilId,0)).toConst();
    const coverage=ownCoverage.max(mud);
    const hardId=mix(code.min(5).add(5),float(11),code.greaterThan(4.5).select(1,0));
    const wetBed=hardId.equal(11).and(hard).select(1,0);
    // Rain has washed the leaves off steep beds in runs, down to the gravel. Noise is drawn out downhill, and the runs follow a line
    // of equal height in it: narrow, winding, in groups. The size of a pixel is taken outside the condition.
    const run=Fn(()=>{
      const w=float(0).toVar(),turned=(q:any)=>vec2(q.x.mul(.068).sub(q.y.mul(.051)),q.x.mul(.051).add(q.y.mul(.068)));
      const at=turned(p).toVar(),level=at.dFdx().length().max(at.dFdy().length()).mul(512).max(4).log2().toVar();
      const n=normalWorldGeometry.toVar(),lean=n.xz.length().toVar(),some=stain.r.add(stain.a).toVar();
      If(soft.greaterThan(.5).and(terrainId.equal(1)).and(lean.greaterThan(.13)).and(some.greaterThan(.92)).and(dist.lessThan(this.tile*3.14)),()=>{
        const way=turned(n.xz.div(lean).mul(.5)).toVar(),sum=float(0).toVar();
        for(let k=-3;k<=3;k++)sum.addAssign(texture(this.detail.macro,at.add(way.mul(k))).level(level).a);
        const off=sum.div(7).add(wear.a.sub(.5).mul(.08)).sub(.5).abs().div(some.sub(.85).clamp(0,.5).mul(.05).add(.012));
        w.assign(off.smoothstep(.55,1.25).oneMinus().mul(some.smoothstep(.92,1.12)).mul(lean.smoothstep(.13,.27)).mul(.78));
      });
      return w;
    })().toConst();
    const washed=run.greaterThan(meeting);
    const under=washed.select(2,nextId).toConst(),share=run.max(meeting).toConst();
    const baseId=hard.select(paint.greaterThan(.1).select(5,hardId),terrainId);
    const brick=asClass(baseId,7);
    const walk=asClass(baseId,6);
    const asphalt=asClass(baseId,5);
    const rotated=vec2(p.x.sub(p.y.mul(.14)),p.y.add(p.x.mul(.14)));
    const band=rotated.x.div(7.2).fract().sub(.5).abs().smoothstep(.455,.46);
    const inlay=brick.mul(band);
    const layer=mix(baseId,float(9),brick.mul(float(1).sub(band)).round());
    const seam=hard.select(mask.r.sub(.5).abs(),float(.5));
    // Project abutment paving up the grade. A horizontal scan stretches
    // into streaks where the deck rises several metres in one DEM cell.
    const bank=asClass(baseId,9);
    const panel=vec2(p.x.add(p.y.mul(.58)),positionWorld.y.sub(p.y.mul(.18)));
    const finishUV=mix(rotated,panel,bank);
    // Bare wet soil has real depth close to the camera. Dry soil that feet have bared stays flat, or its edge would show as a crack.
    const dug=this.deep?dig(this.detail,3,rotated,(m)=>vec2(m.x.sub(m.y.mul(.14)),m.y.add(m.x.mul(.14))),moved(this.detail,rotated),rained.max(torn.mul(soaked)).toConst(),dist):null;
    const seen=dug?finishUV.add(vec2(dug.shift.x.sub(dug.shift.y.mul(.14)),dug.shift.y.add(dug.shift.x.mul(.14)))):finishUV;
    const turfy=seam.lessThan(.43).or(soft.greaterThan(.5).and(coverage.greaterThan(.02)).and(coverage.lessThan(.985)));
    const meet=soft.greaterThan(.5).and(turfy.not()).and(terrainId.greaterThan(.5)).and(mud.lessThan(.02)).and(share.greaterThan(.01)).toConst();
    const tex=sampleGround(this.detail,seen,layer,inlay.add(walk).add(bank).clamp(),turfy.or(meet),finishUV,meet.select(under,hard.and(first.greaterThan(.45)).select(soilId,0)),meet.select(share,0));
    const soil=float(1).sub(seam.smoothstep(.08,.43));
    const ground=tex.ground;
    const meadow=soft.mul(terrainId.equal(0).select(1,0));
    const tuft=wear.a.mul(.76).add(stain.a.mul(.49)).sub(.58);
    const rows=rotated.y.mul(1.86).add(stain.a.mul(.62)).sin();
    const clipped=rows.mul(.091).mul(stain.r.smoothstep(.17,.62));
    const frayed=stain.a.sub(.5).mul(.5).add(wear.a.sub(.5)).toConst(),trodden=troddenAt(p,frayed).mul(meadow).toConst();
    const footfall=mask.b.mul(6).clamp().mul(meadow).max(trodden);
    // A path that people take: flat, paler and with less grain than the lawn beside it.
    const pressed=steps.x.smoothstep(.08,.42).mul(meadow).mul(torn.oneMinus()).toConst();
    const patches=meadow.mul(tuft.mul(.75).add(clipped).sub(footfall.mul(.28)));
    const duff=soft.mul(mix(terrainId.equal(1).select(1,0),under.equal(1).select(1,0),meet.select(share,0)));
    const litter=wear.b.add(stain.a.mul(.52)).smoothstep(1.01,1.13).mul(meadow.add(duff).clamp());
    const sunken=meadow.mul(footfall.add(float(1).sub(stain.a.smoothstep(.13,.33))).clamp());
    const overhang=ground.c.a.sub(tex.c.a).mul(.24).add(wear.b.sub(.5).mul(.21));
    const turf=float(1).sub(mask.r.sub(overhang).smoothstep(.3,.64));
    const blended=coverage.add(overhang).smoothstep(.06,.88);
    const fringe=soil.mul(turf).max(soft.mul(blended.oneMinus()).mul(terrainId.greaterThan(.5).select(1,0)));
    const relief=mix(tex.n,ground.n,fringe);
    const albedo=mix(tex.c.rgb,ground.c.rgb,fringe);
    // At the scan midpoint (0.337, 0.242, 0.091) this produces the
    // olive midpoint of the grass blades, about (0.13, 0.17, 0.05).
    // The coverage ramp spans 1.6 m of a two-metre survey cell.
    const rye=soft.mul(mask.g.add(overhang).smoothstep(.10,.90)).mul(greenAt(p,frayed,climate.x.smoothstep(.12,.6).max(shared?shadedAt(p,positionWorld.y):float(0)))).mul(trodden.oneMinus()).mul(steps.x.smoothstep(.1,.5).oneMinus());
    const olive=mix(vec3(.50,.65,.62),vec3(.44,.72,.64),stain.a);
    const palette=mix(vec3(1),olive,rye)
      .mul(mix(vec3(1),vec3(1.12,.81,.665),brick.mul(float(1).sub(band))));
    const tar=float(1).sub(mask.r.smoothstep(.67,.96)).mul(hard.select(1,0)).mul(asphalt);
    const wheel=mask.b.mul(8).clamp().mul(float(1).sub(paint)).mul(asphalt).mul(stain.a.smoothstep(.12,.5)).mul(tar.oneMinus());
    const mottling=stain.a.sub(.5).mul(.67).add(wear.a.sub(.5).mul(.24)).add(1);
    // The scan of the pavement has the grooves of a broom. Wet, and seen flat, they drew strokes all along the street: water stood in every one of them.
    const groove=mix(1,.35,walk).toConst(),grit=tex.c.a.sub(.5).mul(.41).mul(groove).add(1);
    const slab=finishUV.div(2.25).fract().sub(.5).abs();
    const joint=slab.x.max(slab.y).add(wear.b.sub(.5).mul(.006)).smoothstep(.494,.499)
      .mul(walk.add(brick).add(bank).clamp()).mul(float(1).sub(dist.sub(bank.mul(29)).smoothstep(6,25)));
    const gum=walk.add(brick).mul(hard.select(1,0)).mul(float(1).sub(mask.r.smoothstep(.66,.904)));
    const shoulder=gum.mul(.28).add(soil.mul(.45)).add(joint.mul(.65)).add(tar.mul(.39)).clamp(0,.7);
    // Its edge wanders, or the wet shine would end along a straight line.
    const driven=inLot(p.add(vec2(stain.r,stain.a).sub(.5).mul(11))).mul(walk).mul(hard.select(1,0)).toVar();
    const cast=mix(vec3(1),slabTone(finishUV.div(2.25)).mul(mix(1.3,1,wheels)),driven);
    // A car park is never clean: rubber where cars turn in, oil where they stand, dead leaves and grit that the rain has swept together.
    const swept=texture(this.detail.macro,p.mul(1.63)),bent=rotated.x.add(rotated.y.mul(.19).sin().mul(1.9)),track=bent.div(4.4).fract().sub(.5).abs().mul(4.4);
    const rubber=track.sub(.78).abs().smoothstep(.17,.05).mul(stain.r.smoothstep(.44,.62)).mul(wear.a.mul(.7).add(.3)).mul(driven).mul(wheels);
    const oil=wear.r.smoothstep(.66,.76).mul(stain.b.smoothstep(.35,.65)).mul(driven).mul(wheels);
    const heaps=stain.a.mul(.6).add(wear.a.mul(.4)).smoothstep(.5,.72).add(joint.mul(.5)).clamp(),leaves=swept.b.smoothstep(.66,.73).mul(heaps).mul(driven),gravel=swept.a.smoothstep(.7,.85).mul(driven);
    const used=mix(vec3(1),vec3(.56,.55,.55),rubber).mul(mix(vec3(1),vec3(.42,.4,.38),oil)).mul(gravel.mul(.34).add(1)).mul(mix(1,wear.g.mul(.9).add(.55),driven));
    const floor=used.toConst(),fallen=leaves.toConst();
    const mottled=mix(albedo.mul(cast).mul(floor),vec3(.15,.082,.034).mul(swept.r.add(.4)),fallen).mul(palette).mul(grit).mul(mottling).mul(patches.add(1));
    const worn=mix(mottled,vec3(.28,.19,.108),sunken.mul(.57));
    const path=mix(worn,broad.mul(vec3(1.21,1.18,1.42)).mul(wear.a.sub(.5).mul(.16).add(1)),pressed.mul(.72));
    const road=mix(path,vec3(.2,.082,.026),litter.mul(.72)).mul(float(1).sub(shoulder))
      .mul(float(1).sub(wheel.mul(.09))).mul(mix(vec3(1),this.mudBed?vec3(.74,.61,.46):vec3(1.32,1.48,1.13),wetBed));
    // Rain carries earth over the edge of paving. How near open ground is, the colour of the survey says: it runs from grey to brown over two metres.
    // The kerb of a car park: cast stone, scuffed by tyres, and the dark gutter in front of it.
    const stone=mask.b.smoothstep(.145,.175).mul(walk).mul(hard.select(1,0)).mul(paint.oneMinus()).toConst(),gutter=mask.b.smoothstep(.03,.08).mul(walk).mul(hard.select(1,0)).mul(paint.oneMinus()).sub(stone).max(0).toConst();
    const nearSoil=broad.r.sub(broad.b).div(broad.r.max(.02)).smoothstep(.27,.6).mul(walk.max(asphalt)).mul(hard.select(1,0)).mul(paint.oneMinus());
    const spilt=nearSoil.add(wear.a.sub(.5).mul(.95)).add(stain.a.sub(.5).mul(.6)).smoothstep(.42,.86).mul(nearSoil.smoothstep(0,.2)).toConst();
    const edged=mix(road.mul(mix(1,wear.b.mul(.3).add(.42),gutter)),vec3(.36,.345,.315).mul(wear.a.mul(.5).add(.72)).mul(grit),stone.mul(.9));
    const washed0=mix(edged,vec3(.13,.096,.064).mul(tex.c.a.mul(.5).add(.75)).mul(mottling),spilt.mul(stone.mul(-.6).add(1)).mul(.72));
    // Trodden mud: dark, with darker dips.
    const mire0=mix(washed0,mix(vec3(.095,.066,.043),vec3(.105,.077,.052),soaked).mul(tex.c.a.mul(.9).add(.45)).mul(mottling),mud.mul(.8));
    const mire=dug?mire0.mul(dug.shade).mul(dug.height.smoothstep(0,.75).mul(.45).add(.55)):mire0;
    const abrasion=wear.b.mul(.47).add(stain.a.mul(.42)).add(tex.c.a.mul(.28)).sub(wheel.mul(.08));
    const enamel=paint.mul(abrasion.smoothstep(.35,.55));
    const paintTone=mix(vec3(.72,.69,.596),vec3(.86,.51,.045),yellow).mul(wear.a.mul(.35).add(.79));
    const fade=dist.smoothstep(this.tile*1.67,this.tile*3.14);
    mat.colorNode=mix(mix(mire,paintTone,enamel),broad.mul(soaked.mul(-.25).add(1)),fade).mul(macro).clamp(.02,.85);
    const gloss=relief.b.max(asphalt.mul(.69)).sub(tar.mul(.14)).sub(wheel.mul(.024)).sub(enamel.mul(.105)).sub(driven.mul(oil.mul(.25).add(.1))).add(fallen.mul(.2)).sub(gutter.mul(.12)).add(stone.mul(.08));
    mat.roughnessNode=mix(gloss.max(spilt.mul(.93)),float(.88),fade).clamp(.25,.98);
    mat.aoNode=relief.a.mul(float(1).sub(joint.mul(.45))).clamp(.38,1);
    const even=mix(float(.5),tex.c.a,groove).toConst(),height=(dug?mix(even,dug.height,dug.deep):even).add(enamel.mul(.18)).sub(joint.mul(.49)).sub(climate.x.mul(.54)).clamp();
    const bevel=vec2(enamel.dFdx(),enamel.dFdy()).mul(.095).add(vec2(stone.dFdx(),stone.dFdy()).mul(.5))
      .add(wear.rg.sub(.5).mul(meadow.mul(.53)));
    mat.normalNode=perturb(relief.rg.sub(.5).mul(2).mul(mix(1,.45,walk)).add(bevel).add(dug?vec2(dug.slope.x.negate(),dug.slope.y):vec2(0)),float(1).sub(fade).mul(mud.mul(1.1).add(1.23)).mul(pressed.mul(-.6).add(1)));
    const free=outside();
    if (vault) {
      const q = tsl.mat4(vaultCut).mul(vec4(positionWorld, 1)).xyz.abs();
      mat.maskNode = q.x.max(q.y).max(q.z).greaterThan(1);
    } else if (free) mat.maskNode=free;
    return finish(mat,height,.81,1,mud.mul(.9).max(asphalt.mul(.55)).max(walk.add(brick).mul(.3).mul(driven.oneMinus())).max(soft.mul(coverage).mul(.5)),drained(p,driven));
  }

  private build(x:number,z:number,size:number,quad=false) {
    const g=new T.BufferGeometry(), a=[],index=[],morph=[],uvs=[],basin=[],distant=[],weights=[];
    const tile=this.tile,N=tile/2,s=size/N,h=this.h;
    // Sub-kerb amplitude. Only lift points surrounded by turf. Sample
    // the same relief for the coarse diagonal to avoid LOD cracks.
    const turfHeight=(u:number,v:number)=>{
      const y=h.terrainHeight(u,v);
      const {width:w,x,z}=h.fine,idx=(u-x)/2+((v-z)/2)*w,c=h.cover;
      if(idx<w||idx>=c.length-w||u<x+2||u>x+2*w-4||c[idx]>1||
        c[idx-1]>1||c[idx+1]>1||c[idx-w]>1||c[idx+w]>1)return y;
      return y+.02*(1+Math.sin(u*.73+v*.22)*Math.cos(v*1.51));
    };
    // Sibling tiles use the same material beyond the near ring. Keep their
    // border vertices separate to preserve the original normals and morph.
    for(let part=0;part<(quad?4:1);part++)for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
      const u=x+(part&1)*size+i*s,v=z+(part>>1)*size+j*s;
      const y=turfHeight(u,v);
      const dx=(i&1)*s,dz=(j&1)*s;
      const coarse=dx||dz?(turfHeight(u-dx,v+dz)+turfHeight(u+dx,v-dz))*.5:y;
      const g0=h.fine;
      const ax=Math.min(g0.width-1,Math.max(0,Math.round((u-g0.x)*.5)));
      const az=Math.min(g0.height-1,Math.max(0,Math.round((v-g0.z)*.5)));
      const idx=ax+az*g0.width,tone=Math.min((g0.width>>2)-1,ax>>2)+Math.min((g0.height>>2)-1,az>>2)*(g0.width>>2);
      const id=h.cover[idx];
      const rgb=id===1?blend.copy(farPalette[0]).lerp(farPalette[1],greenAtPlain(u,v,damp.at(u,v))):farPalette[id];
      if(size===tile){soils(h,ax,az,around);for(const w of around)weights.push(Math.round(w*255));}
      distant.push(rgb.r,rgb.g,rgb.b);
      basin.push(this.lows[idx]/255,this.tone[tone]/255);
      a.push(u,y,v); morph.push(coarse-y,size);
      uvs.push((i*s+1)/(tile+2),(j*s+1)/(tile+2));
      const k=part*(N+1)*(N+1)+j*(N+1)+i;
      if(i<N&&j<N) index.push(k,k+N+1,k+1,k+1,k+N+1,k+N+2);
    }
    g.setAttribute('position',new T.Float32BufferAttribute(a,3));
    g.setAttribute('morph',new T.Float32BufferAttribute(morph,2));
    g.setAttribute('climate',new T.Float32BufferAttribute(basin,2));
    if(size===tile)g.setAttribute('soilWeights',new T.Uint8BufferAttribute(weights,4,true));
    g.setAttribute('distant',new T.Float32BufferAttribute(distant,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    g.setIndex(index); g.computeVertexNormals(); g.computeBoundingSphere();
    const local=size===tile?this.mask.page(x,z,Math.hypot(x+tile*.5-this.lastX,z+tile*.5-this.lastZ)<tile*1.92?this.ppm:6):undefined;
    // Share the TSL graph and pipelines. Changing a page only changes
    // the bound map instead of compiling another material graph.
    g.computeBoundingBox();
    // Ground casts no shadow. Only the map of heights around the player has to know, and only if it can see this tile.
    if(shared)api.render.groundChanged(g.boundingBox!);
    const centre=g.boundingSphere!.center.clone();
    if(!local){
      const a=(name:string)=>(g.getAttribute(name) as T.BufferAttribute).array as Float32Array;
      const piece=this.arena.add(this.lane,{position:a('position'),normal:a('normal'),morph:a('morph'),climate:a('climate'),distant:a('distant'),index:Uint32Array.from(index)},{x:0,y:0,z:0});
      return {piece,centre,stamp:this.tick};
    }
    const mat=this.near.clone();
    releasePixels(local);mat.map=local;
    const mesh=new T.Mesh(g,mat);
    mesh.receiveShadow=true;
    boundPavement(mesh);
    discardUploaded(mesh);
    if(shared)mesh.layers.set(api.Layer.fixed);
    this.group.add(mesh);
    return {mesh,centre,local,stamp:this.tick};
  }

  /** The set of tiles for where the camera is now, while it is still being built. Until it is whole the last one stays. */
  private next:{x:number;z:number;wanted:Map<string,Wanted>;missing:Wanted[]}|null=null;
  /** Milliseconds a picture may spend on new ground. A tile takes about ten, so usually one is built and the rest wait. */
  private readonly budget=6;
  private tileMs=1;

  update(ctx:ClientContext){
    const {x,z}=ctx.camera.position;
    // Also while standing still: new buffers let go of their copies here.
    this.arena.update();
    const moved=Math.hypot(x-this.lastX,z-this.lastZ);
    // After a jump nothing that is there fits. What lies around the new place is built at once, the rest within a few pictures.
    const jumped=moved>this.tile*3;
    if(jumped||(!this.next&&moved>=1.4)){this.lastX=x;this.lastZ=z;nearestLot(x,z);this.next=this.plan(x,z,ctx.camera.far);}
    const {next}=this;if(!next)return;
    const until=performance.now()+(jumped&&Number.isFinite(moved)?0:Number.isFinite(moved)?this.budget:Infinity);
    let made=false;
    while(next.missing.length){
      const start=performance.now();
      if(start+(made?this.tileMs:0)>=until && !(jumped&&next.missing[0].d<this.tile*2))break;
      this.make(next.missing.shift()!);
      this.tileMs=Math.max(performance.now()-start,this.tileMs*.75);
      made=true;
    }
    if(next.missing.length&&!this.torn){if(jumped)this.torn=true;else return;}
    this.show(next);
    if(!next.missing.length){this.next=null;this.torn=false;}
    this.arena.update();
  }
  /** After a jump: what is ready shows, although there are gaps farther out. */
  private torn=false;

  private plan(x:number,z:number,far:number){
    const tile=this.tile,wanted=new Map<string,Wanted>(),missing:Wanted[]=[];
    const visit=(u:number,v:number,s:number)=>{
      const d=Math.hypot(Math.max(0,u-x,x-u-s),Math.max(0,v-z,z-v-s));
      if(d>far+100)return;
      const quad=s>tile*2 && d<s*1.7 && d>=s*.85 && d+s*1.415<far+100;
      if(s>tile&&d<s*1.7&&!quad){
        const r=s/2;
        visit(u,v,r);visit(u+r,v,r);visit(u,v+r,r);visit(u+r,v+r,r);
        return;
      }
      const w:Wanted={key:u+','+v+','+s+(quad?'q':''),u,v,s,quad,d},t=this.cache.get(w.key);
      wanted.set(w.key,w);
      // A tile first seen at the horizon must gain near detail on approach.
      if(!t||(t.local&&d<tile*.86&&t.local.image.width<(tile+2)*this.ppm))missing.push(w);
    };
    const root=tile*(tile===32?128:64);
    for(let j=-3;j<4;j++)for(let i=-3;i<4;i++) visit(i*root,j*root,root);
    missing.sort((a,b)=>a.d-b.d);
    return {x,z,wanted,missing};
  }
  private make({key,u,v,s,quad}:Wanted){
    const t=this.cache.get(key);
    if(!t){
      const made=this.build(u,v,quad?s/2:s,quad);this.cache.set(key,made);
      // Nobody sees it before its neighbours are there.
      if(made.mesh)made.mesh.visible=false;else this.arena.show(made.piece??null,false);
      return;
    }
    const full=this.mask.page(u,v,this.ppm);
    t.local!.dispose();
    releasePixels(full);
    t.local=full;
    (t.mesh!.material as T.MeshStandardNodeMaterial).map=full;
  }
  private show({x,z,wanted}:{x:number;z:number;wanted:Map<string,Wanted>}){
    this.tick++;
    for(const key of wanted.keys()){
      const t=this.cache.get(key);if(!t)continue;
      t.stamp=this.tick;if(t.mesh)t.mesh.visible=true;else this.arena.show(t.piece??null,true);
    }
    for(const [k,t] of this.cache){
      if(t.stamp===this.tick)continue;
      if(t.mesh)t.mesh.visible=false;else this.arena.show(t.piece??null,false);
      if(this.tick-t.stamp>4||Math.hypot(x-t.centre.x,z-t.centre.z)>8500){
        this.arena.remove(t.piece??null);
        if(t.mesh){this.group.remove(t.mesh); t.mesh.geometry.dispose();t.local?.dispose();(t.mesh.material as T.Material).dispose();}
        this.cache.delete(k);
      }
    }
  }
}
