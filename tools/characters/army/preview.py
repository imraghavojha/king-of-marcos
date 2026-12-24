"""Pictures of finished parts on a figure, drawn by Blender on the processor. A look at form and folds, not at the game's materials.
blender -b --factory-startup --python preview.py -- OUT.png yaw=25/180,h=2.0,y=0.92,res=620 part+part+h:head [next figure ...]
yaw: one picture per angle, 180 is from behind. h and y: height of the frame and of its middle, in metres.
flat=1: black shapes on white, to judge an outline. lod=0..3: the parts as pack.mjs leaves them (run it first), not as modelled.
In a figure, p:walk@0.2~pole:slope puts it into a pose (see posing.py, with ~ for +), and c:field=.3/.02/.02 changes a colour of that figure."""
import bpy,numpy as np,sys,os
from mathutils import Vector
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))) # ARMY_CACHE points at the build cache, as for run.py
bpy.ops.wm.read_factory_settings(use_empty=True)
import kitlib as K
import posing
args=sys.argv[sys.argv.index('--')+1:]; out=args[0]; opts=dict(a.split('=') for a in args[1].split(',')) ; outfits=[a.split('+') for a in args[2:]]
sc=bpy.context.scene
COL=dict(white=(.7,.66,.55),field=(.32,.03,.025),cloth=(.33,.27,.18),under=(.12,.09,.06),leather=(.09,.045,.02),metal=(.55,.55,.56),skin=(.6,.38,.28),hair=(.04,.025,.015),wood=(.2,.11,.05),gold=(.75,.5,.18),dark=(.012,.012,.012),coat=(.06,.03,.015),signRed=(.5,.02,.02),signYellow=(.75,.45,.02),signWhite=(.75,.75,.72),rope=(.4,.3,.17),green=(.06,.12,.05),blood=(.25,.01,.01))
own={}
def packed(name,lod):
    """One level of a part out of <cache>/packed, unpacked the way PACK.md describes."""
    import json
    raw=open(K.CACHE/'packed'/(name+'.bin'),'rb').read(); head=json.loads(raw[:1024]); n=head['vertexCount']; w=np.frombuffer(raw,'<u4',n*6,1024).reshape(-1,6); at=1024+n*24*(2 if head['morph'] else 1)+2*sum(head['lods'][:lod]); tri=np.frombuffer(raw,'<u2',head['lods'][lod],at).astype(int).reshape(-1,3)
    u=lambda v: (v/65535*2-1)*3.2768; p=np.stack([u(w[:,0]&65535),u(w[:,0]>>16),u(w[:,1]&65535)],1); o=np.stack([(w[:,1]>>16)&255,w[:,1]>>24],1)/255*2-1; z=1-abs(o).sum(1); t=np.clip(-z,0,None)[:,None]; o=o-np.where(o>=0,1,-1)*t; nn=np.column_stack([o,z])
    b=np.stack([(w[:,3]>>s)&255 for s in (0,8,16,24)],1); bw=np.stack([(w[:,4]>>s)&255 for s in (0,8,16,24)],1)/255; uv=np.frombuffer(w[:,2].tobytes(),'<f2').reshape(-1,2).astype(float); return dict(p=p,n=nn/np.linalg.norm(nn,axis=1,keepdims=True),uv=uv,tri=tri,bi=b,bw=bw,mat=(w[:,5]>>16)&31,slot=(w[:,5]>>21)&31)
def mat(m,s):
    k=f'{m}/{s}/{own.get(s)}'
    if k in bpy.data.materials: return bpy.data.materials[k]
    x=bpy.data.materials.new(k); x.use_nodes=True; nt=x.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*own.get(s,COL[s]),1)
    if opts.get('flat'):
        e=nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=(0,0,0,1); nt.links.new(e.outputs[0],nt.nodes['Material Output'].inputs[0]); return x
    metal=m in('mail','steel','iron','brass'); b.inputs['Metallic'].default_value=1.0*metal; b.inputs['Roughness'].default_value=dict(steel=.32,iron=.45,mail=.42,brass=.3,glass=.05,leather=.55,paint=.5,sign=.35).get(m,.85)
    if m=='mail':
        uv=nt.nodes.new('ShaderNodeUVMap'); v=nt.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=130; v.inputs['Randomness'].default_value=.15; nt.links.new(uv.outputs[0],v.inputs['Vector']); bu=nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=1; bu.inputs['Distance'].default_value=.004; nt.links.new(v.outputs['Distance'],bu.inputs['Height']); nt.links.new(bu.outputs[0],b.inputs['Normal'])
        r=nt.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value=.2; r.inputs[2].default_value=.65; r.inputs[3].default_value=.5; r.inputs[4].default_value=.03; nt.links.new(v.outputs['Distance'],r.inputs[0]); c=nt.nodes.new('ShaderNodeCombineColor'); [nt.links.new(r.outputs[0],c.inputs[i]) for i in range(3)]; nt.links.new(c.outputs[0],b.inputs['Base Color'])
    return x
def add(p,tri,n,off,mi=None,mats=None,name='o',yaw=0):
    c,s=np.cos(yaw),np.sin(yaw); R=np.array([[c,0,s],[0,1,0],[-s,0,c]]); p=p@R.T; 
    me=bpy.data.meshes.new(name); q=np.stack([p[:,0],-p[:,2],p[:,1]],1)+off; me.from_pydata(q.tolist(),[],tri.tolist())
    for m in mats: me.materials.append(m)
    if mi is not None: me.polygons.foreach_set('material_index',mi)
    me.polygons.foreach_set('use_smooth',[True]*len(tri))
    if n is not None:
        n=n@R.T; nn=np.stack([n[:,0],-n[:,2],n[:,1]],1); me.normals_split_custom_set_from_vertices(nn.tolist())
    o=bpy.data.objects.new(name,me); sc.collection.objects.link(o); return o
hd=np.load(K.CACHE/'heads.npz'); names=list(hd['names']); hs=(K.FGROUPS=='body')&(K.REF[K.FACES[:,0],1]>1.40)&(abs(K.REF[K.FACES[:,0],0])<.17)
step=float(opts.get('step',.95)); yaws=[float(y) for y in opts.get('yaw','25').split('/')]
i=0
for oi,o in enumerate(outfits):
  for y in yaws:
    off=np.array([i*step,0,0]); i+=1; yr=np.radians(y); own.clear(); own.update({q[2:].split('=')[0]:tuple(map(float,q.split('=')[1].split('/'))) for q in o if q.startswith('c:')}); pose=next((posing.pose(q[2:].replace('~','+')) for q in o if q.startswith('p:')),posing.pose('rest')); top=np.argsort(-K.WEIGHTS,1)[:,:4]; topw=np.take_along_axis(K.WEIGHTS,top,1); topw/=topw.sum(1,keepdims=True)
    for part in o:
        if part[:2] in ('p:','c:'): continue
        if part.startswith('h:'):
            v=hd[part[2:]+'/base']; v=posing.bend(v,top,topw,pose); t=K.tris_of(K.FACES[hs]); add(v,t,None,off,mats=[mat('skin','skin')],yaw=yr); e=hd[part[2:]+'/eyes']; e=posing.bend(e,np.full((len(e),1),K.INDEX['head']),np.ones((len(e),1)),pose); f=hd['acc/eyes/f']; add(e,K.tris_of(f),None,off,mats=[mat('eye','white')],yaw=yr); continue
        d=np.load(K.OUT/(part+'.npz')) if 'lod' not in opts else packed(part,int(opts['lod'])); dp,dn=posing.bend(d['p'],d['bi'],d['bw'],pose,d['n']); ms=d['mat'].astype(int)*100+d['slot']; u,inv=np.unique(ms,return_inverse=True)
        add(dp,d['tri'],dn,off,inv[d['tri'][:,0]],[mat(K.MATS[k//100],K.SLOTS[k%100]) for k in u],part,yr)
n=i
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; h=float(opts.get('h',2.0)); cy=float(opts.get('y',.92)); W=n*step; res=float(opts.get('res',620)); cam.ortho_scale=max(W,h); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co
co.location=((n-1)*step/2,8,cy+float(opts.get('up',.6))); co.rotation_euler=(Vector(((n-1)*step/2,0,cy))-co.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.mesh.primitive_plane_add(size=60); bpy.context.object.hide_render=bool(opts.get('flat')); gm=bpy.data.materials.new('g'); gm.use_nodes=True; gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.12,.11,.1,1); bpy.context.object.data.materials.append(gm)
def light(rot,e,a):
    l=bpy.data.lights.new('l','SUN'); l.energy=e; l.angle=a; q=bpy.data.objects.new('l',l); q.rotation_euler=rot; sc.collection.objects.link(q)
light((np.radians(-50),0,np.radians(35)),4,.02); light((np.radians(-65),0,np.radians(-120)),1.5,.3)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; g=nt.nodes.new('ShaderNodeTexSky'); 
nt.nodes['Background'].inputs[0].default_value=(.45,.52,.62,1); nt.nodes['Background'].inputs[1].default_value=.7
if opts.get('flat'): nt.nodes['Background'].inputs[0].default_value=(1,1,1,1); nt.nodes['Background'].inputs[1].default_value=1
sc.render.engine='CYCLES'; sc.cycles.samples=int(opts.get('s',20)); sc.cycles.use_denoising=True; sc.cycles.device='CPU'; sc.render.threads_mode='FIXED'; sc.render.threads=int(opts.get('threads',3)); sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'
sc.render.resolution_x=int(res*W/h); sc.render.resolution_y=int(res); sc.render.filepath=out; sc.render.image_settings.file_format='JPEG'; bpy.ops.render.render(write_still=True)
