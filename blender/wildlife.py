"""Original marine wildlife, modelled facing the game's local -Z axis."""
import sys
from math import sin, cos, pi, sqrt
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sculpt import Studio, TAU, xyz
from mathutils import Vector

s = Studio()
dot, tube = s.ellipsoid, s.tube


def fuselage(label, stations, colors, sides=16, shape=1):
    rings = []
    for z, center, w, top, bottom in stations:
        loop = []
        for i in range(sides):
            a = TAU * i / sides
            x = w * sin(a)
            v = cos(a)
            y = center + abs(v) ** shape * (top if v >= 0 else -bottom)
            loop.append((x, y, z))
        rings.append(loop)
    return s.loft(label, rings, colors, (colors(0, 0), colors(len(stations)-2, 0)), smooth=True)


def blade(label, ribs, color, underside=None, axis=(0, 1, 0)):
    """Loft a foil with a rounded leading edge and a thin trailing edge."""
    rows = []
    for a, b, w in ribs:
        rows.append([tuple((a[k] + b[k]) * .5 + (b[k] - a[k]) * .5 * cos(u) +
                           w * axis[k] * sin(u) * (.83 - .225 * cos(u))
                           for k in range(3)) for u in (TAU * i / 8 for i in range(8))])
    s.loft(label, rows, lambda i, j: color if j < 4 else underside or color, (color, color), smooth=True)


# A small coastal dolphin. The flukes form two foils with a central notch.
s.use('Pilot')
back, flank, silver, belly = '#42596d', '#617e8f', '#9bbac1', '#e8e5d6'
ink, light = '#162533', '#fffad7'
offsets = [
    (-1.431, -.029, .033, .021, .017), (-1.4, -.03, .064, .043, .033),
    (-1.261, -.031, .082, .053, .042), (-1.213, -.028, .111, .062, .072),
    (-1.173, .01, .138, .107, .12), (-1.103, .02, .169, .159, .153),
    (-.998, .025, .187, .182, .183), (-.808, .01, .211, .199, .206),
    (-.546, .0, .235, .223, .239), (-.221, -.009, .251, .248, .251),
    (.037, -.012, .236, .247, .253), (.249, -.018, .212, .229, .236),
    (.486, -.019, .163, .182, .189), (.757, -.03, .102, .126, .141),
    (.952, -.042, .067, .091, .106), (1.119, -.046, .052, .059, .073),
    (1.207, -.042, .092, .039, .049), (1.288, -.042, .101, .015, .018)]


def shade(i, j):
    j = min(j, 23 - j)
    if j < 4:
        return back
    if j <= 7:
        return flank
    return silver if j <= 9 else belly


fuselage('Melon, rib cage and peduncle', offsets, shade, 24)
blade('Dorsal', [
    ((0, .196, -.144), (0, .204, .349), .083),
    ((0, .276, -.058), (0, .278, .286), .063),
    ((0, .38, .019), (0, .369, .221), .044),
    ((0, .483, .118), (0, .46, .204), .02),
    ((0, .522, .229), (0, .507, .246), .006)], back, axis=(1, 0, 0))
for a in (-1, 1):
    blade('Pectoral', [
        ((a * .163, -.073, -.771), (a * .187, -.102, -.428), .05),
        ((a * .236, -.099, -.708), (a * .285, -.119, -.451), .047),
        ((a * .391, -.156, -.586), (a * .411, -.198, -.393), .032),
        ((a * .479, -.219, -.433), (a * .502, -.256, -.298), .023),
        ((a * .526, -.269, -.251), (a * .511, -.27, -.238), .005)], back, silver)
    blade('Fluke', [
        ((a * .006, -.047, 1.124), (a * .009, -.041, 1.277), .051),
        ((a * .082, -.045, 1.116), (a * .081, -.048, 1.35), .045),
        ((a * .239, -.048, 1.161), (a * .249, -.051, 1.348), .035),
        ((a * .402, -.059, 1.251), (a * .415, -.077, 1.382), .022),
        ((a * .488, -.086, 1.396), (a * .46, -.089, 1.405), .005)], flank, silver)
    dot('Eye patch', (a * .181, .006, -1.039), (.012, .029, .058), back, 9, 5)
    dot('Eye', (a * .192, .009, -1.06), (.012, .016, .018), ink, 8, 5)
    dot('Catchlight', (a * .202, .015, -1.067), (.003, .004, .004), light, 6, 4)
    tube('Jaw line', [(a * .021, -.031, -1.431), (a * .063, -.038, -1.406),
         (a * .08, -.041, -1.29), (a * .114, -.036, -1.211), (a * .135, -.014, -1.174)],
         [.003, .004, .004, .005, .002], ink, 5)
    tube('Flank stripe', [(a * .195, -.031, -.937), (a * .219, -.063, -.665),
         (a * .234, -.071, -.498), (a * .232, -.081, -.204), (a * .211, -.119, .042)],
         [.003, .014, .021, .017, .003], silver, 5)
dot('Blowhole', (0, .209, -.856), (.044, .008, .021), ink, 10, 5)

# Green turtle. Individual raised scutes with amber keratin rims and
# radiating scale patches occupy a rounded, tapered carapace.
s.use('Turtle')
olive, moss, rim, bone = '#7a874c', '#53613e', '#d6ba6b', '#e3d7ac'
russet = ['#774527', '#8c5e30', '#996536', '#74481b', '#9a743c']
dot('Plastron', (0, -.069, .031), (.396, .113, .524), bone, 20, 8)
dot('Carapace', (0, .012, .014), (.421, .208, .562), rim, 28, 11)


def shell(u, v, relief=0):
    r = min(1, u * u + v * v)
    return (.422 * u, .019 + .208 * sqrt(1 - r) + relief, .014 + .562 * v)


def scute(outline, index):
    u, v = (sum(p[k] for p in outline) / len(outline) for k in (0, 1))
    sections = []
    for k, h in [(.999, -.007), (.953, .004), (.723, .009), (.36, .015), (.051, .019)]:
        sections.append([shell(u + (x - u) * k, v + (z - v) * k, h) for x, z in outline])
    base = russet[index % 5]
    s.loft('Scute', sections, lambda i, j: [rim, base, russet[(index+1) % 5], base][i], (moss, base), smooth=True)


# Six shared seams. A single boundary definition keeps the side plates and
# the central stripe aligned, even where the shell narrows towards the tail.
seams = [(-.864, .201, -.79), (-.592, .283, -.502), (-.249, .329, -.161),
         (.103, .331, .176), (.462, .269, .536), (.792, .187, .823)]
for j, (lo, hi) in enumerate(zip(seams, seams[1:])):
    m, w, z = lo
    n, q, v = hi
    scute([(0, m), (w, z), (q, v), (0, n), (-q, v), (-w, z)], j)
for a in (-1, 1):
    for j, (lo, hi) in enumerate(zip(seams, seams[1:])):
        m, w, z = lo
        n, q, v = hi
        side = [(a*w, z)]
        for k in range(4):
            u = z + (v-z) * k / 3
            side.append((a * sqrt(.884**2-u*u), u))
        scute(side + [(a*q, v)], j+a)
    for j in range(13):
        start = pi*j/13
        scute([(a*sin(start+u)*r, cos(start+u)*r) for r, u in
              ((.879, .0), (.999, .0), (1.007, .12), (1, .241), (.879, .241), (.886, .12))], j)
    blade('Rear flipper', [
        ((a*.12, -.061, .282), (a*.319, -.056, .256), .05),
        ((a*.19, -.084, .413), (a*.397, -.075, .449), .041),
        ((a*.236, -.104, .58), (a*.337, -.091, .607), .022),
        ((a*.282, -.117, .651), (a*.313, -.112, .663), .008)], olive, bone)
    for j in range(3):
        dot('Hind scale', (a*(.321-.029*j), -.049-.011*j, .437+j*.059), (.029, .008, .035), moss, 6, 4)
tube('Tail', [(0, -.08, .441), (0, -.092, .531), (0, -.08, .592)], [.059, .043, .007], olive, 7)
tube('Neck', [(0, -.053, -.283), (0, -.04, -.512), (0, .021, -.631)], [.154, .096, .086], olive, 12)
dot('Cheeks', (0, .024, -.647), (.118, .109, .163), olive, 14)
dot('Throat', (0, -.024, -.658), (.108, .069, .148), bone, 12)
dot('Beak', (0, .013, -.788), (.072, .048, .059), rim, 11, 6)
for a in (-1, 1):
    dot('Eye rim', (a * .088, .059, -.73), (.028, .034, .039), rim, 9, 5)
    dot('Iris', (a*.101, .059, -.734), (.025, .027, .027), ink, 9, 5)
    dot('Eye reflection', (a*.121, .067, -.742), (.006, .006, .005), light, 6, 4)
    dot('Nostril', (a*.032, .048, -.809), (.008, .006, .009), moss, 6, 4)
    for j in range(4):
        dot('Cheek scale', (a*.109, .02+.041*(j%2), -.67+.042*(j//2)), (.009, .017, .019), moss, 6, 4)
    for j in range(4):
        dot('Crown', (a*.042, .12-.011*abs(j-1), -.721+.047*j), (.038, .012, .024), moss, 7, 4)

s.use('Paddles')
for a in (-1, 1):
    blade('Swept flipper', [
        ((a*.154, -.039, -.423), (a*.239, -.042, -.173), .053),
        ((a*.338, -.06, -.451), (a*.384, -.082, -.219), .049),
        ((a*.519, -.096, -.447), (a*.521, -.102, -.163), .042),
        ((a*.653, -.118, -.38), (a*.632, -.132, -.116), .023),
        ((a*.773, -.137, -.266), (a*.721, -.133, -.081), .021),
        ((a*.836, -.15, -.103), (a*.798, -.152, -.053), .012),
        ((a*.815, -.162, -.028), (a*.811, -.16, -.026), .004)], olive, bone)
    for j in range(7):
        x = .388 + j * .059
        for k in range(2):
            dot('Scale', (a*x, -.034-j*.015, -.381+.087*k+.012*j+.0037*j*j),
                (.029, .009, .035), moss, 6, 4)

# A little butterflyfish. Dark bars, blue eye spot, yellow tail and fine
# trailing fins can be recoloured at runtime for different shoals.
s.use('Reef')
yellow, blue, cream, black = '#ffb714', '#037dba', '#fff4ce', '#152747'
shape = [(-.197, -.029, .009, .009, .005), (-.149, -.017, .023, .036, .024),
         (-.125, -.006, .037, .071, .045), (-.096, -.001, .044, .091, .074),
         (-.038, 0, .051, .108, .101), (.004, .003, .052, .108, .093), (.054, .006, .042, .094, .084),
         (.108, .012, .024, .049, .045), (.134, .008, .014, .018, .021)]


def bands(i, j):
    return [cream, yellow, black, cream, blue, cream, yellow, black][i]


fuselage('Butterflyfish', shape, bands, 10)
for a in (-1, 1):
    dot('Eye', (a*.041, .019, -.102), (.009, .016, .016), ink, 7, 4)
    dot('Eye glint', (a*.049, .024, -.11), (.003, .004, .004), light, 5, 4)
    blade('Fin', [((a*.046, .002, -.062), (a*.051, -.024, -.052), .004),
                  ((a*.086, -.007, -.04), (a*.079, -.034, .004), .006),
                  ((a*.089, -.02, .026), (a*.086, -.024, .028), .002)], yellow)
blade('Tail', [((0, .027, .118), (0, -.014, .118), .009),
               ((0, .063, .178), (0, -.044, .179), .006),
               ((0, .069, .197), (0, -.053, .199), .002)], yellow, axis=(1, 0, 0))
blade('Dorsal', [((0, .078, -.084), (0, .024, .11), .008),
                 ((0, .133, -.037), (0, .091, .076), .005),
                 ((0, .147, .008), (0, .118, .144), .003)], yellow, axis=(1, 0, 0))

s.export('wildlife', 'wildlifeMeshes', {'dolphin': ['Pilot'], 'turtle': ['Turtle'],
         'paddles': ['Paddles'], 'tang': ['Reef']})
# Arrange separate models on the presentation stage after baking the parts.
for group, offset in [('Pilot', (-.937, .394, -.15)), ('Turtle', (.683, .0, -.08)),
                      ('Paddles', (.683, .0, -.08)), ('Reef', (.069, .229, -.931))]:
    for obj in s.groups[group].objects:
        obj.location += Vector(xyz(offset))
s.camera((2.994, 3.256, -4.176), (-.123, .18, -.069), 56)
s.lighting((0, .214, 0), .47)
s.save('Sea life')
if '--' in sys.argv:
    s.render(sys.argv[sys.argv.index('--') + 1])
