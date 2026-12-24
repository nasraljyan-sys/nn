import sys,os; sys.path.insert(0,os.path.dirname(__file__))
from kit import *
def noise_mat(name,c1,c2,scale=6,rough=.9,bump=.0,sheen=0):
    m=mat(name,c1,rough,sheen=sheen); nt=m.node_tree; b=nt.nodes['Principled BSDF']
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=4
    r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=srgb(c1); r.color_ramp.elements[1].color=srgb(c2); r.color_ramp.elements[0].position=.35; r.color_ramp.elements[1].position=.65
    tc=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'],n.inputs['Vector']); nt.links.new(n.outputs['Fac'],r.inputs[0]); nt.links.new(r.outputs[0],b.inputs['Base Color'])
    if bump:
        bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; nt.links.new(n.outputs['Fac'],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
    return m

def coffee():
    """Pour-over: a kettle pours into a dripper, coffee fills the glass server."""
    reset(); clear(); world('#2a1c14',.5)
    wall=mat('wall','#c98b5e',.95); top=mat('top','#6b3f26',.45,coat=.2); steel=mat('steel','#d9dce2',.22,1); blk=mat('blk','#17181c',.4,coat=.3)
    box((0,1.6,1.2),(7,.1,4),wall,bev=0); box((0,0,-.05),(7,3.4,.1),top,bev=.02)
    sh=mat('shelf','#4a2b1a',.5); box((0,1.4,1.62),(3.2,.36,.05),sh)
    for i,(x,c) in enumerate(((-.95,'#1f4bff'),(-.62,'#f4efe6'),(-.30,'#f4efe6'),(.55,'#e7b24c'),(.92,'#1f4bff'))): cyl((x,1.38,1.79),.115,.28,mat('jar'+str(i),c,.4,coat=.3),bev=.03)
    cer=mat('cer','#fbf8f2',.3,coat=.5); 
    # stand
    cyl((0,0,.02),.30,.04,sh,bev=.012); cyl((.33,.12,.50),.018,1.0,steel); 
    tor((0,0,.80),.20,.014,steel); curve([(.33,.12,.80),(.27,.07,.80),(.20,.02,.80)],.012,steel)
    def drip(u,v): a=u*2*math.pi; r=.060+.150*v; r*=1+.018*math.sin(a*14)*v; return (r*math.cos(a),r*math.sin(a),.66+.26*v)
    grid(drip,112,12,cer,True,solid=.012)
    ground=noise_mat('ground','#3a2012','#22110a',22,1,.5); gr=cyl((0,0,.845),.158,.02,ground,v=64); wet=mat('wet','#2a140a',.06,coat=1); pool=cyl((0,0,.858),.10,.006,wet)
    # glass cup with coffee
    gl=mat('glass','#ffffff',.02,trans=1)
    def cupf(u,v): a=u*2*math.pi; r=[.0,.12,.145,.155,.16][min(4,int(v*4.999))]; z=[.045,.045,.10,.22,.34][min(4,int(v*4.999))]; return (r*math.cos(a),r*math.sin(a),z)
    grid(cupf,64,5,gl,True,sub=2,solid=.008)
    cof=mat('cof','#3a1708',.08,coat=.8); liq=cyl((0,0,.06),.140,1,cof,v=64)
    stream=curve([(0,0,.67),(0,0,.5),(0,0,.30),(0,0,.12)],.0065,cof)
    # kettle
    K=empty((0,0,0)); e=mat('ket','#1f3fbf',.3,coat=.6)
    def pot(u,v): a=u*2*math.pi; r=[0,.26,.27,.24,.19,.17][min(5,int(v*5.999))]; z=[0,0,.08,.24,.36,.38][min(5,int(v*5.999))]; return (r*math.cos(a),r*math.sin(a),z)
    grid(pot,64,6,e,True,K,sub=2); cyl((0,0,.40),.15,.03,blk,parent=K,bev=.01); sph((0,0,.44),.03,blk,parent=K)
    curve([(-.22,0,.08),(-.42,0,.10),(-.42,0,.32),(-.50,0,.44),(-.60,0,.44)],.024,e,K,[1.6,1.1,.8,.62,.5])
    curve([(.20,0,.34),(.40,0,.40),(.44,0,.22),(.38,0,.06)],.026,blk,K,[.8,1,1,.8])
    wm=mat('water','#e9f2ff',.03,trans=.8); 
    pour=curve([(0,0,1),(0,0,.95),(0,0,.9),(0,0,.86)],.0085,wm)
    area((-1.6,-1.7,2.5),(0,0,.6),1.3,120,'#fff1df'); area((1.9,.4,2.2),(0,0,.7),.9,70,'#ffdcb4'); area((0,-2.6,.9),(0,0,.6),1.4,26,'#dfe7ff')
    cam=camera('c',(0,-2.2,.95),(0,0,.62),50,2.2,focus=(0,-.05,.7))
    def an(t,i):
        p=t/5; a=t*2.1; tip=Vector((.045*math.cos(a),.045*math.sin(a),0))
        K.rotation_euler=(0,-.55+.03*math.sin(t*2),0); R=Matrix.Rotation(K.rotation_euler.y,3,'Y'); off=R@Vector((-.62,0,.44)); K.location=Vector((tip.x,tip.y,1.28))-off
        for pt,z,k in zip(pour.data.splines[0].points,(1.275,1.12,.98,.86),(.0,.6,.9,1)): pt.co=(tip.x-.012*(1-k),tip.y,z,1)
        r=.75+.35*smooth(p*1.2); pool.scale=(r,r,1)
        h=.03+.15*smooth(p); liq.scale=(1,1,h); liq.location.z=.052+h/2
        aim(cam,(.55-.20*p,-3.25+.12*p,1.18-.05*p),(-.10,0,.72+.01*p)); cam.data.dof.focus_distance=3.2
    return cam,an

def football():
    """Night pitch: the ball rolls in, a boot-less strike, it flies into the net."""
    reset(); clear(); world('#0a1433',.5)
    g=noise_mat('grass','#2c8a45','#1f6f38',3,.95,.25,sheen=.3); g2=noise_mat('grass2','#37a052','#2b8547',3,.95,.25,sheen=.3); w=mat('line','#f4f7f4',.7)
    for i in range(14): box((0,-3.5+i*1.0,-.05),(16,1.0,.1),g if i%2 else g2,bev=0)
    box((0,3.0,.003),(16,.09,.01),w,bev=0); box((0,-1.2,.003),(.12,.12,.01),w,bev=.0)
    post=mat('post','#f8f8f8',.3,coat=.5); W=1.75; H=1.35
    for sx in(-1,1): cyl((sx*W,3.0,H/2),.045,H,post)
    cyl((0,3.0,H),.045,2*W+.09,post,rot=(0,math.pi/2,0))
    net=mat('net','#dfe6f5',.8); N=[]
    nx,nz=23,11
    def pt(i,j,push=0,cx=0,cz=.8):
        x=-W+2*W*i/(nx-1); z=H*j/(nz-1); d=math.hypot(x-cx,(z-cz)*1.1); y=3.0+.85*(1-.45*(z/H)**2)+push*math.exp(-d*d*4)
        return (x,y,z)
    for i in range(nx): N.append(('v',i,curve([pt(i,j) for j in range(nz)],.0065,net)))
    for j in range(nz): N.append(('h',j,curve([pt(i,j) for i in range(nx)],.0065,net)))
    for sx in(-1,1):
        for j in range(5): curve([(sx*W,3.0,H*j/4),(sx*W,3.85-.3*(j/4)**2,H*j/4)],.0065,net)
    # stands and floodlights
    st=mat('stand','#101a3c',.9); random.seed(2)
    for k in range(5): box((0,6.4+k*.55,.35+k*.42),(18,.55,.42),st,bev=0)
    cols=['#1f4bff','#e9eefc','#26408f','#ffb627','#9db2ff','#142257']
    for k in range(5):
        for i in range(46):
            if random.random()<.86: sph((-8+i*.35+random.uniform(-.05,.05),6.3+k*.55,.72+k*.42+random.uniform(-.03,.05)),.115,mat('f'+str((i*7+k*3+random.randint(0,5))%6),cols[(i*7+k*3+random.randint(0,5))%6],.8),seg=10)
    fl=mat('flood','#eaf1ff',.3,emit=14)
    for sx in(-1,1):
        cyl((sx*4.2,8.8,2.2),.06,4.6,st)
        for a in range(3):
            for b in range(2): box((sx*4.2+(a-1)*.42,8.7,4.4+b*.4),(.34,.08,.32),fl,bev=.03)
    # ball
    B=empty((0,0,.16)); wh=mat('ball','#f7f7f5',.35,coat=.4); bk=mat('bk','#1f4bff',.35,coat=.4); sph((0,0,0),.16,wh,seg=48,parent=B)
    ph=(1+5**.5)/2
    for v in [(0,s1,s2*ph) for s1 in(-1,1) for s2 in(-1,1)]+[(s1,s2*ph,0) for s1 in(-1,1) for s2 in(-1,1)]+[(s2*ph,0,s1) for s1 in(-1,1) for s2 in(-1,1)]:
        d=Vector(v).normalized(); o=cyl(d*.1465,.058,.03,bk,v=5,parent=B,bev=.006); o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    area((-3,-3,5),(0,1,0),2,420,'#e6eeff'); area((3.5,4,4.5),(0,1.5,.4),1.5,300,'#d7e3ff'); area((-3.5,5.4,4),(0,2,.4),1.5,220,'#fff3dd')
    cam=camera('c',(.3,-3.4,.55),(0,2,.8),40,3.2,focus=(0,0,.3))
    P0=Vector((-.9,-2.0,.16)); P1=Vector((0,-1.2,.16)); P2=Vector((.95,3.55,.98))
    def ball(t):
        if t<1.0: k=t/1.0; return P0.lerp(P1,1-(1-k)**1.6)
        if t<1.95: k=(t-1.0)/.95; p=P1.lerp(P2,k**.92); p.z+= .85*4*k*(1-k)*.55; p.x+=-.55*4*k*(1-k)*.5; return p
        k=t-1.95; z=max(.16,.98-3.2*k*k) if k<.6 else .16+.18*abs(math.sin((k-.6)*7))*math.exp(-(k-.6)*2.2); return Vector((.95-.10*min(k,1),3.55-.22*smooth(k*1.4),z))
    def an(t,i):
        p=ball(t); B.location=p; sp=(t if t<1 else 1+(t-1)*3 if t<1.95 else 3.85+min(t-1.95,1)*.8); B.rotation_euler=(-sp*3.1,sp*.7,sp*.4)
        push=.0
        if t>1.9: k=t-1.9; push=.42*math.exp(-k*2.4)*math.cos(k*6.5)
        for kind,q,o in N:
            pts=[pt(q,j,push,.95,.98) for j in range(nz)] if kind=='v' else [pt(i2,q,push,.95,.98) for i2 in range(nx)]
            for a,b in zip(o.data.splines[0].points,pts): a.co=(*b,1)
        f=smooth((t-.9)/1.3); aim(cam,Vector((.15+.35*f,-3.7+1.9*f,.42+.25*f)),Vector((p.x*.55,2.2,.72)).lerp(Vector((p.x*.75,3.2,.85)),f)); cam.data.dof.focus_distance=(p-cam.location).length
    return cam,an

def desert():
    """An off-road car crossing dunes at golden hour."""
    reset(); clear(); s=bpy.context.scene; w=s.world.node_tree; bg=w.nodes['Background']
    tc=w.nodes.new('ShaderNodeTexCoord'); sep=w.nodes.new('ShaderNodeSeparateXYZ'); r=w.nodes.new('ShaderNodeValToRGB'); w.links.new(tc.outputs['Generated'],sep.inputs[0]); w.links.new(sep.outputs['Z'],r.inputs[0]); w.links.new(r.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.9
    e=r.color_ramp.elements; e[0].position=.0; e[0].color=srgb('#ffc07a'); e[1].position=.55; e[1].color=srgb('#2f4fae'); m=e.new(.16); m.color=srgb('#f59a72'); m=e.new(.32); m.color=srgb('#8c7fc4')
    sand=noise_mat('sand','#e2a262','#d08c4c',.6,1,.05,sheen=.2)
    def hz(x,y): 
        return .55*math.sin(y*.42+1.1*math.sin(x*.18))+.32*math.sin(x*.55+y*.2)+.9*noise.noise(Vector((x*.13,y*.13,2)))+ (max(0,abs(x)-4)*.32)
    def dune(u,v): x=-26+52*u; y=-12+75*v; return (x,y,hz(x,y))
    grid(dune,130,190,sand,sub=1)
    sun=bpy.data.lights.new('s','SUN'); sun.energy=4.2; sun.angle=.02; sun.color=srgb('#ffcf96')[:3]; so=bpy.data.objects.new('s',sun); bpy.context.collection.objects.link(so); so.rotation_euler=(math.radians(68),0,math.radians(-52))
    sd=mat('sundisc','#ffe2ad',.5,emit=6); sph((9,95,11),4.2,sd)
    C=empty((0,0,0)); body=mat('car','#f3f1ea',.25,coat=.8); gl=mat('cg','#0e1424',.08,coat=1); bl=mat('cb','#1a1b20',.6); lt=mat('tail','#ff4a35',.4,emit=5); rim=mat('rim','#c9ccd4',.3,.9)
    box((0,0,.62),(1.0,2.25,.46),body,parent=C,bev=.10); box((0,-.18,1.05),(.90,1.45,.50),gl,parent=C,bev=.13); box((0,-.18,1.30),(.84,1.32,.07),body,parent=C,bev=.03)
    for sx in(-1,1):
        for y in(-.86,-.30,.42): box((sx*.41,y,1.05),(.07,.09,.52),body,parent=C,bev=.02)
        box((sx*.40,-.18,1.37),(.03,1.2,.03),bl,parent=C,bev=.01); box((sx*.40,-1.13,.70),(.12,.03,.20),lt,parent=C,bev=.01)
    box((0,-1.16,.46),(1.02,.10,.14),bl,parent=C,bev=.03); cyl((0,-1.22,.80),.27,.13,bl,rot=(math.pi/2,0,0),parent=C,bev=.04); cyl((0,-1.285,.80),.14,.03,rim,rot=(math.pi/2,0,0),parent=C,bev=.01)
    box((0,-.18,1.44),(.72,.95,.10),bl,parent=C,bev=.03)
    WH=[]
    for sx in(-1,1):
        for y in(-.72,.72): 
            h=empty((sx*.50,y,.36),C); cyl((0,0,0),.36,.26,bl,rot=(0,math.pi/2,0),parent=h,bev=.05); cyl((sx*.12,0,0),.19,.05,rim,rot=(0,math.pi/2,0),parent=h,bev=.02)
            for q in range(5): cyl((sx*.145,.11*math.cos(q*1.257),.11*math.sin(q*1.257)),.026,.03,bl,rot=(0,math.pi/2,0),parent=h)
            WH.append(h)
    dust=mat('dust','#eab980',1); dn=dust.node_tree.nodes['Principled BSDF']; dn.inputs['Alpha'].default_value=.34
    random.seed(9); D=[(sph((0,0,0),1,dust,seg=14),random.uniform(-1,1),random.uniform(0,1.4),random.uniform(.7,1.3),random.choice((-1,1))) for _ in range(44)]
    def track(t): y=1+t*5.6; x=1.0*math.sin(t*1.15+.4); return x,y
    cam=camera('c',(0,-5,2),(0,2,1),42,5.6)
    def an(t,i):
        x,y=track(t); z=(hz(x-.4,y+.7)+hz(x+.4,y+.7)+hz(x-.4,y-.7)+hz(x+.4,y-.7))/4; x2,y2=track(t+.1); yaw=math.atan2(-(x2-x),y2-y)
        C.location=(x,y,z+.03+.03*math.sin(t*17)); C.rotation_euler=(math.atan2(hz(x,y+.7)-hz(x,y-.7),1.4),-math.atan2(hz(x+.4,y)-hz(x-.4,y),.8)+.02*math.sin(t*11),yaw*.9)
        for h in WH: h.rotation_euler=(-t*9,0,0)
        for o,a,ph,k,sx in D:
            age=((t+ph*1.1)%1.5); tb=t-age; bx,by=track(tb); g=age/1.5
            o.location=(bx+sx*.5+a*.28+a*g*.9,by-.9-g*.5,hz(bx,by)+.12+g*.75*k); q=(.07+.27*g)*k*(1 if tb>-.8 else 0)*(1-smooth((g-.55)*2.2)); o.scale=(q,q,q*.8)
        cx=.9-.5*t/5; aim(cam,(x*.7+cx,y-7.6+.5*t/5,max(hz(x*.7+cx,y-7.6)+1.3,z+1.55)),(x*.97,y+.6,z+1.05)); cam.data.dof.focus_distance=7.4
    return cam,an

def burger():
    """Layers drop one by one and stack into a burger."""
    reset(); clear(); world('#241a3a',.4)
    bgm=mat('bg','#ffb84d',.95); box((0,2.2,1.5),(8,.1,5),bgm,bev=0); box((0,0,-.05),(8,4.6,.1),bgm,bev=0)
    brd=mat('brd','#7a4a2b',.55,coat=.1); cyl((0,0,.03),.78,.06,brd,bev=.02,v=96)
    bun=mat('bun','#d98b3a',.42,sss=.1,coat=.35); inn=mat('inn','#f6dfae',.85); mt=noise_mat('meat','#5b2c18','#3b1a0d',9,.7,.9); ch=mat('cheese','#ffb21e',.35,sss=.2,coat=.3); lf=mat('lett','#6dbb3c',.45,sss=.2,coat=.2); tm=mat('tom','#e23a27',.25,sss=.2,coat=.6); on=mat('onion','#b063a8',.3,coat=.4); sd=mat('seed','#fff3d2',.5)
    L=[]
    def add(o,z,t0,drop=1.9): L.append((o,z,t0,drop)); return o
    e=empty(); 
    def bb(u,v): a=u*2*math.pi; q=v*math.pi; r=.50*math.sin(q)**.55 if 0<v<1 else 0; return (r*math.cos(a),r*math.sin(a),-.085*math.cos(q)+.085)
    grid(bb,64,18,bun,True,e); cyl((0,0,.168),.455,.02,inn,parent=e,bev=.008); add(e,.06,-.2)
    def lettuce(par,seed,r0=.50):
        def f(u,v): a=u*2*math.pi; r=r0*v+.03; k=v**4; return (r*math.cos(a)*(1+.07*k*math.sin(a*5+seed)),r*math.sin(a)*(1+.07*k*math.cos(a*4+seed)),.055*k*math.sin(a*11+seed)-.05*k+.03)
        return grid(f,132,12,lf,True,par,solid=.012)
    e=empty(); lettuce(e,1); add(e,.235,.55)
    e=empty(); 
    def pat(u,v): a=u*2*math.pi; q=v*math.pi; r=(.49 if 0<v<1 else 0)*max(.0001,math.sin(q))**.32*(1+.018*math.sin(a*7)+.012*math.sin(a*13+2)); return (r*math.cos(a),r*math.sin(a),-.075*math.cos(q)+.075)
    grid(pat,96,16,mt,True,e); add(e,.265,1.05)
    e=empty()
    def che(u,v): x=(u-.5)*1.06; y=(v-.5)*1.06; d=max(0,math.hypot(x,y)-.46); return (x*(1-.22*d),y*(1-.22*d),.012-d*d*2.3-d*.35)
    grid(che,28,28,ch,False,e,solid=.022); e.rotation_euler.z=.6; add(e,.425,1.55)
    e=empty()
    for (x,y) in((-.2,-.17),(.21,-.15),(.0,.22)): cyl((x,y,.022),.215,.045,tm,parent=e,bev=.016)
    add(e,.445,2.0)
    e=empty()
    for k,(x,y,r) in enumerate(((-.12,-.12,.24),(.15,.02,.21),(-.03,.13,.18))): tor((x,y,.014+k*.006),r,.017,on,parent=e)
    add(e,.492,2.4)
    e=empty()
    def tb(u,v): a=u*2*math.pi; q=v*math.pi/2; r=.515*math.sin(q)**.72 if v>0 else 0; z=.32*math.cos(q)**.85; return (r*math.cos(a),r*math.sin(a),z)
    grid(tb,72,20,bun,True,e); cyl((0,0,-.002),.50,.02,inn,parent=e,bev=.008); random.seed(3)
    for _ in range(64):
        a=random.random()*6.283; q=random.random()**.6*1.05; r=.515*math.sin(q)**.72; z=.32*math.cos(q)**.85; n=Vector((math.cos(a)*math.sin(q)*.8,math.sin(a)*math.sin(q)*.8,math.cos(q)+.2)).normalized(); o=sph((r*math.cos(a),r*math.sin(a),z+.002),.017,sd,(.7,1.25,.45),12,parent=e); o.rotation_euler=(n.to_track_quat('Z','Y').to_euler())
    add(e,.535,2.9)
    area((-2,-2.2,2.6),(0,0,.4),1.3,95,'#fff1dc'); area((2.1,.6,1.8),(0,0,.5),.8,60,'#ffd6a0'); area((0,-2.6,.7),(0,0,.4),1.4,16,'#ffffff')
    cam=camera('c',(0,-2.6,.95),(0,0,.42),50,3.2,focus=(0,-.4,.45))
    def an(t,i):
        sq=0
        for k,(o,z,t0,drop) in enumerate(L):
            q=(t-t0)/.32
            if q<0: o.location=(0,0,z+6); continue
            if q<1: o.location=(0,0,z+drop*(1-q*q)); o.scale=(.97,.97,1.06)
            else: b=(q-1)*.32; s=.13*math.exp(-b*9)*math.cos(b*24); o.location=(0,0,z); o.scale=(1+s*.45,1+s*.45,1-s)
        turn=.25*t; aim(cam,(4.1*math.sin(turn*.35-.15),-4.1*math.cos(turn*.35-.15),1.10-.10*t/5),(0,0,.44+.06*smooth(t/3.2))); cam.data.dof.focus_distance=3.7
        for (o,*_) in L: o.rotation_euler.z=(.6 if o is L[3][0] else 0)+.10*t
    return cam,an

def phone():
    """A handset turns above a desk while its screen lights the room."""
    reset(); clear(); world('#0a0d1c',.35)
    desk=mat('desk','#171c33',.35,coat=.4); box((0,0,-.05),(8,6,.1),desk,bev=0); wall=mat('wall','#1a2247',.95); box((0,2.6,2),(9,.1,5),wall,bev=0)
    led=mat('led','#5a7bff',.3,emit=10); 
    for x in(-1.0,1.0): cyl((x,2.45,1.4),.025,2.7,led)
    fr=mat('frame','#aeb9d6',.25,1); bk=mat('back','#1f3fbf',.18,coat=.9); sc=mat('screen','#05070f',.5,spec=.15); lens=mat('lens','#0a0c14',.03,coat=1); ring=mat('ring','#c9d2e6',.2,1)
    P=empty((0,0,.86)); box((0,0,0),(.56,.075,1.16),fr,parent=P,bev=.034,seg=8); box((0,.040,0),(.53,.006,1.13),bk,parent=P,bev=.003); box((0,-.0385,0),(.525,.006,1.125),sc,parent=P,bev=.003)
    box((-.115,.052,.36),(.26,.03,.34),bk,parent=P,bev=.014,seg=6)
    for (x,z) in((-.175,.44),(-.175,.28),(-.055,.36)): cyl((x,.070,z),.058,.03,ring,rot=(math.pi/2,0,0),parent=P,bev=.008); cyl((x,.082,z),.045,.02,lens,rot=(math.pi/2,0,0),parent=P,bev=.006)
    # screen content: rising columns, nothing legible
    cols=[]; ui=mat('ui','#4f74ff',.4,emit=3.2); ui2=mat('ui2','#e9eeff',.4,emit=2.2); ui3=mat('ui3','#ffb627',.4,emit=2.6)
    for i in range(6): cols.append(box((-.19+i*.076,-.0435,-.1),(.05,.003,1),ui if i!=4 else ui3,parent=P,bev=0))
    box((-.09,-.0435,.44),(.26,.003,.035),ui2,parent=P,bev=0); box((-.14,-.0435,.37),(.16,.003,.02),ui,parent=P,bev=0); box((0,-.0435,-.46),(.40,.003,.07),ui2,parent=P,bev=0)
    ped=mat('ped','#232b52',.4,coat=.4); cyl((0,0,.06),.52,.12,ped,bev=.03,v=96); tor((0,0,.125),.47,.012,led)
    bud=mat('bud','#f2f4fa',.2,coat=.8); box((.95,-.25,.12),(.40,.40,.22),bud,bev=.09,seg=8,rot=(0,0,.4)); cu=mat('cu','#e7ecfb',.4,coat=.4); cyl((-1.0,-.05,.17),.16,.34,cu,bev=.03)
    area((-1.9,-1.9,2.4),(0,0,.8),1.1,70,'#eaf0ff'); area((2.0,.8,2.2),(0,0,.8),.9,75,'#8aa4ff'); area((-.9,-2.6,2.6),(0,0,.8),1.2,20,'#ffffff')
    cam=camera('c',(0,-2.9,1.05),(0,0,.84),50,2.6,focus=(0,0,.86))
    def an(t,i):
        k=smooth(t/2.0); a=math.pi*1.0*(1-k)+.30*math.sin(t*1.1)*k; P.rotation_euler=(.06*math.sin(t*1.7),.04*math.sin(t*1.3),a+ .12); P.location=(0,0,.90+.025*math.sin(t*2))
        for j,o in enumerate(cols): h=(.10+.07*j+(.05 if j==4 else 0))*out((t-1.5-j*.14)/.9)+.004; o.scale=(1,1,h); o.location.z=-.36+h/2
        p=t/5; aim(cam,(-.35+.45*p,-3.65+.35*p,1.16-.06*p),(0,0,.80)); cam.data.dof.focus_distance=3.4
    return cam,an

if __name__=='__main__':
    shot=sys.argv[1]; frames=eval(sys.argv[2]); outdir=sys.argv[3]; sc=float(sys.argv[4]); smp=int(sys.argv[5]); os.makedirs(outdir,exist_ok=True)
    cam,an=globals()[shot](); render(cam,frames,outdir,int(432*sc),int(768*sc),an,smp)
