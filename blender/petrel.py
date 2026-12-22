"""Petrel 6. A high-wing island taxi fitted with stepped twin floats.
All controls are separate parts. The game coordinates use +Z toward the nose.
"""
from pathlib import Path
from math import pi, cos, sin
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from sculpt import Studio, TAU

s = Studio()
tube, box, bulb = s.tube, s.box, s.ellipsoid
cream, teal, vermilion = '%#fff3ce', '%#12696e', '%#e34515'
sun, blue, ivory, rim = '%#ffad1b', '#122337', '#f5f3dd', ',#c5c9c2'
rubber, coal, brass, leather = '#1a1f23', '#232227', ',#bf9f5f', '#753f27'
glass, lamp = 'h#237c8f', '*#fff0ad'


def hoop(x, y, z, r, size, paint, count=24):
    tube('Beaded rim', [(x + r*cos(i*TAU/count), y + r*sin(i*TAU/count), z)
                         for i in range(count)], size, paint, 6, close=True)


def ribs(stations, sides=24):
    rows = []
    for z, y, w, up, low, power in stations:
        band = []
        for i in range(sides):
            theta = TAU*i / sides
            a, b = sin(theta), cos(theta)
            u = abs(a)**power * (w if a >= 0 else -w)
            v = abs(b)**power * (up if b >= 0 else -low)
            band.append((u, y + v, z))
        rows.append(band)
    return rows


def fuselage_paint(i, j):
    j = min(j, 23-j)
    if j > 7:
        return teal
    if j == 7:
        return sun
    if j == 6:
        return vermilion
    return cream


s.use('Tail')
rows = ribs([
    (-5.06, 1.929, .037, .063, .066, 1),
    (-4.891, 1.937, .127, .134, .117, .91),
    (-4.16, 1.918, .185, .196, .196, .847),
    (-3.742, 1.884, .234, .297, .221, .846),
    (-3.11, 1.856, .321, .393, .269, .84),
    (-2.213, 1.82, .456, .559, .421, .791),
    (-1.461, 1.798, .641, .719, .61, .644),
    (-1.129, 1.764, .729, .857, .635, .526)
])
s.loft('Tapered tail cone', rows, fuselage_paint, (teal, blue), smooth=True)

s.use('Hull')
# Shoulder height sill, leaving a genuine cavity below the cockpit windows.
cabin = ribs([
    (-1.136, 1.764, .729, .857, .635, .526),
    (-.631, 1.751, .763, .941, .678, .485),
    (.392, 1.754, .767, .953, .691, .467),
    (.911, 1.783, .727, .829, .653, .534),
    (1.197, 1.827, .68, .61, .601, .603)
])
s.loft('Lower shell', [row[6:19] for row in cabin], lambda i, j: fuselage_paint(i, j+6),
       closed=False, smooth=True)
s.loft('Carpet', [[row[8], row[-8]] for row in cabin], blue, closed=False)
box('Aft bulkhead', (0, 1.957, -1.122), (1.391, 1.073, .091), blue, .089)
box('Sun visor', (0, 2.634, -.274), (1.488, .141, 1.811), cream, .061)
for i, sign in enumerate((-1, 1)):
    deck = [row[6*sign] for row in cabin]
    tube('Sill', deck, .047, cream, 6)
    tube('Belt line', [(x*1.012, y-.079, z) for x, y, z in deck], .038, vermilion, 6)
    top = [(x*.919, 2.591, z if z < .51 else .537) for x, y, z in deck]
    pieces = [(deck[0], top[0]), (deck[1], top[1]), (deck[2], top[2]), (deck[-1], top[-1])]
    for lower, upper in pieces:
        tube('Window post', [lower, upper], .0517, cream)
    tube('Door latch', [(sign*.763,1.687,-.527), (sign*.78,1.692,-.351)], .024, rim)
    tube('Door edge', [(sign*.753,1.743,.849), (sign*.749,1.439,.831),
                       (sign*.729,1.33,.73), (sign*.726,1.291,-.423),
                       (sign*.753,1.38,-.616), (sign*.766,1.761,-.64)], .008, blue, 5)
    s.use('Windows')
    s.loft('Side light', pieces, glass, closed=False)
    s.use('Hull')
for z, y, w, d in [(-.35, 1.126, .432, .86), (1.22, 1.269, .367, .27)]:
    box('Belly inspection plate', (0,y,z), (w,.043,d), rim, .012)
front = ribs([
    (1.193, 1.827, .68, .198, .601, .614),
    (1.236, 1.84, .689, .257, .587, .63),
    (1.759, 1.85, .632, .348, .48, .798),
    (1.968, 1.851, .577, .424, .452, .912),
    (2.152, 1.856, .521, .475, .425, .987),
    (2.235, 1.856, .444, .409, .374, 1),
])
s.loft('Cowl', front, lambda i,j: fuselage_paint(i,j) if i<3 else vermilion,
       (blue, rubber), smooth=True)
for sign in (-1,1):
    for i in range(5):
        box('Cowl gill', (sign*(.671-i*.0087),1.652,1.327+i*.087),
            (.027,.164,.052), rubber, .009, (0,.114*sign,0), 1)
    tube('Exhaust stack', [(sign*.473,1.447,1.76), (sign*.597,1.24,1.626),
                            (sign*.64,1.21,1.489)], .058, ',#745743', 9)
    bulb('Oil cooler', (sign*.296,1.91,2.206), (.166,.164,.098), coal, 12, 6)
    tube('Boarding step', [(sign*.578,1.239,.779), (sign*.919,1.009,.742),
                          (sign*.911,1.003,-.417), (sign*.643,1.282,-.417)], .027, rim, 6)
    box('Rubber tread', (sign*.939,.997,.15), (.174,.037,1.12), rubber, .014)
# Five faceted sections let the pilot see over the cowl.
pane = [((x*.68, 2.011-.172*abs(x)**2, 1.208-.011*abs(x)),
         (x*.656, 2.591, .537)) for x in (-1,-.63,-.25,0,.25,.63,1)]
tube('Windscreen gasket', [p[0] for p in pane], .024, rubber)
tube('Windshield seam', [pane[3][0],pane[3][1]], .024, blue)
s.use('Windows')
s.loft('Windscreen', pane, glass, closed=False)

s.use('Cabin')
for a in (-1,1):
    x = .368*a
    box('Bucket seat', (x,1.455,-.078), (.578,.159,.627), rubber, .049)
    box('Seat cushion', (x,1.543,-.061), (.565,.106,.579), leather, .041)
    box('Back bolster', (x,1.888,-.42), (.572,.786,.193), leather, .081, (-.126,0,0))
    box('Head rest', (x,2.219,-.504), (.342,.288,.191), blue, .057)
    for k in range(5):
        tube('Upholstery channel', [(x-.166+k*.083,1.637,-.288),(x-.166+k*.083,2.09,-.363)],.011,'#ab7045',5)
box('Panel binnacle', (0,1.739,1.012), (1.361,.576,.361), rubber, .097)
box('Padded dashboard', (0,1.997,1.044), (1.296,.083,.488), blue, .031)
for side in (-1,1):
    for j in range(3):
        x = side*(.197+.188*j)
        for k in range(2):
            y = 1.9-k*.184
            tube('Instrument barrel',[(x,y,.813),(x,y,.891)],.084,coal,16)
            hoop(x,y,.806,.079,.006,rim,14)
            for i in range(10):
                a = TAU*(i*.073-.311)
                tube('Dial index',[(x+sin(a)*r,y+cos(a)*r,.806) for r in (.052,.069)],.003,ivory,4)
            s.use('Dials')
            tube('Needle', [(x,y,.8),(x+.051*sin(j*3.13+side),y+.045*cos(k*6.3+j),.8)],.004,vermilion,4)
            s.use('Cabin')
    tube('Control shaft',[(side*.368,1.711,.891),(side*.368,1.704,.427)],.031,rim)
    tube('Control yoke',[(side*.368+dx,1.698+dy,.426) for dx,dy in
                         [(-.151,.1),(-.154,-.057),(-.108,-.104),(0,-.03),(.109,-.104),(.154,-.057),(.15,.1)]],
         .017, rubber, 7)
box('Transponder', (0,1.863,.823), (.182,.133,.049), '#193d3e', .009)
for i in range(6):
    box('Radio digits', (i*.024-.061,1.866,.795), (.015,.029,.008), '*#b5e679')
for i in range(3):
    tube('Mixture and throttle',[(.061*(i-1),1.604,.806),(.061*(i-1),1.657,.661)],.011,rim)
    bulb('Throttle knob',(.061*(i-1),1.66,.651),(.028,.027,.033),[rubber,teal,vermilion][i],8,5)

# A cambered section with a rolled leading edge and a thin trailing edge.
def foil(name, rows, paint, upright=False, n=16):
    bands = []
    for x, y, lead, trail, thickness in rows:
        points = []
        for i in range(n):
            a = i*TAU/n
            t = (1-cos(a))*.5
            z = lead * (1-t) + trail * t
            u = sin(a) * (.859 + .311*cos(a)) * thickness
            if upright:
                p = (x + u, y, z)
            else:
                p = (x, y + u + thickness*(.32*sin(pi*t) - .4*t), z)
            points.append(p)
        bands.append(points)
    s.loft(name, bands, paint, (cream, cream), smooth=True)


def paint_wing(i, j):
    if i in (4, 8):
        return vermilion
    if i in (5, 7):
        return sun
    if i in (6, 9, 10):
        return teal
    if j in (0,15):
        return teal
    if j in (7,8):
        return '#c8c9b7'
    return cream


for a in (-1,1):
    # Keep each half-wing and each float independently editable.
    s.use('Starboard' if a < 0 else 'Port')
    stations = [
        (0,2.723,1.267,-.792,.151),(.689,2.723,1.267,-.792,.151),
        (1.397,2.74,1.264,-.792,.149),(3.211,2.806,1.217,-.79,.132),
        (4.389,2.861,1.141,-.753,.116),(4.606,2.873,1.124,-.739,.115),
        (4.734,2.882,1.117,-.732,.114),(4.918,2.894,1.109,-.722,.112),
        (5.079,2.905,1.094,-.716,.111),(5.748,2.946,.973,-.66,.097),
        (6.17,2.993,.807,-.574,.081),(6.31,3.047,.629,-.468,.041)]
    foil('Cambered wing',[(x*a,y,lead,trail,r) for x,y,lead,trail,r in stations],paint_wing)
    for x,y,lead,trail,r in stations[2:5]:
        tube('Leading edge rivet line',[(x*a,y,lead+.005),(x*a,y+r*.87,lead-.178),
                                        (x*a,y+r*1.071,lead-.629),(x*a,y,trail+.118)],.006,'#958f83',4)
    for j in (-1,1):
        tube('Lift strut',[(a*.566,1.326,.238+.42*j),(a*3.767,2.69,.218+.489*j)],
             [.049,.066],cream,7)
        tube('Jury brace', [(a*2.37,2.071,.235+.451*j),(a*2.261,2.658,.271+.417*j)], .027, teal, 6)
        box('Fastener', (a*3.706,2.714,.227+.486*j),(.325,.093,.16),teal,.021)
    tube('Tie bar',[(a*2.37,2.08,-.208),(a*2.37,2.08,.664)],.016,rim,6)
    bulb('Navigation light',(a*6.291,3.044,.511),(.089,.068,.146),'!#ff2e0c' if a>0 else '!#03ff8b',9,5)
    bulb('Landing light recess',(a*2.9,2.763,1.153),(.163,.112,.138),rubber,11,5)
    bulb('Landing light',(a*2.9,2.765,1.205),(.132,.094,.136),lamp,11,5)
    # Split out contra-moving ailerons and inboard flaps for the vertex rig.
    s.use('Ailerons')
    foil('Outboard aileron', [(3.428*a,2.738,-.771,-1.194,.059),
                            (4.619*a,2.823,-.74,-1.148,.05),(5.83*a,2.896,-.659,-.994,.043)],
         lambda i,j: vermilion if i==1 else teal)
    s.use('Flaps')
    foil('Slotted flap', [(.831*a,2.65,-.782,-1.23,.051),(1.795*a,2.68,-.782,-1.23,.05),
                          (3.394*a,2.739,-.782,-1.202,.051)],cream)
    s.use('Tail')
    foil('Stabilizer',[(0,2.058,-3.644,-4.706,.089),(1.274*a,2.104,-3.782,-4.697,.064),
                       (1.748*a,2.13,-3.884,-4.671,.053),(1.961*a,2.148,-4.051,-4.592,.036)],
         lambda i,j: [cream,sun,vermilion][i])
    s.use('Elevators')
    foil('Elevator',[(.179*a,2.043,-4.706,-5.107,.051), (1.272*a,2.076,-4.691,-5.076,.048),
                     (1.856*a,2.122,-4.622,-4.953,.026)], teal)
    s.use('Starboard float' if a<0 else 'Port float')
    for j in (-1,1):
        wide = (.711 if j<0 else 1.01)*j
        tube('Float N frame',[(a*.439,1.463,wide), (a*1.182,.301,wide)], .061, cream, 8)
        tube('Float brace',[(a*.447,1.327,wide),(a*1.183,.319,-wide)], .036, teal, 7)
        box('Float plate',(a*1.181,.351,wide),(.179,.097,.372), rim,.031)
        tube('Interfloat spreader', [(0,.291,wide),(a*1.18,.291,wide)],.047,teal)
        tube('Diagonal wire', [(0,.748,wide),(a*1.181,.319,wide)],.006,rim,4)
    # Two planing surfaces meet at a sharp step behind the centre of lift.
    hull = []
    float_rows = [(-2.756,.043,.182,.111), (-2.641,.239,.206,-.002),(-2.132,.308,.273,-.057),
                  (-1.31,.376,.324,-.104),(-.36,.381,.354,-.154),(-.337,.381,.354,-.294),
                  (.382,.388,.368,-.306),(1.21,.37,.359,-.281),(1.93,.344,.377,-.239),
                  (2.409,.284,.417,-.138),(2.828,.127,.453,.131),(2.987,.017,.479,.291)]
    for z, w, top, low in float_rows:
        hull.append([(a*1.179+w*u, top*(1-v)+low*v, z) for u,v in
                     [(0,0),(.84,.02),(.981,.127),(1,.284),(.947,.71),(.809,.781),(0,1),
                      (-.809,.781),(-.947,.71),(-1,.284),(-.981,.127),(-.84,.02)]])
    def float_paint(i,j):
        if j in (2,9):
            return sun
        if 4<=j<=7:
            return rubber
        return vermilion if i in (8,9,10) else (teal if j in (3,8) else cream)
    s.loft('Stepped float', hull, float_paint, (teal, vermilion), smooth=False)
    for z in [-1.17,-.366,.512,1.486,2.157]:
        h = .353 if z<.1 else .372
        box('No slip pad',(a*1.182,h,z),(.394,.022,.489),coal,.008,segments=1)
        for i in range(4):
            box('Grip rib',(a*1.182,h+.018,z-.162+.106*i),(.368,.021,.046),rubber)
    tube('Float rudder hinge',[(1.18*a,-.176,-2.759),(1.18*a,.277,-2.759)],.03,rim)
    box('Water rudder',(1.18*a,-.118,-2.911),(.036,.511,.297),teal,.014)
    tube('Bow eye',[(1.176*a,.403,2.369),(1.176*a,.534,2.425),(1.176*a,.445,2.5)],.022,rim)

s.use('Tail')
fin = [(0,1.983,-3.117,-4.794,.136),(0,2.263,-3.677,-4.81,.123),
       (0,2.611,-3.967,-4.878,.092),(0,2.947,-4.111,-4.919,.08),
       (0,3.098,-4.176,-4.943,.07),(0,3.329,-4.324,-4.989,.057),
       (0,3.461,-4.419,-5.002,.046)]
foil('Vertical fin',fin,lambda i,j:[teal,cream,vermilion,sun,teal,teal][i],upright=True)
bulb('Beacon',(0,3.488,-4.726),(.085,.073,.09),'!#ff2519',9,5)
tube('Radio whip',[(0,2.759,-.091),(0,3.276,-.186)],[.023,.007],coal,6)
tube('Aerial',[(0,3.276,-.186),(0,3.397,-4.454)],.004,coal,4)
s.use('Rudder')
foil('Balanced rudder',[(0,1.926,-4.766,-5.134,.073),(0,2.734,-4.862,-5.26,.067),
                         (0,3.414,-4.981,-5.193,.036)],vermilion,upright=True)

s.use('Spinner')
tube('Propeller shaft', [(0,1.857,2.157),(0,1.857,2.398)],.142,rim,12)
hoop(0,1.857,2.273,.201,.024,rim)
bulb('Spun spinner',(0,1.857,2.363),(.223,.222,.334),sun,18,9)
s.use('Blades')
for i in range(3):
    a = i*TAU/3 + .266
    def rotor_point(r,u,h):
        return r*sin(a)+u*cos(a),1.857+r*cos(a)-u*sin(a),2.342+h
    sections = []
    for r,w,offset,twist in [(.113,.052,.011,.991),(.366,.096,.029,.61),(.731,.103,.046,.363),
                             (.96,.077,.044,.246),(1.049,.063,.031,.166),(1.207,.021,-.006,.147)]:
        band = []
        for j in range(10):
            b = j*TAU/10
            band.append(rotor_point(r,offset+w*cos(b),.018*sin(b)+w*cos(b)*twist))
        sections.append(band)
    s.loft('Swept propeller blade',sections,lambda k,j:[coal,coal,coal,ivory,sun][k],
           (rubber, sun),smooth=True)

# Amphibious gear. Tyres rotate about the axle, while the oleo, fork
# and axle all swing together about the trunnion at the float.
def wheel(group, x, y, z, radius, half, count=20):
    s.use(group)
    sections = []
    for u, k in [(-.82,.57),(-1,.779),(-.83,.941),(-.59,1),(.59,1),
                 (.83,.941),(1,.779),(.82,.57)]:
        sections.append([(x+half*u,y+radius*k*cos(TAU*i/count),z+radius*k*sin(TAU*i/count))
                         for i in range(count)])
    s.loft('Pneumatic tyre', sections, rubber, (coal,coal), smooth=True)
    for a in (-1,1):
        c = x+a*.833*half
        for k, r, coat in [(.22,.563,rim),(.31,.462,blue),(.38,.271,brass),(.46,.142,rim)]:
            tube('Recessed rim',[(c,y,z),(c+a*k*half,y,z)],radius*r,coat,14)
        for i in range(6):
            ang = i*TAU/6
            h, d = y+radius*.36*cos(ang),z+radius*.36*sin(ang)
            tube('Spoke',[(c+a*.316*half,h,d),(c+a*.339*half,h,d)],radius*.048,rim,5)
    for d in (-.346,.346):
        tube('Circumferential groove',[(x+half*d,y+.995*radius*cos(TAU*i/count),
                                       z+.995*radius*sin(TAU*i/count)) for i in range(count)],
             .006, '#080f13',4,close=True)


for a in (-1,1):
    x=a*1.179
    wheel('Main tyres',a*1.683,-.347,-.492,.321,.117)
    wheel('Bow tyres',x,-.478,2.966,.19,.072,16)
    s.use('Main gear')
    tube('Trunnion',[(a*1.438,.169,-.592),(a*1.672,.169,-.592)],.095,teal,12)
    tube('Oleo',[(a*1.526,.169,-.592),(a*1.508,-.187,-.51)],.063,cream,10)
    tube('Slider',[(a*1.508,-.16,-.52),(a*1.513,-.347,-.492)],.043,rim,10)
    tube('Axle',[(a*1.476,-.347,-.492),(a*1.711,-.347,-.492)],.057,coal,9)
    tube('Torque links',[(a*1.522,-.084,-.543),(a*1.502,-.197,-.737),
                          (a*1.514,-.347,-.492)],.024,teal,7)
    s.use('Bow gear')
    tube('Drag strut',[(x,.201,2.678),(x,-.212,2.813)],.047,ivory,10)
    tube('Oleo piston',[(x,-.184,2.806),(x,-.268,2.836)],.037,rim,10)
    for k in (-1,1):
        u=x+.104*k
        tube('Caster fork',[(x,-.252,2.828),(u,-.278,2.851),(u,-.478,2.966)],.022,teal,7)
    tube('Stub axle',[(x-.128,-.478,2.966),(x+.128,-.478,2.966)],.028,brass,7)

s.export('petrel', 'petrelMeshes', {
    'cabin':['Hull','Cabin','Spinner'], 'tail':['Tail'],
    'port':['Port'], 'starboard':['Starboard'], 'floats':['Port float','Starboard float'],
    'glass':['Windows'], 'prop':['Blades'], 'aileron':['Ailerons'], 'flap':['Flaps'],
    'rudder':['Rudder'], 'elevator':['Elevators'],
    'main':['Main tyres'], 'bow':['Bow tyres'], 'legs':['Main gear'], 'fork':['Bow gear']
})
s.camera((10.2, 5.71, 16.2), (0,1.6,-.43), lens=48, width=1280, height=800)
s.lighting((0,1.6,-.35),arm=1.62)
s.save('Petrel 6')
if '--' in sys.argv:
    s.render(sys.argv[sys.argv.index('--')+1])
