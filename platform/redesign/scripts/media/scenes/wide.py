"""Landscape versions of the placeholder scenes: the same sets, dressed and lit for a wide frame.
Made by us from scratch in Blender (bpy + Cycles, CPU). No stock, no brands, no words in the picture.

usage: python wide.py <scene>:<shot> <frames, e.g. "[44]" or "range(24)"> <out dir> <width> <height> <samples> [fps]
  scenes: studio coffee football desert burger phone
  shots:  still  one landscape picture (public/media/w-<scene>.jpg)
          reel   moving, subject in the middle of 1600x720 (used by scripts/media/reel.py)
          tall   moving, recomposed for 720x880 (the phone reel)
Python: any with the `bpy` wheel, e.g. `uv run --python 3.13 --with bpy==5.3.1 python wide.py ...`
stills.sh next to build.py holds the exact commands and the JPEG step."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit, studio, others
V=Vector
def cupset(x,y,z,cer,cof,s=1.0,flip=1):
    cyl((x,y,z+.012*s),.115*s,.018*s,cer,bev=.006*s); cyl((x,y,z+.075*s),.058*s,.11*s,cer,bev=.012*s,r2=.078*s); cyl((x,y,z+.1305*s),.069*s,.003,cof); tor((x+.088*s*flip,y,z+.078*s),.034*s,.010*s,cer,rot=(math.pi/2,0,0))
def plant(x,y,z,s=1.0,seed=3,pc='#e7e2d8',n=15):
    pot=mat('wpot'+pc,pc,.6,coat=.2); leaf=mat('wleaf','#2f6b45',.55,sheen=.2); rnd=random.Random(seed)
    cyl((x,y,z+.15*s),.13*s,.30*s,pot,bev=.03*s,r2=.17*s)
    for i in range(n):
        a=rnd.random()*6.28; l=(.55+rnd.random()*.45)*s; q=rnd.uniform(.18,.5)*s
        curve([(x,y,z+.28*s),(x+math.cos(a)*q*.4,y+math.sin(a)*q*.4,z+.28*s+l*.6),(x+math.cos(a)*q,y+math.sin(a)*q,z+.28*s+l)],.028*s,leaf,taper=[.3,1.4,.1])

def w_studio():
    A,B=studio.build(); M=kit._m
    sl=M['slat']; pan=M['pan']; wood=M['wood']; dw=M['dwood']; lampm=M['lamp']; dark=mat('rig','#0f1220',.45,coat=.2); steel=mat('rigm','#a9b0c4',.3,1)
    # the set runs on past the vertical frame: more slats, more panels, a lit shelf
    for i in range(16): box((-3.1-(i+1)*.105,2.25,1.1),(.062,.05,3.2),sl,bev=.012)
    for x in(2.45,3.15,3.85,4.55):
        for z in(.15,.85,1.55,2.25): box((x,2.24,z),(.66,.09,.66),pan,bev=.05)
    for x in(.35,1.05,1.75): box((x,2.24,.15),(.66,.09,.66),pan,bev=.05)
    led=mat('wled','#5a7bff',.3,emit=7); box((-.02,2.2,1.1),(.022,.03,3.4),led,bev=0)
    area((4.0,.9,2.6),(3.4,2.2,1.2),.9,55,'#5a7bff'); area((-4.2,1.2,2.4),(-3.9,2.2,.9),.7,30,'#ffca8a')
    plant(-3.35,1.35,-.7,1.45,5)
    side=mat('wside','#1b2444',.9); box((-4.7,-.5,1.6),(.1,6,4.6),side,bev=0)
    for i in range(4): cyl((-4.6,-1.6+i*.95,1.25),.024,2.3,led,rot=(math.radians(-35.5),0,0))
    for i in range(14): box((-3.1-(i+17)*.105,2.25,1.1),(.062,.05,3.2),sl,bev=.012)
    area((-3.6,-1.6,2.6),(-4.6,.6,1.0),.9,60,'#5a7bff')
    # a film camera on its stand and a soft light, in front of the set
    def filmcam(x,y,z,yaw,s=1):
        e=empty((x,y,z)); e.rotation_euler=(0,0,yaw)
        box((0,0,0),(.20,.36,.22),dark,parent=e,bev=.03); cyl((0,.27,.0),.075,.20,dark,rot=(math.pi/2,0,0),parent=e,bev=.015); cyl((0,.38,0),.088,.05,mat('hood','#1a1e2c',.4),rot=(math.pi/2,0,0),parent=e,bev=.01)
        box((0,-.02,.16),(.05,.24,.05),dark,parent=e,bev=.02); box((-.17,-.10,.06),(.02,.20,.14),mat('mon','#0b1024',.3,coat=.5),parent=e,bev=.008)
        sph((.07,-.185,.07),.012,mat('rec','#ff4a35',.4,emit=8),parent=e,seg=12); cyl((0,0,-.17),.05,.12,steel,parent=e)
        for a in(0,2.1,4.2): curve([(0,0,-.2),(math.cos(a)*.22,math.sin(a)*.22,-.8),(math.cos(a)*.34,math.sin(a)*.34,-1.2)],.016,dark,e)
        return e
    af={m:studio.anim_for(A,B,m) for m in('A','B','wide')}
    return dict(cam=None,extra=filmcam,af=af)

def w_coffee():
    cam,an=others.coffee(); M=kit._m; cer=M['cer']; cof=M['cof']; sh=M['shelf']; blk=M['blk']; steel=M['steel']
    box((0,1.39,1.62),(6.8,.40,.054),sh,bev=.008); box((0,1.39,2.32),(6.8,.40,.054),sh,bev=.008); rnd=random.Random(5)
    for i,(x,c,r,h) in enumerate(((-2.65,'#f4efe6',.13,.34),(-2.28,'#e7b24c',.10,.22),(-1.98,'#f4efe6',.12,.30),(-1.62,'#1f4bff',.13,.36),(-1.28,'#f4efe6',.10,.24),(1.3,'#f4efe6',.12,.32),(1.68,'#e7b24c',.10,.24),(2.0,'#f4efe6',.13,.36),(2.4,'#1f4bff',.12,.28))): cyl((x,1.38,1.645+h/2),r,h,mat('wjar'+c,c,.4,coat=.3),bev=.03)
    # beans, a served cup and a paper bag give the long table something to say
    bean=mat('bean','#2c150b',.35,coat=.4); bag=mat('bag','#ead9be',.85); lab=mat('lab','#1f4bff',.6)
    for _ in range(46):
        a=rnd.random()*6.28; q=rnd.random()**.6*.36; sph((-.78+q*math.cos(a)*1.3,-.42+q*math.sin(a)*.55,.018),.026,bean,(1,.68,.6),12,rot=(0,0,rnd.random()*3))
    cyl((-1.62,.28,.10),.24,.16,cer,bev=.03,r2=.30); cyl((-1.62,.28,.176),.272,.012,bean); plant(-.98,1.02,0,.82,9,'#1f4bff',19)
    for _ in range(170):
        a=rnd.random()*6.28; q=rnd.random()**.5*.255; sph((-1.62+q*math.cos(a),.28+q*math.sin(a),.188+rnd.random()*.03+.05*(1-q/.255)),.03,bean,(1,.68,.6),10,rot=(rnd.random(),0,rnd.random()*3))
    cupset(-.98,.12,0,cer,cof,1.5,-1)
    box((-2.35,.62,.40),(.46,.28,.80),bag,bev=.05); box((-2.35,.472,.40),(.30,.01,.30),lab,bev=.01); cyl((2.15,.55,.24),.20,.48,blk,bev=.04); cyl((2.15,.55,.53),.23,.10,steel,bev=.03,r2=.26)
    area((-3.2,-.6,2.6),(-1.5,.5,.4),.8,75,'#ffe2bd'); area((2.6,1.1,1.5),(.6,.2,.8),.5,42,'#ffc58a'); spot((-3.4,-2.2,3.2),(-.4,1.6,1.4),210,34,'#ffd9a6',.4,.05)
    return dict(an=an)

def blades(g,g2,n=150000):
    """Real grass near the lens: one leaning triangle per blade, mown in the pitch's own stripes."""
    rnd=random.Random(11); vs={0:[],1:[]}
    for _ in range(n):
        y=-3+7.2*rnd.random()**1.25; x=(rnd.random()*2-1)*(1.6+(y+3)*.95); k=int(math.floor(y+4))%2
        a=rnd.random()*3.1416; w=.0045; h=rnd.uniform(.022,.050); dx,dy=math.cos(a)*w,math.sin(a)*w; lx,ly=rnd.uniform(-.018,.018),rnd.uniform(-.018,.018)+(.012 if k else -.012)
        vs[k]+=[(x-dx,y-dy,0),(x+dx,y+dy,0),(x+lx,y+ly,h)]
    for k in(0,1):
        me=bpy.data.meshes.new('bl'); me.from_pydata(vs[k],[],[(i,i+1,i+2) for i in range(0,len(vs[k]),3)]); o=bpy.data.objects.new('bl',me); bpy.context.collection.objects.link(o); link(o,mat('blade%d'%k,('#3aa355','#237a3c')[k],.7,spec=.2),smooth=False)
def w_football():
    cam,an=others.football(); M=kit._m; g=M['grass']; g2=M['grass2']; fl=M['flood']; st=M['stand']; ln=M['line']
    for i in range(14):
        for sx in(-1,1): box((sx*15.9,-3.5+i,-.05),(16,1.0,.1),g if i%2 else g2,bev=0)
    for sx in(-1,1):
        box((sx*12,3.0,.003),(16,.09,.01),ln,bev=0); box((sx*2.9,2.35,.004),(.09,1.3,.01),ln,bev=0)
        for x in(9.4,): 
            cyl((sx*x,8.8,2.2),.06,4.6,st)
            for a in range(3):
                for b in range(2): box((sx*x+(a-1)*.42,8.7,4.4+b*.4),(.34,.08,.32),fl,bev=.03)
        for k in range(5): box((sx*13.5,6.4+k*.55,.35+k*.42),(9.4,.55,.42),st,bev=0)
    box((0,1.7,.004),(5.89,.09,.01),ln,bev=0)
    for m in(g,g2): b=m.node_tree.nodes['Principled BSDF']; b.inputs['Sheen Weight'].default_value=0; b.inputs['Specular IOR Level'].default_value=.12
    blades(g,g2)
    rnd=random.Random(8); cols=['#1f4bff','#e9eefc','#26408f','#ffb627','#9db2ff','#142257']
    for k in range(5):
        for sx in(-1,1):
            for i in range(22):
                if rnd.random()<.84: sph((sx*(8.3+i*.35)+rnd.uniform(-.05,.05),6.3+k*.55,.72+k*.42),.115,mat('wf%d'%rnd.randint(0,5),cols[rnd.randint(0,5)],.8),seg=10)
    # an ad board with colour blocks only
    bd=[mat('bd0','#1f4bff',.5,emit=1.2),mat('bd1','#0c1430',.5),mat('bd2','#dfe7ff',.5,emit=.8)]
    for i in range(18): box((-12+i*1.42,5.6,.34),(1.38,.05,.55),bd[(i*2)%3],bev=.0)
    area((-6,6.6,4.4),(-1,1,.3),1.2,420,'#bcd0ff'); area((6,6.6,4.4),(1,1,.3),1.2,420,'#bcd0ff')
    return dict(an=an)

def w_desert():
    cam,an=others.desert(); M=kit._m; body=M['car']; bl=M['cb']; gl=M['cg']
    C=[o for o in bpy.data.objects if o.type=='EMPTY' and o.parent is None][0]
    hl=mat('head','#fff2d0',.3,emit=9)
    for sx in(-1,1): cyl((sx*.33,1.14,.68),.10,.05,hl,rot=(math.pi/2,0,0),parent=C,bev=.02)
    for i in range(5): box((-.16+i*.08,1.135,.68),(.045,.03,.20),bl,parent=C,bev=.008)
    box((0,1.16,.44),(1.02,.12,.15),bl,parent=C,bev=.03)
    d=M['dust']; nt=d.node_tree; b=nt.nodes['Principled BSDF']; lw=nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.5; p=nt.nodes.new('ShaderNodeMath'); p.operation='SUBTRACT'; p.inputs[0].default_value=1; q=nt.nodes.new('ShaderNodeMath'); q.operation='POWER'; q.inputs[1].default_value=2.6; f=nt.nodes.new('ShaderNodeMath'); f.operation='MULTIPLY'; f.inputs[1].default_value=.20
    nt.links.new(lw.outputs['Facing'],p.inputs[1]); nt.links.new(p.outputs[0],q.inputs[0]); nt.links.new(q.outputs[0],f.inputs[0]); nt.links.new(f.outputs[0],b.inputs['Alpha']); b.inputs['Base Color'].default_value=srgb('#f3c795'); b.inputs['Emission Color'].default_value=srgb('#e9a56c'); b.inputs['Emission Strength'].default_value=.22
    bpy.context.scene.cycles.transparent_max_bounces=28
    sd=[o for o in bpy.data.objects if o.type=='MESH' and o.data.materials and o.data.materials[0]==M['sundisc']][0]; sd.location=(12,95,9.0); sd.scale=(.82,.82,.82)
    # low sun ahead and to the side: long shadows, bright edges
    for o in bpy.data.objects:
        if o.type=='LIGHT' and o.data.type=='SUN': o.rotation_euler=(-V((-.62,-.72,-.27))).to_track_quat('Z','Y').to_euler(); o.data.energy=5.2; o.data.angle=.03; o.data.color=srgb('#ffbf80')[:3]
    bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value=1.0
    D=[o for o in bpy.data.objects if o.type=='MESH' and o.data.materials and o.data.materials[0]==d]
    for o in D: o.visible_shadow=False
    def an2(t,i):
        an(t,i)
        for k,o in enumerate(D): o.scale=[q*(2.1+.5*(k%3)) for q in o.scale]; o.location.z+=.10
    return dict(an=an2)

def w_burger():
    cam,an=others.burger(); M=kit._m; bgm=M['bg']; tm=M['tom']; lf=M['lett']; brd=M['brd']; on=M['onion']; seed=M['seed']
    box((0,2.14,1.5),(16,.1,5),bgm,bev=0); box((0,0,-.049),(16,4.6,.1),bgm,bev=0)
    blue=mat('carton','#1f4bff',.55,coat=.2); fry=mat('fry','#ffcf4a',.6,sss=.1); wht=mat('cupw','#f7f3ea',.4,coat=.3); rnd=random.Random(2)
    # fries, a drink, loose ingredients
    def carton(x,y,z):
        def f(u,v): a=u*2*math.pi; r=.20+.06*v; return (x+r*math.cos(a)*1.25,y+r*math.sin(a)*.62,z+.46*v)
        grid(f,48,6,blue,True,solid=.014)
        for i in range(30):
            a=rnd.random()*6.28; q=rnd.random()**.5*.155; h=rnd.uniform(.38,.60); box((x+q*math.cos(a)*1.2,y+q*math.sin(a)*.5,z+.18+h/2),(.050,.050,h),fry,rot=(rnd.uniform(-.16,.16),rnd.uniform(-.26,.26),rnd.random()),bev=.008,seg=2)
    carton(-1.42,.42,.0)
    cyl((1.34,.80,.42),.19,.84,blue,bev=.02,r2=.26); cyl((1.34,.80,.86),.275,.05,wht,bev=.018); cyl((1.39,.78,1.12),.022,.56,wht,rot=(0,.14,0)); cyl((1.34,.80,.44),.226,.20,wht,r2=.242)
    for (x,y,r) in((-.98,-.55,.20),(-1.30,-.36,.17)): cyl((x,y,.025),r,.045,tm,bev=.016)
    for (x,y,r) in((.98,-.62,.17),(1.14,-.50,.12)): tor((x,y,.02),r,.018,on)
    for _ in range(26): sph((rnd.uniform(-1.9,1.5),rnd.uniform(-.95,-.5),.012),.017,seed,(.7,1.25,.45),10,rot=(0,0,rnd.random()*3))
    area((-2.8,.9,1.8),(-1.2,.3,.4),.8,55,'#ffe0b0'); area((0,1.6,2.8),(0,2.2,.9),1.2,30,'#fff0cc')
    return dict(an=an)

def w_phone():
    cam,an=others.phone(); M=kit._m; led=M['led']; desk=M['desk']; wall=M['wall']; bud=M['bud']; cu=M['cu']
    box((0,2.62,2),(16,.1,5),wall,bev=0); box((0,0,-.055),(16,6,.1),desk,bev=0)
    # the brand's own slash in light, repeated into the depth
    for o in list(bpy.data.objects):
        if o.type=='MESH' and o.data.materials and o.data.materials[0]==led and abs(o.location.z-1.4)<.01: o.rotation_euler=(0,math.atan2(10,14),0); o.scale=(1,1,.82)
    for x,e in((-3.3,1),(-2.45,1),(2.45,1),(3.3,1)): cyl((x,2.45,1.4),.022,2.2,led,rot=(0,math.atan2(10,14),0))
    plant(-2.35,.95,0,1.25,7,'#2b3a78'); cyl((-1.55,.30,.02),.20,.03,cu,bev=.01)
    bk=mat('nb','#22409e',.6); box((1.95,.25,.03),(.78,1.0,.06),bk,rot=(0,0,-.28),bev=.02); box((1.95,.25,.075),(.70,.92,.03),mat('nb2','#e9edf8',.7),rot=(0,0,-.20),bev=.01)
    curve([(1.7,-.05,.10),(2.05,.5,.10)],.016,mat('pen','#ffb627',.3,coat=.5))
    area((-3.0,.8,2.0),(-2.2,1.0,.4),.7,45,'#8aa4ff'); area((2.4,-1.6,2.2),(1.6,.2,.1),.8,26,'#ffe9d2')
    return dict(an=an)

# camera per shot: function of time -> (place, look at, focus point), lens, f-stop
def lerp3(a,b,k): return tuple(x+(y-x)*k for x,y in zip(a,b))
CAM={
 'studio':{'still':(lambda t:((2.30,-1.55,1.28),(-.50,.52,.58),(-.72,.32,.84)),40,2.0),
           'reel': (lambda t:((-.10+.035*t,-4.55+.085*t,1.12),(0,.62,.66),(0,.35,.8)),42.5,2.4),
           'tall': (lambda t:((-.05+.02*t,-5.9+.10*t,1.05),(0,.62,.40),(0,.35,.8)),35,2.2)},
 'coffee':{'still':(lambda t:((-.75,-3.75,1.16),(-.36,.2,.84),(0,-.05,.7)),45,1.8),
           'reel': (lambda t:((.56-.18*t,-3.25,1.06),(.03,0,.66),(0,-.05,.7)),40,1.7),
           'tall': (lambda t:((.56-.18*t,-3.7,1.06),(.03,0,.60),(0,-.05,.7)),42,1.7)},
 'football':{'still':(lambda t:((-1.50,-1.75,.30),(.66,2.6,.66),None),30,2.8),
           'reel': (lambda t:((-.35+.2*(t-1),-3.1+.35*(t-1),.45),(.35,3.0,.92),None),36,2.8),
           'tall': (lambda t:((-.35+.2*(t-1),-3.3+.35*(t-1),.45),(.35,3.0,.92),None),36,2.8)},
 'desert':{}, 
 'burger':{'still':(lambda t:((.62,-4.2,1.06),(-.36,.1,.52),(0,-.42,.45)),46,2.4),
           'reel': (lambda t:((-.25+.18*t,-3.7,.98),(0,0,.52),(0,-.42,.45)),35,2.0),
           'tall': (lambda t:((-.25+.18*t,-4.1,.98),(0,0,.40),(0,-.42,.45)),37,2.0)},
 'phone':{'still':(lambda t:((.95,-3.75,1.16),(-.52,.25,.86),(0,-.05,.9)),43,2.0),
           'reel': (lambda t:((-.5+.22*(t-1),-3.6,1.12),(0,0,.84),(0,-.05,.9)),42,1.8),
           'tall': (lambda t:((-.5+.22*(t-1),-4.0,1.12),(0,0,.78),(0,-.05,.9)),43,1.8)},
}
def main():
    name,shot=sys.argv[1].split(':'); frames=eval(sys.argv[2]); out,w,h,smp=sys.argv[3],int(sys.argv[4]),int(sys.argv[5]),int(sys.argv[6]); fps=float(sys.argv[7]) if len(sys.argv)>7 else 12
    t0=float(os.environ.get('T0','0')); os.makedirs(out,exist_ok=True)
    S=globals()['w_'+name](); kit.FPS=fps
    if name=='desert':
        C=[o for o in bpy.data.objects if o.type=='EMPTY' and o.parent is None][0]
        off={'still':((-4.6,-5.9,1.05),(1.0,2.2,.62),36,4.0),'reel':((-2.9,-6.6,1.15),(.52,1.5,.68),33,3.4),'tall':((-2.9,-7.0,1.15),(.52,1.5,.52),35,3.4)}[shot]
        path=lambda t:(tuple(C.location+V(off[0])),tuple(C.location+V(off[1])),tuple(C.location)); lens,fs=off[2],off[3]
    else: path,lens,fs=CAM[name][shot]
    if name=='football' and shot!='still':
        for o in [o for o in bpy.data.objects if o.type=='MESH' and (o.location-V((0,-1.2,.003))).length<.01]: o.hide_render=True
    cam=camera('wide',(0,-4,1),(0,0,1),lens,fs)
    if name=='studio' and shot=='still': S['extra'](-2.05,-.30,.72,-.95)
    def an(t,i):
        t=t+t0
        if name=='studio': S['af']['A' if shot=='still' else 'wide'](t,i)
        else: S['an'](t,i)
        l,tg,fo=path(t if name!='studio' or shot=='still' else 2.0); aim(cam,l,tg)   # the episode's camera is locked off: reel.py adds the push
        if fo is None:
            ball=[o for o in bpy.data.objects if o.type=='EMPTY' and o.parent is None][0]; fo=tuple(ball.location)
        cam.data.dof.focus_distance=max(.3,(V(fo)-V(l)).length)
    if os.environ.get('BORDER'):   # only the part of a locked-off picture that moves, laid back on one full plate by reel_plate.py
        q=bpy.context.scene.render; q.use_border=True; q.use_crop_to_border=True; q.border_min_x,q.border_max_x,q.border_min_y,q.border_max_y=[float(x) for x in os.environ['BORDER'].split(',')]
    render(cam,frames,out,w,h,an,smp)
if __name__=='__main__': main()
