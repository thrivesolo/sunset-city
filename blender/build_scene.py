"""Build the editable city inside a new Blender 4+ background process."""
import math
import sys
from pathlib import Path
import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from scene_data import read_scene, position, verify
from portable import prepare_scene

DEST = HERE.parent / 'Play' / 'High Tide' / 'Sunset Circuit v7.blend'
if not bpy.app.background or bpy.data.filepath:
    raise RuntimeError('Build in a fresh background process with --factory-startup')
if DEST.exists() and '--replace' not in sys.argv:
    raise FileExistsError(f'{DEST} already exists. Back it up before rebuilding with -- --replace.')

DEST.parent.mkdir(parents=True, exist_ok=True)
data = read_scene()
verify(data)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = 'Sunset Circuit v7 • High Tide'
scene.unit_settings.system = 'METRIC'
scene['city_version'] = data['version']
scene.render.resolution_x = 1920
scene.render.resolution_y = 1080
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 12
scene.cycles.max_bounces = 4
scene.cycles.use_denoising = True
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'


def linear(c):
    return c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4


def paint(hex_rgb, mode):
    name = ['Paint', 'Neon', 'Gloss', 'Asphalt', 'Water', 'Sand', 'Contact',
            'Paving', 'Lamp', 'Fabric', 'Glass', 'Ocean'][mode]
    color = tuple(linear(int(hex_rgb[i:i+2], 16)/255) for i in (1, 3, 5))+(1,)
    mat = bpy.data.materials.new(name+' '+hex_rgb)
    mat.diffuse_color = color
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = color
    bsdf.inputs['Roughness'].default_value = {2: .21, 3: .81, 4: .15, 5: .90}.get(mode, .58)
    if mode == 2:
        bsdf.inputs['Metallic'].default_value = .36
    if mode == 10:
        bsdf.inputs['Alpha'].default_value = .27
        bsdf.inputs['Roughness'].default_value = .085
        bsdf.inputs['Coat Weight'].default_value = .73
        mat.diffuse_color = color[:3]+(.27,)
    if mode in (3, 4, 5, 11):
        nodes, links = mat.node_tree.nodes, mat.node_tree.links
        scale, amount, height = {3: (77, .34, .004), 4: (.87, .47, .071),
                                 5: (93, .35, .003), 11: (1.27, .39, .056)}[mode]
        geo = nodes.new('ShaderNodeNewGeometry')
        geo.location = (-920, -30)
        noise = nodes.new('ShaderNodeTexNoise')
        noise.location = (-647, -30)
        noise.inputs['Scale'].default_value = scale
        noise.inputs['Detail'].default_value = 3.5
        links.new(geo.outputs['Position'], noise.inputs['Vector'])
        bump = nodes.new('ShaderNodeBump')
        bump.location = (-362, -30)
        bump.inputs['Strength'].default_value = amount
        bump.inputs['Distance'].default_value = height
        links.new(noise.outputs['Fac'], bump.inputs['Height'])
        links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
        if mode == 11:
            tint = nodes.new('ShaderNodeVertexColor')
            tint.layer_name = 'Lagoon'
            tint.location = (-350, 340)
            links.new(tint.outputs['Color'], bsdf.inputs['Base Color'])
            bsdf.inputs['Roughness'].default_value = .193
        if mode in (4, 11):
            bsdf.inputs['Coat Weight'].default_value = .53
            bsdf.inputs['Coat Roughness'].default_value = .128
    if mode in (1, 8):
        bsdf.inputs['Emission Color'].default_value = color
        bsdf.inputs['Emission Strength'].default_value = 1.4
    return mat


materials = [paint(*entry) for entry in data['palette']]
collections = {'': scene.collection}
meshes = {}


def collection(group):
    if group not in collections:
        prefix, _, title = group.rpartition(' / ')
        folder = bpy.data.collections.new(title)
        collection(prefix).children.link(folder)
        collections[group] = folder
    return collections[group]


def mesh_for(index, name):
    if index not in meshes:
        src = data['meshes'][index]
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([position(v) for v in src['verts']], [], src['faces'])
        slots = {color: i for i, color in enumerate(dict.fromkeys(src['colors']))}
        for color in slots:
            mesh.materials.append(materials[color])
        mesh.polygons.foreach_set('material_index', [slots[c] for c in src['colors']])
        if 'tint' in src:
            color = mesh.color_attributes.new(name='Lagoon', type='BYTE_COLOR', domain='POINT')
            color.data.foreach_set('color_srgb', [v/255 for c in src['tint'] for v in (*c, 255)])
            mesh.polygons.foreach_set('use_smooth', [True] * len(src['faces']))
        mesh.update()
        meshes[index] = mesh
    return meshes[index]


def add_label(parent, folder, info):
    text, x, y, z, width, height, angle, color, vertical = info
    if vertical:
        width, height = height, width
    font = bpy.data.curves.new('Sign '+text, 'FONT')
    font.body = text
    font.align_x = 'CENTER'
    font.align_y = 'CENTER'
    font.size = min(height*.94, width/(.77*max(len(text), 1)))
    font.extrude = min(.012, .009*height)
    font.materials.append(materials[color])
    sign = bpy.data.objects.new(text, font)
    folder.objects.link(sign)
    sign.parent = parent
    gap = font.extrude+.003
    sign.location = position([x+math.sin(angle)*gap, y, z+math.cos(angle)*gap])
    sign.rotation_euler = (math.pi/2, -math.pi/2 if vertical else 0, angle)


for item in data['objects']:
    folder = collection(item['group'])
    obj = bpy.data.objects.new(item['name'], mesh_for(item['mesh'], item['name']))
    folder.objects.link(obj)
    obj.location = position(item['pose'])
    obj.rotation_euler = (0, 0, item['pose'][3])
    obj['source_mesh'] = item['mesh']
    if 'variant' in item:
        obj['variant'] = item['variant']
    if 'id' in item:
        obj['city_id'] = item['id']
        obj['city_origin'] = [float(v) for v in item['base']]
        obj['collision_index'] = item['bound']
        obj['map_index'] = item['footprint']
        obj.lock_scale = (True, True, True)
        obj.lock_rotation = (True, True, item['group']=='Props / Aircraft')
        obj.lock_location = (False, False, item['bound'] >= 0)
    for label in data['meshes'][item['mesh']]['signs']:
        add_label(obj, folder, label)

collection('Study models').hide_render = True
collection('Study models').hide_viewport = True
rig = collection('Lighting and views')
world = bpy.data.worlds.new('Late afternoon')
scene.world = world
world.use_nodes = True
nodes, links = world.node_tree.nodes, world.node_tree.links
bg = nodes.get('Background')
coords = nodes.new('ShaderNodeTexCoord')
split = nodes.new('ShaderNodeSeparateXYZ')
gradient = nodes.new('ShaderNodeValToRGB')
gradient.color_ramp.elements[0].color = (1.0, .58, .37, 1.0)
gradient.color_ramp.elements[1].position = .57
gradient.color_ramp.elements[1].color = (.14, .44, .87, 1.0)
gradient.color_ramp.elements.new(.18).color = (.5, .77, 1.0, 1.0)
links.new(coords.outputs['Generated'], split.inputs['Vector'])
links.new(split.outputs['Z'], gradient.inputs['Fac'])
links.new(gradient.outputs['Color'], bg.inputs['Color'])
bg.inputs['Strength'].default_value = .84


def sunlight(name, vector, color, energy, spread):
    source = bpy.data.lights.new(name, 'SUN')
    source.energy, source.color, source.angle = energy, color, spread
    light = bpy.data.objects.new(name, source)
    rig.objects.link(light)
    light.location = (0, 0, 80)
    light.rotation_euler = Vector(vector).to_track_quat('-Z', 'Y').to_euler()


sunlight('Evening sun', (-.68, -.87, -.55), (1, .68, .43), 4.3, .084)
sunlight('Sky fill', (.46, .23, -.9), (.68, .81, 1), 1.4, .84)


def camera(name, location, direction, vfov):
    lens = bpy.data.cameras.new(name)
    lens.sensor_fit = 'VERTICAL'
    lens.lens = lens.sensor_height/(2*math.tan(vfov/2))
    lens.clip_start, lens.clip_end = .08, 5600
    obj = bpy.data.objects.new('Camera • ' + name, lens)
    rig.objects.link(obj)
    obj.location = location
    obj.rotation_euler = Vector(direction).to_track_quat('-Z', 'Y').to_euler()
    return obj


cam = data['camera']
pitch, yaw = cam['pitch'], cam['yaw']
look = (math.sin(yaw)*math.cos(pitch), math.cos(yaw)*math.cos(pitch), math.sin(pitch))
scene.camera = camera('Ocean Drive', position(cam['pos']), look, cam['fov'])
camera('Aerial', (-220, -720, 830), (-105, 720, -830), 1.03)
for label, location, heading, tilt, fov in [
    ('Sundial Pier', (15, 2.09, -75), 1.57, .09, 1.04),
    ('Skyline from the bay', (161, 89, 46), -1.18, -.397, .91),
    ('Gannet Point', (133, 12, -294), -1.146, .126, .85),
    ('The Starling', (-60.11, 2.05, 99), -.194, .135, .95),
    ('Pelican Parkway', (-76, 15.451, 549.1), -.678, -.136, .81),
    ('Azure approach', (-789, 22, 408), 0, -.173, .65),
    ('Tern 4', (45, 2.4, 183), -2.427, -.133, .85),
    ('Launch cove', (81, 3.47, 63), -1.27, -.092, .87)
]:
    direction = (math.sin(heading)*math.cos(tilt), math.cos(heading)*math.cos(tilt), math.sin(tilt))
    camera(label, position(location), direction, fov)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == 'VIEW_3D':
            space = area.spaces.active
            space.clip_end = 5600
            space.region_3d.view_perspective = 'CAMERA'
            space.shading.color_type = 'MATERIAL'
            space.shading.show_cavity = True
            space.shading.cavity_type = 'WORLD'
            space.shading.background_type = 'WORLD'
            space.overlay.show_overlays = False
prepare_scene()
scene.render.filepath = '//sunset.png'
bpy.ops.wm.save_as_mainfile(filepath=str(DEST), compress=True)
print('Saved', DEST)
