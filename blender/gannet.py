"""Gannet Point Light. An original hollow, accessible coastal lighthouse.
Units are metres. The game repeats one real 36-step revolution four times.
"""
from pathlib import Path
import sys
from math import sin, cos, pi, sqrt

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sculpt import Studio, TAU, xyz
from mathutils import Vector

s = Studio()
box, tube, oval = s.box, s.tube, s.ellipsoid
cream = 'm#f7e2bc'
brick = 'm#d9462c'
interior = 'm#e3ceb2'
footing, ivory, red = '#d7b18a', '#ffe9c8', '#c74631'
teal, iron, dark = '#096466', '#253745', '#15202a'
gold, copper = ',#c89854', ',#a9623c'
lens, light = '!#ffcf76', '*#fff3a2'
rise, count = .19, 36
gallery = 4 * count * rise
optic = 31.629
step = TAU / count


def polar(angle, r, y):
    return (-r*cos(angle), y, -r*sin(angle))


def circle(r, y, n=48):
    return [polar(TAU*i/n, r, y) for i in range(n)]


def ring(label, profile, tint, n=48, smooth=False):
    """Turn a radial section. An open centre is kept for the helix."""
    return s.loft(label, [circle(r, y, n) for r, y in profile+[profile[0]]], tint, smooth=smooth)


def course(label, z, a, b, h, col, n=48):
    return ring(label, [(a, z), (b, z), (b, z+h), (a, z+h)], col, n)


def sector(label, y, r1, r2, a, b, h, tint, n=8):
    rows = []
    for j in range(n+1):
        t = a+(b-a)*j/n
        rows.append([polar(t, r1, y), polar(t, r2, y), polar(t, r2, y+h), polar(t, r1, y+h)])
    s.loft(label, rows, tint, (tint, tint))


def barrel(y):
    return 4.183-.0471*y


def tile(label, a, d, y, cross, size, col, bevel=0):
    x, _, z = polar(a, d, y)
    return box(label, (x+sin(a)*cross, y, z-cos(a)*cross), size, col, bevel, (0, -a, 0), 1)


def sleeve(y, height, a, width, radius, door=False):
    # Cut reveals on the inner and outer skins share a single sill.
    d = radius(y+height*.5)
    w = d*sin(width)
    palette = footing if door else ivory
    if not door:
        for j in (-1, 1):
            tile('Stone reveal', a, d-.154, y+.5*height, j*w, (.654, height+.122, .117), palette)
        tile('Window apron', a, d-.152, y-.013, 0, (.846, .152, 2*w+.338), ivory)
        tile('Sash', a, d+.028, y+.52*height, 0, (.057, height, .048), iron)
        for h in (.36, .7):
            tile('Muntin', a, d+.023, y+h*height, 0, (.06, .044, 2*w), iron)
        for j in (-1, 1):
            tile('Window hinge', a, d+.069, y+height*.236, j*w, (.148, .269, .091), teal)
    tile('Lintel', a, d-.111, y+height+.039, 0, (.692, .236, 2*w+.298), palette)
    tile('Drip edge', a, d-.134, y+height+.176, 0, (.971, .079, 2*w+.52), iron)


def shell(label, levels, outer, thickness, exterior, inside, n=48):
    vertices, faces, paints = [], [], []
    for bottom, top, gap, dangle in levels:
        for j in range(n):
            a, b = j*TAU/n, (j+1)*TAU/n
            mid = (a+b)/2
            if gap is not None and cos(mid-gap) > cos(dangle):
                continue
            for sign, col in ((1, exterior(bottom+.001)), (-1, inside)):
                base = len(vertices)
                for theta, y in [(a, bottom), (b, bottom), (b, top), (a, top)]:
                    vertices.append(polar(theta, outer(y)-(thickness if sign < 0 else 0), y))
                order = [base, base+1, base+2, base+3]
                faces.append(order if sign < 0 else order[::-1])
                paints.append(col)
    s.mesh(label, vertices, faces, paints, orient=False)


# A deep rusticated portal, two open leaves, a fanlight and twin bronze lamps.
s.use('Masonry')
r = pi / 12
for h, a, b, d, color in [
        (-.195, 3.54, 4.711, .468, iron), (.273, 3.542, 4.532, .392, footing),
        (.665, 3.609, 4.391, .224, ivory), (.889, 3.616, 4.29, .095, teal)]:
    sector('Plinth', h, a, b, r, TAU-r, d, color, 44)
window_rows = [(.0, 2.82, 0, r), (2.82, 4.082, None, 0)]
for i in range(4):
    floor = i*rise*count
    y, a = floor+4.082, pi
    window_rows.extend([(y, y+1.846, a, pi/24), (y+1.846, floor+6.84, None, 0)])
    sleeve(y, 1.846, a, pi/24, barrel)
    y = floor+6.84
    if i < 3:
        window_rows.extend([(y, y+.821, None, 0), (y+.821, y+2.56, 0, pi/24),
                            (y+2.56, y+4.082, None, 0)])
        sleeve(y+.821, 1.739, 0, pi/24, barrel)
        for off, w, col in [(-.105, .093, footing), (-.012, .129, ivory), (.117, .056, teal)]:
            course('Belt course', y+off, barrel(y)-.073, barrel(y)+.085, w, col)
shell('Tapered shell', window_rows, barrel, .417, lambda y: [cream, brick, cream, brick][min(3, int(y/6.84))], interior)
sleeve(0, 2.82, 0, r, barrel, True)
for sign in (-1, 1):
    z = 1.159*sign
    box('Jamb', (-4.072, 1.412, z), (.81, 2.814, .31), ivory, .023)
    box('Quoin base', (-4.357, .271, z), (.652, .554, .557), iron, .036)
    for i in range(6):
        box('Quoin block', (-4.417, .745+i*.378, z), (.364, .361, .432), footing, .021, segments=1)
    box('Jamb cap', (-4.322, 2.942, z), (.671, .217, .546), ivory, .02)
    box('Door leaf', (-3.491, 1.348, sign*.991), (.971, 2.691, .12), teal, .024)
    for y in (.771, 1.97):
        box('Recess', (-3.491, y, sign*.92), (.726, 1.007, .041), iron, .012)
        box('Oak panel', (-3.491, y, sign*.896), (.63, .923, .034), teal)
    oval('Brass latch', (-3.162, 1.084, sign*.814), (.054, .054, .074), gold)
    x = -4.553
    tube('Lantern bracket', [(x, 2.441, z), (x-.342, 2.441, z), (x-.342, 2.279, z)], .039, iron)
    for y, a, b, h, col in [(2.229, .187, .07, .106, iron), (1.947, .121, .139, .282, light),
                             (1.88, .079, .144, .066, iron)]:
        tube('Lamp housing', [(x-.342, y, z), (x-.342, y+h, z)], [a, b], col, 8, smooth=False)
box('Portico fascia', (-4.291, 3.202, 0), (.928, .442, 3.116), iron, .042)
box('Portico cap', (-4.291, 3.469, 0), (1.043, .131, 3.27), gold, .029)
for j in range(11):
    a, b = pi*j/11, pi*(j+1)/11
    row = [(-4.23, 3.524, 0), (-4.23, 3.524+.649*sin(a), 1.482*cos(a)),
           (-4.23, 3.524+.649*sin(b), 1.482*cos(b))]
    s.mesh('Fanlight', row, [(0, 1, 2)], light if j % 2 else teal, orient=False)
tube('Arch', [(-4.253, 3.524+.65*sin(pi*j/36), 1.481*cos(pi*j/36)) for j in range(37)], .068, iron)
box('Ground floor', (0, -.056, 0), (6.31, .113, 6.31), footing)
for h in [1, 7.84, 14.68, 21.52]:
    for sign in (-1, 1):
        z = (barrel(h)-.547)*sign
        box('Internal lantern', (0, h+1.812, z), (.236, .553, .151), light, .021)
        for y in [h+1.514, h+2.108]:
            box('Wall bracket', (0, y, z), (.32, .092, .38), iron, .015)

# A full spiral turn. No facades behind the stairs. The handrails have an
# unbroken rise and the tread noses are offset to keep individual steps clear.
s.use('Helix')
tube('Column', [(0, -.05, 0), (0, 6.86, 0)], .341, teal, 18)
for i in range(count):
    a, b = i*step, (i+1)*step
    y = rise*(i+1)
    sector('Cast iron tread', y-.062, .369, 2.14, a, b+.005, .062, iron, 2)
    sector('Brass nosing', y, .843, 2.13, a, a+.017, .009, gold, 1)
    sector('Inner stub', y-.098, .264, .871, a, a+.047, .049, teal, 1)
    sector('Riser', y-rise-.023, .471, 2.125, a, a+.016, rise-.03, dark, 1)
    if i % 2 == 0:
        for radius in [.81, 2.091]:
            tube('Spindle', [polar(a, radius, y-.037), polar(a, radius, y+.941)], .025, iron, 6, smooth=False)
            tube('Socket', [polar(a, radius, y), polar(a, radius, y+.111)], .046, teal, 6, smooth=False)
    if i%4 == 1:
        sector('Step marker', y-.155, 1.955, 2.104, a-.003, a, .043, light, 1)
for radius in [.81, 2.093]:
    for h, paint, gauge in [(.586, teal, .018), (1.123, gold, .045)]:
        tube('Continuous handrail', [polar(j*step/2, radius, h+j*rise/2) for j in range(73)], gauge, paint, 7, caps=False)
for y in [.06, 3.498, 6.812]:
    tube('Bearing', [(0, y-.097, 0), (0, y+.034, 0)], .396, gold, 14)

# Cantilever gallery with an open passage to the last stair.
s.use('Gallery')
ring('Cornice', [(2.586, 25.814), (3.063, 25.814), (3.174, 26.071), (3.403, 26.201),
                 (3.759, 26.939), (4.169, 27.065), (4.19, 27.311), (2.581, 27.311)], ivory)
course('Cornice seam', 26.073, 2.937, 3.453, .094, teal)
course('Deck', gallery-.117, 2.113, 4.241, .117, iron)
course('Apron', gallery-.284, 4.11, 4.239, .177, teal)
course('Safety stripe', gallery-.172, 4.235, 4.25, .063, gold)
course('Curb', gallery, 4.066, 4.184, .123, teal)
for i in range(24):
    a = TAU*i/24
    tile('Deck support', a, 3.136, 26.738, 0, (1.211, .671, .218), red)
    tube('Corbel', [polar(a, 2.872, 25.218), polar(a, 4.055, 27.108)], [.122, .145], iron, 7)
    tube('Rail post', [polar(a, 4.112, gallery+.089), polar(a, 4.112, gallery+1.184)], .046, teal, 8)
    tube('Post foot', [polar(a, 4.112, gallery+.076), polar(a, 4.112, gallery+.226)], .084, iron)
    if i%3 == 0:
        tube('Gallery lamp', [polar(a, 4.112, gallery+1.184), polar(a, 4.112, gallery+1.274)], .087, light, 8)
        oval('Gallery lamp cap', polar(a, 4.112, gallery+1.281), (.097, .041, .097), iron, 8, 4)
for h in [.399, .724, 1.139]:
    tube('Guard rail', circle(4.11, gallery+h, 72), .041 if h > 1 else .027, gold if h > 1 else iron, 6, close=True)
# Omit the last sixty degrees of landing, where the stair leaves the well.
sector('Landing', gallery-.11, .309, 2.18, -.036, TAU-2.377, .111, iron, 34)
box('Step plate', (-1.812, gallery-.027, .034), (.753, .058, .574), iron)
r = pi/8
shell('Lantern pedestal', [(gallery, gallery+2.343, 0, r),
                           (gallery+2.343, gallery+3.018, None, 0)],
      lambda y: 2.219, .117, lambda y: teal, iron)
for j in [-1, 1]:
    box('Upper doorway', (-2.079, gallery+1.138, .79*j), (.28, 2.369, .162), ivory, .012)
box('Upper drip edge', (-2.219, gallery+2.406, 0), (.636, .187, 2.303), gold, .019)
for i in range(1, 16):
    a = TAU*i/16
    tile('Lower lantern rib', a, 2.212, gallery+1.416, 0, (.092, 2.833, .095), iron)
    if i % 2 == 0:
        for j in range(4):
            tile('Vent', a, 2.202, gallery+1.146+j*.125, 0, (.142, .064, .58), dark)
course('Lamp floor', gallery+2.677, .113, 2.557, .201, iron)
course('Brass fillet', gallery+2.873, 2.032, 2.524, .086, gold)
course('Window sill', gallery+2.904, 2.18, 2.374, .192, teal)
for j in range(16):
    a, b = j*TAU/16, (j+1)*TAU/16
    tile('Iron mullion', a, 2.228, optic, 0, (.127, 2.613, .132), iron)
    tube('Diagonal stay', [polar(a, 2.22, 30.311), polar(b, 2.22, 32.869)], .0245, gold, 5)
course('Lantern crown', 32.792, 2.021, 2.533, .261, iron)
course('Eaves', 32.982, 2.123, 2.741, .154, teal)
course('Eaves highlight', 33.112, 2.029, 2.769, .056, gold)
profile = [(2.592, 33.175), (2.369, 33.358), (2.192, 33.827), (1.906, 34.254),
           (1.501, 34.702), (1.041, 35.016), (.624, 35.198), (.091, 35.297)]
s.loft('Patinated cupola', [circle(r, y, 40) for r, y in profile], '#176566', (iron, teal), smooth=True)
for j in range(16):
    tube('Copper seam', [polar(TAU*j/16, r, y) for r, y in profile], .032, copper, 6)
tube('Finial base', [(0, 35.182, 0), (0, 35.43, 0), (0, 35.566, 0)], [.454, .351, .149], iron, 16)
oval('Gilded ball', (0, 35.842, 0), (.337, .352, .337), gold, 16, 9)
tube('Vane spindle', [(0, 36.143, 0), (0, 37.198, 0)], [.078, .027], gold)
tube('Vane', [(-.936, 36.68, 0), (.93, 36.68, 0)], .036, copper)
s.mesh('Swallow tail', [(-1.24, 36.953, 0), (-.633, 36.739, 0), (-.633, 36.623, 0),
                        (-1.24, 36.414, 0), (-1.089, 36.678, 0),
                        (.754, 36.863, 0), (1.276, 36.683, 0), (.754, 36.495, 0)],
       [(4, 0, 1, 2), (4, 2, 3), (5, 6, 7)], gold, orient=False)

# A pair of concentric, stepped dioptric panels on an independently turning
# carriage. Each ring has its own section, producing highlights in grazing sun.
s.use('Optic')
tube('Turntable', [(0, 30.249, 0), (0, 30.556, 0)], [1.355, 1.224], iron, 24)
tube('Bearing drum', [(0, 30.467, 0), (0, 30.701, 0)], [.597, .697], gold, 16)
tube('Burner', [(0, 30.47, 0), (0, 32.566, 0)], [.373, .21], lens, 18)
for j in (-1, 1):
    x = 1.159*j
    tube('Bracket', [(0, 30.538, 0), (x, 30.659, 0), (x, 30.898, 0)], .097, copper)
    oval('Bullseye', (x, optic, 0), (.217, .432, .432), lens, 20, 10)
    for k in range(6):
        r = .411+k*.103
        def ring_xy(w, d):
            return [(x+j*d, optic+w*sin(TAU*h/32), w*cos(TAU*h/32)) for h in range(32)]
        s.loft('Fresnel prism', [ring_xy(r, .119), ring_xy(r+.089, .031), ring_xy(r+.102, .114)],
               lambda q, u: ('!#ffdd8c' if k%2 else '*#ffca61') if q == 0 else '#ffbb45', smooth=True)
    tube('Rim', [(x, optic+1.059*sin(TAU*i/36), 1.059*cos(TAU*i/36)) for i in range(36)],
         .071, gold, 7, close=True)
    for k in (-1, 1):
        tube('Lens mount', [(0, optic, k*1.069), (x, optic, k*1.069)], .068, iron)
s.export('gannet', 'gannetMeshes', {'shaft': ['Masonry'], 'stairs': ['Helix'], 'lantern': ['Gallery'], 'lamp': ['Optic']})

# Linked stair sections in the editable scene share a single set of mesh data.
for k in range(1, 4):
    s.use('Revolution ' + str(k+1))
    for original in s.groups['Helix'].objects:
        instance = original.copy()
        instance.location += Vector(xyz((0, 6.84*k, 0)))
        s.collection.objects.link(instance)
s.camera((-34.97, 22.83, 18.84), (0, 18.413, 0), 34, 872, 1256)
s.lighting((0, 18.424, 0), 4.78)
s.save('Gannet Point Light')
if '--' in sys.argv:
    s.render(sys.argv[sys.argv.index('--') + 1])
