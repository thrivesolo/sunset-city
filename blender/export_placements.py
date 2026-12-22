"""Read static placements from a saved city and emit the game's placement overrides."""
import json
import sys
from pathlib import Path
import bpy

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from scene_data import read_scene, placement, game_pose

data = read_scene()
scene = bpy.context.scene
if scene.get('city_version') != data['version']:
    raise ValueError('Open the matching v7 city for this snapshot')
expected = {o['id']: o for o in data['objects'] if 'id' in o}
found = set()
changes = {}
bpy.context.view_layer.update()
for obj in scene.objects:
    if 'city_id' not in obj:
        continue
    i = obj['city_id']
    if i not in expected or i in found:
        raise ValueError(f'{obj.name} has an unknown or duplicate city_id {i}')
    found.add(i)
    record = expected[i]
    if max(abs(x-y) for x, y in zip(record['base'], obj['city_origin'])) > .0001 or (
            record['bound'], record['footprint']) != (obj['collision_index'], obj['map_index']):
        raise ValueError(f'Placement {i} no longer matches the map')
    try:
        override = placement(record, game_pose(obj.matrix_world))
    except ValueError as exc:
        raise ValueError(f'{obj.name}: {exc}') from exc
    if override:
        changes[i] = override
if found != expected.keys():
    raise ValueError(f'Missing placements: {sorted(expected.keys()-found)}')
args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
if len(args) > 1:
    raise ValueError('Specify one output .js path after --')
target = Path(args[0]) if args else HERE.parent / 'dist' / 'placements.js'
if target.suffix != '.js':
    raise ValueError("Expected a JavaScript output path")
content = 'globalThis.SC_PLACEMENTS = '+json.dumps(changes, sort_keys=True, indent=2)+';\n'
tmp = target.with_suffix('.js.tmp')
tmp.write_text(content, encoding='utf-8')
tmp.replace(target)
print(f'Saved {len(changes)} placement changes to {target}')
