"""Marina Tower, at the head of Ocean Drive.

The section of the curtain wall contracts towards the mast. The curved deck
edges, railings and outriggers all take their profile from the same function.
The front of the building faces south (+Z), towards the main boulevard.
"""
from pathlib import Path
import sys
from math import sin, cos, pi, sqrt, atan2

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sculpt import Studio, TAU

s = Studio()
box, tube, loft = s.box, s.tube, s.loft
white, cream, enamel = '#eff7ed', '#e4d3ae', '#117d82'
iron, marine, blue = '#203547', '#0d5065', '#117383'
glass, dark, sea = '$#086689', '$#16435b', '$#047e93'
bronze, chrome = ',#b9904b', ',#bec9c8'
halo, flame, moon = '*#7ffefa', '*#ffbc51', '*#f5f9ff'
start, rise, floors = 10.32, 3.646, 20
end = start+rise*floors


def profile(t):
    left = -9.1+1.799*t-.752*sin(pi*t)
    right = 10.361-.633*t-6.268*t**3.5
    width = .5*(right-left)
    return (left+width, width, 7.916-.913*t-.327*t*t)


def co(t, a, y, extra=0):
    # Superelliptical core with a broadside on the west and finer bow east.
    x, rx, rz = profile(t)
    u, v = cos(a), sin(a)
    return (x+(rx+extra)*u*(1.27-.27*u*u), y,
            (rz+extra)*v*(1.226-.226*v*v)*(1-.103*u))


def rim(t, y, extra=0):
    return [co(t, TAU*i/28, y, extra) for i in range(28)]


def deck(t, y, distance, thickness, tint, title):
    path = [rim(t, y, distance), rim(t, y+thickness, distance)]
    loft(title, path, tint, (marine, cream))


def band(t, y, distance, thickness, tint, title):
    loft(title, [rim(t, y, distance), rim(t, y+thickness, distance)], tint)


s.use('Lantern apartments')
for level in range(floors):
    t, u = level/floors, (level+1)/floors
    y = start+level*rise
    space = .751+.228*(1+sin(.616*level))
    club = level in (0, 9, 18)
    if club:
        space = 1.427
    loft('Tapered glass %02d' % (level+1), [rim(t, y), rim(u, y+rise)],
         lambda _, i: (dark if i in (11, 12, 13, 14, 15, 16) else sea if i in (0, 1, 26, 27) else glass))
    deck(t, y, space, .315 if club else .213, cream if club else white, 'Cantilevered floor')
    band(t, y+.126, space+.011, .061 if not club else .176, halo if club else marine, 'Flash detail')
    if level not in (0, 9, 18):
        band(t, y+.219, space-.092, .262, enamel, 'Balcony upstand')
        band(t, y+1.106, space-.109, .083, white, 'Capping rail')
    else:
        band(t, y+rise-.761, .262, .492, marine, 'Transom')
        band(t, y+rise-.464, .279, .072, flame, 'Cove')
    if level < 19:
        for index in range(0, 28, 2):
            a = TAU*index/28
            p = co(t, a, y+.237, space-.115)
            loft('Guard', [[(p[0]-.033, p[1], p[2]), (p[0]+.033, p[1], p[2])],
                           [(p[0]-.033, y+1.12, p[2]), (p[0]+.033, y+1.12, p[2])]], iron, closed=False)

s.use('Flutes')
# Slender mullions follow vertical joints in the glass without floating
# outside the curving floor slabs. Several become night-time beacons.
for j in range(28):
    a = TAU*j/28
    path = [co(i/floors, a, start+i*rise, .023) for i in range(floors+1)]
    tube('Vertical glazing bar', path, .065, white if j % 3 else marine, 4, smooth=False)
    if j in (10, 11, 17, 18):
        tube('Windward louvre', [co(i/floors, a, start+i*rise, 1.226) for i in range(floors+1)],
             .216, cream if j in (10, 18) else white, 6, smooth=False)
deck(1, end-.016, 1.106, .526, white, 'Crown terrace')
band(1, end+.181, 1.124, .164, halo, 'Crown highlight')
s.use('Sailing club')
box('Lift enclosure', (-4.827, end+2.081, 0), (5.847, 4.181, 8.62), marine, .104, segments=1)
for j in (-1, 1):
    for i in range(7):
        box('Slot', (-5.184, end+.545+i*.425, j*4.341), (4.856, .127, .191), bronze)
    box('Roof planter', (-.288, end+.412, j*5.663), (4.944, .847, 1.246), white)
    for i in range(8):
        s.ellipsoid('Salt bush', (-2.247+i*.566, end+.991+.109*sin(i*7),
                                 j*5.663), (.561, .458, .515), ';#317143', 6, 4)
box('Lift roof', (-4.791, end+4.256, 0), (6.476, .351, 9.117), white, .071, segments=1)
# A lit beacon is visible in the gap between the two arched sails.
tube('Beacon plinth', [(-.171, end, 0), (-.171, end+1.135, 0)], [2.346, 1.783], bronze, 16)
tube('Lens', [(-.171, end+1.124, 0), (-.171, end+3.236, 0)], [1.671, 1.421], flame, 16)
tube('Reflector', [(-.171, end+3.232, 0), (-.171, end+4.176, 0)], [1.847, .451], chrome, 16)
for i in range(12):
    a = TAU*i/12
    tube('Beacon post', [(-.171+1.754*cos(a), end+1.117, 1.754*sin(a)),
                         (-.171+1.532*cos(a), end+3.296, 1.532*sin(a))], .058, iron, 5)

s.use('Standing rigging')
mast = -9.817
box('Service core', (mast, 44.761, 0), (2.448, 69.193, 6.376), marine, .29)
for j in (-1, 1):
    x = mast-.163
    tube('Limestone spine', [(x, 8.729, j*3.628), (x, 79.973, j*3.628),
                             (x, 100.119, j*1.411), (x, 107.211, j*.178)], [.914, .743, .372, .148], white, 8)
    tube('Spine light', [(x-.891, 11.42, j*3.678), (x-.734, 79.973, j*3.65),
                         (x-.331, 100.119, j*1.411), (x-.191, 107.211, j*.178)], .109, flame, 6)
    for i in range(4) if j == 1 else ():
        y = 84.126+3.381*i
        z = (2.544-.412*i)*j
        tube('Mast step', [(mast, y, -z), (mast, y, z)], .174, bronze, 6)
    # The swept frame follows the east face to the bow, then folds in above
    # the crown to meet a free-standing mast. Inner and outer chords are joined
    # by slim diagonal stays. Both frames are visible from the sea.
    def keel(t):
        return co(t, .453*j, start+t*rise*floors, 1.463)

    bow = [keel(i/floors) for i in range(floors+1)]
    def sail(u):
        x, y, z = keel(1)
        return (x+(mast-x)*(1-(1-u)**1.531), y+(102.334-y)*u, z*(1-u)+j*1.322*u)

    bend = [sail(k/16) for k in range(1, 17)]
    path = bow+bend
    tube('Spinnaker', path, .331, white, 7, smooth=False)
    glow = [(x+.214, y+.121, z+.175*j) for x, y, z in path]
    tube('Starboard neon', glow, .095, halo, 6)
    for i in range(2, floors+1, 2):
        v = i/floors
        tube('Outrigger', [co(v, .562*j, bow[i][1]-.452, .279), bow[i]], .125, bronze, 5)
    lower = [(mast+.416, 84.312, j*3.106), (-7.3, 84.062, j*4.906),
             (-3.93, 83.861, j*5.674), (1.411, 83.725, j*5.003), bow[-1]]
    tube('Tie', lower, .182, white, 7)
    for k in range(1, 12):
        point = sail(k/13)
        base = (mast+.143, 83.229+k*.211, j*(2.719-.087*k))
        tube('Forestay', [base, point], .061, chrome if k % 3 else moon, 5)
    arc = [(mast+.545, 99.833, j*1.243), (-5.511, 92.193, j*3.04),
           (-5.078, 88.441, j*4.682), (-5.171, 84.219, j*5.016)]
    tube('Vang', arc, .147, bronze, 5)
# A tapering mast with a vertical red obstruction light.
tube('Antenna', [(mast-.16, 104.8, 0), (mast-.16, 111.681, 0)], [.222, .083], chrome, 8)
tube('Marker', [(mast-.16, 111.561, 0), (mast-.16, 112.021, 0)], .141, '!#ff3d25', 8)
for j in range(3):
    y = 105.78+j*1.909
    tube('Mast hoop', [(mast-.16, y, 0), (mast-.16, y+.222, 0)], .318-.032*j, white, 9)

s.export('spinnaker', 'marinaMeshes', {
    'residences': ['Lantern apartments'], 'spar': ['Standing rigging', 'Flutes', 'Sailing club']
})

# In-game podium and lobby share the normal city materials. These matching
# massing pieces complete the stand-alone Blender scene.
s.use('Plinth')
box('Lobby', (0, 2.6, 0), (24.128, 5.2, 20.115), dark, .177)
for i in range(-4, 5):
    for j in (-1, 1):
        box('Arcade pier', (i*2.812, 2.626, j*10.128), (.326, 5.326, .528), cream, .062)
box('Meeting rooms', (0, 7.557, 0), (24.817, 5.026, 20.717), marine, .469)
for y in (5.174, 10.155):
    box('Transfer deck', (0, y, 0), (25.532, .482, 21.532), white, .102)
for i in range(-8, 9):
    for j in (-1, 1):
        box('Brise soleil', (i*1.427, 7.556, j*10.368), (.124, 4.844, .787), bronze)
box('Entrance canopy', (0, 4.682, 11.416), (13.846, .343, 4.259), white, .119)
s.camera((72.82, 61.233, 101.42), (0, 55.94, 0), 35.112, 948, 1432)
s.lighting((0, 56.33, 0), 12.39)
s.save('Marina Tower')
if '--' in sys.argv:
    s.render(sys.argv[sys.argv.index('--')+1])
