"""Suds. A drive-through service pavilion for Drift Plaza, in metres.
The moving carriage, barrel brushes and guide rails are separate assemblies.
"""
import sys
from pathlib import Path
from math import pi, cos, sin
sys.path.insert(0, str(Path(__file__).resolve().parent))
from sculpt import Studio, TAU

s = Studio()
tube,box,orb=s.tube,s.box,s.ellipsoid
teal, navy, coral, peach = '%#108393', '#103448', '%#fb4836', '#ffc67c'
ivory, metal, steel, grate='#fff2d5',',#c8d6d0',',#819197','#334959'
gold, aqua, bright, glow='*#ffb431','*#41faff','*#fff9ce','*#ff6652'

# Curved roof rails, glazed tile piers, structural cleats and tire guides.
s.use('Pavilion')
for k in [-1,1]:
    x=k*3.654
    for z in (-6.272,-2.381,2.381,6.272):
        box('Plinth',(x,.386,z),(.81,.772,.912),grate,.074)
        box('Tiled pier',(x,2.118,z),(.59,3.448,.66),ivory,.082)
        for a in (-1,1):
            box('Inset',(x+.303*a,2.313,z),(.046,2.969,.302),teal,.02)
        for i in (0,1,2):
            box('Ring beam',(x,3.481+.139*i,z),(.698,.088,.791),coral,.023)
        box('Cap',(x,3.931,z),(.974,.237,1.11),ivory,.035)
    for z in (-4.326,4.326,0):
        box('Seat wall',(x,.419,z),(.42,.833,4.129),teal,.066)
        box('Coping',(x,.852,z),(.482,.074,4.146),peach,.032)
        tube('Handrail',[(x,1.168,z-2.109),(x,1.168,z+2.109)],.052,metal)
        for j in (-1,1):
            tube('Tie',[(x,3.69,z+j*1.797),(x,2.838,z+j*1.124)],.046,steel)
    box('Curtain track',(k*2.793,3.937,0),(.239,.234,13.936),steel,.037)
    tube('Drive link',[(k*2.784,3.821,-6.81),(k*2.784,3.821,6.81)],.042,metal,8)
    for i in range(7):
        z=(i-3)*1.94
        box('Lamp case',(k*2.462,3.937,z),(.214,.141,1.617),navy,.043)
        box('Lamp',(k*2.462,3.849,z),(.167,.062,1.542),bright,.025)
    box('Roof side',(x,4.146,0),(1.751,.352,15.281),ivory,.157,segments=3)
    box('Tooth',(k*4.389,4.159,0),(.316,.281,15.118),teal,.079)
    for a in (-1,1):
        tube('Side neon',[(k*4.568,4.155+a*.083,-7.414),(k*4.568,4.155+a*.083,7.414)],
             .018,aqua,6)
    for z in (-6.881,6.881):
        box('Bollard',(k*2.767,.462,z),(.284,.924,.294),coral,.132)
        box('Reflector',(k*2.767,.668,z),(.29,.114,.306),bright,.048)
    for a in (-1,1):
        tube('Pipe',[(k*(3.61+.082*a),1.252,-6.482),(k*(3.61+.082*a),3.572,-6.482)],
             .035,metal,8)
    tube('Guide',[(k*1.533,.019,-7.244),(k*1.387,.04,-6.626),(k*1.387,.04,6.626),
                  (k*1.533,.019,7.244)],.039,peach,9)
    z=k*6.69
    box('Parapet',(0,4.347,z),(8.635,.598,1.877),teal,.167,segments=3)
    box('Lip',(0,4.058,z+.534*k),(8.715,.089,.922),ivory,.042)
    for i in (-2,-1,0,1,2):
        box('Soffit lamp',(i*1.487,4.008,z),(.879,.029,.322),bright)
for j in range(15):
    x=(j-7)*.376
    box('Visor',(x,4.152,0),(.289,.127,12.372),ivory if j%3 else teal,
        .026,rotation=(0,0,.266))
for z in (-5,-2.41,0,2.41,5):
    box('Purlin',(0,4.019,z),(7.931,.094,.127),navy,.016)

# A tilted roadside badge with bent tubing. Cut the letters from circular
# arcs with short tangent joins. The reverse has its own front face.
s.use('Badge')
def frame(points, radius=.026, tint=bright, depth=.19, close=False):
    tube('Bent neon',[(x+y*.161,y+.043*x,depth) for x,y in points],radius,tint,7,close=close)
def bow(x,y,r,a,b,n):
    return [(x+r*cos(t),y+r*sin(t)) for t in (a+(b-a)*i/n for i in range(n+1))]
rim=[(-3.264,-.898),(3.447,-.898),(2.987,.961),(-3.487,.961)]
s.loft('Suds marquee',[[(x+y*.161,y+.043*x,z) for x,y in rim] for z in (-.182,.078)],
       navy,(navy,navy),radius=.083)
frame(rim,.049,metal,.062,True)
frame([(x*.946,y*.842) for x,y in rim],.023,aqua,.119,True)
for x in (-1.936,1.511):
    path=[(x+.487,.466),(x+.221,.537)]+bow(x-.174,.276,.261,pi/2,pi*1.5,11)
    path+=bow(x+.103,-.246,.261,pi/2,-pi/2,11)+[(x-.314,-.507),(x-.49,-.439)]
    frame(path,.112,coral,.107)
    frame(path,.052,bright,.222)
u=[(-1.183,.521)]+bow(-.766,-.089,.417,pi,TAU,12)+[(-.349,.521)]
d=[(.022,-.506),(.022,.521)]+bow(.358,.0075,.5135,pi/2,-pi/2,12)+[(.022,-.506)]
for p in [u,d]:
    frame(p,.112,coral,.107)
    frame(p,.052,bright,.222)
for x,y,r in [(-2.746,.288,.225),(-2.528,.591,.121),(2.491,-.17,.413),(2.861,.424,.234),
              (2.421,.579,.124),(2.969,-.41,.11),(-2.76,-.346,.146)]:
    frame(bow(x,y,r,0,TAU,21)[:-1],.024,aqua,.147,True)
    frame(bow(x,y,r*.749,1.471,2.469,6),.014,bright,.178)
for x in (-2.21,2.21):
    box('Post',(x,-.992,-.067),(.139,1.184,.134),steel,.028)

s.use('Carriage')
for k in (-1,1):
    x=2.771*k
    box('Slide',(x,3.671,0),(.419,.342,.875),teal,.054)
    box('Rail actuator',(x,2.025,0),(.32,3.254,.628),coral,.109)
    for i in range(7):
        y=.494+.377*i
        tube('Brass nozzle',[(x,y,.172),(x-.276*k,y-.041,.172)],.044,metal,6)
        box('Status',(x-.061*k,y,-.331),(.079,.068,.056),aqua)
    box('Motor shroud',(x,3.013,0),(.617,.644,.729),teal,.092)
    for i in range(5):
        box('Louvre',(x,2.821+.079*i,.377),(.409,.036,.072),navy,.011)
    box('Pivot arm',(x*.724,2.734,0),(1.691,.129,.213),metal,.046)
box('Rail',(0,3.376,0),(5.784,.451,.69),ivory,.069)
box('Inspection strip',(0,3.411,.367),(4.691,.194,.064),aqua,.022)
for i in range(8):
    x=(i-3.5)*.579
    tube('Top wash jet',[(x,3.216,.18),(x,2.998,.376)],.057,steel,7)
s.use('Roller')
tube('Axle',[(0,.181,0),(0,2.783,0)],.136,steel,14)
for y in (.259,2.531):
    tube('Spinner',[(0,y-.081,0),(0,y+.081,0)],.368,navy,12)
for i in range(19):
    for a in range(18):
        u=a*TAU/18+.193*i
        r=.609+.061*cos(i*1.198+a*.136)
        y=.337+i*.114
        p=[(d*cos(t),v,d*sin(t)) for t,d,v in
           [(u,.121,y+.017),(u+.19,r,y-.081),(u+.41,r*.96,y+.041),(u+.11,.121,y+.149)]]
        tint=('#ea304d','#f97777','#fff0cf','#18b2c1','#096a91')[(a//2+i//4)%5]
        s.mesh('Wash cloth',p,[(0,1,2,3)],tint)
s.export('suds','sudsMeshes',{'hall':['Pavilion'],'sign':['Badge'],'trolley':['Carriage'],'brush':['Roller']})
for obj in s.groups['Badge'].objects:
    obj.location.z+=5.466
    obj.location.y-=6.973
for obj in list(s.groups['Roller'].objects):
    other=obj.copy()
    s.groups['Roller'].objects.link(other)
    obj.location.x+=1.704
    other.location.x-=1.704
s.camera((12.8,8.1,23.747),(0,2.397,.351),lens=48,width=1350,height=844)
s.lighting((0,2.27,0),arm=2.41)
s.save('Suds')
if '--' in sys.argv:
    s.render(sys.argv[sys.argv.index('--')+1])
