"""Build the editable city inside a new Blender 4+ background process."""
import math
import sys
from pathlib import Path
import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from scene_data import read_scene, position, verify

DEST = HERE / 'SunsetCircuit.blend'
if not bpy.app.background or bpy.data.filepath:
    raise RuntimeError('Build in a fresh background process with --factory-startup')
if DEST.exists() and '--replace' not in sys.argv:
    raise FileExistsError(f'{DEST} already exists. Back it up before rebuilding with -- --replace.')

data = read_scene()
verify(data)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = 'Sunset Circuit'
scene.unit_settings.system = 'METRIC'
scene['city_version'] = data['version']
scene.render.resolution_x = 1920
scene.render.resolution_y = 1080
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.filepath = '//sunset.png'


def linear(c):
    return c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4


def paint(hex_rgb, mode):
    name = ['Paint', 'Neon', 'Gloss', 'Asphalt', 'Water', 'Sand', 'Contact',
            'Paving', 'Lamp', 'Fabric'][mode]
    color = tuple(linear(int(hex_rgb[i:i+2], 16)/255) for i in (1, 3, 5))+(1,)
    mat = bpy.data.materials.new(name+' '+hex_rgb)
    mat.diffuse_color = color
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = color
    bsdf.inputs['Roughness'].default_value = {2: .21, 3: .81, 4: .15, 5: .90}.get(mode, .58)
    if mode == 2:
        bsdf.inputs['Metallic'].default_value = .36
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
        mesh.update()
        meshes[index] = mesh
    return meshes[index]


def add_label(parent, folder, info):
    text, x, y, z, width, height, angle, color = info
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
    sign.rotation_euler = (math.pi/2, 0, angle)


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
    obj = bpy.data.objects.new(name, lens)
    rig.objects.link(obj)
    obj.location = location
    obj.rotation_euler = Vector(direction).to_track_quat('-Z', 'Y').to_euler()
    return obj


cam = data['camera']
pitch, yaw = cam['pitch'], cam['yaw']
look = (math.sin(yaw)*math.cos(pitch), math.cos(yaw)*math.cos(pitch), math.sin(pitch))
scene.camera = camera('Ocean Drive', position(cam['pos']), look, cam['fov'])
camera('Aerial', (-220, -720, 830), (-105, 720, -830), .95)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == 'VIEW_3D':
            space = area.spaces.active
            space.clip_end = 5600
            space.region_3d.view_perspective = 'CAMERA'
            space.shading.color_type = 'MATERIAL'
            space.overlay.show_overlays = False
bpy.ops.wm.save_as_mainfile(filepath=str(DEST), compress=True)
print('Saved', DEST)
