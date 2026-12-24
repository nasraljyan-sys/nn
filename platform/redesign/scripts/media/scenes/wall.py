"""Step 2 of the reel: the one continuous 3D take. It opens with the camera square on to the
episode, cut into upright strips that fill the frame exactly; the strips come apart, turn into
9:16 clips and the camera pulls back into a deep arc of them, drifts through it and settles in
front of one clip. Real lens blur, motion blur and a reflecting floor (Cycles, CPU).
usage: python wall.py <wide|tall> <first> <last> <clips dir> <episode dir> <out dir> <width> <height> <samples>
Frames are counted in the finished reel (24 fps). <clips dir> comes from reel_clips.py, <episode dir> from wide.py studio:reel|tall."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
import numpy as np, time
MODE,F0,F1,CLIPS,EPI,OUT,RW,RH,SMP=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4],sys.argv[5],sys.argv[6],int(sys.argv[7]),int(sys.argv[8]),int(sys.argv[9])
WIDE=MODE=='wide'; START,END=56,194; LENS=35; CW,CH=.9,1.6
N=4 if WIDE else 2; SW=(CH*1600/720/4) if WIDE else CW; FH=CH if WIDE else 2*CW*880/720   # strips fill the frame
D0=FH*LENS/24; WIN=(470/720) if WIDE else (533/880); D1=CH/WIN*LENS/24; DZ=0 if WIDE else .12
EPI0=int(os.environ.get('EPI0','50'))   # episode picture that belongs to reel frame 0
EPIN=max(int(x[:3]) for x in os.listdir(EPI))
ease=lambda x:(lambda x:x*x*x*(x*(6*x-15)+10))(max(0.,min(1.,x))); eout=lambda x:1-(1-max(0.,min(1.,x)))**4
s=reset(); s.view_settings.view_transform='Standard'; s.view_settings.look='None'; c=s.cycles; c.samples=SMP; c.adaptive_threshold=.02; c.max_bounces=3; c.glossy_bounces=2; c.diffuse_bounces=1; c.transparent_max_bounces=4
s.render.use_motion_blur=True; s.render.motion_blur_shutter=.55; world('#0c1430',1.0); s.render.use_persistent_data=False
# ---- one card material: episode slice (UV A) -> diagonal wipe -> clip (UV B), then distance haze
def cardmat(i):
    m=bpy.data.materials.new('card%d'%i); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); n=nt.nodes.new; l=nt.links.new
    ua=n('ShaderNodeUVMap'); ua.uv_map='A'; ub=n('ShaderNodeUVMap'); ub.uv_map='B'; ta=n('ShaderNodeTexImage'); tb=n('ShaderNodeTexImage'); ta.extension=tb.extension='EXTEND'; l(ua.outputs[0],ta.inputs[0]); l(ub.outputs[0],tb.inputs[0])
    sp=n('ShaderNodeSeparateXYZ'); l(ub.outputs[0],sp.inputs[0])
    def ma(op,a,b):
        k=n('ShaderNodeMath'); k.operation=op
        for q,v in enumerate((a,b)):
            if v is None: continue
            if isinstance(v,(int,float)): k.inputs[q].default_value=v
            else: l(v,k.inputs[q])
        return k.outputs[0]
    thr=n('ShaderNodeValue'); str_=n('ShaderNodeValue'); str_.outputs[0].default_value=1
    d=ma('SUBTRACT',ma('SUBTRACT',ma('MULTIPLY',sp.outputs[0],CW*.814),ma('MULTIPLY',sp.outputs[1],CH*.581)),thr.outputs[0])   # >0: the clip shows
    fac=ma('MINIMUM',ma('MAXIMUM',ma('MULTIPLY',d,160),0),1); mx=n('ShaderNodeMix'); mx.data_type='RGBA'; l(fac,mx.inputs['Factor']); l(ta.outputs[0],[x for x in mx.inputs if x.name=='A' and x.type=='RGBA'][0]); l(tb.outputs[0],[x for x in mx.inputs if x.name=='B' and x.type=='RGBA'][0])
    line=ma('MAXIMUM',ma('SUBTRACT',1,ma('MULTIPLY',ma('ABSOLUTE',d,None),70)),0); lm=n('ShaderNodeMix'); lm.data_type='RGBA'; l(line,lm.inputs['Factor']); l([x for x in mx.outputs if x.type=='RGBA'][0],[x for x in lm.inputs if x.name=='A' and x.type=='RGBA'][0]); [x for x in lm.inputs if x.name=='B' and x.type=='RGBA'][0].default_value=(.62,.74,1,1)
    hz=n('ShaderNodeMix'); hz.data_type='RGBA'; l(str_.outputs[0],hz.inputs['Factor']); [x for x in hz.inputs if x.name=='A' and x.type=='RGBA'][0].default_value=srgb('#0e1738'); l([x for x in lm.outputs if x.type=='RGBA'][0],[x for x in hz.inputs if x.name=='B' and x.type=='RGBA'][0])
    em=n('ShaderNodeEmission'); l([x for x in hz.outputs if x.type=='RGBA'][0],em.inputs[0]); o=n('ShaderNodeOutputMaterial'); l(em.outputs[0],o.inputs[0]); return m,ta,tb,thr.outputs[0],str_.outputs[0]
edge=mat('edge','#3355c8',.35,emit=.35,spec=.6)
def cardmesh(me,w,h,r,uv,vis):
    """Rounded slab. uv: this card's slice of the episode; vis: the part of a 9:16 clip that shows."""
    pts=[]; k=7 if r>1e-4 else 1
    for cx,cy,a0 in((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
        for j in range(k): a=math.radians(a0+(90*j/(k-1) if k>1 else 45)); pts.append((cx+(r*math.cos(a) if k>1 else (w/2-cx) if False else 0),cy+(r*math.sin(a) if k>1 else 0)))
    n=len(pts); V_=[(x,0,z) for x,z in pts]+[(x,.022,z) for x,z in pts]; F=[tuple(reversed(range(n)))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    me.clear_geometry(); me.from_pydata(V_,[],F); A=me.uv_layers.new(name='A'); B=me.uv_layers.new(name='B')
    for p in me.polygons:
        p.material_index=0 if p.index==0 else 1
        for li in p.loop_indices:
            x,_,z=me.vertices[me.loops[li].vertex_index].co; u,v=x/w+.5,z/h+.5; A.data[li].uv=(uv[0]+(uv[1]-uv[0])*u,uv[2]+(uv[3]-uv[2])*v); B.data[li].uv=(u,.5+(v-.5)*vis)
    me.update()
KEYS=['p01','coffee','p06','p02','desert','p07','p05','p11','p04','phone','p03','burger','p08','p12','p09','p01','p05']
cards=[]
def card(key,off,pos,kind,shared=None):
    e=bpy.data.meshes.new('m') if shared is None else shared; o=bpy.data.objects.new('card',e); bpy.context.collection.objects.link(o); m=cardmat(len(cards))
    if shared is None: e.materials.append(m[0]); e.materials.append(edge)
    else: o.data=shared.copy(); o.data.materials.clear(); o.data.materials.append(m[0]); o.data.materials.append(edge)
    cards.append(dict(o=o,key=key,off=off,pos=pos,kind=kind,m=m)); return cards[-1]
R=7.2; STEP=(CW+.17)/R; ROW=CH+.18
def slot(col,row): a=col*STEP; return (R*math.sin(a),-R*(1-math.cos(a)),row*ROW),-a
base=bpy.data.meshes.new('base'); cardmesh(base,CW,CH,.06,(0,1,0,1),1)
drift=lambda f,row:(-1 if row%2 else 1)*(-.0052)*(f-END)      # rows slide past each other and are still at the end
hero=[card(k,o,None,'hero') for k,o in ((('desert',40),('p04',6),('p05',60),('football',93)) if WIDE else (('p04',6),('p05',60)))]
used={}
TC=-4 if WIDE else -3     # the clip the camera ends on: row 0, half a step past this column
ROWS={0:'phone p09 burger coffee p08 - - - - p06 burger p07 phone p03 p02'.split(),       # by hand, so no neighbours repeat
      1:'p02 desert p05 football p01 phone p12 burger p07 p11 coffee p09 p06 p03 desert'.split(),
      -1:'p06 p03 phone p11 p07 desert p02 coffee p01 phone p08 p12 football p04 burger'.split()}
if not WIDE: ROWS[0]='p02 p09 phone burger coffee desert p08 - p06 football p07 burger p03 phone p02'.split()
i=0
for row in(1,-1,2,-2,0):
    for q in range(-7,8):
        col=q+(.5 if row%2==0 else 0)
        if not WIDE and row==0: col=q+.5
        if row==0 and abs(col)<N/2: continue
        k=ROWS[row][q+7] if row in ROWS else KEYS[(i*5+(row%5)*3)%17]
        if k=='-': k='p03'
        off=(i*37)%120
        if k=='football': off=(48-96)%120      # the goal, not the kick-off
        if row==0 and q==TC: off=(4-END)%120
        card(k,off,(col,row),'arc',base); i+=1
# a second, nearer layer that slides past the lens
FG=[(1.9,-4.6,1.15,'p02',.35),(-.55,-4.9,-1.25,'burger',-.25),(-1.9,-4.3,1.35,'phone',.2),(-3.1,-4.7,-1.2,'p11',-.3),(3.3,-3.9,-.9,'p09',.3),(-4.9,-3.6,1.2,'p01',-.2)]
if not WIDE: FG=[(1.35,-4.9,1.25,'p02',.35),(-.4,-5.3,-1.5,'burger',-.25),(-1.4,-4.9,1.6,'phone',.2),(-3.4,-4.6,-1.5,'p11',-.3)]
for x,y,z,k,a in FG: card(k,17,(x,y,z,a),'fore',base)
rnd=random.Random(3)
for j in range(16): card(KEYS[(j*7+3)%17],j*9,((j-7.5)*1.55+rnd.uniform(-.3,.3),4.2+rnd.random()*2.2,rnd.choice((-2.6,-.9,.9,2.7))+rnd.uniform(-.3,.3),rnd.uniform(-.25,.25)),'back',base)
# ---- the room: ink floor that reflects, and our slash in blue light far behind
fl=mat('wfloor','#0a1026',.20,spec=.55); box((0,0,-ROW*1.5-1.25),(60,40,.1),fl,bev=0)
sl=mat('slash','#1f4bff',.4,emit=1.5); sl2=mat('slash2','#6f8dff',.4,emit=1.6)
for x,L,m,y in((-9,11,sl,8.5),(-5.6,12,sl2,9.5),(-2.4,11,sl,8.2),(1.6,12,sl,9.3),(4.6,11,sl2,8.6),(8.4,12,sl,9.2)): cyl((x,y,.4),.13,L,m,rot=(0,math.atan2(10,14),0),v=24)
area((-5,3,6),(-2,-1,-2.6),4,260,'#1f4bff'); area((5,3,6),(2,-1,-2.6),4,260,'#1f4bff')
# ---- motion
def spline(ks,x):
    """Clamped cubic through the keys: starts and ends at rest, no corners between."""
    t=np.array([k[0] for k in ks],float); y=np.array([k[1] for k in ks],float); n=len(t); h=np.diff(t); A=np.zeros((n,n)); b=np.zeros((n,y.shape[1])); A[0,0]=2*h[0]; A[0,1]=h[0]; b[0]=6*(y[1]-y[0])/h[0]; A[-1,-1]=2*h[-1]; A[-1,-2]=h[-1]; b[-1]=-6*(y[-1]-y[-2])/h[-1]
    for i in range(1,n-1): A[i,i-1]=h[i-1]; A[i,i]=2*(h[i-1]+h[i]); A[i,i+1]=h[i]; b[i]=6*((y[i+1]-y[i])/h[i]-(y[i]-y[i-1])/h[i-1])
    M=np.linalg.solve(A,b); x=min(max(x,t[0]),t[-1]); i=min(max(int(np.searchsorted(t,x)-1),0),n-2); u=t[i+1]-x; v=x-t[i]
    return (M[i]*u**3+M[i+1]*v**3)/(6*h[i])+(y[i]/h[i]-M[i]*h[i]/6)*u+(y[i+1]/h[i]-M[i+1]*h[i]/6)*v
(tx,ty,tz),ta=slot(TC+.5,0); nrm=Vector((math.sin(ta),-math.cos(ta),0)); e1=Vector((tx,ty,tz-DZ))+nrm*D1; t1=Vector((tx,ty,tz-DZ))
if WIDE:
    POS=[(START+2,(0,-D0,0)),(94,(2.3,-5.6,.5)),(142,(.75,-4.5,-.2)),(END,tuple(e1))]
    TGT=[(START+2,(0,0,0)),(94,(-.1,0,.08)),(142,(-2.9,-.95,.06)),(END,tuple(t1))]; ROLL=[(START+2,(0,)),(94,(-.05,)),(142,(.05,)),(END,(0,))]
else:
    POS=[(START+2,(0,-D0,0)),(94,(1.5,-7.0,.45)),(142,(.35,-5.4,-.2)),(END,tuple(e1))]
    TGT=[(START+2,(0,0,0)),(94,(0,0,.05)),(142,(-2.0,-.6,.05)),(END,tuple(t1))]; ROLL=[(START+2,(0,)),(94,(-.05,)),(142,(.05,)),(END,(0,))]
cam=camera('cam',(0,-D0,0),(0,0,0),LENS,.32); cam.rotation_mode='QUATERNION'; s.camera=cam
def place(cd,f):
    """-> position, turn about z, tilt about y"""
    k=cd['kind']
    if k=='hero':
        i=hero.index(cd); q=ease((f-START-(N-1-i)*(3 if WIDE else 5))/42); x0=(i-(N-1)/2)*SW; (x1,y1,z1),a=slot(i-(N-1)/2,0); bump=math.sin(math.pi*min(1,q*1.0))
        return (x0+(x1+drift(f,0)*q-x0)*q,y1*q-.5*bump*(1-q),(i-(N-1)/2)*(.62 if WIDE else 1.0)*bump*(1-q*.6)),a*q,0
    if k=='arc':
        col,row=cd['pos']; (x,y,z),a=slot(col+drift(f,row)/(R*STEP),row); q=eout((f-START-8-abs(col)*2.2-abs(row)*3)/52); return (x*(1+.25*(1-q)),y+5.5*(1-q),z*(1+.35*(1-q))),a,0
    if k=='fore': x,y,z,a=cd['pos']; q=ease((f-START-20)/40); return (x-.004*(f-120),y-3*(1-q),z+(1.4 if z>0 else -1.4)*(1-q)*1.6),a,.04*math.sin(x*3+f*.01)
    x,y,z,a=cd['pos']; return (x+.004*(f-120),y,z),a,0
prev=None
for f in range(F0-1,F1+2):
    p=Vector(spline(POS,f)); t=Vector(spline(TGT,f)); r=float(spline(ROLL,f)[0]); q=(t-p).to_track_quat('-Z','Y'); q=q@__import__('mathutils').Quaternion((0,0,1),r)
    if prev is not None: q.make_compatible(prev)
    prev=q.copy(); cam.location=p; cam.rotation_quaternion=q; cam.keyframe_insert('location',frame=f); cam.keyframe_insert('rotation_quaternion',frame=f)
    cam.data.dof.focus_distance=(t-p).length; cam.data.dof.keyframe_insert('focus_distance',frame=f)
    for cd in cards:
        (x,y,z),a,b=place(cd,f); o=cd['o']; o.location=(x,y,z); o.rotation_euler=(0,b,a); o.keyframe_insert('location',frame=f); o.keyframe_insert('rotation_euler',frame=f)
s.render.resolution_x=RW; s.render.resolution_y=RH; s.render.resolution_percentage=100; s.render.image_settings.file_format='PNG'; os.makedirs(OUT,exist_ok=True)
load=lambda p:bpy.data.images.load(p,check_existing=True)
for f in range(F0,F1+1,int(os.environ.get('EVERY','1'))):
    out_=f'{OUT}/{f:03d}.png'
    if os.path.exists(out_): continue
    t0=time.time(); s.frame_set(f); cl=cam.matrix_world.translation; fw=cam.matrix_world.to_quaternion()@Vector((0,0,-1)); now=set()
    ep=load(f'{EPI}/{min(EPI0+f,EPIN):03d}.png')
    now.add(ep.name)
    for cd in cards:
        m,ta_,tb_,thr,st=cd['m']; im=load(f"{CLIPS}/{cd['key']}/{(cd['off']+f)%120:03d}.jpg"); now.add(im.name); tb_.image=im; ta_.image=ep; dist=(cd['o'].matrix_world.translation-cl).length; dep=(cd['o'].matrix_world.translation-cl).dot(fw)
        k=max(.07,min(1,math.exp(-(dist-4.6)*.24)))
        if cd['kind']=='back': k*=.55
        if cd['kind']=='fore': k=.80*max(0,min(1,(dep-.7)/1.2)); cd['o'].hide_render=dep<.7
        if cd['kind']=='arc': k*=ease((f-START-6)/22)*(.9 if cd['pos'][1]!=0 else 1)
        if cd['kind']=='hero':
            i=hero.index(cd); k=1 if f<START+30 else k; q=ease((f-START-2-(N-1-i)*3)/26); h=FH+(CH-FH)*q; w=SW+(CW-SW)*q
            u0,u1=i/N,(i+1)/N; vv=.5*h/FH; cardmesh(cd['o'].data,w,h,.06*q,(u0,u1,.5-vv,.5+vv),1 if WIDE else 1); w_=ease((f-START-15-(N-1-i)*4)/16); thr.default_value=.78-1.76*w_
        else: thr.default_value=-3
        st.default_value=k
    s.render.filepath=out_; bpy.ops.render.render(write_still=True); print('FRAME',MODE,f,round(time.time()-t0,1),flush=True)
    for im in list(bpy.data.images):
        if im.name not in now and im.users<=0 or (im.filepath and im.name not in now and im.name!='Render Result'): bpy.data.images.remove(im)
