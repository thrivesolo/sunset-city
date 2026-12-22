"""Kite 9, a handmade coastal roadster. Metres, +Y up, nose at -Z.

The fork, front and rear wheels, stand, display and helmet are separate
collections. The game keeps their pivots when the render meshes are packed.
"""
from math import pi, sin, cos
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sculpt import Studio, TAU

s = Studio()
line, box, bead = s.tube, s.box, s.ellipsoid
orange, cream, blue = '%#ef5e19', '%#ffdf9b', '%#153144'
nickel, silver, gold = ',#697581', ',#c2ccd0', ',#de9636'
cast, dark, tyre = ',#333742', '#14161b', '#1d2027'
shadow, tread, leather = '#0e1216', '#252831', '#302732'
steel, bronze, warm = ',#888a83', ',#9a6338', ',#e2bc7a'
lamp, white, flash = '>#ff1332', '<#d3faff', 't#ff9e17'
body = '01  Tubular frame and engine'
tank = '02  Painted body and saddle'
fork = '03  Fork, bars and fairing'
front = '04  Front wheel and twin discs'
rear = '05  Rear wheel and drive'
stand = '06  Side stand'
helmet = '07  Helmet'
display = '08  Instrument pod'
sides = (-1, 1)


def section(z, h, w, r, count=12, power=.78):
    def f(u):
        return (1 if u >= 0 else -1) * abs(u) ** power
    return [(w*f(cos(a*TAU/count)), h+r*f(sin(a*TAU/count)), z) for a in range(count)]


def shell(name, dims, paint, count=12, power=.78):
    solid = paint if isinstance(paint, str) else paint(0, 0)
    return s.loft(name, [section(*row,count,power) for row in dims], paint, (solid,solid), smooth=True)


def axial(name, x, y, z, r, d, color, n=12):
    line(name, [(x-d/2,y,z),(x+d/2,y,z)], r, color, n)


def hoop(name, center, profile, paint, n=34):
    x,y,z=center
    sections=[[(x+w,y+r*cos(TAU*i/n),z+r*sin(TAU*i/n)) for w,r in profile] for i in range(n)]
    return s.loft(name,sections+[sections[0]],paint,smooth=True)


def wheel(is_front):
    s.use(front if is_front else rear)
    z,r,w=(-.742,.312,.065) if is_front else (.742,.326,.094)
    def rim(name,x,radius,thick,width,paint,n=34):
        hoop(name,(x,r,z),[(-width,radius-thick),(-width,radius),(width,radius),(width,radius-thick)],paint,n)
    section=[(-.83,.216),(-.99,.244),(-1,r-.056),(-.876,r-.032),(-.606,r-.011),
             (-.27,r-.002),(0,r),(.27,r-.002),(.606,r-.011),(.876,r-.032),(1,r-.056),(.99,.244),(.83,.216)]
    hoop('Round shoulder radial', (0,r,z),[(a*w,b) for a,b in section],
         lambda i,j: shadow if j in (4,7) and i%2 else tread if j in (3,8) else tyre,44)
    rim('Wheel barrel',0,.219,.018,w*.8,cast)
    axial('Bearing carrier',0,r,z,.044,.191,nickel)
    for d in sides:
        rim('Lip',w*.827*d,.226,.02,.006,cast)
        rim('Rim stripe',w*.84*d,.222,.006,.0064,orange)
        rim('Raised bead',w*.982*d,.254,.003,.0019,tread)
        for j in range(6):
            a=j*pi/3
            def pt(t,rad,x):
                return (x*d,r+rad*cos(t),z+rad*sin(t))
            line('Split spoke',[pt(a,.034,.04),pt(a+.127,.138,.023),pt(a+.23*d+.15,.211,w*.55)],
                 [.014,.011,.009],cast,5)
        if is_front or d==1:
            x=(.078 if is_front else .119)*d
            rotor=.151 if is_front else .128
            rim('Floating steel rotor',x,rotor,.038,.003,silver,32)
            for j in range(8):
                a=j*TAU/8
                line('Disc web',[(x,r+.029*cos(a),z+.029*sin(a)),
                                  (x,r+(rotor-.033)*cos(a+.28),z+(rotor-.033)*sin(a+.28))],
                     [.012,.009],nickel,5)
                for b in (a+.203,a+.47):
                    axial('Rotor perforation',x+d*.003,r+(rotor-.014)*cos(b),z+(rotor-.014)*sin(b),
                          .0048,.0017,dark,5)
                axial('Rotor bolt',x+d*.005,r+(rotor-.033)*cos(a+.27),z+(rotor-.033)*sin(a+.27),
                      .0053,.004,warm,6)
        else:
            rim('Driven sprocket',-.121,.118,.027,.009,bronze,40)
            for j in range(8):
                a=j*TAU/8
                line('Sprocket arm',[(-.121,r+.038*cos(a),z+.038*sin(a)),
                                     (-.121,r+.103*cos(a),z+.103*sin(a))],.011,cast,6)
        axial('Wheel boss',.103*d,r,z,.029,.064,cast)
    s.use(fork if is_front else body)
    for d in sides:
        axial('Axle nut',(.132 if is_front else .158)*d,r,z,.018,.026,silver,6)
        if is_front or d==1:
            box('Brake caliper',((.082 if is_front else .11)*d,r+.045,z+(.134 if is_front else -.108)),
                (.058,.128,.05),gold if is_front else nickel,.009,(-.29 if is_front else .37,0,0))
    # Rolled fender lip, shallow ribs and front tire clearance.
    t0,t1=(-1.067,1.11) if is_front else (-1.28,.317)
    band=[]
    for j in range(16):
        t=t0+(t1-t0)*j/15
        width=w*1.15*(.82+.18*sin(pi*j/15))
        band.append([(width*x,r+(r+h)*cos(t),z+(r+h)*sin(t))
                     for x,h in [(-1,-.012),(-.88,.013),(-.53,.035),(0,.041),(.53,.035),(.88,.013),(1,-.012),
                                 (.86,-.017),(.51,.022),(0,.032),(-.51,.022),(-.86,-.017)]])
    s.loft('Fender',band,lambda i,j: orange if is_front and j<6 else cast,(cast,cast),smooth=True)


wheel(True)
wheel(False)
s.use(body)
for d in sides:
    for dz,color in [(0,cast),(.009,nickel)]:
        line('Boxed swing arm',[(d*.128,.317+dz,.746),(d*.141,.371+dz,.437),(d*.122,.392+dz,.141)],
             [.027,.037,.05] if dz==0 else [.012,.021,.028],color,6)
    line('Space frame',[(.086*d,.814,-.431),(.164*d,.652,-.137),(.145*d,.409,.148),
                        (.147*d,.631,.196),(.086*d,.814,-.431)],.027,blue,7)
    line('Rear subframe',[(.145*d,.409,.148),(.088*d,.837,.595),(.141*d,.74,.117)],.019,cast,6)
    line('Tail brace',[(.118*d,.67,.172),(.115*d,.78,.438)],.015,cast,6)
    axial('Swingarm pin',.15*d,.407,.141,.033,.021,nickel,10)
    axial('Pivot nut',.168*d,.407,.141,.021,.021,silver,6)
    line('Footpeg hanger',[(d*.148,.457,.155),(d*.177,.377,.234),(d*.18,.354,.133)],.022,nickel,5)
    axial('Foot peg',d*.211,.329,.203,.018,.092,steel,8)
    axial('Rubber grip',d*.218,.33,.203,.02,.067,tread,8)
    line('Passenger peg support',[(.101*d,.733,.407),(.151*d,.548,.497),(.084*d,.814,.613)],.014,nickel,6)
    axial('Passenger peg',.165*d,.548,.497,.016,.052,cast,8)
    axial('Crank case',.128*d,.399,-.068,.142,.108,cast,16)
    axial('Cover',.185*d,.399,-.068,.117,.017,bronze,16)
    axial('Outer gasket',.196*d,.399,-.068,.085,.006,cast,16)
    axial('Clutch dome',.202*d,.399,-.068,.07,.009,nickel,16)
    for i in range(8):
        a=i*TAU/8
        axial('Socket',.194*d,.399+.104*sin(a),-.068+.104*cos(a),.006,.008,silver,6)
    box('Cylinder head',(.156*d,.575,-.196),(.061,.161,.206),cast,.014,(-.263,0,0))
    for i in range(5):
        box('Cast fin',(.18*d,.508+.028*i,-.153-i*.008),(.028,.011,.149),nickel,.003,segments=1)
    line('Oil line',[(.172*d,.414,.091),(.196*d,.556,.014),(.151*d,.629,-.204)],.01,dark,6)
axial('Crank',0,.401,-.059,.165,.269,cast,16)
box('Gearbox',(0,.481,.056),(.281,.242,.193),cast,.035)
box('Cylinder block',(0,.551,-.168),(.322,.275,.235),nickel,.024,(-.246,0,0))
box('Head cover',(0,.661,-.201),(.337,.092,.24),dark,.021,(-.218,0,0))
box('Radiator frame',(0,.588,-.374),(.404,.242,.057),cast,.016,(-.215,0,0))
for j in range(13):
    box('Radiator fin',(0,.485+.017*j,-.378-.00375*j),(.38,.006,.016),tyre)
for x in [-.106,0,.106]:
    line('Header flange',[(x,.497,-.224),(x,.496,-.333)],.034,steel,9)
    line('Titanium header',[(x,.496,-.313),(x,.472,-.36),(x,.424,-.4),(x,.348,-.414),
                            (x,.271,-.386),(.91*x,.222,-.296),(.64*x,.213,-.083),(.056+x*.427,.207,.083)],
         .024,warm,9)
    line('Thermal ring',[(x,.425,-.398),(x,.377,-.411)],.025,bronze,9)
line('Collector',[(0,.201,-.05),(.093,.206,.201),(.217,.261,.386)],[.089,.064,.049],nickel,10)
for center,wid,rad,paint,title in [(.523,.315,.073,cast,'Silencer'),(.52,.24,.076,nickel,'Heat shield'),
                                    (.674,.047,.069,silver,'End ring'),(.708,.057,.052,dark,'Exhaust')]:
    line(title,[(.228,.319-.5*.45*wid+.45*(center-.523),center-wid*.5),
                (.228,.319+.5*.45*wid+.45*(center-.523),center+wid*.5)],rad,paint,12)
for sign in sides:
    line('Roller chain',[(-.119,.395+.055*sign,.108),(-.119,.326+.119*sign,.742)],.009,steel,6)
    for j in range(18):
        f=j/18
        axial('Link pin',-.124,.395+.055*sign-(.069-.064*sign)*f,.108+.634*f,.005,.011,warm,5)
line('Mono shock',[(0,.368,.398),(0,.751,.118)],.039,nickel,9)
line('Coil spring',[(.058*cos(i*.566),.389+.00469*i+.032*sin(i*.566),
                      .383-.00345*i+.043*sin(i*.566)) for i in range(72)],.009,orange,6)

s.use(stand)
line('Pivot stand',[(-.129,.355,.233),(-.309,.013,.344),(-.366,.009,.363)],.014,cast,6)
box('Stand foot',(-.348,.014,.369),(.072,.012,.056),cast,.004)

s.use(tank)
# Elongated enamel tank, a scalloped knee pocket behind each intake,
# and a narrow ivory stripe down the two outer faces.
shell('Enamel tank',[(-.491,.837,.077,.059),(-.427,.847,.164,.117),(-.342,.857,.215,.149),
                     (-.211,.851,.237,.167),(-.087,.837,.213,.144),(.02,.818,.142,.095),
                     (.115,.802,.123,.047)],
      lambda i,j: cream if j in (0,7) and i>0 else blue if 8<=j<=15 else orange,16,.799)
line('Fuel filler',[(0,1.014,-.241),(0,1.022,-.241)],.068,cast,16)
line('Cap',[(0,1.022,-.241),(0,1.025,-.241)],.052,nickel,16)
box('Cap latch',(0,1.026,-.228),(.041,.004,.026),steel)
for d in sides:
    box('Shroud',(.196*d,.681,-.32),(.051,.153,.227),blue,.021,(-.37,.118*d,0))
    for j in range(3):
        box('Inlet',(.228*d,.68,-.382+j*.051),(.012,.077,.025),tyre,.004,(-.372,0,0),1)
    axial('Badge backing',d*.234,.828,-.232,.045,.012,blue,16)
    axial('Cloisonne',d*.241,.828,-.232,.032,.005,cream,6)
    line('Kite emblem',[(.246*d,.808,-.25),(.246*d,.852,-.236),(.246*d,.816,-.212)],.006,orange,5)
shell('Lower pan',[(-.37,.226,.061,.017),(-.276,.219,.143,.069),(.045,.193,.172,.063),(.178,.176,.093,.022)],
      lambda i,j: blue if j<5 else cast)
shell('One-piece saddle',[(-.004,.799,.14,.043),(.091,.793,.135,.044),(.228,.791,.151,.047),
                          (.309,.817,.168,.061),(.409,.865,.163,.061),(.603,.902,.121,.036),
                          (.677,.911,.096,.018)],leather,14,.63)
shell('Tail',[(-.008,.748,.137,.036),(.138,.729,.129,.042),(.304,.754,.173,.068),
              (.438,.794,.172,.076),(.649,.855,.144,.059),(.809,.893,.113,.029)],
      lambda i,j: blue if 7<=j<=12 else orange,14,.7)
for d in sides:
    line('Piping',[(.138*d,.806,.061),(.15*d,.805,.239),(.167*d,.836,.316),
                   (.162*d,.883,.409),(.118*d,.917,.613)],.0038,warm,5)
    line('Rear light pipe',[(0,.896,.814),(.067*d,.9,.808),(.122*d,.88,.777),
                           (.137*d,.869,.68)],.012,lamp,7)
    line('Tail rail',[(.144*d,.766,.429),(.164*d,.822,.581),(.131*d,.878,.728)],.011,silver,7)
    line('Tail repeater',[(0,.776,.713),(.176*d,.786,.73)],.011,dark,6)
    bead('Indicator',(.167*d,.786,.734),(.041,.017,.016),flash,8,4)
line('Fender mount',[(0,.823,.681),(0,.762,.829),(0,.744,.903)],.022,cast,6)
box('Plate surround',(0,.717,.911),(.192,.116,.014),cast,.005,(-.22,0,0))
box('County plate',(0,.718,.921),(.18,.105,.005),cream,.004,(-.22,0,0))
# Mark K9 in two narrow stamped strokes.
for a,b in [((-.052,.75),(-.052,.687)),((-.052,.718),(-.011,.748)),((-.052,.718),(-.016,.689)),
            ((.047,.715),(.014,.715)),((.014,.715),(.014,.746)),((.014,.746),(.047,.746)),
            ((.047,.746),(.047,.689)),((.047,.689),(.016,.689))]:
    line('Plate stamp',[(x,y,.927-.224*(y-.718)) for x,y in [a,b]],.0047,blue,5)

s.use(fork)
for d in sides:
    def point(h):
        return (.107*d,h,-.742+.422*(h-.312))
    line('Outer slider',[point(.302),point(.565)],.032,nickel,10)
    line('Lower crown',[point(.489),point(.525)],.035,cast,10)
    line('Fork stanchion',[point(.507),point(.711)],.024,silver,10)
    line('Anodised cartridge',[point(.638),point(1.009)],.031,gold,10)
    for y in (.644,.751,.939,.99):
        line('Clamp',[point(y),point(y+.023)],.034,cast,10)
    line('Axle cap',[point(1),point(1.019)],.023,nickel,8)
    box('Lamp bracket',(.105*d,.813,-.595),(.034,.124,.139),cast,.014,(-.4,0,0))
    line('Brake hose',[(.121*d,.424,-.607),(.143*d,.497,-.556),(.141*d,.671,-.547),
                       (.156*d,.9,-.454),(.206*d,1.003,-.41)],.006,shadow,6)
    line('Headlight stay',[(.078*d,.821,-.65),(.187*d,.856,-.616)],.012,cast,7)
    bead('Front indicator',(.187*d,.856,-.619),(.046,.016,.019),flash,8,4)
    line('Handlebar',[(0,.979,-.465),(.122*d,.979,-.459),(.178*d,1.038,-.427),
                      (.338*d,1.032,-.363),(.428*d,1.028,-.332)],.015,nickel,8)
    line('Rider grip',[(.292*d,1.033,-.381),(.414*d,1.028,-.336)],.019,dark,8)
    box('Switch block',(.269*d,1.032,-.392),(.054,.063,.068),cast,.01,(0,-.364*d,0))
    box('Kill switch',(.272*d,1.044,-.356),(.027,.021,.013),lamp,.003)
    line('Adjustable lever',[(.238*d,1.05,-.419),(.277*d,1.051,-.476),
                             (.377*d,1.034,-.426),(.409*d,1.031,-.428)],.007,silver,6)
    line('Mirror stem',[(.224*d,1.037,-.41),(.226*d,1.107,-.412),
                        (.326*d,1.19,-.427)],.008,cast,6)
    bead('Mirror cup',(.352*d,1.192,-.43),(.085,.049,.031),dark,10,6)
    bead('Mirror face',(.353*d,1.195,-.417),(.078,.043,.019),silver,10,5)
for h in (.761,.95):
    box('Clamp bridge',(0,h,-.742+.422*(h-.312)),(.258,.033,.082),cast,.01)
shell('Lamp cowl',[(-.785,.798,.101,.071),(-.727,.805,.144,.106),(-.653,.833,.162,.15),
                   (-.603,.842,.13,.102)], lambda i,j: orange if 0<=j<6 else blue)
box('Smoked lens',(0,.794,-.787),(.204,.129,.021),dark,.015)
for d in sides:
    line('Signature LED',[(0,.814,-.804),(.073*d,.82,-.8),(.092*d,.806,-.79)],.01,white,7)
    bead('Projector',(.042*d,.772,-.8),(.031,.023,.016),white,9,5)
box('Visor',(0,.976,-.621),(.236,.177,.022),blue,.009,(.489,0,0))
s.use(display)
box('Gauge',(0,1.004,-.531),(.196,.114,.037),cast,.014,(-.756,0,0))
box('Glass',(0,1.022,-.51),(.173,.088,.009),dark,.005,(-.756,0,0))
for j in range(9):
    x=-.072+j*.018
    box('Tachometer',(x,1.048,-.524),(.012,.014,.011),'*#80f9f4' if j<7 else flash,.001,(-.756,0,0))

s.use(helmet)
# Crown and rubber bead sit around a local head pivot at the ear.
shell('Shell',[(-.156,-.054,.072,.063),(-.14,.002,.105,.118),(-.072,.013,.125,.149),
               (0,.018,.129,.158),(.059,.03,.12,.14),(.114,.047,.091,.103),(.138,.053,.058,.047)],
      lambda i,j: cream if j in (2,6) else blue if j in (3,4,5) else orange,18,.874)
shell('Iridium visor',[(-.175,.009,.071,.027),(-.164,.023,.106,.051),(-.12,.027,.127,.059),
                       (-.065,.027,.134,.057),(-.018,.032,.132,.043),(.012,.033,.129,.033)],
      lambda i,j: ',#374754' if j in (2,3,4) else '%#122036',12)
for d in sides:
    axial('Hinge',.13*d,.032,-.011,.028,.01,cast,10)
    axial('Pin',.138*d,.032,-.011,.014,.009,nickel,8)
    line('Chin vent',[(.035*d,-.065,-.161),(.088*d,-.05,-.15)],.009,dark,6)
    line('Extraction vent',[(.079*d,.069,.117),(.044*d,.079,.142)],.008,shadow,6)
line('Cockpit rim',[(.115*cos(i*TAU/16),-.108+.024*sin(i*TAU/16),-.019+.129*sin(i*TAU/16))
                     for i in range(16)],.008,shadow,6,close=True)
s.export('kite','kiteModel',{'frame':[body,tank], 'fork':[fork], 'panel':[display],
         'front':[front], 'rear':[rear], 'stand':[stand], 'helmet':[helmet]})
# The helmet is an independently animated prop in game. Rest it on the
# passenger seat for the editable studio file and the catalogue shot.
for obj in s.groups[helmet].objects:
    obj.location.y-=.54
    obj.location.z+=1.049
s.use('09  Display plinth')
box('Concrete',(0,-.056,0),(13,.11,13),'#716d70',.012)
s.camera((2.986,1.58,-1.904),(0,.573,-.009),59,1216,810)
s.lighting((0,.671,0),.478)
s.save('Kite 9')
if '--' in sys.argv:
    s.render(sys.argv[sys.argv.index('--')+1])
