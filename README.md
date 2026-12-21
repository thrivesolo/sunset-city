# Sunset Circuit

Sunset Circuit is a single-player, free-roam driving and walking game set in the fictional city of Coral Bay. It runs entirely on your device. Open [dist/index.html](dist/index.html) from a local checkout in a desktop browser. Keep the other files in the same directory. Keyboard and mouse offer all controls. Touch buttons support basic navigation.

## Start exploring

Drive north from Ocean Drive for the pier and skyline. To visit the marina, go west at the next crossing and follow the causeway. For a boat, stop, step out and walk east across the sand. Swim toward the moored yacht beside the anchor symbol. Use F when the boarding prompt appears.

| Action | Control |
| --- | --- |
| Drive, walk, swim or sail | WASD or arrow keys |
| Brake and reverse | S or down arrow |
| Exit or enter a nearby stopped vehicle, board or leave a boat | F |
| Handbrake, jump on foot or slow a boat | Space |
| Sprint or swim faster | Hold Shift |
| Look around | Drag |
| Turn the view on foot | Q and E |
| Change camera, look behind | C, hold V |
| Choose a waypoint | M, then click the map |
| Cycle radio or sound | R for radio, B to mute |
| Honk | H |
| Change time of day | L |
| Reset position | T |
| Pause and see controls | Escape or ? |

A hard collision with another car or taking an occupied car can draw police. Put distance between yourself and patrols to lose the pursuit. Stay moving if they get close.

## Development

The game has no external assets or runtime packages. WebGL 2 provides the primary graphics. An included lower-resolution canvas renderer runs if WebGL 2 cannot start. Audio is synthesized on the first input. This version starts fresh on each page load.

- `node test.cjs` checks the world, gameplay and UI element references.
- `node bundle.cjs SunsetCircuit.html` builds a single-file playable copy.
- `blender/README.md` describes the optional scene builder and placement tools. Run `node blender/export.cjs` from the repository root to generate the scene snapshot, then `python3 blender/scene_data.py` to check it.

## Continuing development

Edit the files in `dist/` directly. This directory contains the source and can also be served as a static site. There is no package installation or compile step. Use Node 24 for the tests and the optional offline build.

| File in `dist/` | What it controls |
| --- | --- |
| `index.html`, `style.css`, `ui.js` | Controls, HUD, map and frame loop |
| `game.js` | Movement, traffic, pursuit logic and camera |
| `world.js`, `placements.js` | Street layout, collisions, landmarks and Blender overrides |
| `architecture.js`, `props.js`, `cars.js`, `people.js` | Procedural models |
| `engine.js`, `render.js`, `raster.js` | Geometry, WebGL 2 and software rendering |
| `sound.js` | Engine, environmental sounds and radio |

The city geometry, actor movement, map and controls were tested outside the browser. A browser playthrough, GPU rendering and a Blender run remain unverified. The game is an original, stylized prototype. The Ferris wheel, aircraft and storefronts are scenery. Pedestrians and pursuit vehicles use simple movement rules. No missions, multiplayer, explicit language or gore are included.
