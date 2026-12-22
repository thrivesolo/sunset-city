"""Made-to-measure pinball and video cabinets for the Midtown Arcade.

Origin at the centre of the footprint. The player stands on the +Z side.
Dimensions in metres. The moving parts and lamps are fitted by arcade.js.
"""
import sys
from math import cos, sin, pi, atan
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sculpt import Studio, TAU

s = Studio()
tint, dark, rubber = '#1c1740', '#0b2136', '#141220'
coral, sea, mint = '#df3369', '#1a8694', '*#56f4dc'
gold, sky, cherry, foam = '*#ffd258', '*#319dff', '*#ff406e', '#fff0e1'
alloy, nickel, brass = ',#a5b1bd', ',#475059', ',#c2954f'
s.use('01  Riptide  /  Body')
box = s.box
line = s.tube
bead = s.ellipsoid


def coin_door(z, y, size=1):
    def tag(name, x, v, d, w, h, depth, paint, radius=0):
        box(name, (x*size, y+v*size, z+d*size), (w*size, h*size, depth*size),
            paint, radius, segments=1)
    tag('Coin door rim', 0, 0, .005, .278, .207, .021, nickel, .012)
    tag('Keyed door', 0, 0, .018, .254, .182, .017, rubber, .009)
    for i in (-1, 1):
        x = i*.059
        tag('Coin return', x, -.047, .031, .049, .046, .018, nickel, .006)
        tag('Pocket', x, -.046, .041, .035, .031, .004, dark)
        tag('Acceptor rim', x, .046, .029, .064, .07, .019, alloy, .005)
        tag('Insert coin', x, .046, .041, .051, .059, .017, cherry, .006)
        tag('Slot', x, .047, .051, .011, .045, .005, dark)
    bead('Lock', (0, y+.046*size, z+.031*size), (.013, .013, .008), alloy, 8, 4)


def xbutton(x, y, z, paint):
    d = 1 if x > 0 else -1
    for i, (r, c) in enumerate([(.024, rubber), (.019, alloy), (.016, paint)]):
        line('Flipper button', [(x+.007*i*d, y, z), (x+(.008+.007*i)*d, y, z)], r, c, 12)


def backsail():
    # Backglass. Inlaid sun, wave crests, two sails and navigation beacon.
    z = -.554
    box('Alpine white case', (0, 1.422, -.656), (.734, .712, .182), tint, .021)
    box('Rolled trim', (0, 1.419, -.569), (.709, .693, .047), alloy, .016)
    box('Backglass field', (0, 1.423, -.551), (.674, .659, .028), dark, .014)
    box('Score window', (0, 1.199, -.529), (.434, .118, .021), rubber, .012)
    box('Marquee', (0, 1.657, -.531), (.644, .14, .026), tint, .018)
    for direction in [-1, 1]:
        for i in range(6):
            box('Speaker slots', (.271*direction, 1.147+i*.019, -.532),
                (.069, .008, .018), nickel, .002)
        line('Illuminated rails', [(.341*direction, 1.097, z+.005),
                                   (.341*direction, 1.748, z+.005)], .006, cherry, 7)
    for i in range(13):
        y = (i-6)*.0221
        a = max(.003, .141**2-y*y)**.5
        box('Striped sun', (.062, 1.426+y, -.536), (2*a, .0174, .011),
            cherry if i<5 else gold, .002, segments=1)
    for i in range(4):
        path = [(j*.0262, 1.315+.013*sin(j*.66+i*.53)+i*.017, -.508) for j in range(-12, 13)]
        line('Swells', path, .0052, (sea, sky, mint, foam)[i], 5)
    line('Boat mast', [(-.109, 1.369, -.502), (-.109, 1.573, -.502)], .006, brass, 7)
    for k, c in [(-1, mint), (1, cherry)]:
        pts = [(-.109+.009*k, 1.378), (-.109+k*.155, 1.378),
               (-.109+.009*k, 1.562 if k<0 else 1.526)]
        s.loft('Spinnaker', [[(x, y, z) for x, y in pts] for z in (-.529, -.517)], c, (c,c))
    line('Hull', [(-.254, 1.371, -.502), (.032, 1.371, -.502)], .01, foam, 6)
    for k in range(7):
        dx = .092*cos(k*pi/6)
        line('Crown rays', [(dx, 1.748+.079*sin(k*pi/6), -.626),
                            (dx*1.487, 1.789+.093*sin(k*pi/6), -.626)], .008, mint, 7)
    bead('Crown', (0, 1.772, -.621), (.071, .062, .021), gold, 18, 9)


tilt = atan(.114)
box('Cabinet', (0, .796, 0), (.627, .298, 1.234), tint, .009, (tilt,0,0))
coin_door(.61, .736)
for k in [-1,1]:
    x = .296*k
    box('Side rail', (x, .993, 0), (.047, .117, 1.242), nickel, .007, (tilt,0,0))
    box('Polished top', (x, 1.053, 0), (.051, .012, 1.244), alloy, .004, (tilt,0,0))
    box('Rail glow', (x*.934, 1.049, 0), (.006, .009, 1.206), mint, .002, (tilt,0,0))
    xbutton(k*.321, .855, .452, cherry)
    for j in [-1,1]:
        a = (.267*k, .857, j*.538)
        b = (.305*k, .044, j*.621)
        line('Splayed leg', [a,b], .022, alloy, 6)
        bead('Adjuster', (.305*k,.032,j*.621), (.031,.031,.031), nickel, 8, 5)
        box('Rubber feet', (.305*k,.009,j*.621), (.068,.018,.068), rubber, .005, segments=1)
        for i in range(3):
            bead('Fastener', (.316*k, .712+.054*i, j*.562), (.006,.011,.011), alloy, 8, 4)
    for j in range(4):
        pts=[(.316*k,.785+.033*j-.048*sin(i*.354+j*.45),i*.049) for i in range(-11,12)]
        line('Side enamel waves', pts, .007, [coral,sea,gold,mint][j], 5)
box('Lock bar', (0,.954,.582), (.65,.063,.094), alloy, .011)
box('Apron', (0,.903,.567), (.567,.019,.057), dark,.005)
line('Spring sleeve', [(.237,.824,.582),(.237,.824,.646)], .036,nickel,12)
line('Ball shooter', [(.237,.824,.643),(.237,.824,.704)],.013,alloy,10)
bead('Knob', (.237,.824,.715), (.039,.039,.031), cherry, 14, 7)
for y,c in [(.81,mint),(.737,gold)]:
    bead('Start',(-.218,y,.624),(.027,.027,.021),c,10,5)
backsail()

s.use('02  Offshore  /  Upright')
profile=[(-.416,.014),(-.416,1.897),(.29,1.897),(.29,1.652),(.14,1.487),(.241,1.152),
         (.455,1.073),(.455,.94),(.337,.862),(.337,.027)]
s.loft('Plywood housing',[[(x,y,z) for z,y in profile] for x in (-.351,.351)],
       dark,(tint,tint),radius=.007)
for k in [-1,1]:
    x=k*.359
    line('Vinyl welt',[(x,y,z) for z,y in profile],.012,mint,6,close=True)
    for j in range(4):
        line('Speed stripe',[(x,.257+j*.063,-.312),(x,.438+j*.063,-.052),
                             (x,.879+j*.049,.213)],.019,[coral,sea,gold,cherry][j],5)
    box('Coin lip',(x*.852,.04,0),(.089,.077,.747),rubber,.012)
box('Marquee', (0,1.774,.296),(.649,.178,.029),tint,.014)
box('CRT surround', (0,1.383,.218),(.644,.434,.087),rubber,.035,(-.267,0,0))
box('Display', (0,1.397,.267),(.574,.367,.024),dark,.022,(-.267,0,0))
box('Deck',(0,1.097,.334),(.678,.049,.276),sea,.015)
line('Stick',[(-.177,1.112,.354),(-.17,1.213,.347)],.013,alloy,8)
bead('Ball top',(-.17,1.219,.347),(.034,.034,.034),cherry,14,7)
for j in range(2):
    for i,c in enumerate([cherry,gold,mint]):
        x=.054+i*.069+j*.01
        line('Fire',[(x,1.099,.299+j*.083),(x,1.153,.299+j*.083)],.026,c,10)
coin_door(.34,.615,1.157)
s.export('cabinets','arcadeCabinets',{'riptide':['01  Riptide  /  Body'],'upright':['02  Offshore  /  Upright']})
# Show the loose components beside one another in the editable file.
for obj in s.groups['02  Offshore  /  Upright'].objects:
    obj.location.x+=1.108
# A removable placeholder marks the playfield in the Blender kit.
s.use('03  Playfield opening')
box('536 x 1080', (0,.973,0), (.536,.017,1.087),sea,.002,(tilt,0,0))
s.camera((2.766,2.796,4.771),(.54,.98,0),52,1136,768)
s.lighting((0,1,0),.613)
s.save('Riptide Arcade')
if '--' in sys.argv:
    s.render(sys.argv[sys.argv.index('--')+1])
