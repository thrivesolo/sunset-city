"""Portable scene validation and axis conversion. No Blender dependency."""
import gzip
import json
import math
from pathlib import Path

HERE = Path(__file__).resolve().parent


def read_scene():
    with gzip.open(HERE / 'city-v7.json.gz', 'rt', encoding='utf-8') as f:
        scene = json.load(f)
    if scene['version'] != 7:
        raise ValueError("Expected scene version 7")
    return scene


def position(game):
    x, y, z = game[:3]
    return x, -z, y


def game_pose(matrix):
    angle = math.atan2(matrix[1][0], matrix[0][0])
    c, s = math.cos(angle), math.sin(angle)
    expected = ((c, -s, 0), (s, c, 0), (0, 0, 1))
    if any(abs(matrix[i][j]-expected[i][j]) > .00005 for i in range(3) for j in range(3)):
        raise ValueError("Only translation and Z rotation can transfer")
    return matrix[0][3], matrix[2][3], -matrix[1][3], angle


def placement(record, pose):
    if not all(map(math.isfinite, pose)):
        raise ValueError("Nonfinite transformation")
    x, y, z, a = pose
    u, v, w, old_angle = record['base']
    change = math.remainder(a - old_angle, 2*math.pi)
    if record['bound'] >= 0:
        if abs(y-v) > .0001:
            raise ValueError("Keep colliders at their original elevation")
        step = math.pi/2
        if abs(math.remainder(change, step)) > .0001:
            raise ValueError("Rotate colliders by multiples of 90 degrees")
        if record['group'] == 'Props / Aircraft' and abs(change) > .0001:
            raise ValueError("Aircraft use an offset collider. Translate only")
        change = round(change / step) * step
    if max(abs(x-u), abs(y-v), abs(z-w), abs(change)) <= .0001:
        return None
    return dict(x=round(x, 5), y=round(y, 5), z=round(z, 5), a=round(old_angle+change, 7),
                bound=record['bound'], footprint=record['footprint'])


def verify(data):
    import re
    palette, meshes = data['palette'], data['meshes']
    for hex_rgb, mode in palette:
        assert re.fullmatch(r'#[a-fA-F0-9]{6}', hex_rgb) and mode in range(12)
    for m in meshes:
        n = len(m['verts'])
        assert n and m['faces'] and len(m['faces']) == len(m['colors'])
        if 'tint' in m:
            assert len(m['tint']) == n
            assert all(len(c) == 3 and all(0 <= v <= 255 for v in c) for c in m['tint'])
        assert all(len(p) == 3 and all(map(math.isfinite, p)) for p in m['verts'])
        assert all(len(f) in (3, 4) and len(set(f)) == len(f) and min(f) >= 0 and max(f) < n for f in m['faces'])
        assert all(0 <= c < len(palette) for c in m['colors'])
        for text, x, y, z, width, height, yaw, color, vertical in m['signs']:
            assert isinstance(vertical, bool)
            assert text and all(map(math.isfinite, (x, y, z, width, height, yaw)))
            assert min(width, height) > 0 and 0 <= color < len(palette)
    seen = set()
    for record in data['objects']:
        assert 0 <= record['mesh'] < len(meshes)
        assert len(record['pose']) == 4 and all(map(math.isfinite, record['pose']))
        if 'id' not in record:
            continue
        assert record['id'] not in seen
        seen.add(record['id'])
        x, y, z = position(record['base'])
        angle = record['base'][3]
        c, s = math.cos(angle), math.sin(angle)
        test = ((c, -s, 0, x), (s, c, 0, y), (0, 0, 1, z))
        assert placement(record, game_pose(test)) is None
        moved = placement(record, (x + 1.5, z, -y, angle))
        assert moved['x'] == round(x + 1.5, 5)
        placement(record, record['pose'])
    print(f"{len(data['objects'])} objects, {len(seen)} editable placements, "
          f"{len(meshes)} meshes, {sum(len(m['faces']) for m in meshes)} faces. Checks passed.")


if __name__ == '__main__':
    verify(read_scene())
