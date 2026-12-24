import sys,os; sys.path.insert(0,os.path.dirname(__file__))
from kit import *
def person(root,kind,skin,side=1):
    """Stylised figure. Faces -Y in local space. Returns parts to animate."""
    P={}
    sk=mat('skin'+skin,skin,.5,sss=.25); dark=mat('hair','#1b1410',.6,sheen=.3); eye=mat('eye','#0d0b0b',.15,coat=1); wht=mat('eyew','#f4f1ea',.3)
    lip=mat('mouth','#2b0d0c',.6)
    if kind=='thobe': cloth=mat('thobe','#f3f1ec',.75,sheen=.4)
    else: cloth=mat('hoodie','#22409e',.85,sheen=.5)
    body=empty((0,0,0),root,'body'); P['body']=body
    # torso: lathe with shoulders
    prof=[(0,.0),(.40,.02),(.44,.25),(.46,.55),(.50,.80),(.49,.93),(.38,1.03),(.20,1.09),(.155,1.13)]
    def torso(u,v):
        a=u*2*math.pi; x=v*(len(prof)-1); i=min(int(x),len(prof)-2); t=x-i
        r=prof[i][0]*(1-t)+prof[i+1][0]*t; z=prof[i][1]*(1-t)+prof[i+1][1]*t
        fold=1+.012*math.sin(a*5+z*9)*(1 if z<.8 else .3)
        return (r*math.cos(a)*1.0*fold, r*math.sin(a)*.62*fold, z)
    grid(torso,48,28,cloth,True,body)
    cyl((0,0,1.17),.115,.22,sk,parent=body)
    if kind=='thobe':
        tor((0,-.0,1.125),.135,.032,cloth,parent=body,scale=(1,.95,1.4))
        for i in range(4): sph((0,-.275-.02*min(i,2)-.012*i,.98-.09*i),.013,mat('btn','#cfcabd',.3),parent=body)
    else:
        tor((0,.03,1.09),.20,.075,cloth,rot=(.18,0,0),parent=body,scale=(1,.85,1))
        for sx in(-1,1): curve([(sx*.07,-.22,1.05),(sx*.085,-.31,.98),(sx*.08,-.33,.80)],.009,mat('cord','#e9edf8',.6),body)
    head=empty((0,-.02,1.24),body,'head'); P['head']=head
    # skull and jaw
    H=lambda z:z
    sph((0,0,.20),.205,sk,(.93,1.0,1.14),40,parent=head)
    sph((0,-.045,.085),.145,sk,(.98,.98,.92),32,parent=head)
    sph((0,-.205,.165),.034,sk,(.9,1.05,1.25),24,parent=head)
    sph((0,-.19,.20),.024,sk,(.75,.9,1.8),24,parent=head)
    for sx in(-1,1):
        sph((sx*.19,.005,.19),.045,sk,(.5,.85,1.2),24,parent=head)
        sph((sx*.075,-.172,.225),.033,wht,(1.05,.62,.86),24,parent=head)
    P['eyes']=[sph((sx*.075,-.190,.225),.0185,eye,(1,.55,1.05),24,parent=head) for sx in(-1,1)]
    P['lids']=[sph((sx*.075,-.170,.232),.037,sk,(1.08,.70,.80),24,parent=head,rot=(-.9,0,0)) for sx in(-1,1)]
    P['brows']=[curve([(sx*.035,-.204,.284),(sx*.075,-.206,.297),(sx*.120,-.178,.278)],.0115,dark,head,[.8,1.1,.5]) for sx in(-1,1)]
    # beard: shell on jaw
    def beard(u,v):
        a=(u-.5)*math.radians(212); low=.022 if kind=='thobe' else 0
        top=.165 - (.075+low)*max(0,min(1,1-(abs(a)-.55)/.62))
        z=top*(1-v)+(-.052+.05*(abs(a)/1.85)**2)*v
        rr=.158+.010*math.sin(v*math.pi); rr+= .034*(z/.16)*(abs(a)/1.85)
        k=1 if z>0.03 else math.sqrt(max(.05,1-((.03-z)/.105)**2))
        return (math.sin(a)*rr*1.0*k, -.035-math.cos(a)*rr*.99*k*(1), z+.0)
    grid(beard,40,12,dark,False,head,sub=1,solid=.022)
    curve([(-.082,-.183,.116),(-.045,-.212,.120),(0,-.222,.128),(.045,-.212,.120),(.082,-.183,.116)],.0145,dark,head,[.5,1,.9,1,.5])
    P['mouth']=sph((0,-.196,.083),.033,lip,(1.1,.42,.35),24,parent=head)
    if kind=='thobe':
        ch=P['checker']=None
        g=mat('ghutra','#fbfaf6',.8,sheen=.5)
        def cap(u,v):
            a=u*2*math.pi; fr=max(0,-math.sin(a)); ph=v*math.radians(97-40*fr**1.2)
            r=.232; return (r*math.sin(ph)*math.cos(a)*.98, r*math.sin(ph)*math.sin(a)*1.04+.012, .215+r*1.10*math.cos(ph))
        grid(cap,48,16,g,True,head,solid=.008)
        def drape(u,v):
            a=(u-.5)*math.radians(262)    # 0 = back
            t=v
            z0=.262; hem=-.36 -.10*math.cos(a)*0 - .10*(abs(a)/2.29)**3
            z=z0+(hem-z0)*t
            r=.226+ .115*smooth(t*1.25)+.055*t*t
            r+= (.016*math.sin(a*9+1.2)+.010*math.sin(a*17+t*2))*smooth(t*1.4)
            edge=(abs(a)/2.29)
            x=math.sin(a)*r*(1.0-.10*edge**6*t); y=math.cos(a)*r*(1.02) + .012
            # front edges fall forward on to the chest
            y-= .055*edge**4*smooth((t-.35)*1.6)
            return (x,y,z)
        grid(drape,84,22,g,False,head,sub=1,solid=.010)
        # forehead fold
        curve([(-.222,-.03,.262),(-.175,-.155,.292),(-.07,-.222,.322),(0,-.232,.334),(.07,-.222,.322),(.175,-.155,.292),(.222,-.03,.262)],.017,g,head)
        ag=mat('agal','#0b0b0d',.55,sheen=.4)
        for dz,rr in((.352,.222),(.385,.208)): tor((0,.012,dz),rr,.0185,ag,rot=(.10,0,0),parent=head,scale=(.98,1.05,1))
    else:
        def hair(u,v):
            a=u*2*math.pi; front=max(0,-math.sin(a)); lim=math.radians(104-46*front**1.5)
            ph=v*lim; r=.222+.012*math.sin(a*3+ph*3)
            return (r*math.sin(ph)*math.cos(a)*.95, r*math.sin(ph)*math.sin(a)*1.02+.012, .205+r*1.16*math.cos(ph)+.03*front*math.sin(ph))
        grid(hair,56,18,dark,True,head,solid=.02)
        hp=mat('hp','#14161c',.35,coat=.4); hp2=mat('hp2','#e9edf5',.5)
        for sx in(-1,1):
            cyl((sx*.222,.012,.19),.072,.055,hp,rot=(0,math.pi/2,0),parent=head,bev=.018)
            cyl((sx*.256,.012,.19),.046,.022,hp2,rot=(0,math.pi/2,0),parent=head,bev=.008)
        curve([(-.245,.012,.22),(-.25,.012,.36),(-.15,.012,.475),(0,.012,.50),(.15,.012,.475),(.25,.012,.36),(.245,.012,.22)],.018,hp,head)
        gl=mat('glass','#101318',.3,coat=.6)
        for sx in(-1,1): tor((sx*.076,-.222,.222),.049,.0065,gl,rot=(math.pi/2,0,sx*.10),parent=head,scale=(1.05,1,.92))
        curve([(-.03,-.228,.228),(0,-.236,.236),(.03,-.228,.228)],.0055,gl,head)
        for sx in(-1,1): curve([(sx*.125,-.212,.226),(sx*.195,-.10,.226),(sx*.21,.0,.215)],.0055,gl,head)
    # arms: upper arm + forearm meshes driven by hand target
    P['arms']=[]
    for sx in(-1,1):
        sh=Vector((sx*.42,-.02,.88)); 
        o=curve([sh]*5,.098,cloth,body,[1.0,1.02,.98,.85,.72]); 
        hand=empty((0,0,0),body); 
        sph((0,0,0),.062,sk,(.85,1.15,.62),24,parent=hand)
        for k in range(4): 
            c=curve([(-.036+k*.024,-.045,0),(-.038+k*.025,-.095,-.004),(-.036+k*.0245,-.128,-.022)],.0135,sk,hand,[1,1,.85])
        curve([(-sx*.045,.0,.012),(-sx*.078,-.035,.02),(-sx*.082,-.07,.012)],.015,sk,hand,[1,1,.85])
        cuff=cyl((0,.055,.0),.066,.05,cloth,rot=(math.pi/2,0,0),parent=hand,bev=.012)
        P['arms'].append((sx,sh,o,hand))
    P['kind']=kind; return P
def pose_arm(P,i,h,rot=(0,0,0)):
    sx,sh,o,hand=P['arms'][i]; h=Vector(h); mid=(sh+h)/2; d=h-sh; L=.66
    bend=math.sqrt(max(.0,(L/2)**2-(min(d.length,L)/2)**2)); el=mid+Vector((sx*.55,.25,-.78)).normalized()*bend*1.25
    wrist=h+Vector((0,.055,0))
    pts=[sh+Vector((-sx*.06,0,.05)),sh+(el-sh)*.35,el,el+(wrist-el)*.6,wrist]
    for p,q in zip(o.data.splines[0].points,pts): p.co=(*q,1)
    hand.location=h; hand.rotation_euler=rot
def talk(P,t,amt,seed=0,nod=1.0,look=0):
    n=lambda k,f:noise.noise(Vector((t*f+seed*7.3,k*3.1,seed)))
    e=max(0,math.sin(t*13+seed)*.6+math.sin(t*21+1+seed)*.5+.2)*amt
    P['mouth'].scale=(1.0-.18*e,.42,.24+.62*e)
    P['mouth'].location.z=.083-.010*e
    P['head'].rotation_euler=(n(1,1.3)*.16*nod-.03*e, n(2,.9)*.10*nod, look+n(3,.8)*.28*nod)
    P['body'].rotation_euler=(n(4,.7)*.05, n(5,.6)*.05, n(6,.5)*.10)
    bl=1 if (int(t*FPS)+int(seed*11))%37 in(0,1) else 0
    for l in P['lids']: l.rotation_euler=((-.9 if not bl else .25),0,0); l.location.y=-.170-(.012 if bl else 0)
    for b in P['brows']: b.location.z=.010*e*amt+.012*max(0,n(7,.9))
def mic(loc,ang,m1,m2,ring):
    e=empty(loc); e.rotation_euler=ang
    cyl((0,0,0),.058,.20,m1,parent=e,bev=.02); cyl((0,0,.115),.056,.075,m2,parent=e,bev=.024); tor((0,0,.075),.058,.007,ring,parent=e); return e
def build():
    s=reset(); clear(); world('#0b1024',.35)
    wall=mat('wall','#1b2444',.9); wood=mat('wood','#8a5a36',.5,coat=.15); dwood=mat('dwood','#3a2619',.6); floor=mat('floor','#20253a',.5)
    box((0,2.35,1.6),(9,.1,4.4),wall,bev=0); box((0,0,-.76),(9,9,.1),floor,bev=0)
    # slatted acoustic panels
    sl=mat('slat','#a9713f',.55)
    for i in range(26): box((-3.1+i*.105,2.25,1.1),(.062,.05,3.2),sl,bev=.012)
    pan=mat('pan','#2b3a78',.95,sheen=.4)
    for (x,z) in((.35,1.55),(1.05,1.55),(1.75,1.55),(.35,.85),(1.05,.85),(1.75,.85),(.35,2.25),(1.05,2.25),(1.75,2.25)): box((x,2.24,z),(.66,.09,.66),pan,bev=.05)
    # neon play mark: brand blue
    neon=mat('neon','#5a7bff',.3,emit=9)
    cu=bpy.data.curves.new('n','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.022; cu.bevel_resolution=5; sp=cu.splines.new('BEZIER'); sp.bezier_points.add(2); sp.use_cyclic_u=True
    for bp,c in zip(sp.bezier_points,[(.80,2.10,1.95),(.80,2.10,1.33),(1.33,2.10,1.64)]): bp.co=c; bp.handle_left_type=bp.handle_right_type='VECTOR'
    no=bpy.data.objects.new('n',cu); bpy.context.collection.objects.link(no); cu.materials.append(neon)
    # shelf and plant
    pot=mat('pot','#e7e2d8',.7); leaf=mat('leaf','#2f6b45',.6,sheen=.2)
    cyl((2.75,1.75,-.45),.24,.5,pot,bev=.04,r2=.3)
    random.seed(4)
    for i in range(17):
        a=random.random()*6.28; l=.75+random.random()*.55; q=random.uniform(.25,.62)
        curve([(2.75,1.75,-.2),(2.75+math.cos(a)*q*.4,1.75+math.sin(a)*q*.4,-.2+l*.6),(2.75+math.cos(a)*q,1.75+math.sin(a)*q,-.2+l)],.035,leaf,taper=[.3,1.3,.1])
    lampm=mat('lamp','#ffd9a0',.4,emit=11); cyl((-2.35,1.9,.0),.02,1.5,mat('metal','#b9bcc4',.3,1)); sph((-2.35,1.9,.86),.17,lampm)
    # table
    cyl((0,0,.0),1.12,.07,wood,bev=.03,v=96); cyl((0,0,-.4),.16,.75,dwood)
    a=empty((-.86,.62,-.62)); a.rotation_euler=(0,0,math.radians(33)); A=person(a,'thobe','#c08d66')
    b=empty((.86,.62,-.62)); b.rotation_euler=(0,0,math.radians(-33)); B=person(b,'hoodie','#a9744d')
    # chairs
    ch=mat('chair','#11162b',.8,sheen=.3)
    for e,x in((a,1),(b,-1)): box((0,.36,.62),(.84,.14,1.05),ch,parent=e,bev=.07); box((0,.0,.02),(.9,.72,.16),ch,parent=e,bev=.06)
    m1=mat('micb','#15171d',.4,coat=.3); m2=mat('micg','#3b3f4a',.5,.7); ring=mat('ring','#ffb627',.3,.8)
    arm=mat('arm','#20232c',.4,.6)
    M1=mic((-.50,.05,.37),(math.radians(62),0,math.radians(-28)),m1,m2,ring); M2=mic((.50,.05,.37),(math.radians(62),0,math.radians(28)),m1,m2,ring)
    for sx in(-1,1):
        curve([(sx*.50,.0,.33),(sx*.52,-.12,.26),(sx*.60,-.32,.20),(sx*.66,-.40,.05)],.013,arm); cyl((sx*.66,-.40,.05),.07,.03,arm,bev=.008)
    cup=mat('cup','#f6f3ec',.35,coat=.4); cof=mat('cof','#2a140a',.12,coat=.6)
    for (x,y) in((-.17,.33),(.24,.30)):
        cyl((x,y,.105),.052,.10,cup,bev=.012,r2=.068); cyl((x,y,.1555),.060,.003,cof); tor((x+.075*(1 if x>0 else -1),y,.105),.03,.009,cup,rot=(math.pi/2,0,0)); cyl((x,y,.045),.095,.012,cup,bev=.005)
    # warm key, cool rim, softbox visible at the edge
    area((-1.4,-2.6,2.5),(-.6,.5,.8),1.5,95,'#fff0dd'); area((1.9,-2.3,2.3),(.7,.5,.8),1.4,75,'#ffe9d2')
    area((-2.7,1.6,2.2),(-.8,.6,.8),.7,60,'#7f9bff'); area((2.7,1.4,2.2),(.8,.6,.8),.7,70,'#7f9bff')
    area((0,1.6,3.2),(0,2.2,1.2),1.8,26,'#dfe6ff'); area((-1.9,1.5,2.9),(-1.9,2.2,.6),.6,18,'#ffca8a')
    return A,B
def anim_for(A,B,mode):
    def f(t,i):
        sA=1.0 if mode in('A','wide','mix') else .0; sB=1.0 if mode in('B',) else .0
        if mode=='wide': sA=smooth((3.6-t)*3); sB=1-sA
        talk(A,t,sA,1,1.0 if sA>.3 else .5,look=.16*(1-sA)+.05); talk(B,t,sB,2.3,1.0 if sB>.3 else .5,look=-.16*(1-sB)-.05)
        g=lambda k,fq,sd:noise.noise(Vector((t*fq,k,sd)))
        ga=.35+.65*sA; gb=.35+.65*sB
        pose_arm(A,1,(.27+.10*g(1,1.5,1)*ga,-.46+.05*g(2,1.4,1)*ga,.74+(.20+.20*g(3,1.7,1))*sA),(.5*sA+g(4,1.6,1)*.5*ga,g(5,1.2,1)*.4,.25)) 
        pose_arm(A,0,(-.25,-.47,.725+.10*max(0,g(6,1.3,1))*sA),(0,0,-.35))
        pose_arm(B,0,(-.27+.10*g(1,1.5,5)*gb,-.46+.05*g(2,1.4,5)*gb,.74+(.20+.20*g(3,1.7,5))*sB),(.5*sB+g(4,1.6,5)*.5*gb,g(5,1.2,5)*.4,-.25))
        pose_arm(B,1,(.25,-.47,.725+.10*max(0,g(6,1.3,5))*sB),(0,0,.35))
    return f
if __name__=='__main__':
    shot=sys.argv[1]; frames=eval(sys.argv[2]); outdir=sys.argv[3]; scale=float(sys.argv[4]) if len(sys.argv)>4 else 1; smp=int(sys.argv[5]) if len(sys.argv)>5 else 20
    os.makedirs(outdir,exist_ok=True); A,B=build()
    V=(int(432*scale),int(768*scale)); W=(int(854*scale),int(480*scale))
    fa=(-.72,.32,.84); fb=(.72,.32,.84)
    shots={
     'wide':(W,'wide',lambda t:((.0+.05*t,-3.25,1.16),(0,.55,.70)),42,4),
     'a1':(V,'A',lambda t:((-.20-.02*t,-1.95+.05*t,.90),(-.70,.40,.62)),50,2.2),
     'b1':(V,'B',lambda t:((.20+.02*t,-1.95+.05*t,.90),(.70,.40,.62)),50,2.2),
     'a2':(V,'A',lambda t:((.90-.03*t,-1.35,1.02),(-.68,.42,.66)),60,2.0),
     'b2':(V,'B',lambda t:((-.90+.03*t,-1.35,1.02),(.68,.42,.66)),60,2.0),
     'cup':(V,'A',lambda t:((.12+.03*t,-.95,.50),(-.22,.35,.24)),52,1.8),
    }
    res,mode,path,lens,fs=shots[shot]; l,tg=path(0); cam=camera('c',l,tg,lens,fs,focus=(fa if mode in('A','wide') else fb) if shot!='cup' else (-.17,.33,.12)); af=anim_for(A,B,mode)
    def an(t,i): af(t,i); aim(cam,*path(t))
    render(cam,frames,outdir,*res,an,smp)
