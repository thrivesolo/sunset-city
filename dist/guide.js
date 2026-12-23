'use strict';
// The city guide works from the same markers, cars and aircraft as free
// roam. The cards carry directions in device order: keyboard, pad, touch.
const outings=[
  {id:'walk',name:'Ocean Drive',place:'Mirage block',type:'City',button:'Go on foot',
    pin:[-12.263,55.75],spot:[-12.263,55.75,.12],text:'Walk past the cafés or meet the locals. Push your luck and some will push back. You can apologize after a warning or sprint away.',
    hints:['H to chat, U to taunt, J to punch, hold R to rob','X to chat, D-pad down to taunt, RT to punch, hold LT to rob','Tap Chat, Taunt or Punch. Hold the prompt to rob.'],badge:'Street life'},
  {id:'boxing',name:'Coral Boxing',place:'Coral Beach',type:'City',button:'Visit the gym',
    pin:[32.54,41.67],spot:[32.54,41.67,0],text:'Ask the coach to spar for free, or work the heavy bag on your own. Block just before contact and punch back. No health loss during practice.',
    hints:['H to spar or stop, Space to guard, J to punch','X to spar or stop, A to guard, RT to punch','Tap Spar or Finish. Hold Guard, then tap Punch.'],badge:'Open air gym'},
  {id:'grove',name:'Grove Deli',place:'South Palms',type:'City',button:'Visit the deli',
    pin:'Grove Deli',spot:[-161.037,213.407,PI],text:'Check the shelves or buy a drink at the counter to recover health. If you rob the register, grab the cash bag before you leave.',
    hints:['F to buy, hold R to steal. Hold R again for the bag.','Y to buy, hold LT to steal. Hold LT again for the bag.','Tap to buy, hold to steal. Hold again to take the bag.'],record:p=>p.stores?p.stores+(p.stores===1?' register':' registers'):'Open 24 hours'},
  {id:'mirage',name:'Mirage Hotel',place:'Ocean Drive',type:'City',button:'Enter lobby',
    pin:[-14.69,65],spot:[-19.32,65.84,-PI/2],text:'Watch guests check in, relax on a velvet sofa or take the lift to the pool. The lift is just right of the concierge desk.',
    hints:['F at the lift or a sofa','Y at the lift or a sofa','Tap by the lift or a sofa'],badge:'Hotel lobby'},
  {id:'kite',name:'Kite 9',place:'Ocean Drive',type:'Road',button:'Ride bike',target:'bike',
    pin:[-6.81,54.8],text:'Lean into the coastal bends. Lift the front wheel on a straight and ease off the gas to land.',
    hints:['W + Space to lift','RT + A to lift','Drive + Lift for a wheelie'],record:p=>p.bestWheelie?round(p.bestWheelie)+' m best wheelie':'Motorcycle'},
  {id:'swift',name:'Swift 74',place:'Mirage Beach',type:'Water',button:'Rent board',visit:'surf',
    pin:'Board rentals',spot:[26.018,78,PI/2],text:'Catch a wave and link turns along its face. Ride all five beach breaks for a new board design.',
    hints:['Hold Space to paddle, A / D to carve','Hold A to paddle, steer with the stick','Hold Paddle and steer with the stick'],record:p=>surfCount(p)+' / 5 breaks'},
  {id:'tern',name:'Tern 4',place:'Coral South',type:'Air',button:'Board helicopter',target:'tern',
    pin:'Coral South',text:'Fly low over the bay or choose a pilot to take you to another landing pad. Release the controls to hover.',
    hints:['Shift to climb, Space to land, X for tours','LB to climb, A to land, B for tours','Lift to climb, Land to descend, Flights for tours'],record:p=>p.airTaxis+' flights'},
  {id:'star',name:'Starling diner',place:'Ocean Drive',type:'City',button:'Take a stool',visit:'seat',
    pin:'Starling diner',spot:[-65,72.527,0],text:'Order a strawberry malt at the counter. Try the jukebox by the window before you head out.',
    hints:['X to sip, F to stand','B to sip, Y to stand','Tap Sip, then Stand'],badge:'Counter service'},
  {id:'petrel',name:'Petrel 6',place:'Seaplane beach',type:'Air',target:'plane',button:'Board seaplane',
    pin:'Seaplane beach',text:'Lift off from the beach and explore the bay from above. Hold the landing control for a guided descent.',
    hints:['W to climb, Space to land, X for runway practice','RT to climb, A to land, B for runway practice','Up to climb, Land to descend, School for landings'],badge:'Seaplane'},
  {id:'catch',name:'Pier fishing',place:'Sundial Pier',type:'Water',button:'Fish from rail',fish:true,
    pin:'Fishing rail',spot:[100.58,-79.09,PI/2],text:'Aim for the ripples. Set the hook when a fish bites, then reel in short pulls to keep the line from snapping.',
    hints:['Hold Space, release to cast','Hold A, release to cast','Hold Cast, then let go'],record:p=>fishCount(p)+' / 4 species'},
  {id:'arcade',name:'Riptide pinball',place:'The Arcade',type:'City',button:'Play pinball',visit:'arcade',
    pin:'The Arcade',spot:[-319,-118.63,0],text:'Three balls, two flippers and a spring launcher. Light up the targets and try a nudge if the ball heads down the middle.',
    hints:['Space to launch, A / D for flippers','A to launch, LT / RT for flippers','Hold Launch, tap the flippers'],record:p=>p.pinBest?p.pinBest.toLocaleString('en-US')+' best':'3 balls'},
  {id:'wash',name:'Suds',place:'Drift Plaza',type:'Road',button:'Wash this car',wash:true,
    pin:'Suds',text:'Take your car through the automatic wash. The brushes lift sand and road grime, and the crew repairs dents.',
    hints:['C for the driver’s seat, F to cancel','RB for the driver’s seat, Y to cancel','Camera for the driver’s seat, Cancel to stop'],record:p=>p.washes+' washes'},
  {id:'reef',name:'Launch reef',place:'Coral Beach',type:'Water',button:'Walk to the water',dive:true,
    pin:[48,44],spot:[47.611,44,PI/2],text:'Swim to the red flag and look below the reef fish for a sun disc. Collect three to unlock Reef Blue paint.',
    hints:['Hold Space to dive, F to collect','Hold A to dive, Y to collect','Hold Dive and tap Take near a disc'],record:p=>discCount(p)+' / 9 discs'},
  {id:'light',name:'Gannet Point',place:'North headland',type:'City',button:'Enter lighthouse',visit:'light',
    pin:'Gannet Point',spot:[69.58,-320.5,PI/2],text:'Climb 144 steps to the gallery. Use the binoculars to log three sights and unlock Lighthouse Gold paint.',
    hints:['W to climb, Space to skip, C for binoculars','Stick to climb, A to skip, RB for binoculars','Climb with the stick, then use the binoculars'],record:p=>lookoutCount(p)+' / 3 sightings'},
  {id:'rescue',name:'Coast Watch',place:'Pier South beach',type:'Water',button:'Board Kestrel',target:'kestrel',
    pin:[48,-48],text:'Answer a rescue call from the Kestrel 25. Find the smoke, slow down and bring the swimmer back to the green buoys.',
    hints:['X for calls, F to help','B for calls, Y to help','Tap Rescue for calls, Help to pick up'],record:p=>p.rescues+' saved'},
  {id:'azure',name:'Runway 36',place:'Port Azure',type:'Air',button:'Start approach',target:'trainer',approach:true,
    pin:'Runway 36',text:'Join final approach in a Petrel 6A. Carry the glide past the seawall and put the wheels down between the white marks.',
    hints:['Hold Space through touchdown','Hold A through touchdown','Hold Land through touchdown'],record:p=>p.bestArrival?p.bestArrival+' / 100':'Flight school'},
  {id:'pool',name:'Mirage pool',place:'Ocean Drive',type:'City',button:'Visit rooftop',visit:'pool',
    pin:'Mirage pool',spot:[-14.69,65,-PI/2],text:'Swim above Ocean Drive. Watch the sunset or take a seat at the juice bar.',
    hints:['Shift to swim faster, F to sit','LB to swim faster, Y to sit','Fast to swim faster, Sit for juice'],badge:'Rooftop club'},
  {id:'wheel',name:'Sundial Wheel',place:'Sundial Pier',type:'City',button:'Board wheel',ride:true,
    pin:'Sundial Pier',spot:[63,-76,PI/2],text:'Ride above the pier and watch the city lights come on. Move the camera to look back across the beach.',
    hints:['C to switch views, F to leave','RB to switch views, Y to leave','Tap Camera to switch views'],badge:'Observation ride'},
  {id:'key',name:'Pelican Key',place:'Pelican Parkway',type:'Road',button:'Visit the island',
    pin:'Pelican Key',spot:[-234,489,PI],text:'Stop at the island pavilion, dip into the shallows or walk over to the helipad. For the coastal drive, pick Get route.',
    hints:['Hold Shift on the parkway for lane assist','Hold LB on the parkway for lane assist','Hold Cruise on the parkway for lane assist'],badge:'Scenic stop'},
  {id:'bay',name:'Baywalk',place:'West channel',type:'City',button:'Visit the quay',
    pin:'Baywalk',spot:[-400.628,137.43,-PI/2],text:'Follow the runners by the water. Take the tide steps down for a swim or watch boats pass from a bench.',
    hints:['F to sit, hold Space to pass time','Y to sit, hold A to pass time','Tap Sit and hold Wait to pass time'],badge:'Waterfront'}
];
function outingPin(q){
  if(typeof q.pin==='string')return sights.find(a=>a.name===q.pin);
  return {x:q.pin[0],z:q.pin[1],name:q.name};
}
function travelGuide(context){
  const {s,physics,player,enter,board,arrive,wash,practiceArrival,navigate}=context;
  const fleet={
    bike:s.roster.find(o=>o.kind==='bike'&&o.z===54.8),
    kestrel:s.boats.find(o=>o.body.g.kestrel&&o.z===-48),
    plane:s.plane,trainer:s.trainer,tern:s.tern
  };
  // A guide trip keeps an explicit link to the original car. The normal
  // parked-car pin can still follow a different vehicle during the trip.
  let original=null;
  const road=()=>s.vehicle&&s.vehicle.kind!=='boat'?s.vehicle:original||s.parked?.vehicle;
  const returning=()=>original&&player()!==original?original:s.parked?.vehicle;
  function busy(){
    const p=player();
    if(s.practice)return 'Finish stunt practice first';
    if(s.service)return 'Finish the wash first';
    if(s.trip||s.rescue||s.tern.flight.remote)return 'Finish or cancel the current job first';
    if(s.heat)return 'Lose the pursuit first';
    if(s.call||s.interaction)return 'Finish the encounter first';
    if(s.visit||s.fishing||s.ride)return 'Leave this activity first';
    if(p.reaction||p.airborne||p.tumble||p.overturned||p.dive>.19)return 'Get back to solid ground or the surface';
    if(s.vehicle&&roadSpeed(p)>3.8)return p.kind==='boat'?'Stop or land first':'Stop your vehicle to travel';
    return '';
  }
  function transport(q){
    if(q.target==='return')return returning();
    if(q.target)return fleet[q.target];
    return q.wash?road():null;
  }
  function reason(q){
    const block=busy();if(block)return block;
    const target=transport(q);
    if(q.target||q.wash){
      if(!target)return 'Get in a vehicle first';
      if(target.tip||target.overturned||target.tumble||target.recovering)return 'Recover the vehicle first';
      if(target.route||target.crew||target.airborne||target.flight?.remote||roadSpeed(target)>3.8)
        return 'This vehicle is moving';
      if(q.approach&&s.boats.some(o=>o!==target&&!o.rotor&&o.flight?.paved&&o.z>161))return 'Runway 36 is blocked';
      if(q.wash){
        if(target.kind==='bike')return 'The wash takes cars only';
        if(!wash.canBring(target))return 'Drive out of the wash lane first';
        if(!physics.footprints(suds.x,suds.z,0,1.091,suds.y)||
          s.roster.some(o=>o!==target&&abs(o.x-suds.x)<2.69&&abs(o.z-suds.z)<7.51))
          return 'The wash lane is occupied';
      }
    }
    if(q.spot){
      const [x,z]=q.spot,y=physics.elevation(x,z);
      if(!physics.clear(x,z,.304,y)||s.roster.some(c=>abs(y-c.y)<2.87&&bodyContact({x,z},c,.363)))
        return 'The arrival point is occupied';
    }
    return '';
  }
  function go(q){
    if((!outings.includes(q)&&q?.target!=='return')||reason(q))return false;
    const target=transport(q);
    const linked=s.vehicle&&s.vehicle.kind!=='boat'?s.vehicle:s.parked?.vehicle||null;
    if(s.vehicle&&s.vehicle!==target){
      enter();
      if(s.vehicle)return false;
    }
    if(!original&&q.target!=='return'&&linked!==target)original=linked;
    if(target){
      if(player()!==target)board(target,true);
      if(q.target==='return')original=null;
      if(q.approach)return practiceArrival();
      if(q.wash){
        Object.assign(target,{x:suds.x,z:suds.z+2.134,y:suds.y,yaw:0});
        arrive(target);return wash.start();
      }
      arrive(target);
      return true;
    }
    const p=s.ped;
    const [x,z,yaw]=q.spot;
    Object.assign(p,{x,z,yaw,y:physics.elevation(x,z),swim:false});
    arrive(p);
    if(q.dive){
      const d=sunDiscs[0];
      if(!(s.profile.discs&d.mask))navigate(d.x,d.z,d);
    }else if(q.visit||q.ride||q.fish)enter();
    return true;
  }
  return {reason,go,returning,busy};
}

// The local photo gallery can open a guide card. Match a known activity
// exactly. Travel and changes to the car still require input.
function guideLink(hash){
  return outings.find(q=>hash==='#guide='+q.id);
}
function cityBook(sim,driver,input,show,notify,first){
  const s=sim.state,guide=sim.guide;
  const list=$('destList'),strip=$('categories'),go=$('goNow'),gps=$('directions'),back=$('backToCar');
  let selected=first||outings[0],active='All',device=0;
  const entries=new Map(),tabs=new Map();
  function update(outing){
    selected=outing;
    for(const [b,q] of entries)b.setAttribute('aria-pressed',String(outing===q));
    $('still').src=postcards[outing.id];
    uiText($('area'),outing.place);
    uiText($('destination'),outing.name);
    uiText($('progress'),outing.record?outing.record(s.profile):outing.badge);
    uiText($('activity'),outing.text);
    const reason=guide.reason(outing);
    go.disabled=!!reason;
    uiText(go,outing.button);
    const hint=$('bookHint');
    hint.classList.toggle('blocked',!!reason);
    uiText(hint,reason||outing.hints[device]);
    gps.disabled=!!(s.trip||s.rescue||s.practice||s.ride||s.visit||s.fishing||s.service);
    const car=guide.returning();
    back.hidden=!car||car===sim.player();
    back.disabled=!car||!!guide.reason({target:'return'});
    if(car)uiText(back.querySelector('span'),'Back to '+vesselName(car));
  }
  function selection(){return [...entries.keys()].find(b=>entries.get(b)===selected)}
  function focusCard(){
    const card=selection();
    card.focus({preventScroll:true});
    card.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function filter(type){
    active=type;
    for(const [b,category] of tabs)b.setAttribute('aria-pressed',String(category===type));
    for(const [b,q] of entries)b.hidden=type!=='All'&&q.type!==type;
    update(type==='All'||type===selected.type?selected:outings.find(q=>q.type===type));
    list.scrollTop=list.scrollLeft=0;
    selection().scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function initialize(){
    for(const category of ['All','Road','Water','Air','City']){
      const b=document.createElement('button');b.textContent=category;
      b.onclick=()=>filter(category);
      strip.append(b);tabs.set(b,category);
    }
    for(const q of outings){
      const b=document.createElement('button'),img=document.createElement('img');
      const span=document.createElement('span'),detail=document.createElement('small');
      img.alt='';img.src=postcards[q.id];
      detail.textContent=q.place;span.append(q.name,detail);b.append(img,span);
      b.onclick=()=>{
        update(q);b.scrollIntoView({block:'nearest',inline:'nearest'});
      };
      entries.set(b,q);list.append(b);
    }
    list.addEventListener('keydown',event=>{
      const keys=['ArrowDown','ArrowRight','ArrowUp','ArrowLeft'];
      if(!keys.includes(event.code))return;
      event.preventDefault();event.stopPropagation();
      const shown=[...entries.keys()].filter(b=>!b.hidden);
      const index=shown.indexOf(document.activeElement),delta=keys.indexOf(event.code)<2?1:-1;
      update(entries.get(shown[(index+delta+shown.length)%shown.length]));
      focusCard();
    });
    // Make a focused selection actionable without tabbing through a long
    // list first. Mouse and touch still have an explicit travel button.
    list.addEventListener('keydown',event=>{
      if(event.code!=='Enter'||event.repeat)return;
      event.preventDefault();
      const q=entries.get(event.target);
      if(q)update(q);
      (go.disabled?gps:go).focus();
    });
  }
  function launch(q){
    const ok=guide.go(q);
    if(!ok){uiText($('bookHint'),guide.reason(q)||'Find space to exit first');return}
    show();
    if(q.target==='return')notify('Back in the '+vesselName(sim.player()));
    else notify(q.hints[device]);
  }
  go.onclick=()=>launch(selected);
  back.onclick=()=>launch({target:'return'});
  gps.onclick=()=>{
    const pin=outingPin(selected);
    if(!sim.navigate(pin.x,pin.z,pin)){
      uiText($('bookHint'),'No route from here. Try again on land.');return;
    }
    show();notify('Route to '+selected.name);
  };
  function open(){
    const mode=input.device();
    device=driver.options.touch===1||mode==='touch'?2:mode==='gamepad'?1:0;
    if(!tabs.size)initialize();
    filter(active);
  }
  return {open,selection};
}
