"""Turn the local rigged GLB into a lit Blender scene with a playable timeline."""
import sys
from pathlib import Path
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sculpt import Studio, PLAY

if not bpy.app.background or bpy.data.filepath:
    raise RuntimeError("Start with a fresh background Blender process")
studio = Studio()
scene = studio.scene
scene.name = 'Vela GT • On the apron'
scene.render.fps = 24
scene.frame_start = 0
scene.frame_end = 95
source = PLAY / 'Driver-and-Vela-v7.glb'
if not source.exists():
    raise FileNotFoundError('Run node blender/figure.cjs first')
assert bpy.ops.import_scene.gltf(filepath=str(source)) == {'FINISHED'}
rig = next(o for o in scene.objects if o.type == 'ARMATURE')
body = scene.objects['Vela GT']
driver = scene.objects['Driver']
assert len(rig.data.bones) >= 19 and driver.find_armature() == rig
# Some glTF importers parent both models to the skeleton. Separate the car
# so the driver can be positioned and animated without moving the wheels.
matrix = body.matrix_world.copy()
body.parent = None
body.matrix_world = matrix
rig.location.x -= .827
rig.location.y += .44
rig.show_in_front = True
rig.data.display_type = 'STICK'
moving = [o for o in scene.objects if o.animation_data and o != rig]
assert len(moving) == 5
for obj in moving:
    anim = obj.animation_data
    anim.action = None
    for track in anim.nla_tracks:
        track.mute = False
        for strip in track.strips:
            strip.extrapolation = 'HOLD_FORWARD'
anim = rig.animation_data
anim.action = None
for track in anim.nla_tracks:
    track.mute = False
    for strip in track.strips:
        strip.extrapolation = 'NOTHING'
        walking = 'Walk' in track.name
        strip.repeat = 2 if walking else 4
        if not walking:
            strip.frame_start = 48
            strip.frame_end = 96
for frame, title in [(0, 'Walk'), (29, 'Doors open'), (48, 'Sprint'), (89, 'Doors closed')]:
    scene.timeline_markers.new(title, frame=frame)
scene.frame_set(0)
start = scene.objects['Door.L'].matrix_world.copy()
toe = rig.pose.bones['Foot.L'].matrix.copy()
scene.frame_set(29)
assert abs(start[0][0] - scene.objects['Door.L'].matrix_world[0][0]) > .1
assert (toe.translation - rig.pose.bones['Foot.L'].matrix.translation).length > .01
scene.frame_set(54)
assert (toe.translation - rig.pose.bones['Foot.L'].matrix.translation).length > .01
scene.frame_set(1)
studio.groups['Hull'].name = 'Apron'
studio.box('Paving', (0, -.061, 0), (60, .108, 60), '#575861')
for x in (-1.714, 3.616):
    studio.box('Lane stripe', (x, -.006, 0), (.111, .003, 6.123), '#ffce61')
studio.box('End of bay', (.951, -.006, 3), (5.29, .003, .117), '#ffce61')
studio.camera((-5.16, 2.626, -7.63), (1.02, .762, -.092), 49, 1320, 825)
studio.lighting((.736, .57, 0), .93)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == 'VIEW_3D':
            space = area.spaces.active
            space.region_3d.view_perspective = 'CAMERA'
            space.shading.color_type = 'MATERIAL'
            space.overlay.show_overlays = False
print('Driver rig', len(rig.data.bones), 'joints,', len(bpy.data.actions), 'clips')
studio.save('Driver and Vela GT')
if '--' in sys.argv:
    studio.render(sys.argv[sys.argv.index('--') + 1])
