import bpy, math, random
from mathutils import Vector, Matrix, noise
FPS=12
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene
    s.render.engine='CYCLES'
    c=s.cycles; c.device='CPU'; c.samples=20; c.use_adaptive_sampling=True; c.adaptive_threshold=0.05
    c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'
    c.max_bounces=5; c.diffuse_bounces=2; c.glossy_bounces=2; c.transmission_bounces=4; c.transparent_max_bounces=6
    c.caustics_reflective=False; c.caustics_refractive=False
    s.render.use_persistent_data=True
    s.render.fps=FPS
    s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True
    return s
def srgb(h):
    h=h.lstrip('#'); v=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(((x/12.92) if x<=0.04045 else ((x+0.055)/1.055)**2.4) for x in v)+(1,)
def world(col,strength=1.0):
    n=bpy.context.scene.world.node_tree.nodes['Background']; n.inputs[0].default_value=srgb(col); n.inputs[1].default_value=strength
_m={}
def mat(name,col,rough=.55,metal=0,sss=0,sheen=0,emit=0,trans=0,coat=0,spec=.5):
    if name in _m:
        try:
            _m[name].name; return _m[name]
        except ReferenceError: pass
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=srgb(col); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    b.inputs['Specular IOR Level'].default_value=spec
    if sss:
        b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Radius'].default_value=(.12,.05,.03); b.inputs['Subsurface Scale'].default_value=.4
    if sheen: b.inputs['Sheen Weight'].default_value=sheen; b.inputs['Sheen Roughness'].default_value=.4
    if trans: b.inputs['Transmission Weight'].default_value=trans; b.inputs['IOR'].default_value=1.33
    if coat: b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.1
    if emit: b.inputs['Emission Color'].default_value=srgb(col); b.inputs['Emission Strength'].default_value=emit
    _m[name]=m; return m
def clear(): _m.clear()
def link(o,m=None,parent=None,smooth=True):
    if m is not None:
        o.data.materials.clear(); o.data.materials.append(m)
    if smooth and hasattr(o.data,'polygons'):
        for p in o.data.polygons: p.use_smooth=True
    if parent: o.parent=parent
    return o
def sph(loc,r,m,scale=(1,1,1),seg=32,rot=(0,0,0),parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=seg//2,radius=r,location=loc,rotation=rot); o=bpy.context.object; o.scale=scale; return link(o,m,parent)
def cyl(loc,r,h,m,rot=(0,0,0),parent=None,bev=.0,v=48,r2=None):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(vertices=v,radius=r,depth=h,location=loc,rotation=rot)
    else: bpy.ops.mesh.primitive_cone_add(vertices=v,radius1=r,radius2=r2,depth=h,location=loc,rotation=rot)
    o=bpy.context.object
    if bev: 
        b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=4; b.limit_method='ANGLE'; b.angle_limit=.6
    link(o,m,parent)
    n=o.modifiers.new('w','WEIGHTED_NORMAL') if bev else None
    return o
def box(loc,size,m,rot=(0,0,0),parent=None,bev=.02,seg=4):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot); o=bpy.context.object; o.scale=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=seg
    link(o,m,parent); 
    if bev: o.modifiers.new('w','WEIGHTED_NORMAL')
    return o
def tor(loc,R,r,m,rot=(0,0,0),parent=None,scale=(1,1,1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,location=loc,rotation=rot,major_segments=64,minor_segments=16); o=bpy.context.object; o.scale=scale; return link(o,m,parent)
def curve(pts,r,m,parent=None,taper=None):
    cu=bpy.data.curves.new('c','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=6; cu.use_fill_caps=True
    sp=cu.splines.new('NURBS'); sp.points.add(len(pts)-1)
    for i,p in enumerate(pts):
        sp.points[i].co=(*p,1); sp.points[i].radius=(taper[i] if taper else 1)
    sp.use_endpoint_u=True; sp.order_u=min(4,len(pts)); sp.resolution_u=12
    o=bpy.data.objects.new('curve',cu); bpy.context.collection.objects.link(o); cu.materials.append(m)
    if parent: o.parent=parent
    return o
def grid(fn,nu,nv,m,closed_u=False,parent=None,sub=1,solid=0):
    vs=[];fs=[]
    for j in range(nv):
        for i in range(nu): vs.append(fn(i/(nu if closed_u else nu-1),j/(nv-1)))
    for j in range(nv-1):
        for i in range(nu if closed_u else nu-1):
            a=j*nu+i; b=j*nu+(i+1)%nu; fs.append((a,b,b+nu,a+nu))
    me=bpy.data.meshes.new('g'); me.from_pydata(vs,[],fs); o=bpy.data.objects.new('g',me); bpy.context.collection.objects.link(o)
    if solid: s=o.modifiers.new('s','SOLIDIFY'); s.thickness=solid; s.offset=0
    if sub: s=o.modifiers.new('ss','SUBSURF'); s.levels=sub; s.render_levels=sub
    return link(o,m,parent)
def empty(loc=(0,0,0),parent=None,name='e'):
    o=bpy.data.objects.new(name,None); bpy.context.collection.objects.link(o); o.location=loc
    if parent: o.parent=parent
    return o
def area(loc,target,size,power,col='#ffffff',sy=None):
    d=bpy.data.lights.new('l','AREA'); d.energy=power; d.size=size; d.color=srgb(col)[:3]
    if sy: d.shape='RECTANGLE'; d.size_y=sy
    o=bpy.data.objects.new('l',d); bpy.context.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def spot(loc,target,power,angle=40,col='#ffffff',blend=.5,r=.1):
    d=bpy.data.lights.new('l','SPOT'); d.energy=power; d.spot_size=math.radians(angle); d.spot_blend=blend; d.color=srgb(col)[:3]; d.shadow_soft_size=r
    o=bpy.data.objects.new('l',d); bpy.context.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def point(loc,power,col='#ffffff',r=.1):
    d=bpy.data.lights.new('l','POINT'); d.energy=power; d.color=srgb(col)[:3]; d.shadow_soft_size=r
    o=bpy.data.objects.new('l',d); bpy.context.collection.objects.link(o); o.location=loc; return o
def camera(name,loc,target,lens=50,fstop=2.8,focus=None,dof=True):
    d=bpy.data.cameras.new(name); d.lens=lens; d.sensor_fit='VERTICAL' ; d.sensor_height=24
    o=bpy.data.objects.new(name,d); bpy.context.collection.objects.link(o)
    aim(o,loc,target)
    d.dof.use_dof=dof; d.dof.aperture_fstop=fstop; d.dof.focus_distance=(Vector(focus or target)-Vector(loc)).length
    return o
def aim(o,loc,target,roll=0):
    o.location=loc; q=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y'); o.rotation_euler=q.to_euler(); 
    if roll: o.rotation_euler.rotate_axis('Z',roll)
def smooth(x): x=max(0,min(1,x)); return x*x*(3-2*x)
def out(x): x=max(0,min(1,x)); return 1-(1-x)**3
def render(cam,frames,path,w,h,anim,samples=None,start=0):
    s=bpy.context.scene; s.camera=cam; s.render.resolution_x=w; s.render.resolution_y=h; s.render.resolution_percentage=100
    s.render.image_settings.file_format='PNG'
    if samples: s.cycles.samples=samples
    import os,time
    for f in frames:
        p=f'{path}/{f:03d}.png'
        if os.path.exists(p): continue
        t=time.time(); anim(f/FPS,f); bpy.context.view_layer.update()
        s.render.filepath=p; bpy.ops.render.render(write_still=True)
        print('FRAME',path.split('/')[-1],f,round(time.time()-t,1),flush=True)
