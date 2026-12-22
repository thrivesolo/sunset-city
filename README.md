# Sunset Circuit v7 · High Tide

**Open [the game](dist/index.html) in a desktop browser.** Press **W** to drive or **Tab** to explore. The full game also fits in one file, `Play/SunsetCircuit-v7.html`. You can move that file by itself. Playing requires no installation, account, server or network connection.

## Three ways to start

1. **Take the coast road.** Press **Tab → Road → Pelican Key → Get route**. Drive south toward the parkway. Hold **Shift** to help with speed and spacing. On the parkway, release the steering keys while holding Shift to follow the bends. Steer to take control. For a race, press **J** and pick **Pelican Dash**.
2. **Try the handling.** Stop, press **K → Tuning** and compare Road, Sport and Rain tires. Select **Apply**, press **G** to change the weather, and try a corner twice. Brake while straight, turn and feed power back in. Try **Esc → Settings → Handling** for Street, Sport or Expert. Street offers the most assistance.
3. **See the city from above.** Stop and choose **Tab → Air → Tern 4 → Board helicopter**. Press **X** and pick a destination for a guided flight. Steering takes over from the pilot. Release the controls to hover and press **Space** to land.

The guide offers **17 activities**. Choose **Get route** for directions or the named activity button to start there. Stop first and finish any current event. If an arrival area is blocked, the guide explains why. Leave the activity with **F**, land or come to a stop, then use the guide’s **Back to** button to return to your vehicle.

## Quick controls

| What you want to do | Keys |
| --- | --- |
| Drive, walk, swim or steer a boat | W A S D or arrows |
| Brake and then reverse | Hold S |
| Handbrake, jump or dive underwater | Space |
| Cruise, run or swim faster | Hold Shift |
| Get in, get out, sit, collect, ride or use an object | F |
| Ask someone on foot, then accept directions | H, then H again |
| Signal left or right, toggle hazards | Comma, period or X |
| Look around, glance left or right, look back | Drag, Q or E, V |
| Cycle vehicle views including cockpit | C |
| Horn, radio or mute | H, R or B |
| City guide, map and route, driver log | Tab, M or I |
| Garage, races, passenger fares | K, J or Y |
| Crouch, dive forward on foot | X or Z |
| Change time or weather | L or G |
| Enter or leave car stunt practice, toggle slow motion | U or N |
| Reset position or retry the last gate | T |
| Photo mode | O |
| Pause or see all controls | Esc or ? |

**Esc → Controls** includes the gamepad and touch layouts. Audio starts after input. On a smaller display, tap **Explore** for the guide. Settings include units, graphics, touch controls, reduced motion and interface detail.

## Places and activities

| Area | What to try |
| --- | --- |
| Ocean Drive | Press F, walk over to someone and face them. Ask for a tip with H. The first press keeps your existing route. |
| Kite 9 | Hold W and Space for a wheelie. Ease off the throttle to bring the front wheel down. Try C for the helmet view and mirrors. |
| Sunset Causeway | Watch the suspension over the crest. Approach more slowly in the rain. The center channel has room for boats below. |
| Suds | Enter either end of the marked wash bay and press F. Finish the cycle to clear road dirt and repair damage. |
| Drift Plaza | Link slides and jumps, then drive cleanly to bank your score. U sets up a separate practice ramp for cars. |
| Starling diner | Walk through the street doors, take a seat with F and order a malt with X. Try the jukebox by the window. |
| The Arcade | Start Riptide with F. Hold and release Space to launch. A and D operate the flippers. X nudges the table. |
| Gannet Point | Climb with W or skip to the gallery with Space. Look through the binoculars with C. Hold each landmark in the center to fill the keeper’s log. |
| Mirage pool | Press X for 50 m freestyle. Hold Space for a steady swim or time each stroke in the green. |
| Sundial Pier | Ride the wheel or fish at the end of the pier. Aim with A and D, hold and release Space to cast, then reel in short pulls. |
| Baywalk | Follow the runners, use the tide steps to swim or rest on a bench. Hold Space while seated to pass time. |
| Swift 74 | Choose a rental rack. Hold Space to catch a wave, carve with A and D, tap Space to pump and press X to retry. |
| Launch reef | Swim to a red flag. Hold Space to dive, press F to collect a sun disc and release Space to surface. Watch the air gauge. |
| Coast Watch | In a boat, press X to answer a call. Find the smoke, slow down and press F to help. Return to the green buoys. |
| Petrel 6 | W climbs, S descends and A or D banks. Use Shift for boost. Hold Space to land. Press X to fly the 13 Sky Trail rings. |
| Runway 36 | Choose Start approach and hold Space through touchdown. Touchdown position, alignment and descent affect your score. |
| Tern 4 | Shift climbs, Shift + S descends, W and S move forward and back, A and D turn. X opens flights. |

## Driving details

Each wheel has its own load, steering angle and contact surface. Acceleration, braking and cornering share the available grip. A wheel on a wet curb can slip while the other three stay on asphalt. The garage measures each setup with the same 90 Hz simulation used on the street. The imperial test uses 60 mph and the metric test uses 100 km/h. Both exclude driver reaction time.

| Vela GT, full brake from 60 mph on wet asphalt | Simulated distance |
| --- | ---: |
| v6 | 15.12 m |
| v7 with Road tires | 32.75 m |
| v7 with Rain tires | 28.8 m |
| v7 with Sport tires | 39.47 m |

For a fair comparison, use the supplied **Compare-v6-v7.html**. Select **60 – 0 mph**, choose **Split** and drag the divider. The eight scenes include the bridge, pier, diner, lighthouse, skyline and Pelican Key. Keys **1–8** select scenes, **A / B / S** select a version or split view, and **Space** pauses. The comparison is silent and independent of saves.

- Use the garage in your starting vehicle to save a model, paint and per-model tuning. **Esc** cancels the preview. **Repair & apply** fixes crash damage. After a hard hit, check the body panels, lights and engine response.
- Choose **Y** on the road for passenger jobs. Stop in the marked area and keep the ride smooth. **J** offers four timed circuits and a head-to-head race. Records can include a ghost replay. A checkpoint reset costs three seconds.
- A pursuit can continue on foot. Break the patrol’s line of sight and move away from its search area. A broken hydrant can wet the road. Approach the valve on foot and press **F** to shut it off.
- In photo mode, drag to move the camera, scroll to change distance and press **U** to hide tools. **Save PNG** exports a clean picture. Lighting changes revert when you leave.

## Files, saves and limits

The full package includes `Play/Gallery-v7.html`, 61 original pictures, the comparison, an animated GLB and 15 editable Blender files in `Play/High Tide/`. Keep the gallery beside the game and its **High Tide** folder. The code-only package and Git branch already include all the game meshes and guide pictures.

Preferences, unlocks and records use local browser storage in separate v7 slots. A reload starts a new drive. Moving the file or changing browsers can make local records unavailable. With storage blocked you can still play for the session. No game data is uploaded.

WebGL 2 provides the full lighting, mirrors, water and shadows. Choose **Auto** or **Performance** if needed. A basic canvas fallback has fewer effects. This is a stylized, single-player city with simplified collision shapes and locally routed traffic. Pileups, clipping and long waits at busy lights can still occur. The diner and arcade have walk-in rooms. Most other shops have displays behind glass. The aircraft include assisted landings. The handling values are game measurements.

## Development

Edit `dist/` directly. For a standalone build, run `node bundle.cjs` from the project root with Node 24. The command writes `Play/SunsetCircuit-v7.html`. The following local checks require no package downloads.

```sh
node --test --test-concurrency=1 tests/*.test.cjs
node test.cjs
node test-handling.cjs
node test-damage.cjs
node test-motion.cjs
node test-bypass.cjs
node test-v6.cjs
node test-v4.cjs --long
```

Run `node comparison/build.cjs --v7` with both v6 and v7 offline games in `Play/`. Run `node gallery.cjs` with the original gallery PNGs in place. The optional `node postcards.cjs` uses macOS image tools to rebuild the 17 embedded guide photos. Save custom edits before regenerating these outputs.

See the [Blender guide](blender/README.md), [design references](REFERENCES.md) and [v7 verification notes](VERIFICATION.md) for model editing, sources and test conditions.
