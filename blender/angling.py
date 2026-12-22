"""Four catch-and-release fish for Sundial Pier. Local forward is -Z.
The model is one unit long so the measured length sets its size in play.
"""
from pathlib import Path
import random
import sys
from math import sin, cos, sqrt

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sculpt import Studio, TAU, xyz
from mathutils import Vector

s = Studio()
ink, pearl, sun = '#172037', '#f9f4d7', '#ffbd30'


def fish(name, index, depth, width, back, flank, fin):
    s.use(name)
    barred, long, jack = index == 1, index == 2, index == 3
    form = [(-.5, .19, .063), (-.477, .39, .225), (-.445, .622, .467),
            (-.405, .795, .66), (-.36, .927, .847), (-.3, .986, .97),
            (-.23, 1, 1), (-.15, .993, .991), (-.02, .942, .911),
            (.094, .732, .66), (.192, .491, .4), (.271, .244, .192),
            (.306, .178, .144), (.35, .196, .177)]
    if long:
        form[:5] = [(-.50, .07, .08), (-.477, .177, .162), (-.445, .32, .313),
                    (-.405, .533, .515), (-.36, .775, .706)]
    rings = []
    for z, w, h in form:
        if jack and z < -.36:
            h *= 1.11
        row = []
        for j in range(20):
            a = TAU * j / 20
            y = depth * (h * cos(a) * (1 if cos(a) > 0 else .879))
            y += -.024 * max(0, (-.33-z)/.17) if not long else 0
            row.append((w * width * sin(a), y, z))
        rings.append(row)

    def hues(i, j):
        t = min(j, 19-j)
        return back if t < 3 else flank if t < 4 else '#b5c9c3' if t < 6 else '#dee7d8' if t < 8 else pearl

    s.loft('Silver flanks', rings, hues, (flank, fin), smooth=True)

    def profile(z, y, side, over=.001):
        i = next(k for k in range(len(form)-1) if form[k+1][0] >= z)
        t = (z-form[i][0]) / (form[i+1][0]-form[i][0])
        w, h = [(form[i][k]*(1-t)+t*form[i+1][k]) for k in [1, 2]]
        reach = y + (.024 * max(0, (-.33-z)/.17) if not long else 0)
        x = width * w * sqrt(max(.01, 1-(reach/(depth*h*(.887 if reach < 0 else 1)))**2))
        return ((x+over)*side, y, z)

    def membrane(label, points, paint, edge, side=0):
        # Radial fan. Each span tapers to a flexible trailing edge.
        a, *band = points
        vertices = [a] + band
        s.mesh(label, vertices, [(0, j, j+1) for j in range(1, len(band))], paint, orient=False)
        s.tube(label + ' ridge', [a, band[0]], .004 if side == 0 else .003, edge, 6)
        for j in range(1, 5):
            v = j / 5
            tip = tuple(x*(1-v) + y*v for x, y in zip(band[0], band[1]))
            s.tube(label + ' ray', [a, tip], .00145, edge, 4)

    for k in (-1, 1):
        # Forked tail, soft finlets and sickle-shaped dorsal and anal fins.
        t = .132 if long else .184
        membrane('Caudal fin', [(0, 0, .291), (0, k*t, .5), (0, k*.047, .436),
                 (0, 0, .417)], fin, back)
        start = -.277 if k > 0 else -.106
        height = depth * (1.48 if barred else 1.44 if long else 1.34)
        end = -.073 if long else .168 if barred else .031
        membrane('Dorsal' if k > 0 else 'Anal', [(0, k*depth*(.935 if k > 0 else .741), start),
                 (0, height*k, end), (0, depth*k*(.847 if k > 0 else .679), .065),
                 (0, k*depth*.352, .241), (0, k*depth*.193, .224)], fin, back)
        if long:
            for n in range(6):
                y, z = depth*k*(.573-n*.093), .092+n*.038
                s.mesh('Finlet', [(0, y, z), (0, y+k*.022, z+.037), (0, y-k*.014, z+.031)],
                       [(0, 1, 2)], fin, orient=False)
        eye = -.375 if long else -.41
        cy = depth * (.208 if long else .158)
        rad = .021 if long else .028
        x, y, z = profile(eye, cy, k, 0)
        for inc, r, col in [(0, rad, ink), (.005, rad*.843, sun), (.009, rad*.659, ink)]:
            s.ellipsoid('Eye', (x+k*inc, y, z), (.011, r, r), col, 10, 5)
        s.ellipsoid('Glint', (x+.019*k, y+.007, z-.006), (.003, .005, .005), pearl, 5, 4)
        s.tube('Jaw', [profile(-.499+.008*i, (-.003 if long else -.026)-i*.0016, k) for i in range(10)], .0028, ink, 5)
        for i in [-1, 1]:
            s.tube('Gill', [profile(-.33 + .042*cos(a) + .007*i, depth*.713*sin(a), k)
                            for a in (-1.28, -.78, -.43, 0, .47, .94, 1.34)], .0026,
                   pearl if i == 1 else back, 5)
        membrane('Pectoral', [profile(-.264, -.005, k), (k*width*1.81, -.039, -.056),
                 (k*width*1.41, -.065, -.117), profile(-.258, -.041, k)], fin, flank, k)
        if barred:
            for n in range(4):
                z = -.248+n*.112
                a, b = depth*(.73-n*.066), depth*(-.461+n*.037)
                vs = [profile(z + .019*sin(u*2.92)+j*.014*(1-u*.68), a*(1-u)+b*u, k, .001)
                      for u in (i/9 for i in range(10)) for j in (-1, 1)]
                s.mesh('Stripe', vs, [(j, j+1, j+3, j+2) for j in range(0, 18, 2)], back, orient=False)
        if jack:
            s.ellipsoid('Gill spot', profile(-.31, .041, k), (.006, .019, .021), ink, 8, 5)
            s.ellipsoid('Pectoral patch', profile(-.246, .007, k), (.007, .012, .018), ink, 8, 5)
        if long:
            rand = random.Random(84)
            for n in range(16):
                z = -.264+.029*n
                y = rand.uniform(-.38, .537)*depth*(1-n*.031)
                s.ellipsoid('Gold spot', profile(z, y, k, .001), (.003, .007, .01), '#d89820', 7, 4)
        else:
            s.tube('Silver line', [profile(-.255+j*.041, .017+.011*cos(.281*j), k)
                    for j in range(14)], .00191, pearl, 5)


fish('Pompano', 0, .177, .071, '#437974', '#7aada1', '#ffbd39')
fish('Palometa', 1, .184, .059, '#1b3545', '#5e9aaa', '#355b78')
fish('Spanish mackerel', 2, .084, .052, '#157779', '#65a296', '#316777')
fish('Crevalle jack', 3, .157, .081, '#4c6749', '#8da971', '#ecaf34')
models = {'pompano': 'Pompano', 'palometa': 'Palometa', 'mackerel': 'Spanish mackerel', 'jack': 'Crevalle jack'}
s.export('angling', 'anglingMeshes', {k: [v] for k, v in models.items()})
for j, name in enumerate(models.values()):
    for ob in s.groups[name].objects:
        ob.location += Vector(xyz((0, .317 if j < 2 else -.317, -.574 if j % 2 == 0 else .574)))
s.camera((3.24, .323, -.427), (0, 0, 0), 46)
s.lighting((0, 0, 0), .47)
s.save('Sundial catches')
if '--' in sys.argv:
    s.render(sys.argv[sys.argv.index('--') + 1])
