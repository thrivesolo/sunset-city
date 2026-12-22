"""Native Blender tools for Sunset Circuit. Coordinates supplied in game metres.

The .blend files retain the editable components and bevel modifiers. Only
evaluated triangles, split normals and a palette go into the offline game.
"""
import base64
import json
import struct
from math import cos, sin, pi, floor, log2
from pathlib import Path

import bpy
from portable import prepare_scene
import bmesh
from mathutils import Vector, Matrix

TAU = pi * 2
ROOT = Path(__file__).resolve().parents[1]
PLAY = ROOT / 'Play' / 'High Tide'


def xyz(point):
    x, y, z = point
    return (x, -z, y)


def game(point):
    return Vector((point[0], point[2], -point[1]))


def color(s):
    value = s.split('#')[1]
    if len(value) == 3:
        value = ''.join(v + v for v in value)
    return tuple((int(value[k:k + 2], 16) / 255) ** 2.2 for k in (0, 2, 4))


def octahedral(normal):
    x, y, z = normal
    total = abs(x) + abs(y) + abs(z)
    if total < .00001:
        return 0, 0
    x, y = x / total, y / total
    if z < 0:
        x, y = (1 - abs(y)) * (-1 if x < 0 else 1), (1 - abs(x)) * (-1 if y < 0 else 1)
    return round(x * 127), round(y * 127)


class Studio:
    def __init__(self):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.scene = bpy.context.scene
        self.paints = {}
        self.groups = {}
        self.use('Hull')

    def use(self, name):
        if name not in self.groups:
            group = bpy.data.collections.new(name)
            self.scene.collection.children.link(group)
            self.groups[name] = group
        self.collection = self.groups[name]

    def paint(self, swatch):
        if swatch in self.paints:
            return self.paints[swatch]
        mat = bpy.data.materials.new(swatch)
        mode = swatch.split('#')[0]
        mat.diffuse_color = (*color(swatch), 1)
        mat.use_nodes = True
        shader = mat.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Base Color'].default_value = mat.diffuse_color
        shader.inputs['Metallic'].default_value = {',': .83, '%': .24, '+': .44, '$': .61}.get(mode, .02)
        shader.inputs['Roughness'].default_value = {',': .23, '%': .19, '+': .16, '$': .2}.get(mode, .52)
        if mode in ('!', '*', '>'):
            shader.inputs['Emission Color'].default_value = mat.diffuse_color
            shader.inputs['Emission Strength'].default_value = 2.6 if mode == '!' else .71
        if mode == '%':
            shader.inputs['Coat Weight'].default_value = .51
        mat['finish'] = swatch
        self.paints[swatch] = mat
        return mat

    def mesh(self, name, verts, faces, paint, radius=0, smooth=False, segments=2, orient=True):
        geom = bpy.data.meshes.new(name)
        geom.from_pydata([xyz(p) for p in verts], [], faces)
        if orient:
            bm = bmesh.new()
            bm.from_mesh(geom)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
            bm.to_mesh(geom)
            bm.free()
        paints = paint if isinstance(paint, list) else [paint]
        if len(paints) > 1:
            assert len(paints) == len(faces), name
        keys = {}
        for p in paints:
            if p not in keys:
                keys[p] = len(keys)
                geom.materials.append(self.paint(p))
        for i, poly in enumerate(geom.polygons):
            poly.material_index = keys[paints[i % len(paints)]]
            poly.use_smooth = smooth or radius > 0
        geom.update()
        obj = bpy.data.objects.new(name, geom)
        self.collection.objects.link(obj)
        if radius > 0:
            modifier = obj.modifiers.new('Rounded edges', 'BEVEL')
            modifier.width = radius
            modifier.segments = segments
            modifier.limit_method = 'ANGLE'
            modifier.angle_limit = .49
            modifier.harden_normals = True
            modifier = obj.modifiers.new('Panel normals', 'WEIGHTED_NORMAL')
            modifier.keep_sharp = True
            modifier.weight = 60
        return obj

    def box(self, name, location, size, paint, radius=0, rotation=None, segments=2):
        a, b, c = (v * .5 for v in size)
        verts = [(-a, -b, -c), (a, -b, -c), (a, -b, c), (-a, -b, c),
                 (-a, b, -c), (a, b, -c), (a, b, c), (-a, b, c)]
        if rotation:
            for axis, theta in zip('XYZ', rotation):
                if theta:
                    m = Matrix.Rotation(theta, 3, axis)
                    verts = [m @ Vector(v) for v in verts]
        faces = [(0, 1, 2, 3), (7, 6, 5, 4), (4, 5, 1, 0), (5, 6, 2, 1), (6, 7, 3, 2), (7, 4, 0, 3)]
        obj = self.mesh(name, verts, faces, paint, radius=radius, segments=segments)
        obj.location = xyz(location)
        return obj

    def loft(self, name, sections, paint, ends=None, closed=True, smooth=False, radius=0):
        n = len(sections[0])
        verts = [p for row in sections for p in row]
        assert all(len(row) == n for row in sections)
        faces, colors = [], []
        for i in range(len(sections) - 1):
            for j in range(n if closed else n - 1):
                a = i * n + j
                b = i * n + (j + 1) % n
                faces.append((a, b, b + n, a + n))
                colors.append(paint(i, j) if callable(paint) else paint)
        if ends:
            m = (len(sections) - 1) * n
            faces.extend([list(reversed(range(n))), list(range(m, m + n))])
            colors.extend(ends)
        return self.mesh(name, verts, faces, colors, smooth=smooth, radius=radius)

    def tube(self, name, path, radius, paint, sides=8, close=False, caps=True, smooth=True):
        points = [Vector(p) for p in path]
        sections = []
        u = None
        for i, p in enumerate(points):
            prev = points[i - 1] if i or close else p
            after = points[(i + 1) % len(points)] if close or i < len(points) - 1 else p
            tangent = ((p - prev).normalized() + (after - p).normalized()).normalized()
            if u is None:
                pivot = (0, 1, 0) if abs(tangent[1]) < .88 else (1, 0, 0)
                u = tangent.cross(Vector(pivot)).normalized()
            v = tangent.cross(u).normalized()
            u = v.cross(tangent).normalized()
            r = radius[i] if isinstance(radius, (list, tuple)) else radius
            sections.append([p + r * (u * cos(TAU * j / sides) + v * sin(TAU * j / sides)) for j in range(sides)])
        if close:
            sections.append(sections[0])
        return self.loft(name, sections, paint, None if close or not caps else (paint, paint), smooth=smooth)

    def ellipsoid(self, name, center, radii, paint, n=12, rings=7):
        x, y, z = center
        a, b, c = radii
        rows = []
        for j in range(rings):
            theta = (j / (rings - 1) - .5) * (pi - .085)
            rows.append([(x + a * cos(theta) * cos(i * TAU / n), y + b * sin(theta),
                          z + c * cos(theta) * sin(i * TAU / n)) for i in range(n)])
        return self.loft(name, rows, paint, (paint, paint), smooth=True)

    def packed(self, names):
        """Evaluate Blender's subdivision/bevel normals, then quantise once."""
        bpy.context.view_layer.update()
        graph = bpy.context.evaluated_depsgraph_get()
        vertices, triangles, materials = {}, [], {}
        bounds = [float('inf')] * 3 + [-float('inf')] * 3
        objects = [obj for name in names for obj in self.groups[name].objects if obj.type == 'MESH']
        for obj in objects:
            result = obj.evaluated_get(graph)
            for p in result.bound_box:
                v = game(result.matrix_world @ Vector(p))
                for j in range(3):
                    bounds[j] = min(bounds[j], v[j])
                    bounds[j + 3] = max(bounds[j + 3], v[j])
        resolution = 2 ** floor(log2(32765 / max(.01, *map(abs, bounds))))
        for obj in objects:
            result = obj.evaluated_get(graph)
            geometry = result.to_mesh()
            geometry.calc_loop_triangles()
            transform = result.matrix_world
            normal_matrix = transform.to_3x3().inverted().transposed()
            coords = [tuple(round(x * resolution) for x in game(transform @ v.co)) for v in geometry.vertices]
            normals = [octahedral(game(normal_matrix @ corner.vector)) for corner in geometry.corner_normals]
            for t in geometry.loop_triangles:
                if t.area < 1e-10 or len({coords[i] for i in t.vertices}) != 3:
                    continue
                tint = geometry.materials[t.material_index]['finish']
                slot = materials.setdefault(tint, len(materials))
                for i, j in zip(t.vertices, t.loops):
                    key = coords[i] + normals[j] + (slot,)
                    triangles.append(vertices.setdefault(key, len(vertices)))
            result.to_mesh_clear()
        assert 0 < len(vertices) < 65536 and len(materials) < 256
        data = b''.join(struct.pack('<hhhbbB', *v) for v in vertices)
        data += struct.pack('<' + 'H' * len(triangles), *triangles)
        print('Export:', ', '.join(names), len(vertices), 'vertices,', len(triangles) // 3, 'triangles,', len(data), 'bytes')
        return [resolution, list(materials), len(vertices), base64.b64encode(data).decode('ascii')]

    def export(self, script, namespace, items):
        data = {key: self.packed(names) for key, names in items.items()}
        source = "'use strict';\n// Native Blender meshes. Rebuild with blender/" + script + ".py.\n"
        source += 'const ' + namespace + '={\n'
        for key, (scale, colors, count, value) in data.items():
            chunks = [value[i:i + 160] for i in range(0, len(value), 160)]
            text = "'+\n  '".join(chunks)
            source += f" {key}:[{scale},{json.dumps(colors, separators=(',', ':'))},{count},\n  '{text}'],\n"
        source += '};\n'
        target = ROOT / 'dist' / (script + '.js')
        target.write_text(source, encoding='utf-8')

    def camera(self, eye, focus, lens=52, width=1080, height=720):
        data = bpy.data.cameras.new('Presentation')
        obj = bpy.data.objects.new('Presentation', data)
        obj.location = xyz(eye)
        obj.rotation_euler = (Vector(xyz(focus)) - obj.location).to_track_quat('-Z', 'Y').to_euler()
        self.scene.collection.objects.link(obj)
        self.scene.camera = obj
        data.lens = lens
        self.scene.render.resolution_x = width
        self.scene.render.resolution_y = height
        self.scene.render.resolution_percentage = 100
        return obj

    def lighting(self, target, arm=1):
        self.scene.world = bpy.data.worlds.new('South coast')
        self.scene.world.use_nodes = True
        bg = self.scene.world.node_tree.nodes.get('Background')
        bg.inputs['Color'].default_value = (.44, .61, .85, 1)
        bg.inputs['Strength'].default_value = .63
        for i, (offset, watts, tint) in enumerate([
            ((-4, 8, 6), 1600, (1, .81, .58)), ((6, 4, 1), 770, (.60, .81, 1)), ((-3, 6, -8), 1150, (1, .90, .81))
        ]):
            data = bpy.data.lights.new('Softbox ' + str(i + 1), type='AREA')
            data.energy = watts * arm ** 2
            data.shape = 'DISK'
            data.size = 5.5 * arm
            data.color = tint
            light = bpy.data.objects.new(data.name, data)
            light.location = Vector(xyz(target)) + arm * Vector(xyz(offset))
            light.rotation_euler = (Vector(xyz(target)) - light.location).to_track_quat('-Z', 'Y').to_euler()
            self.scene.collection.objects.link(light)
        self.scene.render.engine = 'CYCLES'
        self.scene.cycles.device = 'CPU'
        self.scene.cycles.samples = 18
        self.scene.cycles.use_denoising = True
        self.scene.view_settings.view_transform = 'AgX'
        self.scene.render.film_transparent = False

    def save(self, name):
        prepare_scene()
        PLAY.mkdir(exist_ok=True, parents=True)
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(PLAY / (name + '.blend')), compress=True)

    def render(self, target):
        self.scene.render.filepath = str(target)
        self.scene.render.image_settings.file_format = 'PNG'
        bpy.ops.render.render(write_still=True)
