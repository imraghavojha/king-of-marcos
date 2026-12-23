import * as T from 'three/webgpu';
import { SURFACES, WEAPONS, TICK_RATE } from '../../shared/constants.ts';
import type { PlayerState, SimEvent, Vec3, WeaponId } from '../../shared/types.ts';
import type { ClientContext } from '../core/context.ts';
import { ABILITIES,type Ability } from './specialists.ts';
import { TINT } from './debris.ts';
import { Random } from './particles.ts';
import type { Combat } from './index.ts';
import { WEAPON_STATS } from '../../shared/weapons.ts';

const forward:Vec3=[0,0,-1], normal:Vec3=[0,0,1];
const blasts=['grenade','dynamite','propane','firePot','boulder','firework'] as const;
const origin:Vec3=[0,1.45,-.32];
const target:Vec3=[0,1.2,-5.31];
const impact:Vec3=[0,1.1,-5.4];

export class Range {
  readonly player: PlayerState={id:0,character:'raghav',position:[0,0,0],velocity:[0,0,0],yaw:0,pitch:0,
    stance:'stand',health:100,weapon:'carbine',ammo:30,reserve:90,reloading:false,aiming:true,vehicle:null,ackSeq:0};
  readonly mount=new T.Group();
  private readonly random=new Random();
  private readonly targets:T.Group[]=[];
  private readonly wall=new T.Group();
  private readonly rain?:T.LineSegments;
  private readonly ctx:ClientContext;
  private readonly combat:Combat;
  private readonly mode:string;
  private readonly fixed:boolean;
  private readonly shot:Extract<SimEvent,{type:'shot'}>={type:'shot',origin,direction:forward,shooter:0,weapon:'carbine',seed:1};
  private readonly hit:Extract<SimEvent,{type:'impact'}>={type:'impact',position:impact,normal,surface:'plate',seed:1,energy:100};
  private readonly sky:T.Mesh;
  private readonly sun:T.DirectionalLight;
  private readonly hemi:T.HemisphereLight;
  private readonly fog:T.FogExp2;
  private readonly ground:T.MeshStandardMaterial;
  private readonly v=new T.Vector3();
  clock=0;
  private next=0;
  private serial=0;
  private surfaceIndex=0;
  private shots=0;
  private readonly plateHit:Extract<SimEvent,{type:'soldierHit'}>={type:'soldierHit',soldier:1,part:'torso',position:target,impulse:forward,armor:'deflect'};
  private lastVolley=-1;
  private lastBlast=-1;
  private ability=-1;
  auto=true;

  constructor(ctx:ClientContext,combat:Combat) {
    this.ctx=ctx;
    this.combat=combat;
    this.mode=ctx.params.get('range')||'action';
    this.fixed=ctx.params.has('weapon');
    this.auto=!ctx.params.has('pause');
    this.player.weapon=WEAPONS.find(w=>w===ctx.params.get('weapon'))??'carbine';
    const scene=ctx.scene;
    if (this.mode==='inspect') this.player.ammo=0;
    const r=this.random;
    const camera=ctx.camera;
    camera.position.set(.611,1.662,.556);
    camera.fov=49; camera.near=.025; camera.far=450;
    camera.updateProjectionMatrix();
    camera.lookAt(.01,1.65,-6.8);
    this.mount.name='weaponMount:0';
    scene.add(this.mount);
    this.mount.position.set(.202,1.44,-.238);
    this.mount.rotation.set(-.043,.039,0,'YXZ');
    if (this.mode==='inspect') {
      this.mount.position.set(0,1.36,0);
      this.mount.rotation.set(0,0,0);
      camera.position.set(1.16,1.59,.264);
      camera.lookAt(0,1.4,-.188);
      camera.fov=33;
      camera.updateProjectionMatrix();
    }
    this.fog=new T.FogExp2(0xc3c1b8,.011);
    scene.fog=this.fog;
    this.hemi=new T.HemisphereLight(0xdceaff,0xa0907b,1.66);
    this.sun=new T.DirectionalLight(0xffe1b4,3.13);
    this.sun.position.set(-12,15,8);
    this.sun.target.position.set(0,0,-6);
    this.sun.castShadow=true;
    Object.assign(this.sun.shadow.camera,{left:-16,right:16,top:15,bottom:-15,near:1,far:65});
    this.sun.shadow.mapSize.set(1536,1536);
    this.sun.shadow.bias=-.00023;
    this.sun.shadow.normalBias=.018;
    ctx.renderer.shadowMap.enabled=true;
    ctx.renderer.shadowMap.type=T.PCFShadowMap;
    scene.add(this.hemi,this.sun,this.sun.target);
    const sphere=new T.SphereGeometry(240,32,36);
    const colors=new T.BufferAttribute(new Float32Array(sphere.attributes.position.count*3),3);
    sphere.setAttribute('color',colors);
    this.sky=new T.Mesh(sphere,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,fog:false,depthWrite:false}));
    scene.add(this.sky);
    const texture=new Uint8Array(512*512*4);
    for (let i=0;i<512*512;i++) {
      const x=i%512, y=i>>9;
      const s=148+44*r.signed()+13*Math.sin(x/17+Math.cos(y/7))+11*Math.cos(y/5+Math.cos(x/4));
      texture[i*4]=texture[i*4+1]=texture[i*4+2]=s; texture[i*4+3]=255;
    }
    const tex=new T.DataTexture(texture,512,512);
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.repeat.set(52,52);
    tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
    this.ground=new T.MeshStandardMaterial({map:tex,bumpMap:tex,bumpScale:.017,color:0x9a8d7c});
    const floor=new T.Mesh(new T.PlaneGeometry(300,300),this.ground);
    floor.rotation.x=-Math.PI/2; floor.receiveShadow=true;
    scene.add(floor);
    const unit=new T.BoxGeometry();
    const materials=new Map<number,T.MeshStandardMaterial>();
    const box=(parent:T.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,c:number)=>{
      if (!materials.has(c)) materials.set(c,new T.MeshStandardMaterial({color:c}));
      const mesh=new T.Mesh(unit,materials.get(c));
      mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.castShadow=mesh.receiveShadow=true;
      parent.add(mesh);
      return mesh;
    };
    const berms=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({flatShading:true}),140);
    const temp=new T.Object3D(), tint=new T.Color();
    for (let i=0;i<140;i++) {
      const a=i*2.39996, dist=35+r.next()*87;
      temp.position.set(Math.cos(a)*dist,-2,Math.sin(a)*dist);
      temp.scale.set(9+r.next()*24,5+dist*.116*r.next(),12);
      temp.rotation.y=a; temp.updateMatrix();
      berms.setMatrixAt(i,temp.matrix);
      berms.setColorAt(i,tint.setHex(0x756d52).multiplyScalar(.6+r.next()*.4));
    }
    scene.add(berms);
    for (let i=0;i<SURFACES.length;i++) {
      const x=(i-10)*1.05;
      box(scene,x,.7,-10,.077,1.4,.077,0x735637);
      const panel=box(scene,x,1.48,-10,.934,1.71,.11,TINT[SURFACES[i]]);
      if (SURFACES[i]==='plate'||SURFACES[i]==='metal'||SURFACES[i]==='mail') {
        panel.material.metalness=.49; panel.material.roughness=.33;
      }
      for (const y of [.69,2.27]) box(scene,x,y,-9.933,.934,.054,.014,0x514a40);
      box(scene,x,.07,-10,.61,.14,.54,0x494237);
    }
    for (let i=0;i<3;i++) {
      const armor=new T.Group();
      armor.position.set((i-1)*2.39,0,-5.55-Math.abs(i-1)*1.5);
      const metal=new T.MeshStandardMaterial({color:0x777c7c,metalness:.54,roughness:.38});
      const body=new T.Mesh(new T.CylinderGeometry(.344,.226,.78,9),metal);
      body.scale.z=.61; body.position.y=1.14;
      const head=new T.Mesh(new T.CapsuleGeometry(.171,.081,5,16),metal);
      head.position.y=1.718;
      body.castShadow=head.castShadow=true;
      armor.add(body,head);
      const rim=new T.Mesh(new T.CylinderGeometry(.18,.18,.034,24),metal);
      rim.position.y=1.768;
      armor.add(rim);
      for (const y of [1.01,1.104,1.198]) {
        const band=new T.Mesh(new T.CylinderGeometry(.286+(y-1)*.15,.29+(y-1)*.15,.039,12),metal);
        band.position.y=y; band.scale.z=.662;
        armor.add(band);
      }
      box(armor,0,1.738,.157,.285,.037,.025,0x100e0c);
      box(armor,0,.428,0,.11,.85,.1,0x674d36);
      box(armor,0,.08,0,.8,.16,.49,0x584739);
      for (const side of [-1,1]) {
        const arm=box(armor,.343*side,1.321,0,.19,.328,.32,0x464947);
        arm.rotation.z=side*.29;
      }
      scene.add(armor);this.targets.push(armor);
    }
    this.wall.position.set(-3.83,0,-5.04);
    for (let i=0;i<13;i++) box(this.wall,i*.189,1.194,0,.18,2.39,.098,i%2?0x835334:0x9c6e42);
    for (const y of [.43,1.91]) box(this.wall,1.14,y,.067,2.64,.142,.083,0x65412c);
    for (const child of this.wall.children) {
      const plank=child as T.Mesh<T.BoxGeometry,T.MeshStandardMaterial>;
      const grain=tex.clone();
      grain.repeat.set(.31,.03);
      plank.material.map=grain;
      plank.material.bumpMap=grain;
      plank.material.bumpScale=.012;
    }
    scene.add(this.wall);
    const lines=new T.BufferAttribute(new Float32Array(1100*6),3);
    for (let i=0;i<lines.count;i+=2) {
      const x=r.signed()*8,y=r.next()*11,z=-r.next()*14;
      lines.setXYZ(i,x,y,z);lines.setXYZ(i+1,x+.009,y-.103,z);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',lines);
    this.rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xbbd8eb,transparent:true,opacity:.095,depthWrite:false}));
    this.rain.frustumCulled=false;
    scene.add(this.rain);
    this.weather(ctx.params.get('light')||'day');
    if (this.mode!=='inspect') {
      this.combat.fx.ignite([-13,0,-33],2.8,120,51);
      this.combat.fx.ignite([13,0,-52],3.6,120,66);
      for (let i=0;i<180;i++) this.combat.fx.update(1/15);
    }
    if(this.mode==='army') {
      this.player.stance='dead';
      camera.position.set(.56,1.62,.7);camera.lookAt(0,1.42,-5.6);
      const lamp=new T.PointLight(0xffb657,22,5);
      lamp.position.set(2.4,2.21,-5.9);
      const bulb=new T.Mesh(new T.SphereGeometry(.062),new T.MeshBasicMaterial({color:0xffdb82}));
      bulb.position.copy(lamp.position);
      scene.add(lamp,bulb);
      this.combat.specialists.blackout.add(off=>lamp.visible=bulb.visible=!off);
    }
    window.addEventListener('keydown',e=>{
      if (e.code==='KeyE') this.special(ABILITIES[++this.ability%ABILITIES.length]);
      if (e.code==='Space') this.fire();
      if (e.code==='KeyR') this.player.reloading=!this.player.reloading;
      if (e.code==='KeyB') this.blast(this.serial++%6);
      if (e.code==='KeyV') this.volley();
      if (e.code==='KeyX') this.breakWall();
      if (e.code==='KeyP') this.auto=!this.auto;
      if (e.code==='ArrowRight'||e.code==='ArrowLeft') {
        this.player.weapon=WEAPONS[(WEAPONS.indexOf(this.player.weapon)+(e.code==='ArrowRight'?1:18))%19];
      }
    });
  }

  weather(light:string) {
    const night=light==='night', rain=light==='rain';
    const env=this.ctx.environment;
    env.hour=night?22:13;
    env.weather=rain?'rain':'clear';env.wetness=rain?1:0;env.wind=[2.9,0,.41];
    this.hemi.intensity=night?.28:rain?1.72:1.47;
    this.sun.intensity=night?.29:rain?.54:3.26;
    this.sun.color.setHex(night?0x7799ef:rain?0xc3d4de:0xffe7bf);
    this.ground.roughness=rain?.29:.91;
    this.ground.color.setHex(rain?0x625f59:0x968775);
    this.fog.color.setHex(night?0x192338:rain?0x87919b:0xd1cbb8);
    this.fog.density=rain?.031:.012;
    if (this.rain) this.rain.visible=rain;
    const a=this.sky.geometry.attributes, col=new T.Color();
    for (let i=0;i<a.position.count;i++) {
      col.copy(this.fog.color).lerp(new T.Color(night?0x020411:rain?0x4d5c6b:0x38628c),Math.min(1,Math.max(0,a.position.getY(i)/152)**.52));
      a.color.setXYZ(i,col.r,col.g,col.b);
    }
    a.color.needsUpdate=true;
  }

  fire() {
    const shot=this.shot;
    shot.weapon=this.player.weapon;
    shot.seed=++this.serial*9871;
    this.combat.handle(shot);
    if (this.mode==='inspect') return;
    const dummy=(++this.shots%3)===0;
    const i=dummy?10:this.surfaceIndex++%SURFACES.length;
    this.hit.surface=dummy?'plate':SURFACES[i];
    this.hit.seed=shot.seed+1;
    this.hit.energy=WEAPON_STATS[shot.weapon].damage;
    const plate=dummy;
    impact[0]=plate?0:(i-10)*1.05;
    impact[1]=plate?1.2:1.48;
    impact[2]=plate?-5.31:-9.92;
    this.combat.handle(this.hit);
    if (plate) this.combat.handle(this.plateHit);
  }

  volley() {
    const r=this.random;
    for (let i=0;i<144;i++) {
      this.combat.handle({type:'projectile',kind:i%7?'arrow':'bolt',id:i,origin:[r.signed()*12,5+r.next()*5,-28-r.next()*11],
        velocity:[r.signed()*2,2+r.next()*2,19+r.next()*6]});
    }
    for (const kind of ['firePot','boulder'] as const)
      this.combat.handle({type:'projectile',kind,id:kind==='firePot'?601:602,origin:[kind==='firePot'?3:-3,6,-27],velocity:[0,3,13]});
  }

  breakWall() {
    if (!this.wall.visible) return;
    this.wall.visible=false;
    this.combat.handle({type:'panelBreak',building:0,panel:0,point:[-2.69,1,-5],impulse:[0,2,2],seed:798});
  }

  blast(i:number) {
    const kind=blasts[i];
    this.combat.handle({type:'explosion',kind,radius:kind==='propane'?5:4,
      position:kind==='firework'?[0,8,-30]:[i%2?-1.7:1.48,.26,-7.43],seed:9139+this.serial++});
  }

  special(kind:Ability) {
    const from:Vec3=[-1.77,1.42,-6.2], to:Vec3=[1.2,1.06,-2.54];
    switch(kind) {
      case 'burst':case 'siphon':to[1]=.18;break;
      case 'falcon':from[1]=3.85;to[1]=1.32;break;
      case 'hook':from[1]=.93;to[1]=1.62;break;
      case 'grapple':from[0]=1.66;from[2]=-2.8;to[0]=-2.58;to[1]=2.43;to[2]=-5;break;
      case 'pavise':from[0]=0;from[1]=0;from[2]=-4.92;to[0]=0;break;
      case 'mirror':case 'snuff':from[0]=2.4;from[1]=2.21;from[2]=-5.9;break;
      case 'censer':from[0]=0;from[1]=1;from[2]=-4.86;break;
      case 'sap':to[0]=-2.13;to[1]=.11;to[2]=-4.84;break;
      case 'looted':from[0]=.4;from[2]=-5.16;to[0]=.4;to[2]=.5;break;
    }
    this.combat.specialists.play(kind,from,to,++this.serial*7013);
  }

  react(id:number,scale=1) {
    if (this.targets[id]) this.targets[id].rotation.x=-.174*scale;
  }

  update(dt:number) {
    this.clock+=dt;
    for (const target of this.targets) target.rotation.x*=Math.exp(-dt*8);
    if (this.rain?.visible) {
      const a=this.rain.geometry.attributes.position;
      for (let i=0;i<a.count;i+=2) {
        let y=a.getY(i)-dt*16;
        if (y<0) y+=11;
        a.setY(i,y);a.setY(i+1,y-.103);
      }
      a.needsUpdate=true;
    }
    if (!this.auto) return;
    if (this.mode==='army') {
      if(this.clock>=this.next) {
        this.special(ABILITIES[++this.ability%ABILITIES.length]);
        this.next=this.clock+2.7;
      }
      return;
    }
    if (this.mode==='inspect') {
      const ix=Math.floor(this.clock/5);
      if (!this.fixed) this.player.weapon=WEAPONS[ix%WEAPONS.length];
      this.player.reloading=(this.clock%5)>2 && (this.clock%5)<2+WEAPON_STATS[this.player.weapon].reload.reduce((n,s)=>n+s.ticks,0)/TICK_RATE;
    }
    if (this.clock>=this.next && !this.player.reloading) {
      this.fire();
      this.next=this.clock+(this.mode==='heavy'?.071:this.mode==='inspect'?.83:.31);
    }
    if (this.mode==='inspect') return;
    const heavy=this.mode==='heavy';
    const blast=Math.floor(this.clock/(heavy?1.05:3.6));
    const volley=Math.floor(this.clock/(heavy?2:6));
    if (volley!==this.lastVolley) { this.lastVolley=volley; this.volley(); }
    if (blast!==this.lastBlast) {
      this.lastBlast=blast;
      this.blast(this.ctx.environment.hour===22 && blast%2===0?5:blast%6);
    }
    if (this.clock>2.4) this.breakWall();
  }
}
