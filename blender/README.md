# High Tide in Blender

The full package has 15 native scenes in `Play/High Tide/`. Open **Sunset Circuit v7.blend** for the city or **Driver and Vela GT.blend** for the animated driver and car. The scenes were built with Blender 4.5.17 LTS. They have no linked libraries or embedded scripts. You can leave automatic script execution off. Work on a copy if you want to keep edits.

## Explore the city

The city opens at the Ocean Drive camera. Turn on viewport overlays to see selection outlines. Select a camera in the Outliner and use **View → Cameras → Set Active Object as Camera** to try the skyline, pier, lighthouse, diner, parkway, airfield, Tern or launch cove. Aerial covers the map.

There are 5,490 mesh objects using 998 shared meshes. Editing shared geometry affects all its instances. One Blender unit represents one metre. A game position `(x, y, z)` becomes `(x, -z, y)` in Blender. Signs are text objects. The snapshot uses still poses, an ocean surface at one instant and approximations of the browser materials. Driving, signals, crowds, interactive doors, wave motion and weather run in the game.

## Animate the driver

In **Driver and Vela GT.blend**, press Space over the timeline to play frames 0–95 at 24 fps. The 19-joint driver walks in place on frames 0–47 and sprints on frames 48–95. The doors, steering wheel and front hubs move on a separate track. The three original clips are also in `Driver-and-Vela-v7.glb` for import into other editors. The game calculates impacts and many body poses separately.

## Rebuild from a fresh source copy

Run commands from the project root. Use Node 24, Python 3 and the Blender 4.5 LTS executable. Substitute its full path for `blender` if needed. Rebuilding the individual assets and driver replaces the corresponding generated files. Keep edited scenes elsewhere.

```sh
node blender/figure.cjs
blender --background --factory-startup --offline-mode --disable-autoexec --python-exit-code 1 --python blender/build_driver.py
node blender/export.cjs
python3 blender/scene_data.py
blender --background --factory-startup --offline-mode --disable-autoexec --python-exit-code 1 --python blender/build_scene.py
```

The city builder protects an existing file. Use a fresh copy for a new city. The optional flag `-- --replace` permits overwriting that generated city file. Keep `blender/city-v7.json.gz` with the matching city while editing. It is included in the full package and can be regenerated from source.

### Individual models

The `sculpt.py` helper builds geometry with Blender, evaluates bevels and other modifiers, and exports compact triangles, split normals and material palettes to the game. `portable.py` clears the file browser’s default directory and disables machine-specific render stamps. Each generator saves an editable scene and updates one model file in `dist/`. For example, to rebuild the bike and make a preview in a spare folder, run the following command from a **copy** of the project.

```sh
blender --background --factory-startup --offline-mode --disable-autoexec --python-exit-code 1 --python blender/kite.py -- kite-preview.png
```

| Generator | Subject |
| --- | --- |
| `kite.py`, `fleet.py`, `petrel.py`, `tern.py` | Motorcycle, runabout, amphibious plane and helicopter |
| `swift.py`, `angling.py`, `wildlife.py` | Board, catchable fish and marine wildlife |
| `gannet.py`, `spinnaker.py` | Gannet Point Light and Marina Tower |
| `sunroom.py`, `mainstreet.py` | Hotel emblems and shop signs |
| `riptide.py`, `suds.py` | Arcade cabinets and car wash |

The sources include the exported models. Ordinary game builds do not require Blender. After changing generators, rebuild the game with `node bundle.cjs`. Recreate the city snapshot to include the new model geometry in the Blender city.

## Move a static object back into the game

1. Select a building or prop with a `city_id` property. Move it on the ground plane using G then Shift+Z. Keep collision objects at the original height and rotate them only in 90-degree increments around Z. Aircraft with offset collision boxes can only move.
2. Save the edited copy. Export to a separate JS file for review. The exporter validates all 703 IDs and the collision and map references.

```sh
blender --background --factory-startup --offline-mode --disable-autoexec --python-exit-code 1 "Play/High Tide/Sunset Circuit v7.blend" --python blender/export_placements.py -- reviewed-placements.js
```

3. Compare the output with `dist/placements.js`. After reviewing it, use the new file in its place, reload `dist/index.html` and check walking paths, entrances, vehicle clearance, GPS pins and map footprints. Omitting the path after `--` updates `dist/placements.js` directly.

Only placement changes transfer in this step. Freehand mesh edits, animation, materials, road alignments and activity points require changes to their generators. Keep all IDs intact. If the map layout changes, review all numbered overrides before using an older snapshot.
