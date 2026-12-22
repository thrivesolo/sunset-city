"""Original bent glass and cast-metal emblems for Ocean Drive.

All three plaques are drawn in the XY plane, with Z pointing toward the
boulevard. Enabled materials use the game's time-of-day lighting switch.
"""
import sys
from pathlib import Path
from math import sin, cos, pi

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sculpt import Studio, TAU, xyz

s = Studio()
pink, ice, rose = '*#ff5f8d', '*#68fff3', '*#ff9a71'
yellow, citrus, chalk = '*#ffe281', '*#cafe64', '*#fff5cc'
sky, plum, night = '#143a55', '#40203e', '#103b39'
gold, nickel, bronze = ',#e4b652', ',#b3d7db', ',#9f6732'


def oval(rx, ry, x=0, y=0, a=0, b=TAU, n=30):
    return [(x+rx*cos(a+(b-a)*i/n), y+ry*sin(a+(b-a)*i/n)) for i in range(n+1)]


def tube(name, line, paint, r=.037, z=.213, close=False):
    s.tube(name, [(x, y, z) for x, y in line], r, paint, 6, close=close, caps=not close)


def plate(name, outline, paint, z, thickness=.063):
    s.loft(name, [[(x, y, v) for x, y in outline] for v in (z-thickness, z)],
           paint, (paint, paint))


def cubic(start, runs, steps=9):
    result = [start]
    for c1, c2, end in runs:
        x0, y0 = result[-1]
        for i in range(1, steps+1):
            t = i/steps
            a, b, c, d = (1-t)**3, 3*t*(1-t)**2, 3*t*t*(1-t), t**3
            result.append((a*x0+b*c1[0]+c*c2[0]+d*end[0], a*y0+b*c1[1]+c*c2[1]+d*end[1]))
    return result


def ring(name, radius, color, y=0, x=0, width=.048, z=.149, n=48):
    tube(name, oval(radius, radius, x, y, n=n)[:-1], color, width, z, True)


s.use('Oceana')
shield = [(-2.44, .442), (-1.61, .442), (-1.265, .83), (-1.03, .83),
          (-.586, 1.368), (.586, 1.368), (1.03, .83), (1.265, .83),
          (1.61, .442), (2.44, .442), (2.44, -.416), (1.57, -.416),
          (1.071, -.923), (.56, -.923), (.284, -1.232), (-.284, -1.232),
          (-.56, -.923), (-1.071, -.923), (-1.57, -.416), (-2.44, -.416)]
plate('Enamel escutcheon', shield, sky, .073, .168)
tube('Cast rim', shield, gold, .076, .105, True)
for sign in (-1, 1):
    for i in range(3):
        y = .263-i*.249
        tube('Wing', [(sign*1.064, y), (sign*(2.318-.159*i), y)], ice, .042, .174)
plate('Cloisonne sun', oval(.841, .841, y=.124, n=44)[:-1], '#d74237', .146)
ring('Sun halo', .893, yellow, .124, width=.047, z=.182)
for j in range(5):
    y = .058-.141*j
    w = (.841**2-(y-.124)**2)**.5
    tube('Sun reflection', [(-w, y), (w, y)], rose, .036, .207)
for i in range(5):
    a = .223+(.776-i*.181)*pi
    tube('Ray', [(.947*cos(a), .124+.947*sin(a)), (1.163*cos(a), .124+1.163*sin(a))], yellow, .038, .185)
# Two soaring terns in front of the enamel disc.
for x, y, k in [(-.12, .174, 1.12), (.616, .542, .606)]:
    wing = cubic((-.791, .291), [((-.388,.405),(-.133,.196),(0,0)), ((.18,.333),(.397,.476),(.772,.428))])
    outline = [(x+a*k, y+b*k) for a, b in wing]
    tube('Tern return', outline, bronze, .086*k, .299)
    tube('Tern glass', outline, chalk, .045*k, .365)

s.use('Mirage')
shield = [(-1.576, -.855), (-1.852, .847), (1.293, 1.479), (1.797, -1.215)]
plate('Asymmetric fin', shield, plum, .043, .12)
tube('Anodised frame', shield, nickel, .061, .084, True)
ring('Night pool', 1.165, ice, .109, -.041, .039, .147)
for i in range(3):
    y = -.772-.175*i
    run = 1.538-.224*i
    tube('Surface glint', [(-run+.146*i, y), (run+.146*i, y)], ice, .031, .187)
# An original flamingo profile, formed as continuous bent-glass runs.
body = cubic((-.842, -.064), [((-.491,.127),(-.33,.358),(.198,.242)),
                                  ((.682,.127),(.693,-.221),(.236,-.361)),
                                  ((-.091,-.476),(-.552,-.239),(-.635,-.164))])
tube('Coverts', body, pink, .061, .248)
tube('Plumes', cubic((-.743,-.137), [((-.384,.077),(-.071,.132),(.196,.043))]), rose, .044, .257)
neck = cubic((.431, -.126), [((1.277,.324),(-.153,.685),(.263,1.172)),
                                 ((.448,1.393),(.776,1.298),(.849,1.117))])
tube('Neck', neck, pink, .073, .29)
tube('Bill', [(.884,1.147),(1.024,1.034),(1.031,.863)], yellow, .049, .316)
s.ellipsoid('Eye', (.687,1.173,.343), (.063,.063,.048), chalk, 8, 5)
tube('Foreleg', [(.077,-.389),(-.023,-.851),(.083,-1.228)], pink, .037, .295)
tube('Ankle', [(-.214,-.379),(-.728,-.729),(-.101,-.839)], rose, .036, .299)
for x, y in [(-1.157,.742), (-1.501,.34), (1.253,.563)]:
    for i in range(3):
        a = i*pi/3
        tube('Star flash', [(x+u*.142*cos(a), y+u*.142*sin(a)) for u in (-1, 1)], yellow, .022, .185)

s.use('Palms')
plate('Roundel', oval(1.439, 1.439, n=52)[:-1], night, .056, .162)
for j in range(2):
    ring('Halo', 1.427-j*.111, gold if not j else rose, width=.065-j*.031, z=.118)
for i in range(5):
    y = -.281-.16*i
    span = (1.21**2-y*y)**.5
    tube('Afterglow', [(-span,y), (span,y)], pink if i < 2 else ice, .036, .181)
for x, y, k, sign in [(-.32, .481, 1., 1), (.581, .125, .688, -1)]:
    stem = cubic((x,y), [((x-.342*sign,y-.333),(x-.301*sign,-.397),(x-.511*sign,-.688))])
    tube('Curved stem', stem, yellow, .069*k, .286)
    for i in range(7):
        a = 3.729-4.457*i/6
        u, v = cos(a)*k*.821, sin(a)*k*.674
        path = cubic((x,y), [((x+u*.518,y+v*.62+.389*k),(x+u*.839,y+v+.317*k),(x+u,y+v-.063))])
        tube('Fan palm', path, citrus if i % 2 else ice, .043*k, .284)
ring('Sundown', .179, yellow, .779, .629, .039, .206, 16)

s.export('sunroom', 'boulevardMeshes', {
    'ocean': ['Oceana'], 'bird': ['Mirage'], 'garden': ['Palms']
})
# The three separate emblems are hung as one display in the editable file.
for name, z in [('Oceana', 3.24), ('Mirage', 0), ('Palms', -3.293)]:
    for obj in s.groups[name].objects:
        obj.location.z += z
s.camera((.944, .261, 13.96), (0, 0, 0), 46.341, 826, 1344)
s.lighting((0,0,0), 1.071)
s.save('Ocean Drive emblems')
if '--' in sys.argv:
    s.render(sys.argv[sys.argv.index('--')+1])
