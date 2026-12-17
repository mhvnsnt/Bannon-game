import bpy, json, math, os, sys
from mathutils import Vector, Matrix
GUIDES=json.load(open('/home/hatch/workspace/bannon/endo-wave2/guides.json'))
OUT=os.path.expanduser('~/workspace/bannon/endo-wave2/frames')
FLOOR=1.0
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=1
scene.cycles.max_bounces=0
scene.cycles.use_adaptive_sampling=False
scene.cycles.use_denoising=False
scene.cycles.device='CPU'
scene.render.resolution_x=640; scene.render.resolution_y=360
try:
    scene.eevee.taa_render_samples=1; scene.eevee.use_shadow=False
except Exception as e: print('eevee opts',e)
scene.render.film_transparent=False
world=bpy.data.worlds.new('W'); scene.world=world
world.use_nodes=True; world.node_tree.nodes['Background'].inputs[0].default_value=(0.02,0.03,0.06,1)
world.node_tree.nodes['Background'].inputs[1].default_value=0.6
# arena (real 2K26 GLB, phone LOD as in game capture route)
_before=set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=os.path.expanduser('~/workspace/bannon/endo-wave2/arena2k26_lod.glb'))
ARENA_OBJS=[o for o in bpy.data.objects if o not in _before]
# ring (game adds ring over arena; standard 6.1m ring, mat top z=FLOOR)
def box(name,loc,scale,color):
    bpy.ops.mesh.primitive_cube_add(location=loc); o=bpy.context.object; o.name=name; o.dimensions=scale
    m=bpy.data.materials.new(name); m.use_nodes=True
    m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*color,1)
    m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=0.9
    o.data.materials.append(m); return o
box('RingMat',(0,0,FLOOR-0.06),(6.4,6.4,0.12),(0.75,0.78,0.82))
box('RingApron',(0,0,FLOOR-0.55),(6.9,6.9,0.9),(0.05,0.05,0.12))
def cyl(name,a,b,r,color):
    a,b=Vector(a),Vector(b); d=b-a
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=d.length,location=(a+b)/2)
    o=bpy.context.object; o.name=name
    o.rotation_mode='QUATERNION'; o.rotation_quaternion=Vector((0,0,1)).rotation_difference(d.normalized())
    m=bpy.data.materials.new(name); m.use_nodes=True
    bs=m.node_tree.nodes['Principled BSDF']; bs.inputs['Base Color'].default_value=(*color,1)
    if color==(0.2,1,0.3): bs.inputs['Emission Color'].default_value=(*color,1); bs.inputs['Emission Strength'].default_value=2.0
    o.data.materials.append(m); return o
for sx in(-1,1):
    for sy in(-1,1): cyl('Post',(sx*3.05,sy*3.05,FLOOR),(sx*3.05,sy*3.05,FLOOR+1.55),0.06,(0.6,0.05,0.05))
for h in(0.45,0.7,1.35):
    for a,b in [((-3.05,-3.05),(3.05,-3.05)),((-3.05,3.05),(3.05,3.05)),((-3.05,-3.05),(-3.05,3.05)),((3.05,-3.05),(3.05,3.05))]:
        cyl('Rope',(a[0],a[1],FLOOR+h),(b[0],b[1],FLOOR+h),0.025,(0.7,0.05,0.05))
# models (real game models)
def load_model(path):
    before=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    new=[o for o in bpy.data.objects if o not in before]
    arm=[o for o in new if o.type=='ARMATURE'][0]
    for o in new:
        if o.name.startswith('Icosphere'): o.hide_render=True
    return arm
armA=load_model(os.path.expanduser('~/workspace/bannon/endo-wave2/BANNON_rigged.glb'))
armB=load_model(os.path.expanduser('~/workspace/bannon/endo-wave2/VIPER.glb'))
# lights + camera
for loc,energy in [((0,-6,8),1200),((-6,4,7),700),((6,4,7),700)]:
    ld=bpy.data.lights.new('L','POINT'); ld.energy=energy
    lo=bpy.data.objects.new('L',ld); lo.location=loc; scene.collection.objects.link(lo)
cam_data=bpy.data.cameras.new('Cam'); cam=bpy.data.objects.new('Cam',cam_data)
scene.collection.objects.link(cam); scene.camera=cam; cam_data.lens=32
def look(cam,pos,tgt):
    cam.location=pos
    cam.rotation_euler=(Vector(tgt)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
# guide -> world: x fwd, y up, z right
def g2w(p,ax,ay,yaw=0.0):
    lx,lz=p[0],-p[2]; c,s=math.cos(yaw),math.sin(yaw)
    return Vector((ax+lx*c-lz*s, ay+lx*s+lz*c, FLOOR+p[1]))
def interp(fr,side,t):
    i=0
    while i<len(fr)-2 and fr[i+1]['t']<t: i+=1
    A,B=fr[i],fr[min(i+1,len(fr)-1)]
    a,b=A[side],B.get(side,A[side])
    u=max(0,min(1,(t-A['t'])/(B['t']-A['t']))) if B['t']>A['t'] else 0
    return {k:[a[k][j]+(b[k][j]-a[k][j])*u for j in range(3)] for k in a}
BONES=[('mixamorig:Hips','pelvis','chest'),('mixamorig:Spine','pelvis','chest'),
 ('mixamorig:Spine1','pelvis','chest'),('mixamorig:Spine2','pelvis','chest'),
 ('mixamorig:Neck','chest','head'),('mixamorig:Head','chest','head'),
 ('mixamorig:LeftShoulder','chest','shL'),('mixamorig:LeftArm','shL','elL'),
 ('mixamorig:LeftForeArm','elL','haL'),('mixamorig:LeftHand','haL',None),
 ('mixamorig:RightShoulder','chest','shR'),('mixamorig:RightArm','shR','elR'),
 ('mixamorig:RightForeArm','elR','haR'),('mixamorig:RightHand','haR',None),
 ('mixamorig:LeftUpLeg','hipL','kneeL'),('mixamorig:LeftLeg','kneeL','footL'),
 ('mixamorig:LeftFoot','footL',None),
 ('mixamorig:RightUpLeg','hipR','kneeR'),('mixamorig:RightLeg','kneeR','footR'),
 ('mixamorig:RightFoot','footR',None)]
FRAC={'mixamorig:Spine':0.15,'mixamorig:Spine1':0.45,'mixamorig:Spine2':0.75,
 'mixamorig:Neck':0.35,'mixamorig:LeftShoulder':0.45,'mixamorig:RightShoulder':0.45}
PREV={'mixamorig:LeftHand':('elL','haL'),'mixamorig:RightHand':('elR','haR'),
 'mixamorig:LeftFoot':('kneeL','footL'),'mixamorig:RightFoot':('kneeR','footR')}
def pose(arm,gj,ax,ay,yaw=0.0,sell=None,t=0.0):
    W={k:g2w(v,ax,ay,yaw) for k,v in gj.items()}
    if sell:
        ramp=max(0,min(1,(t-sell.get('contactT',0.35))/0.45)); ramp=ramp*ramp*(3-2*ramp)
        if ramp>0:
            pv=W['pelvis']; ang=math.radians(sell.get('yawDeg',0))*ramp
            ca,sa=math.cos(ang),math.sin(ang); sl=sell.get('slide',0)*ramp
            fwd=Vector((math.cos(yaw),math.sin(yaw),0))
            for k in W:
                d=W[k]-pv
                W[k]=pv+Vector((d.x*ca-d.y*sa,d.x*sa+d.y*ca,d.z))+fwd*sl
    for name,src,dst in BONES:
        pb=arm.pose.bones.get(name)
        if not pb: continue
        head=W[src].copy()
        if name in FRAC: head=W[src].lerp(W[dst],FRAC[name])
        if dst: aim=W[dst]
        else:
            a,b=PREV[name]; aim=W[b]+(W[b]-W[a])
        y=(aim-head)
        if y.length<1e-5: y=Vector((0,0,1))
        y.normalize()
        ref=Vector((0,0,1)) if abs(y.z)<0.9 else Vector((1,0,0))
        x=ref.cross(y).normalized(); z=x.cross(y).normalized()
        m=Matrix(((x.x,y.x,z.x,head.x),(x.y,y.y,z.y,head.y),(x.z,y.z,z.z,head.z),(0,0,0,1)))
        pb.matrix=arm.matrix_world.inverted() @ m
    bpy.context.view_layer.update()
SEG=[('pelvis','chest'),('chest','head'),('chest','shL'),('shL','elL'),('elL','haL'),
 ('chest','shR'),('shR','elR'),('elR','haR'),('pelvis','hipL'),('hipL','kneeL'),('kneeL','footL'),
 ('pelvis','hipR'),('hipR','kneeR'),('kneeR','footR')]
skel_pool=[]
def skeleton(g,t,ax,ay,yaw=0.0):
    global skel_pool
    if not skel_pool:
        for i in range(28): skel_pool.append(cyl('Skel',(0,0,-50),(0,0,-49),0.02,(0.2,1,0.3)))
    idx=0
    for side in('a','d'):
        gj=interp(g['frames'],side,t)
        W={k:g2w(v,ax,ay,yaw) for k,v in gj.items()}
        for a,b in SEG:
            o=skel_pool[idx]; idx+=1
            A,B=W[a],W[b]; d=B-A
            o.location=(A+B)/2; o.scale=(1,1,d.length)
            o.rotation_mode='QUATERNION'
            o.rotation_quaternion=Vector((0,0,1)).rotation_difference(d.normalized())
# timeline: (label, guide, rate, hold, ax, ay, yaw, swap, sell, skeleton?)
TL=[('arena',None,1,1.6,-1.6,0,0,False,None,False),
 ('spear4','spear4',0.7,0.7,-1.6,0,0,False,None,False),
 ('clothesline14','clothesline14',0.7,0.7,-1.9,0.2,0,True,None,False),
 ('spear4-sell','spear4',0.85,0.7,-1.6,-0.3,0,False,{'yawDeg':22,'slide':0.4,'contactT':0.3},False),
 ('spear4-skeleton','spear4',0.6,0.7,-1.6,-1.15,0,False,None,True)]
FPS=24; frame=0; manifest=[]
test='--test' in sys.argv
for label,key,rate,hold,ax,ay,yaw,swap,sell,skel in TL:
    g=GUIDES[key] if key else GUIDES['spear4']
    dur=g['frames'][-1]['t']
    total=hold if key is None else dur/rate+hold
    n=int(total*FPS)
    manifest.append({'label':label,'start':frame,'frames':n,'guide':g['name'],'move_id':g['move_id']})
    for o in ARENA_OBJS: o.hide_render=(key is not None)
    for i in range(n):
        tt=0.0 if key is None else min(dur,(i/FPS)*rate)
        atk,dfn=(armB,armA) if swap else (armA,armB)
        pose(atk,interp(g['frames'],'a',tt),ax,ay,yaw)
        pose(dfn,interp(g['frames'],'d',tt),ax,ay,yaw,sell=sell,t=tt)
        if skel: skeleton(g,tt,ax,ay+2.3,yaw)
        elif skel_pool: skeleton(g,0,0,-50)
        # camera: wide for arena, broadcast close otherwise, slight push-in
        if key is None:
            u=i/max(1,n-1); look(cam,(0,-16+7*u,7-2.5*u),(0,0,FLOOR+0.8))
        else:
            cx=ax+1.1; look(cam,(cx,-4.7,3.3),(cx,ay,FLOOR+0.7))
        if test and not (label=='spear4' and 34<=i<=42): frame+=1; continue
        scene.render.filepath=os.path.join(OUT,f'f{frame:04d}.jpg')
        scene.render.image_settings.file_format='JPEG'; scene.render.image_settings.quality=88
        if os.path.exists(scene.render.filepath): frame+=1; continue
        bpy.ops.render.render(write_still=True)
        import time; print('RENDERED',frame,label,round(tt,2),round(time.time(),1),flush=True)
        frame+=1
        if test and i>=42: sys.exit(0)
json.dump(manifest,open(os.path.expanduser('~/workspace/bannon/endo-wave2/manifest.json'),'w'),indent=1)
print('DONE frames',frame,manifest)
