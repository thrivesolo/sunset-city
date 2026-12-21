# Sunset Circuit city authoring

The browser builds the city procedurally. These scripts turn the same mesh generators and initial game state into an editable Blender scene. The WebGL shaders are approximated with Blender materials and two sun lights. Scripts and scene data were checked without Blender, so native scene creation and rendering still need a Blender run.

## Create the scene

Run these commands from this directory using Node 24, Python 3 and Blender 4.2 or newer. On macOS the Blender executable may be at `/Applications/Blender.app/Contents/MacOS/Blender`.

```sh
node export.cjs
python3 scene_data.py
blender --background --factory-startup --python-exit-code 1 --python build_scene.py
```

Open `SunsetCircuit.blend`. The active camera matches the initial chase view. The Aerial camera covers the city. Switch the viewport overlays on for editing. One metre equals one unit. Game coordinates (x, y, z) map to Blender (x, -z, y). Repeated assets share mesh data, and signs are editable text parented to each building or prop. The hidden Study models collection holds the player on foot and a police vehicle. Cars and walking pedestrians use their initial positions and poses.

The snapshot `city.json.gz` and Blender outputs are local intermediates excluded from Git. Keep the snapshot beside the scripts while editing. Back up existing Blender work before rebuilding. To replace an existing generated file, append `-- --replace` to the Blender build command.

## Send placements back to the game

1. In Blender, select an object in Buildings or Props with a `city_id` custom property. Use G then Shift+Z to move it on the ground plane. Use R then Z to turn it. Buildings and other colliders rotate in 90-degree increments from their original angle. Aircraft only support translation.
2. Save the scene and run the command below. It validates IDs, supported transforms and collision references before replacing `../dist/placements.js`.
3. Reload the game and check entrances, clearance, minimap footprints and collision boundaries. Avoid moving objects over roads or onto terrain at a different height.

```sh
blender --background SunsetCircuit.blend --python-exit-code 1 --python export_placements.py
```

This transfers static object placement only. The exporter follows the original object IDs. Keep all existing IDs unique and intact. Changes to mesh geometry, materials, signage, roads, POIs, actor spawns and animation stay in Blender. To update those in the game, edit the corresponding generator in `../dist` and regenerate from a clean scene. Map edits that reorder placements require reviewing the numbered overrides before regenerating.
