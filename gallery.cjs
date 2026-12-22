'use strict';
// Only list known pictures. Never use the contents of an arbitrary folder as
// a catalog. A gallery link can display a guide card, never start an activity.
const fs=require('node:fs'),path=require('node:path');
const groups={
  Streets:[
    ['Ocean Drive','','Start in the Vela GT. Hold Shift to match traffic, or drive freely with W, A, S and D.'],
    ['Kite 9 on Ocean Drive','kite','Use the helmet view to check both mirrors before pulling away.'],
    ['Pelican Parkway','key','Take the southern road out over the water. Hold Shift to follow the lane around the bends.'],
    ['Driver’s seat','','Press C three times for the instruments, rear-view mirror and working wipers.'],
    ['Garage tuning','','Press K and choose Tuning. Compare stopping distances on dry and wet asphalt.'],
    ['Ocean Drive at night','','Press L to change the light. Turn into a side street and listen for the echo off the buildings.'],
    ['Stunt practice','','Press U in a car and hold W for the ramp. T retries and U returns to free roam.'],
    ['Pelican Dash','dash','Take the first bend cleanly and chase down Sol.'],
    ['Race to the Keys','dash','The winner takes home Flamingo paint.'],
    ['Wheelie','kite','Lift with W and Space on a straight, then ease off the gas.'],
    ['Kite 9 at speed','kite','Lift off before a bend and let the bike settle before accelerating.'],
    ['Suds at dusk','wash','Drive into the marked bay from either direction.'],
    ['Through the wash','wash','Press C to watch the brushes from inside.'],
    ['Wet braking','compare','Select the second scene. Pause at the braking point and compare the distance each car travels.']
  ],
  Water:[
    ['Mirage break','swift','Five breaks line the beach. Clear each one to earn a new board design.'],
    ['Sun disc garden','reef','Look for a red flag. Dive down to the sun disc and collect it with F.'],
    ['Kestrel - sea trial','rescue','Try gentle turns across the swell before opening the throttle.'],
    ['Swift 74','swift','Hold Space to paddle, then make long carves with A and D.'],
    ['Casting off Sundial Pier','catch','Aim at the ripples. Hold Space and release to cast.'],
    ['Catch and release','catch','Reel in short pulls and give the line some slack when the tension rises.'],
    ['Launch reef','reef','Release Space to surface. Collect three sun discs to unlock Reef Blue paint.'],
    ['Pier South','rescue','Board the Kestrel and press X to answer a Coast Watch call.'],
    ['Pelican Key','key','Walk down from the pavilion to see the waves break above the sandbars.'],
    ['Tide steps','bay','Walk straight into the channel from the steps between the palms.']
  ],
  Air:[
    ['High Tide','tern','Start at Coral South. Press X to choose a sightseeing flight or fly the Tern yourself.'],
    ['Petrel over Coral Bay','petrel','Lift off from the sea. Release W to level out, then bank to follow the coast.'],
    ['On short final','azure','Hold Space through touchdown. Your score includes where the wheels meet the runway.'],
    ['Tern 4 flight deck','tern','Press C for a view through the canopy. Release the controls to hover.'],
    ['Runway 36','azure','Practice an approach to Port Azure over the seawall.'],
    ['Sky Trail','petrel','Pass through all thirteen rings for Sunburst paint.'],
    ['Coral Beach from the Tern','tern','Four landing pads connect the two shores and Pelican Key.']
  ],
  Places:[
    ['Gannet Point','light','Climb the light or press Space to go straight to the gallery. Look for three sights with C.'],
    ['Starling at dusk','star','Walk through the glass doors. Choose a booth or a stool and try the jukebox.'],
    ['Sundial Pier','wheel','Walk past the wheel to reach the fishing rail.'],
    ['The rooftop at Mirage','pool','Look for the pool entrance on Ocean Drive.'],
    ['Ask a local','','Face someone on foot and press H. A second press sets a route to their suggestion.'],
    ['The Arcade','arcade','Enter from the street and find the Riptide table.'],
    ['Sundial Wheel','wheel','Turn toward the beachfront hotels as the cabins reach the top.'],
    ['Strawberry malt','star','Press X at the counter to order a malt.'],
    ['Riptide pinball','arcade','Launch with Space. Use A and D for flippers. Nudge with X, but watch the tilt warning.'],
    ['Baywalk','bay','Follow the runners along the western quay. Rest on a bench and hold Space to watch the sunset.'],
    ['Mirage 50 m','pool','Press X at the pool. Hold Space for a steady pace or time each stroke in the green.'],
    ['Window light','','Look through shop displays and apartment windows at dusk.'],
    ['City guide','swift','Press Tab anywhere in free roam to browse 17 activities. Pick a route or start from the location.'],
    ['Gannet before and after','compare','Compare the old headland with the climbable light, keeper’s cottage and gallery.']
  ],
  Blender:[
    ['Coral Bay','','The editable city scene includes ten cameras.'],
    ['Driver and Vela GT','','The timeline has a walk and sprint, hinged doors and moving steering.'],
    ['Ocean Drive','','The city camera looks north from the starting spot.'],
    ['Kite 9','kite'],['Kestrel 25','rescue'],['Petrel 6','petrel'],
    ['Gannet Point Light','light'],['Marina Tower','light'],['Tern 4','tern'],
    ['Sea life','reef'],['Swift 74','swift'],['Sundial catches','catch'],
    ['Starling and Main Street','star'],['Riptide and Offshore','arcade'],['Ocean Drive emblems','pool'],['Suds','wash']
  ]
};
const play=path.join(__dirname,'Play');
const shots=Object.entries(groups).flatMap(([group,items])=>items.map(([title,id,note])=>{
  const file=title+(group==='Blender'?' - Blender':'')+'.png';
  const source=path.join(play,'High Tide','Gallery',file);
  const data=fs.readFileSync(source);
  if(data.toString('ascii',1,4)!=='PNG'||!data.includes('IEND'))throw Error('Invalid PNG '+file);
  return {group,title,id,note:note||'Original Blender model. Open the matching scene in the High Tide folder to inspect its parts.',file};
}));
const logo=fs.readFileSync(path.join(__dirname,'dist','index.html'),'utf8').match(/<symbol id="mark"[^>]*>([\s\S]*?)<\/symbol>/)[1];
const result=fs.readFileSync(path.join(__dirname,'comparison','gallery.html'),'utf8')
  .replace('<!-- LOGO -->',()=>logo).replace('/* STILLS */',()=>JSON.stringify(shots).replaceAll('<','\\u003c'));
fs.writeFileSync(path.join(play,'Gallery-v7.html'),result);
console.log(shots.length,'pictures and',new Set(shots.map(o=>o.id).filter(k=>k&&k!=='compare')).size,'destinations');
