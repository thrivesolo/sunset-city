"""Swift 74. A striped pintail board with a three fin cluster.
The origin is the flotation point. Game axes are Y up and nose at -Z.
"""
from math import pi, sin, cos, sqrt
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sculpt import Studio, TAU

s = Studio()
shell = '01  Cedar stringer and fibreglass'
ink = '02  Stencil and pinstripes'
tail = '03  Fins and tail pad'
cream, poppy, gold = '#fff3cf', '#e44830', '#ffbe28'
cyan, navy, teal = '#10ada9', '#123047', '#036e79'

def section(t, u, y=0):
    rocker = .093 * t ** 2 - .048 * t ** 3 + .025 * t ** 6
    rail = .312 * max(.00003, 1 - abs(t)**2.65) ** .584 * (1-.075*t)
    return (rail*u, rocker + y*(1-.437*t*t), t*1.168)

def skin(u):
    return .048-.007*u*u-.008*abs(u)**6

s.use(shell)
T = [-cos(i*pi/28) for i in range(29)]
X = [-1,-.96,-.812,-.79,-.752,-.696,-.014,.014,.696,.752,.79,.812,.96,1]
bands = [poppy, gold, cream, navy, teal, cream, poppy, cream, teal, navy, cream, gold, poppy]
for j in range(len(X)-1):
    u,v = X[j:j+2]
    verts = [section(t,x,skin(x)) for t in T for x in (u,v)]
    faces = [(i,i+2,i+3,i+1) for i in range(0,len(verts)-2,2)]
    s.mesh('Glassed deck %02d' % j,verts,faces,bands[j],smooth=True,orient=False)
    verts = [section(t,x,-.042+.024*x*x) for t in T for x in (u,v)]
    s.mesh('Base %02d' % j,verts,[f[::-1] for f in faces],bands[j],smooth=True,orient=False)
for sign in (1,-1):
    rim = [(1,skin(1)),(1.046,.025),(1.067,.004),(1.043,-.01),(1,-.018)]
    verts = [section(t,u*sign,h) for t in T for u,h in rim]
    faces = [(a,a+5,a+6,a+1) for a in range(len(verts)-5) if a%5<4]
    s.mesh('Lap seam',verts,faces if sign>0 else [f[::-1] for f in faces],poppy,smooth=True,orient=False)

s.use(ink)
def mark(name, points, color, h):
    verts = [section(t,u,skin(u)+h) for t,u in points]
    s.mesh(name,verts,[tuple(range(len(points)))],color,orient=False)

# A diving swift against the last slice of daylight.
mark('Sunset',[(-.695+sin(i*TAU/28)*.083,cos(i*TAU/28)*.438)
              for i in range(28)],gold,.002)
for side in (-1,1):
    mark('Wing',[(-.661,0),(-.731,side*.554),(-.65,side*.357),(-.584,0)],navy,.004)
    mark('Trailing pin',[(-.568,0),(-.603,side*.238),(-.545,side*.108)],poppy,.005)
    mark('Swipe',[(.048,side*.27),(.166,side*.69),(.224,side*.69)],cyan,.003)

s.use(tail)
for j in range(10):
    t=.461+j*.039
    for u in (-.31,.31):
        mark('Traction block',[(t,u-.27),(t+.032,u-.27),(t+.032,u+.27),(t,u+.27)],
             teal if j in (0,9) else navy,.012)
for i in (-1,0,1):
    t=.824 if not i else .648
    x,y,z=section(t,i*.614,-.023)
    v=[(-.069,0),(-.041,-.059),(.024,-.119),(.104,-.146),(.058,-.07),(.059,0)]
    rings=[[(x+w-i*h*.15,y+h,z+u) for u,h in v] for w in (-.007,.007)]
    s.loft('Thruster fin',rings,navy,radius=.002)
    s.box('Fin plug',(x,y,z),(.043,.014,.174),cream,.004)
x,y,z=section(.906,0,.051)
s.ellipsoid('Leash cup',(x,y,z),(.032,.009,.032),navy,10,5)
s.tube('Leash loop',[(x-.016,y,z),(x,y+.016,z+.047),(x+.016,y,z)],.004,gold,6)
s.export('swift','swiftModel',{'deck':[shell,ink,tail]})
s.use('04  Workbench')
s.box('Plinth',(0,-.206,0),(8,.071,9),'#7a918c')
for z in (-.57,.44):
    s.box('Cradle',(0,-.103,z),(.47,.135,.114),'#bc8451',.021)
s.camera((1.381,2.35,1.471),(0,.053,.142),43,1216,768)
s.lighting((0,.058,0),.492)
s.save('Swift 74')
if '--' in sys.argv:
    s.render(sys.argv[sys.argv.index('--')+1])
