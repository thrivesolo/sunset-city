"""Model the Kestrel 25 runabout with a separate steering outboard in Blender."""
from pathlib import Path
import sys
from math import sin, cos, pi

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sculpt import Studio, TAU
from mathutils import Vector

s = Studio()
gel = '%#f5f0d8'
hull = '%#0f6170'
boot = '%#14303d'
stripe = '%#ff7b43'
metal = ',#c4d0cd'
rubber = '#19202a'
glass = 'h#427b87'
cloth = '#f5e9cb'
seat = '#c67145'
dark = '#31363e'
gold = ',#d5b379'
tile = 'w#bc8655'
box, tube, puff = s.box, s.tube, s.ellipsoid

# Fair offsets at eleven transverse stations. Deck, inner bulwarks and
# keel form one continuous shell. The stem gains both deadrise and rake.
stations = [
    (-3.46, 1.04, .795, -.38, .00), (-3.20, 1.14, .804, -.405, .00),
    (-2.68, 1.212, .815, -.453, .00), (-1.84, 1.254, .846, -.507, .00),
    (-.42, 1.269, .907, -.537, .021), (.49, 1.245, .961, -.52, .074),
    (1.23, 1.17, 1.023, -.431, .13), (1.962, 1.041, 1.102, -.294, .17),
    (2.65, .83, 1.18, -.083, .27), (3.24, .556, 1.253, .277, .29),
    (3.73, .237, 1.301, .745, .227), (3.96, .028, 1.325, 1.138, .124)
]
ribs = []
edge_material = [boot, boot, hull, hull, stripe, hull, rubber, gel, gel, gel, '#a98b6a']
for z, w, h, keel, rake in stations:
    c = max(keel + .016, .018 + .081 * max(z, 0))
    sheer = min(1, (h - c) / .432)
    sole = min(h - .084, max(.318, keel + .13, .32 + max(0, z - 1.4) * .384))
    side = [
        (w * .646, keel * .41 + c * .59, z - rake), (w * .817, c, z - rake * .84),
        (w * .884, c + .053 * sheer, z - rake * .76), (w * .96, h - .237 * sheer, z - rake * .31),
        (w * .973, h - .183 * sheer, z - rake * .268), (w * .992, h - .109 * sheer, z - rake * .14),
        (w, h - .071 * sheer, z - rake * .09), (w * .987, h, z), (w * .869, h, z),
        (w * .818, sole, z - rake * .062)]
    ribs.append([(0, keel, z - rake * 1.36)] + side + [(-x, y, z) for x, y, z in reversed(side)])

# Fair the hull between stations, preserving the keel and chines as
# intentionally sharp longitudinal creases. Close the two end sections.
def fair(rows):
    result = []
    for i in range(len(rows) - 1):
        for u in (0., .333333, .666667):
            row = []
            for j in range(len(rows[0])):
                a, b, c, d = [Vector(rows[min(len(rows) - 1, max(0, i + k))][j]) for k in (-1, 0, 1, 2)]
                row.append(.5 * (2*b + u*(c-a) + u*u*(2*a-5*b+4*c-d) + u**3*(3*b-a-3*c+d)))
            result.append(row)
    return result + [rows[-1]]


ribs = fair(ribs)
shell = s.loft('Deep V and cockpit liner', ribs, lambda row, j: edge_material[min(j, 20 - j)],
               (gel, gel), smooth=True)
for edge in shell.data.edges:
    a, b = edge.vertices
    i = min(a % 21, 21 - a % 21)
    if a % 21 == b % 21 and i in (0, 2, 3, 6, 7, 8, 9, 10):
        edge.use_edge_sharp = True
for face in shell.data.polygons:
    if len(face.vertices) > 4:
        face.use_smooth = False
for side in (-1, 1):
    def line(index):
        return [p[index * side] for p in ribs]
    tube('Stainless rub rail', line(7), .017, metal, 6)
    tube('Boot stripe', line(3), .012, gel, 5)
    # A small winged emblem on each quarter, made from three tapered inlays.
    def flank(t, v):
        a = Vector(ribs[6][3 * side]).lerp(Vector(ribs[6][4 * side]), v)
        b = Vector(ribs[9][3 * side]).lerp(Vector(ribs[9][4 * side]), v)
        p = a.lerp(b, t)
        p.x += .013 * side
        return p
    for i in range(3):
        s.mesh('Kestrel wing', [flank(.196 + .057 * i, .338 + .148 * i),
               flank(.373 + .074 * i, .354 + .14 * i), flank(.669 + .091 * i, .518 + .148 * i)],
               [(0, 1, 2)], gold, orient=False)
    tube('Chine strip', line(2)[:-2], .018, boot, 5)
    for factor in (.406, .616):
        tube('Planing strake', [(x * factor, y * factor + row[0][1] * (1 - factor) - .025, z)
             for (x, y, z), row in zip(line(1)[:-3], ribs)], .025, boot, 4)
    # Recessed transom steps, capped cleats and stainless drains.
    box('Boarding step', (side * .758, .291, -3.552), (.618, .185, .935), gel, .075)
    for j in range(5):
        box('Swim step tread', (side * (.535 + j * .11), .389, -3.566), (.099, .023, .798), tile, .011, segments=1)
    box('Transom latch', (side * .839, .597, -3.469), (.104, .119, .037), metal, .01, segments=1)
    tube('Underwater light', [(side * .79, .197, -3.453), (side * .79, .197, -3.481)], .046, '*#49bce5')
    for xx, yy, zz in [(1.105, .843, -2.23), (1.176, .916, -.37), (.818, 1.17, 2.45)]:
        for k in (-1, 1):
            tube('Cleat pin', [(side * xx, yy, zz + k * .043), (side * xx, yy + .062, zz + k * .043)], .017, metal, 5)
        tube('Cleat', [(side * xx, yy + .054, zz - .104), (side * xx, yy + .054, zz + .104)], .022, metal, 6)
    for i in (6, 7, 8, 9, 10):
        z, w, y, _, _ = stations[i]
        tube('Bow rail stanchion', [(side * w * .939, y, z), (side * w * .969, y + .187, z)], .014, metal, 5)
    tube('Grab rail', [(side * w * .969, y + .187, z) for z, w, y, _, _ in stations[6:-1]], .021, metal)
    puff('Navigation light bezel', (side * .773, 1.227, 2.682), (.071, .056, .104), metal, 8, 5)
    puff('Port red or starboard green', (side * .791, 1.254, 2.682), (.061, .046, .087),
         '*#ff4328' if side > 0 else '*#41efad', 8, 4)
box('Anchor locker', (0, 1.205, 3.263), (.654, .106, .517), gel, .041, (-.108, 0, 0))
box('Lock', (0, 1.28, 3.315), (.115, .013, .106), metal, .005, segments=1)
tube('Stem fitting', [(0, 1.297, 3.54), (0, 1.345, 3.984)], .058, metal)

s.use('Interior')
for i in range(-9, 10):
    length = 4.951 if abs(i) < 8 else 4.612
    box('Teak sole', (.103 * i, .325, -.92), (.098, .021, length), tile if i % 3 else 'w#c99564')
box('Aft locker', (0, .551, -2.755), (1.957, .439, .879), gel, .058)
for side in (-1, 1):
    box('Cockpit coaming', (side * 1.044, .717, -1.145), (.11, .236, 2.959), cloth, .044)
    box('Coaming inlay', (side * .983, .708, -1.145), (.014, .049, 2.78), seat, .005, segments=1)
    tube('Step wash', [(side * .98, .45, -2.33), (side * .98, .45, -.275)], .013, '*#ffbd77', 5)
    box('Rear seat', (side * .478, .775, -2.621), (.94, .18, .668), cloth, .061)
    box('Rear bolster', (side * .478, .979, -3.021), (.936, .527, .197), seat, .064, (.238, 0, 0))
    box('Rear piping', (side * .478, 1.157, -3.082), (.938, .034, .203), cloth, .015, (.238, 0, 0), 1)
    for j in range(5):
        box('Rear bolster fluting', (side * (.121 + j * .177), .982, -2.926), (.163, .323, .046), cloth, .021, (.238, 0, 0), 1)
    # Twin bolstered seats stand on suspended telescopic pedestals.
    x = side * .536
    tube('Seat plinth', [(x, .318, -.637), (x, .414, -.637)], [.224, .128], metal, 12)
    tube('Seat post', [(x, .394, -.637), (x, .747, -.637)], .067, metal, 10)
    box('Bucket pan', (x, .739, -.578), (.719, .12, .612), boot, .052)
    box('Leather bucket', (x, .845, -.548), (.695, .138, .561), cloth, .058)
    box('Bucket back', (x, 1.173, -.866), (.678, .973, .178), gel, .084, (.155, 0, 0), 3)
    box('Stitched bolster', (x, 1.254, -.823), (.608, .694, .173), cloth, .079, (.155, 0, 0))
    box('Seat crest', (x, 1.515, -.917), (.584, .148, .177), seat, .058, (.155, 0, 0))
    for k in (-1, 1):
        box('Hip bolster', (x + k * .303, .91, -.58), (.106, .176, .612), seat, .049)
        box('Side bolster', (x + k * .278, 1.17, -.738), (.122, .631, .182), seat, .056, (.217, 0, 0))
        tube('Handle', [(x + k * .139, 1.371, -.993), (x + k * .126, 1.388, -1.052)], .018, metal)
    tube('Seat back grip', [(x - .137, 1.388, -1.052), (x + .137, 1.388, -1.052)], .021, metal)
    # Forward sun pad with fitted contrasting piping.
    for j in range(6):
        z = 1.381 + j * .236
        w = .899 - .031 * j - .004 * j * j
        y = .868 + .048 * j
        box('Sun pad', (side * (w / 2 + .012), y, z), (w, .185, .229), cloth, .042, (-.166, .019 * side, 0))
        box('Sun pad seam', (side * (w - .055), y + .091, z), (.018, .009, .183), seat, 0, (-.166, .019 * side, 0))
    box('Headrest', (side * .426, 1.017, 1.44), (.739, .167, .296), seat, .069)
    box('Recessed speaker', (side * .488, .626, -2.303), (.256, .212, .042), rubber, .02)
    for j in range(4):
        box('Speaker grille', (side * .488, .555 + j * .044, -2.279), (.206, .019, .016), metal)
for side in (-1, 1):
    x = .748 + .194 * side
    tube('Fold-down ladder', [(x, .419, -3.669), (x, .447, -3.898), (x, .332, -4.05), (x, .12, -4.071)], .025, metal)
for y, z in [(.142, -4.071), (.372, -4.01), (.434, -3.801)]:
    box('Ladder rung', (.748, y, z), (.413, .039, .076), metal, .016, segments=1)

s.use('Helm')
box('Dash support', (0, .638, .525), (1.921, .621, .693), gel, .122)
box('Instrument binnacle', (0, 1.046, .509), (2.024, .497, .748), boot, .092, (-.134, 0, 0))
box('Glove compartment', (.511, 1.065, .128), (.737, .282, .047), hull, .023, (-.134, 0, 0))
box('Latch', (.519, 1.159, .111), (.127, .041, .046), metal, .011)
for j in range(3):
    x = -.756 + j * .217
    tube('Dial bezel', [(x, 1.187, .167), (x, 1.187, .123)], .079, metal, 16)
    tube('Gauge face', [(x, 1.187, .122), (x, 1.187, .117)], .071, rubber, 16)
    for i in range(11):
        a = (i - 5) * .449
        tube('Graduation', [(x + r * sin(a), 1.187 + r * cos(a), .11) for r in (.047, .061)], .004,
             '*#fa6932' if i > 8 else '*#f6eedc', 4)
    s.use('Gauge ' + str(j))
    tube('Needle', [(x, 1.187, .104), (x + .047, 1.148, .104)], .006, '*#ff8944', 4)
    s.use('Helm')
box('Chart plotter', (-.042, 1.102, .123), (.282, .231, .052), rubber, .021)
box('Chart glass', (-.041, 1.101, .093), (.249, .201, .013), '*#276479')
for i in range(5):
    box('Switch', (-.851 + i * .091, .985, .10), (.063, .067, .069), metal, .013, segments=1)
tube('Throttle', [(-.918, .914, -.024), (-.944, 1.099, -.056)], .026, metal)
puff('Throttle grip', (-.944, 1.116, -.054), (.046, .047, .082), rubber, 8, 4)
tube('Steering boss', [(-.536, 1.055, .137), (-.536, 1.154, -.105)], [.074, .047], metal, 12)
s.use('Wheel')
def rim(a):
    return (-.536 + .194 * cos(a), 1.171 + .179 * sin(a), -.13 + .073 * sin(a))
tube('Helm wheel', [rim(i * TAU / 24) for i in range(24)], .021, rubber, 6, close=True)
for i in (-1.57, .17, 2.97):
    tube('Helm spoke', [(-.536, 1.171, -.13), rim(i)], [.036, .022], metal, 6)
s.use('Glazing')
# Bent glass is divided into three panes with individual protective rails.
lower = [(-1.003, 1.155, -.618), (-1.061, 1.241, .534), (-.868, 1.267, .729),
         (0, 1.281, .774), (.868, 1.267, .729), (1.061, 1.241, .534), (1.003, 1.155, -.618)]
upper = [(-.969, 1.197, -.651), (-.963, 1.601, .147), (-.814, 1.646, .291),
         (0, 1.677, .324), (.814, 1.646, .291), (.963, 1.601, .147), (.969, 1.197, -.651)]
s.loft('Smoked windscreen', [lower, upper], glass, closed=False)
s.use('Helm')
tube('Windshield capping', upper, .021, metal)
tube('Windscreen seal', lower, .037, rubber)
for i in (1, 2, 4, 5):
    tube('Stanchion', [lower[i], upper[i]], .025, metal, 6)
for side in (-1, 1):
    tube('Ski arch', [(side * 1.10, .864, -1.828), (side * 1.096, 1.403, -1.961),
         (side * .962, 2.044, -2.297), (side * .851, 2.197, -2.381), (side * .688, 2.244, -2.393),
         (0, 2.244, -2.393)], .046, metal)
    tube('Bracing', [(side * 1.116, .807, -2.548), (side * 1.088, 1.403, -2.019)], .036, metal)
    tube('Arch collar', [(side * 1.11, .786, -1.8), (side * 1.097, .961, -1.846)], .075, hull)
    box('Flood surround', (side * .649, 2.218, -2.406), (.263, .11, .123), rubber, .021)
    box('Flood light', (side * .649, 2.22, -2.469), (.211, .053, .017), '*#ffdfb3')
tube('Tow loop', [(0, 2.234, -2.393), (0, 2.369, -2.393)], .042, metal)
tube('All-round light', [(0, 2.353, -2.393), (0, 2.442, -2.393)], .057, '*#fff4d4')
# Emergency float and small retaining ties.
x, y, z = .746, 1.159, -3.161
def float_point(a):
    return (x + .257 * cos(a), y + .257 * sin(a), z - .083 * sin(a))
tube('Lifebuoy', [float_point(i * TAU / 32) for i in range(32)], .068, stripe, 8, True)
for i in range(4):
    tube('Lifebuoy tape', [float_point(i * pi / 2 + t) for t in (-.123, 0, .123)], .071, cloth, 8, False, False)

s.use('Outboard')
# Skeg and propeller are separate from the hull so the leg steers with input.
box('Cowl', (0, .749, -3.78), (.662, .932, .772), '%#1b2430', .163, (.121, 0, 0), 3)
box('Engine lid', (0, 1.068, -3.744), (.678, .312, .762), boot, .117, (.121, 0, 0))
box('Powerhead stripe', (0, .908, -3.759), (.666, .083, .793), stripe, .041, (.121, 0, 0))
for i in range(3):
    box('Air intake', (0, 1.128 - i * .048, -4.126), (.381, .031, .053), rubber, .014, segments=1)
box('Engine shield', (0, .734, -4.171), (.251, .179, .029), metal, .014)
box('Engine crest', (0, .73, -4.19), (.213, .133, .027), hull, .011)
for side in (-1, 1):
    box('Engine chevron', (side * .041, .735, -4.21), (.099, .018, .012), gold, 0, (0, 0, side * .38))
box('Gearcase', (0, .014, -3.817), (.221, .734, .402), boot, .085, (.101, 0, 0))
box('Anti-ventilation plate', (0, -.089, -3.884), (.578, .056, .617), dark, .026)
puff('Lower unit', (0, -.391, -3.837), (.121, .117, .384), boot)
s.use('Propeller')
tube('Propeller hub', [(0, -.395, -4.095), (0, -.395, -4.235)], .098, metal, 10)
for i in range(3):
    a = TAU * i / 3
    box('Propeller blade', (.173 * sin(a), -.395 + .173 * cos(a), -4.12), (.117, .212, .041), gold, .02, (.256, .383, -a), 1)
s.use('Outboard')
box('Skeg', (0, -.54, -3.917), (.044, .298, .19), boot, .018, (.339, 0, 0))

s.export('fleet', 'fleetMeshes', {
    'kestrel': ['Hull', 'Interior', 'Helm'], 'outboard': ['Outboard'], 'propeller': ['Propeller'],
    'wheel': ['Wheel'], 'glass': ['Glazing'], 'speed': ['Gauge 0'], 'rev': ['Gauge 1'], 'trim': ['Gauge 2']})
s.camera((6.86, 4.718, -10.291), (0, .656, -.222), 48)
s.lighting((0, .72, 0))
s.save('Kestrel 25')
if '--' in sys.argv:
    s.render(sys.argv[sys.argv.index('--') + 1])
