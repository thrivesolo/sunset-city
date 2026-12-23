# Streetwise · v9

The new scenes, people, training equipment, city interactions, camera behavior and sound effects were made in this project. The run, conversations, sparring, beach and driving clips use the existing Coral Bay renderer and simulation. Earlier open-world gameplay references informed the pacing. The personality thresholds, response timings, camera speeds and sparring rules are design choices for Sunset Circuit. No outside game footage, models, sound samples or dialogue were incorporated.

---

# Street Life · v8

The [reference gameplay](https://www.youtube.com/watch?v=NuuGDSumo8Y) was sampled across the video in a browser. The [shop counter](https://www.youtube.com/watch?v=NuuGDSumo8Y&t=2s) informed the separate shelf, payment and consumption actions. The [café and delivery truck](https://www.youtube.com/watch?v=NuuGDSumo8Y&t=517s) and [intersection activity](https://www.youtube.com/watch?v=NuuGDSumo8Y&t=620s) suggested linking parked traffic to walking passengers. The [hotel sequence](https://www.youtube.com/watch?v=NuuGDSumo8Y&t=667s) informed the walkable lobby, seating and check-in gestures. All preview footage and new scenery were rendered locally in Sunset Circuit. The witness, reporting and search rules are original gameplay choices.

---

# Design references · High Tide

Reviewed December 22, 2026. These links explain the design research behind Sunset Circuit v7. The game runs offline. The pictures in the guide and gallery come from this project’s game, comparison tool and Blender scenes.

## Driving and street life

I used [Rockstar’s public gallery](https://www.rockstargames.com/VI/launch-gallery) and [published coastal screenshots](https://gamefront.de/archiv04-2025-gamefront/Grand-Theft-Auto-VI-Screenshots-Bilder-3.html) to study how a busy shoreline reads at street level. Coral Bay uses its own hotels, signs, sightlines, vehicles and activities. I checked the available listing and chapter information for [Rockstar’s trailer](https://www.youtube.com/watch?v=VQRLujxTm3c) and [Digital Foundry’s analysis](https://www.youtube.com/watch?v=qsBU0bcpONA). Video access was limited. I did not watch the full videos or measure physics from footage.

[OverTake’s driving impressions](https://www.overtake.gg/news/grand-theft-auto-6-car-physics-first-impressions.5065/), [Autocar India’s review](https://www.autocarindia.com/auto-features-amp/gta-6-review-generation-definer-441333) and a [player discussion of handling](https://www.reddit.com/r/GTA6/comments/1y2mx19/any_tips_for_handling_cars_when_driving/) informed the questions I tested. How early should the driver brake? Can a keyboard player recover after a wet corner? Does changing vehicle change how you enter a bend? All acceleration, steering, grip and stopping values are specific to Sunset Circuit.

I used [Car Physics for Games](https://rsms.me/etc/car-physics/) for tire slip and changing axle loads, [MathWorks’ vehicle model](https://www.mathworks.com/help/driving/ref/bicyclemodel.html) for steering and yaw concepts, and [Berkeley’s paper on steering a bicycle](https://physics.berkeley.edu/sites/default/files/bulk_3/SteerBikeAJP.PDF) for countersteering. [Yamaha’s motorcycle specifications](https://www.yamahamotorsports.com/models/25-mt-09/specs) were a scale reference for the original Kite 9.

## Architecture and public spaces

- The [Miami Design Preservation League’s Art Deco guide](https://mdpl.org/design-style/art-deco-design-style/) and [Miami Modern overview](https://www.miamibeachfl.gov/architecture/mimo-miami-modern/) informed the hotel eyebrows, projecting canopies, curved corners and geometric signs.
- The [MiMo district guidelines](https://www.historicpreservationmiami.com/designguide/MiMo%20Historic%20District%20Guidelines.pdf) and [Gulf service station archive](https://www.historicpreservationmiami.com/gulf.html) helped shape the low roadside service buildings. The [11th Street Diner photography](https://www.islands.com/2099196/11th-street-diner-miami-beach-florida-famous-retro-diner-classic-americana-restaurant-featured-guy-fieri/) suggested chrome trim and narrow counter seating.
- [Cape Florida Light](https://www.floridastateparks.org/parks-and-trails/bill-baggs-cape-florida-state-park/cape-florida-light) and [Ponce Inlet Light Station](https://www.ponceinlet.org/tour-explore/explore-the-museum/explore-the-ponce-inlet-light-station/lighthouse-tower/) informed the spiral stairs and lantern gallery at Gannet Point. Its 144 steps and three lookout targets are specific to Coral Bay.
- [Jacksonville Beach Pier](https://www.jacksonville.gov/departments/parks-and-recreation/jaxparks/all-parks/jacksonville-beach-pier) and [Pompano Beach’s pier design presentation](https://cdn.pompanobeachfl.gov/city/pages/cra/projects/Pompano%20Beach%20Pier%20Presentation.pdf) were references for deck edges, shade and fishing space. The [Florida Keys Overseas Heritage Trail](https://www.floridastateparks.org/parks-and-trails/florida-keys-overseas-heritage-trail) and [Bahia Honda](https://www.floridastateparks.org/BahiaHonda) helped inform Pelican Key and its approaches.

## Water, air and activities

- I used [NASA’s Key West imagery](https://science.nasa.gov/earth/earth-observatory/key-west-2921/) to study changes in water color over banks and channels. The [National Park Service’s coastal wave overview](https://home.nps.gov/articles/coastal-processes-waves.htm) and [Surfline’s learning guide](https://www.surfline.com/surf-news/learn-to-surf/32182) informed the shoreline breakers and surf takeoff.
- The Florida Fish and Wildlife Conservation Commission’s [identification guide](https://myfwc.com/research/saltwater/fish/permit/identification/) and profiles of [palometa](https://myfwc.com/wildlifehabitats/profiles/saltwater/jacks/palometa/), [crevalle jack](https://myfwc.com/wildlifehabitats/profiles/saltwater/jacks/crevalle-jack/) and [Spanish mackerel](https://myfwc.com/wildlifehabitats/profiles/saltwater/mackerel/spanish-mackerel/) informed the fish silhouettes and markings.
- [Daher’s amphibious aircraft reference](https://www.daher.com/en/dahers-kodiak-aircraft-family-expands-its-reach-in-multi-mission-applications/) and [Enstrom’s helicopter reference](https://enstromhelicopter.com/helicopters/480b/) informed the floats, landing gear, canopy and rotor proportions. The airframes, controls and courses are original game designs.
- [Pinball News’ table setup guide](https://www.pinballnews.com/learn/level/index.html) informed the slope of the Riptide playfield.

The native asset tools use [Blender 4.5 LTS](https://www.blender.org/download/lts/4-5/) and the local project scripts. No external screenshots, recordings, model packs or proprietary game files are included.
