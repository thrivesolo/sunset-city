"""Tern 4. Original short-haul sightseeing helicopter for the four heliports.

+Z points forward, +X seats the pilot, Y is height above the skid runners.
The engine sling and seat backs are visible through the wraparound canopy.
"""
from math import sin, cos, pi
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sculpt import Studio, TAU

s = Studio()
tube, box, bulb = s.tube, s.box, s.ellipsoid
white, gold, orange = '%#fff3d6', '%#ffb100', '%#f24b13'
ink, navy, seal, ruby = '#082437', '%#0a4454', '#16212b', '*#ff2214'
metal, zinc, brass, seats = ',#cfdddc', ',#5c6a6a', ',#ba8f5c', '#91442f'
glass, lamp = 'h#23658f', '*#fffdc8'


def ribs(stations):
    rows = []
    for z, y, w, top, keel, n in stations:
        points = []
        for i in range(24):
            a = i*pi/12
            u, v = sin(a), cos(a)
            points.append((abs(u)**n*w*(1 if u > 0 else -1),
                           y+abs(v)**n*(top if v > 0 else -keel), z))
        rows.append(points)
    return rows


def stripe(i, j):
    j = min(j, 23-j)
    return navy if j > 8 else orange if j == 8 else white if j == 7 else gold


s.use('Body')
tail = ribs([(-6.172,1.841,.066,.099,.091,1),(-5.88,1.812,.119,.119,.129,1),
             (-4.01,1.727,.175,.201,.199,.93),(-2.74,1.633,.219,.258,.273,.889),
             (-2.081,1.585,.334,.34,.369,.861),(-1.691,1.513,.516,.538,.602,.765),
             (-1.37,1.423,.665,.728,.826,.72),(-1.08,1.417,.826,.885,.942,.666),
             (-.83,1.411,.88,.927,.983,.618)])
s.loft('Swept tail boom', tail, stripe, (gold, ink), smooth=True)
cab = ribs([(-.83,1.411,.88,.927,.983,.618),(-.536,1.409,.907,.957,1.012,.61),
            (.17,1.406,.916,.947,1.037,.633),(.598,1.409,.902,.937,1.029,.652),
            (1.207,1.409,.883,.91,.984,.681),(1.687,1.386,.804,.787,.894,.752),
            (2.046,1.327,.654,.631,.711,.795),(2.318,1.23,.436,.428,.46,.913),
            (2.473,1.174,.187,.189,.195,.96),(2.5,1.163,.025,.036,.04,1)])
s.loft('Faceted keel', [row[7:18] for row in cab], lambda i,j: stripe(i,j+7), closed=False, smooth=True)
s.loft('Floor', [[row[9],row[-9]] for row in cab], ink, closed=False)
s.loft('Cabin roof', [row[-3:]+row[:4] for row in cab[:5]], gold, closed=False, smooth=True)
s.use('Canopy')
s.loft('Bubble windscreen', [row[-7:]+row[:8] for row in cab[4:]], glass, closed=False, smooth=True)
for a in (-1,1):
    s.loft('Side window', [[row[j*a] for j in range(3,8)] for row in cab[:5]],
           glass, closed=False, smooth=True)
    s.use('Body')
    for k in (0,2,4):
        tube('Window jamb', [cab[k][j*a] for j in range(3,8)], .044 if k != 4 else .029, ink)
    for j in [3,7]:
        tube('Window reveal', [row[j*a] for row in (cab[:5] if j == 3 else cab)],
             .042, gold if j == 7 else seal)
    tube('Door cut', [cab[0][a*7],cab[0][a*8],cab[1][a*9],cab[2][a*9],cab[3][a*9],
                      cab[4][a*9],cab[4][a*8],cab[4][a*7]],.008,seal,5)
    for k in (1,3):
        x,y,z = cab[k][7*a]
        tube('Flush latch',[(x,y-.052,z-.123),(x*1.029,y-.059,z-.084),
                            (x*1.026,y-.057,z+.076),(x,y-.052,z+.081)],.016,metal,6)
    s.use('Canopy')
s.use('Body')
tube('Windscreen top', cab[4][-3:]+cab[4][:4], .043, ink, 7)
tube('Centre post', [row[0] for row in cab[4:]]+[(0,1.113,2.466)], .021, ink, 7)
for a in [-1,1]:
    bulb('Chin lamp housing',(a*.314,.817,2.161),(.148,.127,.156),navy)
    bulb('Chin lamp',(a*.314,.825,2.287),(.106,.084,.051),lamp)
    bulb('Nacelle light',(a*.917,1.082,.34),(.047,.051,.086),ruby if a>0 else '*#61ffab')
    tube('Pitot',[(a*.512,.707,1.76),(a*.512,.638,2.456)],.013,metal,6)
# A tapered doghouse, combustion cans, louvred vents and rolled exhausts.
upper = ribs([(-2.033,1.886,.156,.159,.16,.866),(-1.737,1.998,.397,.309,.319,.794),
              (-1.32,2.142,.523,.443,.373,.649),(-.946,2.232,.542,.439,.321,.534),
              (-.21,2.363,.522,.387,.298,.512),(.494,2.345,.458,.303,.283,.632),
              (.817,2.31,.241,.128,.178,.851)])
s.loft('Doghouse',upper,lambda i,j: ink if i==3 and 2<=min(j,23-j)<=6 else gold,
       (zinc,gold),smooth=True)
for a in (-1,1):
    for i in range(8):
        box('Louvre',(a*.544,2.451,-.914+.091*i),(.051,.344,.026),zinc,rotation=(.23,0,0))
    x=a*.401
    tube('Exhaust',[(x,2.29,-1.091),(x,2.207,-1.464),(x*1.09,2.165,-1.929)],.157,zinc,16)
    tube('Heat shield',[(x*1.082,2.17,-1.849),(x*1.091,2.165,-1.944)],.167,metal,16)
    tube('Exhaust throat',[(x*1.09,2.165,-1.941),(x*1.091,2.165,-1.948)],.13,seal,16)
    tube('Intake',[(x*.924,2.411,.245),(x,2.397,.619)],.145,navy,14)
    tube('Mesh inlet',[(x,2.397,.611),(x,2.397,.626)],.116,seal,14)

# Bent skids and the two sprung cross-tubes.
s.use('Undercarriage')
for a in (-1,1):
    x=a*1.039
    tube('Skid',[(x,.119,-1.442),(x,.063,-1.221),(x,.063,1.58),
                 (x,.086,1.896),(x,.164,2.064),(x,.303,2.154)],.063,navy,12)
    for z in (-.739,1.163):
        tube('Abrasion plate',[(x,.057,z-.321),(x,.057,z+.316)],.057,metal,10)
        tube('Attachment',[(x,.067,z-.101),(x,.067,z+.11)],.089,ink,10)
        tube('Bow',[(x,.081,z),(a*.978,.311,z),(a*.828,.531,z),
                    (a*.661,.619,z),(0,.64,z)],.068,metal,10)
    tube('Crew step',[(x*.911,.28,-.254),(x*1.194,.316,-.179),
                      (x*1.194,.316,.862),(x*.918,.28,.981)],.031,zinc)
    box('Step tread',(x*1.194,.332,.356),(.13,.049,.89),seal,.016)
    for j in range(5):
        tube('Skid paint',[(x,.063,-1.082+j*.15),(x,.063,-1+j*.15)],.065,orange)

s.use('Flight deck')
for a in [-1,1]:
    for z in (-.567,.526):
        x=a*.384
        box('Seat frame',(x,.778,z+.165),(.581,.237,.587),ink,.064)
        box('Cushion',(x,.908,z+.184),(.532,.139,.591),seats,.055)
        box('Seat back',(x,1.29,z-.098),(.531,.813,.152),seats,.066,(-.088,0,0))
        box('Headrest',(x,1.851,z-.14),(.361,.27,.152),seats,.071)
        tube('Spine',[(x,1.269,z-.157),(x,1.859,z-.171)],.052,zinc)
        for k in [-1,1]:
            tube('Harness',[(x+.17*k,1.708,z-.14),(x+.15*k,1.579,z-.035),
                            (x+.129*k,1.368,z+.007),(x+.083*k,1.05,z+.045)],.026,ink,5)
    tube('Cyclic',[(a*.371,.725,1.199),(a*.371,1.064,1.237),(a*.371,1.389,1.083)],.027,seal)
    tube('Grip',[(a*.371,1.375,1.092),(a*.371,1.508,1.07)],.041,ink)
    bulb('Thumb switch',(a*.371,1.519,1.061),(.037,.017,.026),orange)
    tube('Headset wire',[(a*.313,2.281,.564),(a*.67,2.133,.48),
                        (a*.726,1.835,.361),(a*.667,1.458,.387)],.011,seal)
box('Console',(0,1.112,1.62),(.731,.869,.537),ink,.089)
box('Fascia',(0,1.423,1.58),(1.313,.471,.296),seal,.065)
box('Brow',(0,1.686,1.568),(1.372,.078,.417),navy,.037)
for a in (-1,1):
    x=a*.306
    box('Instrument panel',(x,1.459,1.427),(.491,.323,.043),ink,.021)
    box('Synthetic sky',(x,1.517,1.401),(.393,.157,.016),'*#2ca0c1')
    box('Terrain',(x,1.402,1.401),(.393,.084,.016),'*#ab6325')
    for u in (-.1,.1):
        box('Roll mark',(x+u,1.479,1.387),(.086,.016,.014),lamp)
    for i in range(5):
        for sign in (-1,1):
            box('Altitude tick',(x+sign*.154,1.378+i*.043,1.394),(.043,.006,.011),lamp)
    for j in range(5):
        tube('Button',[(x-.174+j*.078,1.328,1.422),(x-.174+j*.078,1.328,1.391)],
             .018, metal if j%2 else orange,7)

s.use('Tail')
fin = [[(a*x*.5,y,z) for a in (-1,1) for z in ((front,back) if a<0 else (back,front))]
       for x,y,front,back in [(.081,.746,-5.982,-6.293),(.136,1.726,-5.381,-6.164),
                              (.13,1.958,-5.386,-6.112),(.081,2.826,-6.006,-6.426),
                              (.078,2.913,-6.062,-6.452),(.069,3.229,-6.243,-6.584)]]
s.loft('Swept fin',fin,lambda i,j: [navy,white,gold,white,orange][i],(ink,orange),radius=.012)
tube('Stinger',[(0,1.274,-5.992),(0,.676,-6.241),(0,.391,-6.574),(0,.329,-6.867)],.031,metal)
bulb('Tail beacon',(0,3.287,-6.427),(.071,.068,.079),ruby)
for a in (-1,1):
    sections=[]
    for d,z,r,e in [(0,-4.543,.373,.049),(.929,-4.789,.262,.034),
                    (1.137,-4.851,.179,.031),(1.17,-4.876,.136,.026)]:
        sections.append([(a*d,1.772+e*sin(i*pi/6),z+r*cos(i*pi/6)) for i in range(12)])
    s.loft('Stabilizer',sections,lambda i,j:orange if i>0 else white,(white,orange),smooth=True)
    bulb('End plate',(a*1.15,1.803,-4.87),(.043,.146,.241),navy,8,5)
tube('Anti-torque shaft',[(-.24,1.866,-5.942),(.353,1.866,-5.942)],.088,zinc,12)
bulb('Gear cover',(-.129,1.867,-5.942),(.162,.16,.162),gold,12)
for i in range(6):
    tube('Driveline clamp',[(0,1.913,-4.81+i*.48),(0,1.98,-4.81+i*.48)],.039,zinc,7)
tube('Driveline',[(0,1.925,-5.676),(0,1.977,-4.236),(0,2.009,-2.041)],.031,metal,8)

s.use('Body')
tube('Mast',[(0,2.478,0),(0,3.142,0)],.103,metal,14)
for y,r,c in [(2.763,.239,seal),(2.813,.136,brass),(2.917,.209,zinc)]:
    tube('Swash plate',[(0,y,0),(0,y+.057,0)],r,c,14)
s.use('Rotor')
bulb('Rotor hub',(0,3.182,0),(.243,.086,.243),zinc,14,7)
bulb('Spinner',(0,3.292,0),(.158,.092,.158),gold,12,6)
for j in range(3):
    a=TAU*j/3+.28

    def polar(r,y=3.172,v=0):
        return (r*cos(a)+v*sin(a),y,r*sin(a)-v*cos(a))
    tube('Grip',[polar(.14),polar(.536)],.063,zinc,12)
    tube('Pitch link',[polar(.161,2.932,-.077),polar(.291,3.142,-.096)],.022,brass,7)
    for r in [.226,.311,.479]:
        tube('Pin',[polar(r,3.097),polar(r,3.232)],.031,metal,8)
    rows=[]
    for i,d,v,w in [(0,.379,0,.066),(1,.581,0,.104),(2,1.085,0,.151),
                    (3,4.352,-.012,.124),(4,4.579,-.021,.119),(5,4.873,-.056,.107),
                    (6,4.986,-.106,.083)]:
        rows.append([polar(d,3.167+y-.061*(d/5)**2,v+off*w)
                     for y,off in [(0,-1),(.031,-.64),(.022,.639),(0,1),(-.021,.134)]])
    s.loft('Composite blade',rows,lambda i,j: gold if i in (3,5) else metal if j==0 else ink,(zinc,gold))
s.use('Tail rotor')
for i in range(2):
    a=i*pi+.48

    def local(r,t=0):
        return (.323,1.866+sin(a)*r+cos(a)*t,-5.942+cos(a)*r-sin(a)*t)
    for u,v,c in [(.02,.19,zinc),(.19,.698,ink),(.698,.797,white),(.797,.896,orange)]:
        s.loft('Tail blade',[[(x+d,y,z) for d,k in [(-.016,-1),(-.016,1),(.016,1),(.016,-1)]
                              for x,y,z in [local(r,k*.07)]] for r in (u,v)],c,(c,c))
bulb('Tail boss',(.351,1.866,-5.942),(.089,.108,.108),white)
s.export('tern','ternMeshes',{
    'airframe':['Body','Tail','Undercarriage','Flight deck'],
    'glass':['Canopy'], 'rotor':['Rotor'], 'fin':['Tail rotor']
})
canopy = s.paint(glass).node_tree.nodes.get('Principled BSDF')
canopy.inputs['Roughness'].default_value = .127
canopy.inputs['Alpha'].default_value = .516
canopy.inputs['Coat Weight'].default_value = .436
s.camera((11.37,5.413,9.67), (0,1.588,-.827),lens=45,width=1350,height=844)
s.lighting((0,1.48,-.137),arm=1.4)
s.save('Tern 4')
if '--' in sys.argv:
    s.render(sys.argv[sys.argv.index('--')+1])
