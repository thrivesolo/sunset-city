# Streetwise · v9 verification

Local build on December 23, 2026. The single-file release bundles 94 scripts and the stylesheet. The separate chapter page links to Ocean Drive, Coral Boxing and Launch reef. Each shortcut opens a guide card so the player can choose when to travel.

## What was checked

- The main run passed **223 tests** with `node --test --test-concurrency=2 tests/*.test.cjs`. All eight separate scripts listed in the [README](README.md) also passed, including the extended traffic run. Rebuilding the extracted source archive produced a byte-for-byte match to the standalone game. Both archives passed integrity checks.
- In the bundled browser game, the coach registered a timed block followed by a punch as one parry and one touch. Ending with H returned control to the normal walk. The three camera settings were cycled back to Follow. A live café encounter produced a warning and then a retreat. A turn from the water toward the pier and a sprint past the beach furniture were also checked.
- Tests cover repeated contact, individual temper, warnings, a clean apology, recognition after a second encounter, voluntary sparring, buffered punches, sidesteps, guard timing and the difference between a bystander and a caller. An apology on the move keeps the same heading. Prior v8 preferences and records were tested with a disposable in-memory store.
- In a controlled open-area run at 90 simulation steps per second, the default camera came within five degrees of a 90-degree turn after roughly 0.62 seconds. Separate runs at 30, 60 and 120 rendered frames per second checked that movement and aim agreed.
- The wall, doorway and lamp sweeps in `node test-camera.cjs` sampled 11,226 views. None put the lens or the sampled line to the player inside the tested obstacles. In 1,115 of these deliberately confined views the boom was short enough to hide the player. The character fades as the wall approaches. The corresponding v8 sweep found 1,176 lens and 595 sight-line obstructions. The sweep covers controlled scenes. Clipping can still occur elsewhere.
- The beach tests exercise the original 32 standing and 38 reclining people, including vehicle impacts and evasive movement. Separate camera checks sampled 4,837 valid approaches to all 68 parasols, including the island, across close, wide and photo views. No tested ray crossed the pole or canopy. The fixtures isolate moving traffic where needed.
- A ten-minute simulation counted **3,050 signal entries** and a longest recorded wait of **37.7 seconds**. There were no flagged red lights, blocked walkers or sampled vehicle and pedestrian overlaps. The stationary coach is checked against the bag position separately from pedestrians following routes. Queues can still form.

## Local performance

The test computer was a MacBook Air with an M5, eight GPU cores and 16 GB of memory. Fixed-size WebGL runs in the local in-app browser exercised the city and the simulation. These short readings vary with the weather, crowd, display, browser and other work on the computer.

| Scenario | Resolution and graphics | Average |
| --- | --- | ---: |
| v8 rainy street, two passes | 1280 × 720 Balanced | 57.5 fps |
| v9 same street, two passes | 1280 × 720 Balanced | 56.6–57.5 fps |
| v9 rainy night drive | 1280 × 720 Balanced | 60.0 fps |
| v9 rainy night drive | 1920 × 1080 Ultra | 58.2 fps |
| v9 rainy night sprint, final comparison | 1280 × 720 Balanced | 52.2 fps |
| v9 rainy night sprint, final comparison | 1920 × 1080 Ultra | 41.2 fps |
| v9 rainy night sparring, final comparison | 1280 × 720 Balanced | 52.6 fps |
| v9 rainy night sparring, final comparison | 1920 × 1080 Ultra | 39.0 fps |

The paired street runs used the same position, rain, light and input, with 261 frames per run and the first 12 excluded. Moving scenes ran for 360 frames each, with a pixel readback every 30 frames. The final comparison ran after the automated tests ended. Both graphics settings reached the same endpoint in each scene. A typical frame took about 16.7 ms. The slowest five percent took about 33 ms or longer on Balanced and 35 ms or longer on Ultra. Earlier Ultra runs averaged 50.6 fps sprinting and 49.8 fps sparring, so the results vary between runs. The comparison changes both resolution and detail. The tests used scripted movement and fixed simulation steps. The exported video has its own 30 fps playback rate.

Start with **Auto**, or use **Balanced** for a steadier frame rate in busy weather. Drawing nearby animated people, lighting and reflections costs more during rainy close-ups. A faster graphics processor is the first hardware option to evaluate for sustained high-resolution play, but these tests did not isolate a single hardware bottleneck or show a need to buy anything. More internet bandwidth or server capacity would not change this offline game. Memory exhaustion and thermal throttling were not established.

## Preview and scope

The 36.67-second video contains 1,100 frames at 1440 × 810, 30 fps, H.264 with a stereo AAC track. Both tracks have the same duration. Eighteen frames from the encoded file were inspected across all eight chapters. The sound comes from the game’s synthesized mix, with short fades and level adjustment. It contains no microphone recording or external soundtrack.

Positions, traits, weather and inputs were staged for repeatable demonstrations. The opening run and the confrontation use the third-person game camera. Ari’s conversation is in first person. The later shots use moving cinematic views. Dialogue and button labels are shown for clarity. The film was captured before the final changes to repeat encounters, near-wall fading and the running apology. The gallery includes the running apology.

The city remains stylized. Contact uses simplified shapes, the number of simultaneous opponents is limited to one, and the coach uses a small set of combinations. Tight spaces can still force a very close view. Tests in a desktop browser did not include a physical gamepad or phone.

---

# Street Life · v8 verification

Local build on December 23, 2026. The game, film and gallery are under `Play/`. The single-file game was rebuilt from 90 scripts and compared byte for byte. The game was also opened in a browser, the city guide checked and the Grove Deli entrance exercised with normal controls.

## Gameplay

All **188 tests passed** in the final run of `node --test --test-concurrency=2 tests/*.test.cjs`. The earlier failures found a hotel entrance wide enough for a bike and a missing conversation tip. Both were fixed and checked in the final run.

- All 70 original beach visitors were approached individually with normal vehicle physics in rain, retaining the chairs, poles and other scenery. The 32 standing people and 38 reclining guests reacted. Tests include reversing, the bike, SUV, van and coupe, plus regrouping after a near miss, foot contact, swimmers and boats. Additional development sweeps covered the sedan and classic. Isolated runs remove unrelated traffic to make contact repeatable.
- The limit tests cover 40 road ends, late and wet approaches, 200 sprint approaches, swimming and boating. Ordinary physical collisions, including posts, parked cars, railings and furniture, still apply.
- Tests exercise shopping, robbery, looting, punches, resistance, searches, alarms, courier handoffs and calls. Patrol cases include an unseen event, a blocked line of sight, a first witness being interrupted, a second eyewitness calling, a car change outside police view and officers entering shops.
- A long traffic run identified a queue extending into an intersection. Drivers now check the receiving lane and can choose another street. A 400-second rerun of the problem scenario in rain with seed 8113 recorded 1,948 signal entries, no flagged overlaps, red-light violations or prolonged stops, and a longest stop of 37.8 seconds. Dense traffic can still queue.
- The guide tests start all 19 destinations and check return travel. There are still simplifications to character contact, search routes, room visibility and the way NPCs take turns entering a doorway.

## Performance

Measured in the local in-app browser on a MacBook Air with an M5, an 8-core GPU and 16 GB of memory. The same street, time and rain were used for both builds. Each frame includes three steps of the 90 Hz simulation. The first twelve frames are excluded. During the paired checks, automated tests were also running.

| Resolution and setting | Frames | v7 average | v8 average |
| --- | ---: | ---: | ---: |
| 1280 × 720 Balanced | 315 | 37.18 fps | 48.74 fps |
| 1920 × 1080 Ultra | 390 | 23.53 fps | 34.21 fps |

With the background tests stopped, v8 averaged **41.60 fps at 1080p Ultra** over 360 frames and **54.99 fps at 720p Balanced** over 330 frames. The slowest five percent of frames took about 50 ms or longer at Ultra and 32 ms or longer at Balanced. Results are short, scene-specific readings. Frame pacing varies with the display, browser and what else is running.

For this offline game, start with Auto. Use Balanced and a smaller window for steadier play. The most promising hardware improvement for sustained high-resolution play would be a stronger GPU in an actively cooled computer. No memory shortage or thermal throttling was established. Extra server, network or cloud capacity would have no effect on the local simulation. See the [M5 MacBook Air specifications](https://support.apple.com/en-us/126320).

## Video

The offline preview contains 736 frames of in-engine gameplay at 1440 × 810 and 30 fps. The first part of the beach scene runs at one-third speed to show the reactions. The camera angles, actor starting positions and inputs were staged for repeatability. There is no audio track. The footage uses the game’s own models and actions. Sixteen frames were decoded across the exported video for a visual check.

---

# High Tide · Verification notes

Local checks on December 22, 2026. These figures describe this project and the particular scenarios tested. The [README](README.md) lists the commands for the main suites.

## Playability

The 128 feature tests passed. They include 17 activity entrances and returns, route protection, flight, wave timing, collision, traffic signals, controller inputs, unlocked paints, interiors, camera placement, tuning and sound reflection. The seven earlier scripts also passed, including the 600-second traffic test with 1,543 signal entries and a longest observed wait of 37.6 seconds. A simulated driver completed all four legacy timed courses.

Additional development runs covered 45 simulated minutes per weather condition. The three runs counted 6,832, 7,259 and 6,806 signal entries. The longest waits were 62.8, 49.8 and 64.8 seconds. These are measurements in scripted traffic. A player blocking the street or causing a pileup can change those results.

## Driving

The garage launches a fresh vehicle on level asphalt and independently starts another at the target speed, then brakes until speed falls below 0.05 m/s. Both runs use a 1/90 second step. The keyboard-friendly Street setting was used below. No reaction time is included. These are game tuning checks, not recommendations for driving a real vehicle.

| Stock model | 0–60 mph dry | 0–60 mph wet | Dry stop | Wet stop |
| --- | ---: | ---: | ---: | ---: |
| Vela GT | 2.59 s | 2.80 s | 26.28 m | 32.75 m |
| Cielo 72 | 4.32 s | 5.89 s | 31.17 m | 37.91 m |
| Aero S | 4.71 s | 5.72 s | 29.35 m | 36.80 m |
| Ridge LX | 5.87 s | 5.87 s | 32.58 m | 39.18 m |
| Kite 9 | 2.70 s | 4.03 s | 27.46 m | 32.43 m |

The garage suite checks 5 models × 4 tires × 3 final drives × 3 spring choices × 2 road conditions × 2 unit systems, or 720 paired acceleration and braking runs. A separate development sweep exercised 288 car ramp setups. Tests also cover independent left and right grip, weight transfer, pedal transitions, steering release, damaged panels and terrain under individual tires.

## Graphics and interaction

Chrome used a temporary profile on an Apple M5 Mac. Browser tests blocked external requests. The unmodified offline build reached the starting view with WebGL 2. Scripted tests used an instrumented test copy for reproducible camera views. At 1440 × 900 the median frame interval was 16.7 ms in four short samples. The 95th percentile ranged from 17.0 to 18.1 ms. The samples covered downtown at two quality settings, an aerial view and street level on Ocean Drive. This measures browser frame timing on one machine. It does not predict performance on other hardware.

The comparison showed all eight scenes. The gallery decoded all 61 pictures. The browser launched all 17 guide destinations, including boarding the helicopter. After a simulated loss of the graphics context, the game restored the scene and resumed driving. With WebGL disabled, a separate test drove, opened the guide and entered the diner using the basic canvas renderer. A close-following SUV raised the chase camera, and moving it to the next lane let the view settle. Small viewport checks included 360 × 640, 390 × 844 and 667 × 375 layouts. Controller input was simulated. Physical phones, controllers and Safari remain untested.

The sound test used synthesized signals in an offline audio context. The side of the reflected signal reversed with a half-turn of the camera. Mute produced zero output. No microphone or system audio was used.

## Art and portability

The Mac arm64 Blender 4.5.17 LTS disk image was checked against the release checksum, Apple code signature and Gatekeeper assessment. Asset generation used background mode, factory settings, offline mode and disabled automatic script execution. The game needs no Blender installation.

All 15 native files reopened without external file dependencies, linked libraries or embedded text scripts. The large city had 7,101 objects including 5,490 mesh objects, 998 unique meshes, 1,848,807 faces across those meshes and 10 cameras. Placement export checked 703 IDs and reproduced the original placement file. A fresh rebuild regenerated the same game mesh files, compressed city snapshot and animated driver GLB.

The city is a stylized approximation. The browser and Blender use different material and light systems. Visual checks include live game captures and separate Blender renders labeled in the gallery.
