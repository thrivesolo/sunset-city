"""Studio of sculpted shop signs in game metres. All tubing is hand drawn."""
import sys
from pathlib import Path
from math import pi, cos, sin

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sculpt import Studio, TAU

s = Studio()
chrome, copper = ',#b1c7c9', ',#c88e46'
cream, sun, orange, rose = '*#fff3bf', '*#ffcf51', '*#ff673e', '*#ff4d6a'
mint, blue, plum, deep = '*#beff48', '*#41ece4', '#452038', '#132335'


def line(path, color, width=.029, z=.191, closed=False, name='Contour'):
    s.tube(name, [(x, y, z) for x, y in path], width, color, 6, close=closed, caps=not closed)


def slab(path, color, z=.071, depth=.102, name='Enamel panel'):
    s.loft(name, [[(x, y, v) for x, y in path] for v in (z-depth, z)], color, (color, color))


def ring(x=0, y=0, r=1, d=None, n=32, a=0, b=TAU):
    return [(x+r*cos(t), y+(d or r)*sin(t)) for t in (a+i*(b-a)/n for i in range(n+1))]


def circle(x,y,r,c,width=.028,z=.172):
    line(ring(x,y,r,n=14 if r<.4 else 34)[:-1], c, width, z, True, 'Bent glass')


def icon(name, color, edge):
    s.use(name)
    slab(ring(r=.974)[:-1], color)
    circle(0,0,.953,chrome,.034,.086)
    circle(0,0,.879,edge,.027,.124)


def stroke(points, steps=6):
    result = []
    for i in range(len(points)-1):
        a, b, c, d = (points[k] for k in (max(0,i-1),i,i+1,min(i+2,len(points)-1)))
        for k in range(steps):
            t = k/steps
            result.append(tuple((2*v+(-u+w)*t+(2*u-5*v+4*w-x)*t*t+(-u+3*v-3*w+x)*t**3)*.5
                                for u,v,w,x in zip(a,b,c,d)))
    return result+[points[-1]]


s.use('Starling')
# Folded aluminium body over a pair of stanchions. The slash at the tail
# matches the swept back entry canopy on the ground floor.
outline=[(-5.93,-1.437),(-4.93,.184),(-5.171,1.143),(-1.88,1.211),(5.337,1.541),
         (4.803,.147),(5.807,-1.342),(-1.292,-1.031)]
slab(outline,deep,.058,.33)
line(outline,chrome,.092,.056,True,'Rolled brightwork')
line([(x*.971,y*.911) for x,y in outline],blue,.038,.157,True,'Horizon')
for k in [-1,1]:
    s.box('Strut',(k*2.867,-1.474,-.146),(.118,1.412,.118),chrome,.023)
    s.box('Footing',(k*2.867,-2.072,-.146),(.558,.254,.47),deep,.036)
# Starling is a joined single-stroke script. Preserve breathing room between
# crossings by bending the returning tube at a second depth.
letters = [
    [(-.1,.387),(.121,.813),(.716,1.073),(1.122,.844),(.846,.542),(.274,.252),
     (.196,.031),(.592,-.134),(.77,-.381),(.521,-.683),(-.138,-.819),(-.506,-.588),(-.216,-.353),(.176,-.486)],
    [(.22,1.177),(.054,.326),(-.049,-.477),(.114,-.591),(.437,-.327)],
    [(.687,.034),(.531,.225),(.128,.048),(-.031,-.352),(.047,-.567),(.362,-.536),
     (.721,.149),(.615,-.448),(.731,-.561),(.956,-.315)],
    [(0,-.527),(.141,.188),(.017,.089),(-.169,-.203),(.054,.011),(.448,.154),(.495,-.072),(.662,-.096)],
    [(-.129,-.222),(.322,.497),(.491,1.099),(.327,1.169),(.073,.499),(-.039,-.256),(.051,-.584),(.408,-.336)],
    [(.193,.192),(-.011,-.381),(.062,-.551),(.367,-.339)],
    [(-.123,-.269),(.167,.154),(.052,-.529),(.24,-.13),(.607,.153),(.689,-.033),(.573,-.453),(.677,-.532),(.924,-.289)],
    [(.691,.103),(.49,.238),(.099,-.007),(-.031,-.426),(.102,-.554),(.417,-.452),
     (.723,.177),(.512,-.816),(.083,-1.166),(-.201,-.974),(.493,-.608),(1.09,-.171)]
]
for i,(x,letter) in enumerate(zip((-3.416,-2.052,-1.451,-.386,.523,1.174,1.602,2.671),letters)):
    pts=stroke([(x+u+.16*v,v*.836+x*.037) for u,v in letter],4)
    line(pts,'#6b2534',.099,.181,False,'Script channel')
    line(pts,rose,.051,.279+.017*(i%2),False,'Rose lettering')
line([(-2.389,.229),(-1.251,.334)],rose,.056,.36)
s.ellipsoid('Dot',(1.49,.556,.278),(.091,.095,.081),rose)
# Streamline swallow and star flash.
for k in range(3):
    y=-.854+.089*k
    line([(-4.263,y-.127),(-3.325,y),(.498,y+.083),(2.422-k*.19,y+.027)],cream,.023,.217)
for x,y,size in [(4.274,.546,.734),(-4.437,.336,.587),(2.94,.85,.208)]:
    flash=[(x+cos(i*pi/4)*size*(1 if not i%2 else .252),
            y+sin(i*pi/4)*size*(1 if not i%2 else .252)) for i in range(8)]
    slab(flash,sun,.182,.09,'Star flash')
    line(flash,cream,.024,.211,True,'Flash edge')
    s.ellipsoid('Nucleus',(x,y,.246),(.078,.078,.067),cream,8,5)

icon('Slice',plum,cream)
crust=stroke([(-.628,.289),(-.348,.461),(0,.546),(.362,.462),(.633,.272)])
line(crust,orange,.073,.166)
line([(-.61,.223),(.017,-.684),(.594,.211)]+list(reversed([(x,y-.095) for x,y in crust[1:-1]])),sun,.043,.24,True)
for x,y,r in [(-.248,.152,.113),(.168,.077,.119),(-.055,-.241,.077)]:
    circle(x,y,r,rose,.038,.251)

icon('Espresso','#074951',blue)
line(stroke([(-.522,.072),(-.47,-.16),(-.314,-.373),(.141,-.387),(.348,-.224),(.412,.07),(-.522,.072)]),cream,.039)
line(stroke([(.399,.02),(.598,.09),(.672,-.054),(.478,-.236),(.291,-.269)]),sun,.033)
line([(-.535,-.45),(-.366,-.528),(.339,-.528),(.502,-.449)],sun,.034)
for u in (-.298,-.033,.23):
    line(stroke([(u,.236),(u+.072,.394),(u-.033,.548),(u+.037,.684)]),orange,.032)

icon('Scoop','#412352',rose)
cone=[(-.267,-.029),(0,-.732),(.267,-.029)]
line(cone+[cone[0]],sun,.037)
for i in range(3):
    line([(-.193+i*.049,-.132-.155*i),(.091-i*.046,-.326-.136*i)],sun,.019)
for x,y,c in [(-.203,.117,blue),(.203,.117,cream),(.0,.394,rose)]:
    s.ellipsoid('Scoop',(x,y,.162),(.221,.219,.078),c,11,6)
circle(.056,.622,.078,orange,.027,.245)

icon('Grove','#104045',sun)
circle(.015,-.122,.523,orange,.048,.175)
for j in range(8):
    a=TAU*j/8
    line([(.016+r*cos(a),-.124+r*sin(a)) for r in (.087,.426)],sun,.032,.215)
for sign in [-1,1]:
    leaf=[(sign*x,y) for x,y in [(0,.506),(.177,.693),(.469,.693),(.38,.548),(.19,.468)]]
    slab(leaf,mint,.164,.066,'Citrus leaves')

icon('Breakwater',deep,blue)
wave=stroke([(-.753,-.143),(-.44,.041),(-.11,.441),(.318,.573),(.691,.291),
             (.346,.331),(.051,-.033),(.314,-.292),(.678,-.181)])
line(wave,blue,.061,.226)
line(stroke([(-.681,-.303),(-.142,-.137),(-.037,-.393),(.371,-.489),(.624,-.378)]),cream,.034,.191)
circle(-.412,.497,.137,sun,.049)
line([(u,-.576+.044*sin(13*u)) for u in (i/20 for i in range(-9,10))],blue,.023,.17)

icon('Taqueria','#413143',mint)
line(ring(0,-.269,.697,.765,n=18,a=0,b=pi)+[(.697,-.269)],sun,.053,.238)
line(ring(0,-.254,.508,.577,n=16,a=0,b=pi),orange,.044,.208)
for i in range(7):
    x=cos(i*pi/6)*.621
    y=-.269+.822*sin(i*pi/6)
    s.ellipsoid('Pepper',(x,y,.143),(.106,.121,.083),mint if i%2 else rose,7,4)
line([(-.419,-.419),(.418,-.419)],cream,.024,.209)
for k in [-1,1]:
    line([(0,-.554),(.207*k,-.568)],sun,.027,.188)

logos=['Starling','Slice','Espresso','Scoop','Grove','Breakwater','Taqueria']
s.export('mainstreet','shopSigns',{name.lower():[name] for name in logos})
for index,name in enumerate(logos):
    for obj in s.groups[name].objects:
        if not index:
            obj.location.z+=1.418
        else:
            obj.location.x+=(index-3.5)*2.196
            obj.location.z-=1.938
s.camera((.994,.474,17.514),(0,0,0),46.212,1396,764)
s.lighting((0,0,0),1.492)
s.save('Starling and Main Street')
if '--' in sys.argv:
    s.render(sys.argv[sys.argv.index('--')+1])
