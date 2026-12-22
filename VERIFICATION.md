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
