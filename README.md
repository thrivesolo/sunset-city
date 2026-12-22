# Sunset Circuit v5

A single-player driving game set in Coral Bay. Start on Ocean Drive, take a passenger across town, try a closed-road time trial or head for the beach. The city keeps its original streets, islands, buildings, bridges and ramps. The game runs on your device with no accounts, external assets or network requests.

**Open [dist/index.html](dist/index.html) in a desktop browser.** Keep the other files in `dist/` beside it. If you have the bundled `SunsetCircuit-v5.html`, you can open that file by itself. Press **W** to start driving. **Esc** opens the menu.

## What to try in v5

- **Watch a corner impact.** Hit the corner of a parked car and press **O** to orbit the scene. Both cars react to the angle, speed and point of contact. Look for bent panels, scraped paint, broken lights and debris. Press **C** in normal play to see the windshield from the cockpit.
- **Feel the weight of the car.** Try the same turn in the Vela GT and Ridge LX. The SUV leans more and takes longer to settle. Press **G** to try the same stop in the rain. Approach a ramp at an angle to see the suspension work on landing.
- **Get out on Ocean Drive.** Press **F**, hold **Shift** to sprint, change direction, then release the keys to slow down. Toggle a crouch with **X**. For a higher jump, hold **Space**. Approach a parked sports car from the front, jump onto the hood and walk up onto the roof.
- **Watch the sidewalk.** Pedestrians look toward nearby activity, dodge oncoming cars and react to the horn. A glancing bump can cause a stumble. A harder hit can send someone over the hood or to the ground before they get up.

The optional **Compare-v4-v5.html** plays four repeatable scenes in WebGL 2. Drag the timeline to pause, then switch versions to see the same moment. Use the speed button for quarter speed, half speed or normal playback. The comparison is silent and does not touch game saves.

## Three first drives

- **A short fare.** Press **Y** and pick Sundial Pier. Follow the green line to Mirage Hotel. Stop inside the green ring with **Space** and wait for your passenger to board. Drive north to the next ring. Smooth driving and a prompt arrival earn a larger in-game tip.
- **A timed sprint.** Press **J**, choose Ocean Rush, start the trial and hold **W** through the countdown. There are four routes. On your next attempt, a blue ghost follows your best recorded drive. Leaving the trial returns you to your old location and GPS route.
- **A sunset cruise.** Press **M**, choose Boat launch and follow the route. Get out with **F**. The dotted line is the final walk. Swim to the nearby boat, then press **F** to board. On the map, select your parked car to find the way back. Low bridges divide the water into basins.

For the Ferris wheel, follow the Sundial Pier route on foot to the boarding point. Press **F** to ride, **C** to switch views and **F** again to step off early.

## Controls

| Action | Keyboard or mouse |
| --- | --- |
| Drive, walk, swim or sail | WASD or arrow keys |
| Brake, then reverse | S or down arrow |
| Handbrake, slow a boat or jump on foot | Space |
| Crouch or stand | X |
| Run or swim faster | Hold Shift |
| Enter, exit, board or ride | F |
| Look around | Drag the scene |
| Look left, right or behind | Q, E or V |
| Cycle chase, wide, hood and cockpit views in a car | C |
| Horn, radio or mute | H, R or B |
| Map and GPS | M, then choose a place or tap the map |
| Time trials, Bay Rides or driver log | J, Y or I |
| Garage or photo mode | K or O |
| Time of day or weather | L or G |
| Reset position or return to last gate | T |
| Pause or show controls | Esc or ? |

Use **Esc → Controls** for the touch and standard gamepad layouts. In **Settings**, choose units, time, weather, graphics quality, reduced motion, display detail, ghost visibility and touch controls. Audio starts with the first input. Some browsers require a click or key press to enable sound.

## Garage, stunts and photos

- Stop in an open area in a civilian car to switch between the Vela GT, Cielo 72, Aero S and Ridge LX. Choose **Apply** to keep your changes. Escape cancels the preview.
- A deep front impact can reduce engine power. Stop, press **K** and choose **Repair & apply** to fix the car. Escape keeps the damage. In free roam, **T** repairs and moves the car to a clear spot. Time trials use a fresh car and restore your previous damage when you leave.
- Bank a stunt, finish a trial and complete a passenger trip to unlock all three extra finishes. You can preview any paint at any time in the garage.
- Press **I** to route to Drift Plaza or the Airfield. Enter a turn at speed and hold **Space** with the throttle to slide. Chain jumps and slides, then drive cleanly until the timer empties to bank your score.
- Hard crashes with other cars and taking an occupied vehicle can attract patrols. Break their line of sight to lose the pursuit. Resetting ends an active fare. A checkpoint reset during a trial costs three seconds.
- **O** freezes the scene. Drag to orbit, scroll to change distance, adjust the lens, and press **U** to hide the tools. **Save PNG** captures the scene without the interface. Ultra quality can export 3840 × 2160 at 16:9. Photo lighting and weather revert when you leave.

## Local saves and graphics

The game reads existing v4 preferences, car customization, statistics and best times from the same browser storage. Best runs retain up to five minutes of ghost movement. If storage is blocked or full, play can continue for the current session. A fresh page load starts a new drive on Ocean Drive. Moving a local HTML file, switching browsers or going from the public game to a local copy can change which records are available.

WebGL 2 enables reflections, dynamic shadows, detailed materials, a live mirror, rain effects and depth of field. Auto adjusts resolution as you drive. Choose Performance on slower devices. If WebGL 2 cannot start, a simplified canvas renderer keeps driving and exploration available with fewer effects. The game is stylized. Traffic follows lanes and pedestrians use local avoidance, so blocked streets and unusual parking can still cause delays.

## Current limits

The browser runs the entire simulation. The host serves files. Cars exchange momentum and spin in the road plane. Ramps, suspension, pitch and body roll run separately, so cars cannot fully overturn. Damage bends visible panels while collision shapes stay rigid. Characters blend poses generated in code. Falls follow the hit direction and speed, but individual limbs cannot collide independently with the road, car or scenery.

For more realistic contact, start with one detailed character with an articulated skeleton, recorded movement and simulated joints. Pair it with one car that can rotate freely in 3D. Test that pair on Ocean Drive, in a pileup and on the ramps before changing the whole fleet. Check frame time and memory on a target phone and laptop as well as a desktop.

## Development

Edit the files in `dist/` directly. They can also be served on any static web host. No installation or build step is needed to play.

| Files | Responsibility |
| --- | --- |
| `index.html`, `style.css`, `ui.js`, `input.js`, `dashboard.js`, `atlas.js` | Interface, controls, local saves, map and frame loop |
| `game.js`, `handling.js`, `traffic.js`, `routes.js` | Fixed 90 Hz simulation, collisions, vehicles, crowds, pursuit, cameras and GPS |
| `motion.js`, `animation.js`, `people.js` | On-foot controls, impact reactions, pose blending and character models |
| `runs.js`, `rides.js`, `freeroam.js` | Timing, ghosts, passengers, stunts and records |
| `world.js`, `placements.js`, `streets.js`, `architecture.js`, `west.js` | Layout, buildings, streets, bridges, port and airfield |
| `coast.js`, `gardens.js`, `landmarks.js`, `props.js` | Beach activity, planting, pier and street furniture |
| `cars.js`, `roadster.js`, `cockpit.js`, `effects.js` | Vehicle models, instruments, damage, debris, tyre marks, spray and wakes |
| `engine.js`, `textures.js`, `render.js`, `shaders.js`, `raster.js` | Geometry, materials, WebGL 2 and fallback rendering |
| `sound.js` | Synthesized engines, spatial sound, music and cues |

Run from the repository root with Node 24.

```sh
node test.cjs
node test-handling.cjs
node test-damage.cjs
node test-motion.cjs
node test-v4.cjs --long
node bundle.cjs Play/SunsetCircuit-v5.html
```

The handling, damage and motion suites cover off-center impacts, traction, suspension, traffic recovery, broken lamps, engine damage, repairs, bounded debris, gait, jumps and pedestrian reactions. To rebuild the optional comparison after bundling v5, run `node comparison/build.cjs /path/to/SunsetCircuit-v4.html` with your original offline v4 file.

The original suite covers world data, motion, vehicle changes, pursuit, swimming, sailing and UI references. The v4 suite checks GPS handoffs, controller decoding, parking, passenger flow, ramps, the wheel, camera poses and replay timing. A simulated driver steers, accelerates and brakes through all four courses. The long traffic test runs ten simulated minutes, checks each signal crossing, and samples vehicles and pedestrians for overlaps five times per second. Omit `--long` for a one-minute traffic run.

See the [optional Blender workflow](blender/README.md) for editing placements. Run `node blender/export.cjs` and `python3 blender/scene_data.py` to generate and validate its snapshot. Blender approximates the browser materials. The game itself needs no Blender installation.
