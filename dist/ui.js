'use strict';
// Preferences, play statistics and each best lap are stored on this device.
// Blocked or full storage (including private file viewers) is safe to ignore.
function localDriver(){
  const prefsKey='sunset-circuit.v7.preferences';
  const defaults={kits:{},steering:0,metric:false,lite:false,showGhost:true,quality:-1,touch:0,dayCycle:true,enabled:true,paint:paints[0],model:'sport',
    reduceMotion:matchMedia('(prefers-reduced-motion: reduce)').matches};
  const records=new Map();
  let writable=true;
  function read(key){
    let raw;
    try{raw=localStorage.getItem(key)}catch(_){writable=false;return null}
    try{return JSON.parse(raw)}catch(_){return null}
  }
  function write(key,value){
    try{localStorage.setItem(key,JSON.stringify(value));writable=true}
    catch(_){writable=false}
  }
  const logKey='sunset-circuit.v7.log';
  const profile=driverHistory(read(logKey));
  function storeLog(){write(logKey,profile)}
  const saved=read(prefsKey);
  for(const key of Object.keys(defaults)){
    const value=saved?.[key];
    if(typeof defaults[key]==='boolean'&&typeof value==='boolean')defaults[key]=value;
  }
  for(const kind of garageChoices)defaults.kits[kind]=setupCode(saved?.kits?.[kind]);
  if(garageChoices.includes(saved?.model))defaults.model=saved.model;
  if(paints.includes(saved?.paint))defaults.paint=saved.paint;
  if([-1,0,1,2].includes(saved?.quality))defaults.quality=saved.quality;
  if([0,1,2].includes(saved?.steering))defaults.steering=saved.steering;
  if([0,1,2].includes(saved?.touch))defaults.touch=saved.touch;
  const recordKey=id=>'sunset-circuit.v7.trial.'+id;
  for(const course of drivingEvents){
    const r=read(recordKey(course.id));
    if(r&&Number.isFinite(r.time)&&r.time>0&&Array.isArray(r.splits)&&r.splits.length===course.gates.length&&
       r.splits.every(Number.isFinite)&&Array.isArray(r.trace)&&r.trace.length<=9000&&
       r.trace.length%3===0&&r.trace.every(Number.isFinite))records.set(course.id,r);
  }
  function saveBest(r){
    if(!r.done||!r.record)return;
    const value={time:r.time,splits:r.splits,trace:r.trace,kind:r.kind};
    records.set(r.course.id,value);
    write(recordKey(r.course.id),value);
  }
  return {options:defaults,profile,storeLog,records,saveBest,store:()=>write(prefsKey,defaults),saved:()=>writable};
}

function start(){
  let canvas=$('view'),render,software=false,graphicsLost=false;
  try{render=renderer(canvas)}
  catch(error){
    console.warn('Using simplified graphics.',error.message);
    const copy=canvas.cloneNode(false);canvas.replaceWith(copy);canvas=copy;
    render=softwareRenderer(canvas);software=true;
  }
  const gpuContext=software?null:canvas.getContext('webgl2');
  let city=worldData(),audio=createSound();
  const driver=localDriver(),{options,records}=driver;
  let toastUntil=0;
  function notify(message){
    uiText($('toast'),message);$('toast').classList.add('show');toastUntil=performance.now()+2100;
  }
  const sim=game(city,audio,notify,driver.profile),s=sim.state,starter=sim.player();
  const atlas=createAtlas(city,sim,selectPin),hud=createDashboard(sim,atlas,options);
  const overlay=$('overlay'),panel=$('panel'),photoBar=$('photo');
  const presetLabels=['Auto','Performance','Balanced','Ultra'];
  let layer='',last=performance.now(),accumulator=0,unlocked=false,dirty=true;
  let slow=0,stable=0,autoScale=1,autoTier=1,blurred=false;
  let orbit=null,originalCar=null,beforePhoto=null,shot=0,selected=drivingEvents[0],lastLook=0;
  const input=bindInput(canvas,sim,{panel:()=>layer,action,unlock,photo:()=>orbit,
    zoom:amount=>{if(orbit){setDistance(orbit.distance+amount);dirty=true}},
    changed:()=>{lastLook=performance.now();dirty=true},back});
  const firstStop=guideLink(globalThis.location?.hash);
  const book=cityBook(sim,driver,input,show,notify,firstStop);
  const clockLabel=()=>timeNames[periodOf(s.hour)];
  const distance=m=>distanceLabel(m,options.metric);
  const setIcon=(id,name)=>uiIcon($(id),name);
  const set=(id,text)=>uiText($(id),text);
  const topSpeed=cfg=>round(cfg.top*(options.metric?3.6:2.23694))+(options.metric?' km/h':' mph');
  if(options.model!==starter.kind)sim.changeModel(options.model);
  fitParts(starter,options.kits[starter.kind]);
  if(starter.color!==options.paint)sim.repaint(options.paint);
  s.assist=[1,.48,.08][options.steering];
  s.showGhost=options.showGhost;s.dayCycle=options.dayCycle;s.enabled=options.enabled;s.reduceMotion=options.reduceMotion;
  document.body.classList.toggle('still',s.reduceMotion);
  function store(){
    options.enabled=s.enabled;options.dayCycle=s.dayCycle;options.reduceMotion=s.reduceMotion;
    document.body.classList.toggle('still',s.reduceMotion);
    driver.store();
  }
  function resize(){
    const auto=options.quality===-1,quality=auto?autoTier:options.quality;
    const pixels=software?176000:auto?1960000:[1240000,2750000,5184000][quality];
    const dpr=min(devicePixelRatio||1,quality===2?2.25:1.8,sqrt(pixels/max(1,innerWidth*innerHeight)));
    const factor=dpr*(auto&&!software?autoScale:1);
    const w=max(1,round(innerWidth*factor)),h=max(1,round(innerHeight*factor));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    dirty=true;hud.refresh();
    if(layer==='map')atlas.refresh();
    if(layer==='runs')atlas.course(selected);
  }
  function autoResolution(dt){
    if(software||options.quality!==-1||s.elapsed<.75)return;
    if(dt>.03){slow+=dt;stable=0}
    else{slow=max(0,slow-2*dt);stable=dt<.0202?stable+dt:0}
    if(slow>.86&&(autoScale>.68||autoTier>0)){
      if(autoScale>.68)autoScale=max(.68,autoScale-.125);
      else autoTier=0;
      resize();slow=stable=0;
    }
    if(stable>12&&(autoScale<1||autoTier===0)){
      if(autoTier===0)autoTier=1;else autoScale=min(1,autoScale+.075);
      resize();slow=stable=0;
    }
  }
  addEventListener('resize',resize);resize();
  function unlock(){
    if(!unlocked&&s.enabled){audio.unlock();unlocked=true}
  }
  function mixAudio(){
    const p=sim.player(),c=sim.controls();
    const shore=p.flight&&p.airborne?4*p.y:p.kind==='boat'||p.swim||p.surf?0:min(abs(p.x-50),abs(p.x+410),abs(p.x+543),abs(p.x+801),abs(abs(p.z)-(p.x< -500?321:419)));
    let nearest=Infinity,pan=0,relative=0,closing=0,patrolDistance=Infinity,patrolPan=0;
    const yaw=s.camera.yaw??p.yaw;
    const side=(car,d)=>clamp(((car.x-p.x)*cos(yaw)+(car.z-p.z)*sin(yaw))/max(d,1),-1,1);
    for(let unit of s.pursuit)if(unit.responding){
      let d=range2D(p,unit);
      if(d<patrolDistance){patrolDistance=d;patrolPan=side(unit,d)}
    }
    if(!s.race&&!s.practice)for(let other of s.roster){
      if(!other.route||other===p||abs(other.z-p.z)>26||abs(other.x-p.x)>26)continue;
      const d=range2D(p,other);
      if(d<nearest){
        pan=side(other,d);
        closing=((other.x-p.x)*(p.speed*sin(p.yaw)-other.speed*sin(other.yaw))-
          (other.z-p.z)*(p.speed*cos(p.yaw)-other.speed*cos(other.yaw)))/max(d,1);
        relative=abs(p.speed-other.speed*cos(p.yaw-other.yaw));nearest=d;
      }
    }
    audio.update({speed:roadSpeed(p),throttle:p.kind==='boat'||p.cruise?p.throttle:c.gas,burnout:p.burnout||0,vehicle:s.vehicle?.kind||null,police:s.heat,
      world:sim.physics,listener:p,yaw,enclosed:!!s.inside||!!s.service,
      indoor:s.camera.indoor,record:s.inside?.kind==='diner'?s.jukebox:0,
      submerged:s.camera.submerged,distanceToSea:shore,paused:!!layer||document.hidden||blurred||graphicsLost,enabled:s.enabled,station:s.station,
      spray:max(sim.fixtures.soundLevel,s.service?.water||0,p.surf?clamp(p.speed*.079):0),plane:!!p.flight,rotor:p.rotor?p.flight.spool:0,
      tern:clamp(1-range2D(p,s.tern)/151)*s.tern.flight.spool,paved:!!p.flight?.paved,aloft:!!(p.flight&&p.airborne),runabout:!!p.body?.g.kestrel,slam:p.slam||0,weather:s.weather,rain:s.rain,wet:s.wet,gear:p.gear||0,rpm:p.rpm||0,slip:p.slip||0,
      shift:p.shiftTime||0,surface:p.surface,nearest,pan,relative,closing,patrolPan,patrolDistance,
      time:s.elapsed,day:s.hour>6.25&&s.hour<18.75,cabin:!!s.camera.cockpit||!!p.flight&&s.mode===2,reduceMotion:s.reduceMotion,
      hidden:document.hidden||blurred});
  }
  function muted(){
    s.enabled=!s.enabled;if(s.enabled)unlock();store();
    setIcon('audio',s.enabled?'sound':'mute');notify(s.enabled?'Sound on':'Sound off');mixAudio();
  }
  addEventListener('pagehide',driver.storeLog);
  function sleepInput(){
    input.clear();blurred=true;unlocked=false;
    if(s.started&&!layer)show('pause');
    mixAudio();
  }
  function returnInput(){last=performance.now();blurred=false;mixAudio()}
  addEventListener('blur',sleepInput);addEventListener('focus',returnInput);
  document.addEventListener('visibilitychange',()=>document.hidden?sleepInput():returnInput());

  const headings={
    book:'City guide',pause:'Paused',rides:'Bay Rides',history:'Driver log',map:'Coral Bay',runs:'Races & trials',controls:'Controls',settings:'Settings',results:'Finish',garage:'Garage'
  };
  function show(name=''){
    if(s.service&&['garage','runs','rides'].includes(name)){notify('Finish the wash first');return}
    if(s.practice&&['garage','map','runs','rides'].includes(name)){notify('Leave stunt practice first');return}
    if(name==='garage'&&(s.vehicle?.overturned||s.vehicle?.tumble)){notify('Reset your car first');return}
    if(name==='garage'&&(!s.vehicle||!garageChoices.includes(s.vehicle.kind)||s.race||s.trip)){
      notify(s.trip?'Finish the trip to open the garage':s.race?'Leave the trial to open the garage':'Enter a civilian car to open the garage');return;
    }
    if(layer==='photo'&&beforePhoto){
      s.hour=beforePhoto.hour;sim.changeWeather(beforePhoto.weather);beforePhoto=null;
    }
    if(layer==='garage'&&originalCar)restorePreview();
    orbit=null;originalCar=null;
    input.clear();accumulator=0;last=performance.now();dirty=true;
    toastUntil=0;$('toast').classList.remove('show');
    $('toast').classList.toggle('inPhoto',name==='photo');
    layer=name;const modal=!!name&&name!=='photo';
    overlay.hidden=!modal;overlay.dataset.mode=name;photoBar.hidden=name!=='photo';
    $('hud').hidden=!!name;$('edge').hidden=!!name;
    for(const el of document.querySelectorAll('[data-screen]'))el.hidden=el.dataset.screen!==name;
    if(modal){
      panel.scrollTop=0;
      set('panelTitle',headings[name]);set('eyebrow',name==='map'?'City map':'Sunset Circuit');
      $('backBtn').hidden=name==='pause'||name==='results';
      $('closeBtn').hidden=name==='results';
      if(name==='pause'){driver.storeLog();pauseDetails()}
      if(name==='book'){set('eyebrow','Coral Bay  /  High Tide');book.open()}
      if(name==='history')showHistory();
      if(name==='rides')showRides();
      if(name==='map'){atlas.overview();mapDetails()}
      if(name==='runs'){if(s.race)selected=s.race.course;trialList();selectTrial(selected)}
      if(name==='garage')garage();
      if(name==='controls')controls(input.device());
      if(name==='settings')settings();
      if(name==='results')results();
      const first=name==='book'?book.selection():panel.querySelector('[data-screen]:not([hidden]) button:enabled:not([hidden])');
      (first||$('closeBtn')).focus({preventScroll:true});
    }else{
      if(name==='photo')beginPhoto();
      else{hud.refresh();last=performance.now()}
      canvas.focus({preventScroll:true});
    }
    mixAudio();
  }
  function back(){
    if(layer==='results'){sim.endRun();show();return}
    if(layer==='photo'&&photoBar.classList.contains('clean')){action('hide');return}
    show();
  }
  function pauseDetails(){
    const p=sim.player(),name=s.visit?.name|| (s.fishing?'Pier fishing':s.ride?'Sundial Wheel':vesselName(p)|| (p.swim?'Swimming':'On foot'));
    uiText($('where').querySelector('b'),s.race?.course.name||s.inside?.title||street(p.x,p.z));
    uiText($('where').querySelector('span'),name+'  ·  '+localClock(s.hour));
    set('dispatchName',p.rotor?'Scenic flights':p.flight?'Flight school':p.kind==='boat'?'Coast Watch':s.trip?'Current trip':'Bay Rides');
    $('abandon').hidden=!s.race;
    $('practiceBtn').hidden=!!s.service||!!s.race||!!s.trip||!!s.heat||!s.vehicle||p.kind==='boat'||p.kind==='bike';
    $('slowBtn').hidden=!!s.race;
    uiText($('practiceBtn').querySelector('span'),s.practice?'Leave stunt practice':'Stunt practice');
    uiText($('slowBtn').querySelector('span'),s.slow?'Normal speed':'Slow motion');
    for(const page of ['runs','map','rides','garage']){
      document.querySelector('nav [data-open='+page+']').disabled=!!s.practice||!!s.service&&page!=='map'||
        page==='garage'&&(!!s.trip||!!s.race||!!p.overturned||!!p.tumble||!garageChoices.includes(p.kind));
    }
    uiText($('respawn').querySelector('span'),s.race?'Last gate  (+3 s)':s.practice?'Retry stunt':s.trip||s.rescue?'Reset and end trip':'Reset position');
    $('respawn').disabled=!!s.race?.countdown;
  }
  function controls(type){
    for(let b of $('devices').children)b.setAttribute('aria-pressed',String(b.dataset.device===type));
    $('bindings').replaceChildren();
    for(const [label,binding] of controlGuide[type]){
      const row=document.createElement('div'),kbd=document.createElement('kbd');
      kbd.textContent=binding;row.append(label,kbd);$('bindings').append(row);
    }
  }
  for(let b of document.querySelectorAll('[data-device]'))b.onclick=()=>controls(b.dataset.device);
  function settings(){
    const label=(id,t)=>uiText($(id).querySelector('b'),t);
    label('weather',weatherNames[s.weather]);label('daylight',clockLabel());label('cycle',s.dayCycle?'Running':'Frozen');
    $('ghostOption').hidden=software;
    label('ghostOption',options.showGhost?'On':'Off');
    label('graphics',software?'Software':presetLabels[options.quality+1]);$('graphics').disabled=software;
    label('motion',s.reduceMotion?'On':'Off');label('units',options.metric?'km/h · m':'mph · ft');
    label('steering',['Street','Sport','Expert'][options.steering]);
    label('simple',options.lite?'Minimal':'Full');label('soundBtn',s.enabled?'On':'Off');
    label('music',stationNames[s.station]);label('showTouch',['Auto','On','Off'][options.touch]);
    $('fullscreen').hidden=!document.fullscreenEnabled;label('fullscreen',document.fullscreenElement?'On':'Off');
    $('cycle').disabled=!!s.race;$('weather').disabled=!!s.race;
    set('saveNote',driver.saved()?'Best times, car and preferences stay on this device.':'Storage is unavailable. This session will still work.');
  }
  document.addEventListener('fullscreenchange',()=>{resize();settings()});
  for(let [name,fn] of Object.entries({
    cycle:()=>s.dayCycle=!s.dayCycle,daylight:()=>sim.action('KeyL'),weather:()=>sim.action('KeyG'),
    music:()=>sim.action('KeyR'),soundBtn:muted,units:()=>options.metric=!options.metric,
    steering:()=>{options.steering=(options.steering+1)%3;s.assist=[1,.48,.08][options.steering]},
    motion:()=>s.reduceMotion=!s.reduceMotion,simple:()=>options.lite=!options.lite,
    ghostOption:()=>s.showGhost=options.showGhost=!options.showGhost,
    showTouch:()=>options.touch=(options.touch+1)%3,
    graphics:()=>{options.quality=(options.quality+2)%4-1;autoScale=autoTier=1;slow=stable=0;resize()},
    fullscreen:async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen()}catch(_){notify('Fullscreen is unavailable')}}
  }))$(name).onclick=()=>{fn();store();settings();dirty=true};

  function selectPin(x,z,site){
    if(site&&site===s.parked){
      const target=sim.parkedTarget();
      if(!target){notify('No route to your car');return}
      sim.setWaypoint(target);
    }else if(!sim.navigate(x,z,site))return;
    mapDetails();atlas.refresh();
  }
  const parkedButton=document.createElement('button');
  const carTitle=document.createElement('span'),parkedDistance=document.createElement('b');
  const dot=document.createElement('i');dot.style.setProperty('--dot','#a7efdc');
  parkedButton.append(dot,carTitle,parkedDistance);$('places').append(parkedButton);
  parkedButton.onclick=()=>{if(s.parked)selectPin(s.parked.x,s.parked.z,s.parked)};
  for(let item of sights){
    const b=document.createElement('button'),dot=document.createElement('i'),label=document.createElement('b');
    dot.style.setProperty('--dot',item.color);b.append(dot,item.name,label);
    b.onclick=()=>selectPin(item.x,item.z,item);$('places').append(b);
  }
  function mapDetails(){
    const w=s.waypoint,r=s.race;
    $('clearBtn').disabled=!w||!!r||!!s.trip||!!s.rescue||!!s.tour;
    $('mapHint').replaceChildren();
    if(w||r){
      const b=document.createElement('b');
      b.textContent=r?r.course.name:w.name;
      const route=s.route,walk=route?.walk;
      const note=s.tour?'Sky Trail  /  Ring '+(1+s.tour.index)+' of '+skyTrail.length:s.rescue?'Coast Watch  /  Route locked':s.trip?'Bay Rides  /  Route locked':r?'Remaining  /  Route locked':
        w?.diveSite?'Dive below the red flag':w?.landGoal?'Go ashore and walk to your car':route?.turn==='park'?'Park here and walk':walk?'Walk the last '+distance(walk):'Follow the amber line';
      $('mapHint').append(b,distance(route?.meters||0)+'  ·  '+note);
    }else set('mapHint','Tap a street or a red dive flag. Drag to pan and scroll or pinch to zoom.');
    const parked=sim.parkedTarget();
    parkedButton.hidden=!parked;
    if(parked){
      parkedButton.disabled=!!s.tour;
      uiText(carTitle,'My '+parked.name);
      parkedButton.classList.toggle('selected',w===s.parked||w?.landGoal===s.parked);
      const route=sim.navigation.describe(sim.player(),parked);
      uiText(parkedDistance,route?distance(route.meters):'—');
    }
    Array.from($('places').children).slice(1).forEach((el,i)=>{
      const item=sights[i];el.disabled=!!r||!!s.trip||!!s.rescue||!!s.tour;
      el.classList.toggle('selected',item.name===w?.name);
      const dest=sim.navigation.destination(item.x,item.z,item,sim.player());
      const info=sim.navigation.describe(sim.player(),dest);
      uiText(el.querySelector('b'),info?distance(info.meters):'—');
    });
  }
  $('zoomIn').onclick=()=>atlas.zoom(1.36);$('zoomOut').onclick=()=>atlas.zoom(1/1.36);
  $('locate').onclick=atlas.locate;$('overview').onclick=atlas.overview;
  $('clearBtn').onclick=()=>{sim.setWaypoint(null);atlas.refresh();mapDetails()};

  function showRides(){
    const boat=s.vehicle?.kind==='boat',job=boat?sim.rescue:sim.dispatch;
    const choices=job.offers(),r=boat?s.rescue:s.trip,list=$('fares'),log=s.profile;
    set('panelTitle',boat?'Coast Watch':'Bay Rides');set('cancelFare',boat?'End call':'End trip');
    const fareTotal=$('ridesTotal');
    uiText(fareTotal.querySelector('span'),log.fares+' completed '+(log.fares===1?'trip':'trips'));
    uiText(fareTotal.querySelector('b'),'$'+log.tips.toLocaleString('en-US'));
    list.replaceChildren();$('activeTrip').hidden=!r;
    if(s.vehicle?.rotor){
      const p=s.vehicle,f=p.flight;
      set('panelTitle','Tern Air');
      uiText(fareTotal.querySelector('span'),p.airborne?'In flight':f.pad.name);
      uiText(fareTotal.querySelector('b'),log.airTaxis+(log.airTaxis===1?' flight':' flights'));
      set('ridesHint',f.to?'Flying to '+f.to.name+'. Steer to take control.':'Choose a landing pad for a guided flight.');
      const touch=options.touch===1||input.device()==='touch';
      const [rise,fly,back,land]=touch?['Rise','Up pedal','down pedal','Land']:
        input.device()==='gamepad'?['LB','RT','LT','A']:['Shift','W','S','Space'];
      set('ratingsTip',fly+' flies forward. '+back+' reverses. '+rise+' climbs, '+rise+' + '+back+' descends. Release to hover. '+land+' lands at the nearest pad.');
      for(const [i,q]of helipads.entries()){
        if(f.pad===q&&!p.airborne)continue;
        const btn=document.createElement('button'),desc=document.createElement('span');
        const name=document.createElement('b'),info=document.createElement('small'),arrow=document.createElement('strong');
        name.textContent=q.name;
        info.textContent='H'+(i+1)+'   ·   '+['Coral Beach','Skyline Heights','Pelican Key','Azure Airfield'][i];
        desc.append(name,info);arrow.textContent=distanceLabel(range2D(q,p),options.metric);
        btn.append(desc,arrow);btn.disabled=f.to===q||!!s.heat;
        btn.onclick=()=>{show();sim.taxi.go(q)};
        list.append(btn);
      }
      return;
    }
    if(s.vehicle?.flight){
      const tour=s.tour;
      set('panelTitle',tour?'Sky Trail':'Flight school');set('cancelFare','End flight trial');
      uiText(fareTotal.querySelector('span'),log.landings+' water landings');
      uiText(fareTotal.querySelector('b'),log.flyby?'Best  '+elapsedText(log.flyby):skyTrail.length+' rings');
      $('activeTrip').hidden=!tour;
      set('ridesHint',tour?'Ring '+(tour.index+1)+' of '+skyTrail.length+'  ·  '+s.waypoint.name:
        'Choose a timed ring course or start an approach over Azure Bay.');
      const touch=options.touch===1||input.device()==='touch';
      const [up,down,fast,land]=touch?['Up pedal','down pedal','Boost','Land']:
        input.device()==='gamepad'?['RT','LT','LB','A']:['W','S','Shift','Space'];
      set('ratingsTip',up+' climbs, '+down+' descends. Release to level out. Hold '+fast+' for speed. Hold '+land+' over water to land, or keep holding through touchdown on Runway 36.');
      if(!tour){
        const btn=document.createElement('button'),desc=document.createElement('span');
        const name=document.createElement('b'),info=document.createElement('small'),arrow=document.createElement('strong');
        name.textContent='Start Sky Trail';info.textContent=log.flyby?'Beat your best time':'Pass 13 rings for Sunburst paint';
        desc.append(name,info);arrow.textContent='→';btn.append(desc,arrow);
        btn.onclick=()=>{show();if(!sim.trail.start())notify('Trail unavailable')};list.append(btn);
        const landing=document.createElement('button'),label=document.createElement('span');
        const subtitle=document.createElement('small'),title=document.createElement('b'),score=document.createElement('strong');
        title.textContent='Approach Runway 36';
        subtitle.textContent='Start in the air. Hold '+land+' to line up and brake.';
        score.textContent=log.bestArrival?log.bestArrival+' / 100':'→';
        label.append(title,subtitle);landing.append(label,score);
        landing.onclick=()=>{show();sim.practiceArrival()};
        list.append(landing);
      }
      return;
    }
    if(boat){
      uiText(fareTotal.querySelector('span'),log.rescues+' completed '+(log.rescues===1?'rescue':'rescues'));
      uiText(fareTotal.querySelector('b'),'$'+log.rescuePay.toLocaleString('en-US'));
      if(r){
        set('ridesHint',r.rider+'  ·  '+r.caller.name+' to '+r.to.name);
        set('ratingsTip','Follow the route. Come to a stop and use the enter button to help. This call pays $'+r.fare+
          ', with up to $'+r.bonus+' extra for a smooth, quick rescue. Ending the call restores your previous route.');
        return;
      }
      if(!choices.length){
        set('ridesHint',s.heat?'Lose the patrol to take a call.':'Move to open water for another call.');
        set('ratingsTip','');return;
      }
      set('ridesHint','Choose a call. Look for orange smoke and stop by the swimmer.');
    }else if(r){
      set('ridesHint',r.rider+'  ·  '+r.from.name+' to '+r.to.name);
      set('ratingsTip','Stop inside the green ring and wait for the passenger. Finishing pays $'+r.fare+
        ', plus up to $'+r.bonus+' for a smooth ride. Ending early restores your previous route.');
      return;
    }
    if(!choices.length){
      set('ridesHint',s.heat?'Lose the patrol to take a passenger.':s.race?'Leave the trial to take a passenger.':
        !sim.dispatch.available()?'Get into a road car to pick up a passenger.':'All pickup zones are occupied.');
      set('ratingsTip','');return;
    }
    const pick=choices[0].from;
    if(!boat)set('ridesHint','Pickup at '+pick.name+'  ·  '+distance(range2D(sim.player(),pick))+' away');
    for(let fare of choices){
      const btn=document.createElement('button'),svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      const symbol=document.createElementNS(svg.namespaceURI,'use');symbol.setAttribute('href','#arrow');svg.append(symbol);
      const desc=document.createElement('span'),name=document.createElement('b'),details=document.createElement('small');
      name.textContent=boat?fare.caller.name:fare.to.name;
      details.textContent=(boat?fare.to.name:fare.rider)+'  ·  '+distance(fare.length)+'  ·  '+Math.ceil(fare.targetTime)+' s';
      desc.append(name,details);
      const pay=document.createElement('strong');pay.textContent='$'+fare.fare;
      btn.append(desc,pay,svg);list.append(btn);
      btn.onclick=()=>{if(job.accept(fare.to.id))show()};
    }
    set('ratingsTip',boat?'Stop at each marker and use the enter button. Bring the swimmer to the green buoys. The clock sets the bonus. You can finish at any time.':'Choose a destination. Stop in the green ring to collect your rider. Smooth, timely trips earn tips. There is no time limit.');
  }
  $('cancelFare').onclick=()=>{show();if(s.tour)sim.trail.cancel();else if(s.rescue)sim.rescue.cancel();else sim.dispatch.cancel()};
  function showHistory(){
    const p=driver.profile,list=$('totals'),precise=m=>precisionDistance(m,options.metric);
    const format=m=>options.metric?(m/1000).toFixed(2)+' km':(m/1609.344).toFixed(2)+' mi';
    const values=[['Best chain',p.bestChain.toLocaleString('en-US')+' pts'],['Longest jump',precise(p.bestJump)],
      ['Longest drift',precise(p.bestDrift)],['Behind the wheel',format(p.drive)],['On foot and swimming',format(p.walk)],
      ['At sea',format(p.sail)],['Airborne',format(p.flight)+'  ·  '+precise(p.peakHeight)+' high'],
      ['Soft water landings',p.softLandings+' / '+p.landings],['Runway landings',p.stripLandings+(p.bestArrival?'  ·  Best '+p.bestArrival+'/100':'')],['Sky Trail',p.flyby?elapsedText(p.flyby):'—'],
      ['Tern Air',p.airTaxis+' flights'],['Suds',p.washes+' washes'],['Keeper’s log',lookoutCount(p)+' / 3 sightings'],['Gallery visits',p.visits],
      ['Riptide pinball',p.pinBest?p.pinBest.toLocaleString('en-US')+' pts  ·  '+p.pinGames+' games':'—'],
      ['Mirage 50 m',p.bestSwim?elapsedText(p.bestSwim)+'  ·  '+p.swims+' finished':'—'],
      ['Swift 74',surfCount(p)+' / 5 breaks  ·  '+p.surfRides+' rides'],
      ['Best wave',p.surfBest+' pts  ·  '+precise(p.surfLong)+' longest'],
      ['Pier fishing',fishCount(p)+' / '+pierFish.length+' species  ·  '+p.catches+' released'],['Longest fish',fishLength(p.bestFish,options.metric)],
      ['Diving',discCount(p)+' / '+sunDiscs.length+' discs  ·  '+precise(p.deepest)],['Coast Watch',p.rescues+' saved  ·  $'+p.rescuePay],['Bay Rides',p.fares+(p.fares===1?' trip  ·  $':' trips  ·  $')+p.tips],['Motorcycle',distance(p.motorcycle)],['Longest wheelie',p.bestWheelie?precise(p.bestWheelie):'—'],['Pelican Dash',p.duels+' wins'],['Events finished',records.size+' / '+drivingEvents.length]];
    list.replaceChildren();
    for(const [title,value] of values){
      const row=document.createElement('div'),b=document.createElement('b');
      b.textContent=value;row.append(title,b);list.append(row);
    }
    const brake=options.touch===1||input.device()==='touch'?'Slide':input.device()==='gamepad'?'A':'Space';
    set('chainTip','Hold '+brake+' while turning at speed to drift. Link slides and jumps before the bar runs out. Avoid collisions to bank the points.');
    $('routePlaza').disabled=$('routeField').disabled=!!s.race||!!s.trip;
  }
  function goToPlace(index){
    const loc=poi[index];
    if(sim.navigate(loc.x,loc.z,loc)){show();notify('Route to '+loc.name)}
  }
  $('routePlaza').onclick=()=>goToPlace(5);
  $('routeField').onclick=()=>goToPlace(6);

  function trialList(){
    $('trials').replaceChildren();
    for(let trial of drivingEvents){
      const button=document.createElement('button'),badge=document.createElement('small'),best=document.createElement('strong');
      const time=records.get(trial.id)?.time;
      badge.textContent=trial.style+'  ·  '+distance(trial.length)+'  ·  '+trial.gates.length+' gates';
      best.textContent=time?'Best   '+elapsedText(time)+'   ·   '+runMedal(trial,time):'No time yet';
      button.append(trial.name,badge,best);
      button.onclick=()=>selectTrial(trial);$('trials').append(button);
    }
    const canStart=s.vehicle&&s.vehicle.kind!=='boat'&&!s.heat&&!s.trip&&!s.vehicle.tumble&&!s.vehicle.overturned;
    set('raceHint',s.vehicle?.tumble||s.vehicle?.overturned?'Reset your car first.':s.trip?'Finish your passenger trip first.':s.heat?'Lose the patrol before starting a trial.':!canStart?'Get in a road car to start.':
      'Closed roads. Use your current car. Free roam resumes where you left it.');
    $('raceBtn').disabled=!canStart;$('leave').hidden=!s.race;
  }
  function selectTrial(trial){
    selected=trial;
    Array.from($('trials').children).forEach((el,i)=>{
      el.classList.toggle('selected',trial===drivingEvents[i]);el.setAttribute('aria-pressed',String(trial===drivingEvents[i]));
    });
    set('courseName',trial.name);set('courseTip',trial.description);
    if(!$('raceBtn').disabled){
      const personal=records.get(trial.id);
      set('raceHint',personal&&options.showGhost&&!software?
        'The blue ghost follows your best drive. You can pass through it.':
        'Closed roads. Use your current car. Free roam resumes where you left it.');
    }
    $('medals').replaceChildren();
    trial.targets.forEach((time,i)=>{
      const div=document.createElement('div'),title=document.createElement('b'),label=document.createElement('span');
      title.style.color=['#ffd281','#e7eff9','#f29d68'][i];
      title.textContent=['Gold','Silver','Bronze'][i];label.textContent=elapsedText(time);
      div.append(title,label);$('medals').append(div);
    });
    if(trial.duel&&!$('raceBtn').disabled)
      set('raceHint',s.profile.duels?'Sol is marked in orange. First across the line wins.':'Win the duel to unlock Flamingo paint. Sol is marked in orange.');
    set('raceBtn',(trial===s.race?.course?'Restart ':'Start ')+(trial.duel?'race':'trial'));
    atlas.course(trial);
  }
  function launch(){
    if(!sim.startRun(selected.id,records.get(selected.id)))return;
    show();audio.cue?.('count');
  }
  function results(){
    const r=s.race;selected=r.course;
    set('eyebrow',r.course.name);set('panelTitle',r.rival?(r.won?'You won':'Sol won'):r.medal==='Finished'?'Finished':r.medal+' finish');
    set('resultTime',elapsedText(r.time));
    let note=r.record?'Personal best':'Best   '+elapsedText(r.previous.time);
    if(r.rival){
      const split=r.rivalTime==null?distance(max(0,r.course.length-r.rivalArc))+' ahead':
        abs(r.time-r.penalty-r.rivalTime).toFixed(2)+' s '+(r.won?'ahead':'behind');
      note=(r.unlocked?'Flamingo paint unlocked  ·  ':'')+split+'  ·  '+r.medal+'  ·  '+note;
    }
    if(r.penalty)note+='  ·  Includes '+r.penalty+' s penalty';
    if(!driver.saved())note+='  ·  Session only';
    set('resultText',note);
    $('splits').replaceChildren();
    r.splits.forEach((t,i)=>{
      const row=document.createElement('div'),name=document.createElement('span'),clock=document.createElement('b');
      name.textContent=i===r.splits.length-1?'Finish':'Gate '+(i+1);clock.textContent=elapsedText(t);
      row.append(name,clock);
      if(r.previous){
        const delta=document.createElement('em'),d=t-r.previous.splits[i];
        delta.textContent=(d>0?'+':'')+d.toFixed(2);delta.className=d>0?'positive':'negative';
        row.append(delta);
      }
      $('splits').append(row);
    });
    $('splits').scrollTop=$('splits').scrollHeight;
  }
  $('raceBtn').onclick=$('retry').onclick=launch;
  $('abandon').onclick=$('leave').onclick=$('freeRoam').onclick=()=>{sim.endRun();show()};

  // Every car and nine base colours are available immediately. Unlockable
  // finishes can always be previewed in the actual street lighting.
  function paintGoal(index){
    const k=paintFinish(paints[index]),d=s.profile;
    if(k===1&&!d.fares)return 'Complete a trip';
    if(k===2&&!d.bestChain)return 'Bank a stunt';
    if(k===3&&!records.size)return 'Finish a trial';
    if(k===4&&!d.rescues)return 'Complete a rescue';
    if(k===5&&discCount(d)<3)return 'Collect three sun discs';
    if(k===6&&!d.flyby)return 'Finish Sky Trail';
    if(k===7&&fishCount(d)<2)return 'Catch two species at Sundial Pier';
    if(k===9&&!d.duels)return 'Win Pelican Dash';
    if(k===8&&lookoutCount(d)<3)return 'Finish the keeper’s log at Gannet Point';
    return '';
  }
  function choosePaint(index){
    sim.repaint(paints[index]);dirty=true;
    const goal=paintGoal(index);
    set('paintName',goal?paintNames[index]+'  /  '+goal:'Paint   /   '+paintNames[index]);
    $('saveCar').disabled=!!goal;
    set('saveCar',goal?'Preview only':originalCar.repair?'Repair & apply':'Apply');
    Array.from($('swatches').children).forEach((el,i)=>{
      el.classList.toggle('locked',!!paintGoal(i));
      el.title=paintNames[i]+(paintGoal(i)?' · '+paintGoal(i):'');
      el.classList.toggle('selected',i===index);el.setAttribute('aria-pressed',String(i===index));
    });
    updateRevert();
  }
  paints.forEach((paint,j)=>{
    const button=document.createElement('button');button.setAttribute('aria-label',paintNames[j]);
    const flip=[null,'#233cba','#fdd43c','#c32f8c','#ffc545','#44e9c4','#ff501c','#4de4ea','#fff36b','#ff9f6c'][paintFinish(paint)];
    button.title=paintNames[j];
    button.style.setProperty('--paint',flip?'linear-gradient(115deg,'+paint+' 26%,'+flip+' 110%)':paint);
    button.onclick=()=>choosePaint(j);$('swatches').append(button);
  });
  const testCache=new Map();
  const partsCode=c=>c.tune?.code||'000';
  function updateRevert(){
    const car=s.vehicle,old=originalCar.pose;
    $('revert').disabled=car.color===old.color&&car.kind===old.kind&&partsCode(car)===partsCode(old);
  }
  function workshop(tuning){
    $('finishes').hidden=tuning;$('parts').hidden=!tuning;
    $('finishTab').setAttribute('aria-pressed',String(!tuning));
    $('partsTab').setAttribute('aria-pressed',String(tuning));
    if(tuning)updateParts();
  }
  $('finishTab').onclick=()=>workshop(false);
  $('partsTab').onclick=()=>workshop(true);
  const labels=['Tires','Gearing','Suspension'];
  const slots=setupSlots.map((options,slot)=>{
    const group=document.createElement('div'),label=document.createElement('span');
    const choices=document.createElement('div');
    label.textContent=labels[slot];choices.className='segments';
    choices.setAttribute('role','group');choices.setAttribute('aria-label',label.textContent);
    options.forEach((part,i)=>{
      const btn=document.createElement('button');
      btn.textContent=part.name;btn.title=part.note;
      btn.onclick=()=>{
        const car=s.vehicle,code=partsCode(car).split('');
        code[slot]=i;
        fitParts(car,code.join(''));
        refreshCar(slot);
      };
      choices.append(btn);
    });
    group.append(label,choices);$('partSlots').append(group);
    return choices;
  });
  function updateParts(slot){
    const car=s.vehicle,code=partsCode(car),metric=options.metric;
    const block=car.airborne||roadSpeed(car)>.31||s.heat;
    slots.forEach((group,k)=>Array.from(group.children).forEach((btn,i)=>{
      btn.disabled=!!block;btn.setAttribute('aria-pressed',String(+code[k]===i));
    }));
    set('partNote',s.heat?'Lose the patrol to tune.':block?'Stop on the road to tune.':
      slot===undefined?'Tested on level asphalt with no damage.':setupSlots[slot][code[slot]].note);
    const target=metric?'100 km/h':'60 mph';
    set('toSpeed','0 – '+target);set('toRest',target+' – 0');
    const rows=$('bench').tBodies[0].rows;
    for(let wet=0;wet<=1;wet++){
      function results(code){
        const key=[car.kind,code,wet,metric,s.assist].join('-');
        if(!testCache.has(key))testCache.set(key,roadTest(car.kind,code,wet,metric,s.assist));
        return testCache.get(key);
      }
      const stock=results('000'),fit=results(code);
      for(const [row,k] of ['time','metres'].entries()){
        const cell=rows[row].cells[wet+1];
        const fmt=n=>n===null?'—':row===0?n.toFixed(2)+' s':metric?n.toFixed(1)+' m':round(n/.3048)+' ft';
        const delta=fmt(fit[k])===fmt(stock[k])?0:Math.sign(fit[k]-stock[k]);
        cell.dataset.delta=delta;
        cell.textContent=(delta<0?'↓ ':delta>0?'↑ ':'')+fmt(fit[k]);
        cell.title='Stock  ·  '+fmt(stock[k]);
      }
    }
    updateRevert();
  }
  function garage(){
    const p=sim.player();
    const repair=!!p.damage&&roadSpeed(p)<=.31&&!p.airborne;
    originalCar={camera:s.mode,pose:{...p},model:p.body.g,damage:p.damage,repair};
    if(repair)p.damage=null;
    orbit={yaw:p.yaw-.93,tilt:-.031,height:.23,distance:7.28,fov:.83};
    lastLook=performance.now();
    workshop(false);
    refreshCar();
  }
  function restorePreview(){
    const p=sim.player();
    // The preview may have reset the suspension and switched cameras.
    // Cancel must also restore a held brake, steering input and wheel phase.
    Object.assign(p,originalCar.pose);
    p.body.g=originalCar.model;s.mode=originalCar.camera;
  }
  function cycleCar(direction){
    const index=(garageChoices.indexOf(s.vehicle.kind)+direction+garageChoices.length)%garageChoices.length;
    if(sim.changeModel(garageChoices[index])){
      const car=s.vehicle,old=originalCar.pose;
      fitParts(car,car.kind===old.kind?partsCode(old):car===starter?options.kits[car.kind]:'000');
      refreshCar();
    }
    else notify(s.heat?'Lose the patrol to switch cars':abs(s.vehicle.speed)>.31||s.vehicle.airborne?
      'Stop before switching cars':'Find a little more space');
  }
  function refreshCar(slot){
    const p=sim.player(),spec=roadSpec(p);
    if(orbit)orbit.distance=p.kind==='bike'?4.21:7.28;
    const type={bike:'Motorcycle',sport:'Sports coupe',classic:'Convertible',sedan:'Sedan',suv:'SUV'}[p.kind];
    set('garageTip',originalCar.repair?'Apply to repair collision damage. Cancel to leave it as is.':
      originalCar.damage?'Stop to repair your car. Paint is available.':
      roadSpeed(p)>.31?'Stop to switch cars. Paint is available.':'Drag to rotate the view. Apply to keep your changes.');
    const drive=spec.driven===0?'RWD':spec.driven===1?'FWD':'AWD';
    set('carClass',type+'  /  '+drive+'  /  '+spec.gears.slice(1).length+' speed  /  '+topSpeed(spec));
    set('carName',carTitles[p.kind]);$('stats').replaceChildren();
    for(const [label,value] of [['Acceleration',spec.thrust/15],['Braking',spec.braking/15],['Dry grip',roadGrip(spec,'asphalt',0)/(12.87*1.2)]]){
      const row=document.createElement('div'),bar=document.createElement('i'),fill=document.createElement('b');
      row.className='stat';fill.style.width=round(clamp(value)*100)+'%';bar.append(fill);row.append(label,bar);$('stats').append(row);
    }
    choosePaint(paints.indexOf(p.color));
    if(!$('parts').hidden)updateParts(slot);
  }
  $('prevCar').onclick=()=>cycleCar(-1);
  $('nextCar').onclick=()=>cycleCar(1);
  $('revert').onclick=()=>{restorePreview();if(originalCar.repair)s.vehicle.damage=null;refreshCar()};
  $('saveCar').onclick=()=>{
    originalCar=null;
    if(s.vehicle===starter){
      options.paint=s.vehicle.color;options.model=s.vehicle.kind;
      options.kits[s.vehicle.kind]=partsCode(s.vehicle);store();
    }
    const title=paintNames[paints.indexOf(s.vehicle.color)];
    show();notify(carTitles[s.vehicle.kind]+'  ·  '+(s.vehicle.kind==='bike'?'Throttle + rear brake to lift':title));
  };

  function beginPhoto(){
    beforePhoto={hour:s.hour,weather:s.weather};
    const p=sim.player(),boat=p.kind==='boat';
    orbit={yaw:s.camera.yaw??p.yaw,tilt:-.036,distance:boat?18:p.kind?6.7:4.1,height:boat?3.1:p.kind?.42:.22,
      fov:52*PI/180,ev:0,focus:false};
    if(s.ride)Object.assign(orbit,{distance:8.45,tilt:-.283,height:1.439});
    photoBar.classList.remove('clean');$('gridLines').hidden=true;
    $('lensDistance').min=boat?10:p.kind?3.42:1.61;$('lensDistance').max=boat?36:18;
    setDistance(orbit.distance);$('lensAngle').value=52;$('lensLift').value=orbit.height;$('lensEV').value=0;
    $('lensEV').disabled=$('focusBtn').disabled=software;
    photoLabels();
  }
  function setDistance(d){
    const slider=$('lensDistance');
    slider.value=clamp(d,+slider.min,+slider.max);orbit.distance=+slider.value;
  }
  function photoLabels(){
    set('photoTime',clockLabel());set('photoWeather',weatherNames[s.weather]);
    $('gridBtn').setAttribute('aria-pressed',String(!$('gridLines').hidden));
    $('focusBtn').setAttribute('aria-pressed',String(orbit.focus));dirty=true;
  }
  for(const [id,key] of Object.entries({lensDistance:'distance',lensLift:'height',lensAngle:'fov',lensEV:'ev'})){
    $(id).oninput=()=>{orbit[key]=+$(id).value*(key==='fov'?PI/180:1);dirty=true};
  }
  $('focusBtn').onclick=()=>{orbit.focus=!orbit.focus;photoLabels()};
  $('gridBtn').onclick=()=>{$('gridLines').hidden=!$('gridLines').hidden;photoLabels()};
  $('hidePhoto').onclick=()=>action('hide');
  $('photoTime').onclick=()=>action('KeyL');$('photoWeather').onclick=()=>action('KeyG');
  $('exitPhoto').onclick=()=>show();
  $('savePhoto').onclick=()=>{
    if(graphicsLost||!orbit||layer!=='photo')return;
    // Render a fresh high-resolution frame. Keep the same field of view
    // even on a small screen or when adaptive resolution has kicked in.
    const w=canvas.width,h=canvas.height;
    const ultra=options.quality===2;
    const longSide=ultra?3840:2560;
    const scale=software?1:max(1,min(longSide/max(w,h),sqrt(longSide*longSide*.5625/(w*h))));
    const width=round(w*scale),height=round(h*scale);
    const filename='Sunset-Circuit-'+String(++shot).padStart(2,'0')+'.png';
    const save=blob=>{
      $('savePhoto').disabled=false;
      if(!blob){notify('Unable to capture this frame');return}
      const url=URL.createObjectURL(blob),link=document.createElement('a');
      link.href=url;link.download=filename;link.click();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
      notify('Photo captured  ·  '+width+' × '+height);
    };
    try{
      $('savePhoto').disabled=true;
      if(scale>1){canvas.width=width;canvas.height=height}
      renderFrame(0,true);
      // toBlob snapshots synchronously. Restore the live display while
      // the browser encodes, without baking guides or controls into the PNG.
      canvas.toBlob(save,'image/png');
    }catch(error){save(null)}
    finally{if(scale>1){canvas.width=w;canvas.height=h;dirty=true}}
  };

  function action(code){
    if(code==='hide'&&layer==='photo'){
      const hidden=photoBar.classList.toggle('clean');
      if(hidden){$('gridLines').hidden=true;canvas.focus({preventScroll:true});notify('Tap the scene or press U to bring the tools back')}
      photoLabels();return;
    }
    if(code==='KeyX'&&!layer&&s.vehicle?.kind==='boat'){show('rides');return}
    if(code==='KeyB'){muted();return}
    if((code==='KeyP'||code==='Escape')){layer?back():show('pause');return}
    const section=({Tab:'book',KeyY:'rides',KeyI:'history',KeyM:'map',KeyO:'photo',KeyJ:'runs',KeyK:'garage',Slash:'controls'})[code];
    if(section){show(layer===section?'':section);return}
    if(layer==='photo'){
      if(code==='KeyG')sim.changeWeather((s.weather+1)%3);
      if(code==='KeyL')s.hour=timePresets[(periodOf(s.hour)+1)%timePresets.length];
      photoLabels();return;
    }
    if(['KeyT','KeyN','KeyU'].includes(code)&&layer==='pause')show();
    if(!layer){
      if(code==='KeyG'&&s.race){notify('Weather is fixed during a trial');return}
      if(code==='KeyF')input.clear();
      sim.action(code);hud.refresh();
    }
  }
  for(const b of document.querySelectorAll('[data-open]'))b.onclick=()=>show(b.dataset.open);
  for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>show();
  for(const id of ['atlas','radarBtn','guide'])$(id).onclick=()=>show('map');
  $('pauseBtn').onclick=$('backBtn').onclick=()=>show('pause');
  $('closeBtn').onclick=$('resume').onclick=back;
  $('practiceBtn').onclick=()=>action('KeyU');
  $('slowBtn').onclick=()=>action('KeyN');
  $('respawn').onclick=()=>action('KeyT');
  $('audio').onclick=()=>action('KeyB');$('time').onclick=()=>action('KeyL');
  function renderFrame(dt,capture=false){
    const aspect=canvas.width/canvas.height;
    let view=orbit;
    if(layer==='garage'){
      const mobile=innerWidth<=620&&innerHeight>=innerWidth;
      view={...orbit,distance:mobile?clamp(4.69/aspect,6.5,12.7):orbit.distance*max(1,1.36/aspect),
        fov:mobile?1.12:orbit.fov};
    }
    const blend=layer||s.race?.done?1:clamp(accumulator*90);
    const cam=sim.camera(dt,aspect,view,blend);
    if(layer==='garage'){
      if(innerWidth<=620&&innerHeight>=innerWidth)cam.pitch-=.295;
      else cam.yaw-=min(.39,Math.atan(aspect*Math.tan(view.fov*.5)*.345));
    }
    const aid=$('rearAid'),rear=cam.rear;
    aid.hidden=!rear||!!layer||!!options.lite;
    if(!aid.hidden){
      const w=min(429,innerWidth<740?innerWidth*.52:innerWidth*.339,innerHeight*.44),h=w/2.4;
      const x=(innerWidth-w)*.5,top=innerWidth<740?max(57,innerHeight*.091):max(16,innerHeight*.038);
      const tiny=software||w<177||innerHeight<338;
      const X=canvas.width/innerWidth,Y=canvas.height/innerHeight;
      if(!tiny)rear.rect=[round(x*X),round((innerHeight-top-h)*Y),round(w*X),round(h*Y)];
      aid.style.top=top+'px';aid.style.width=(tiny?138:w)+'px';aid.style.height=(tiny?29:h)+'px';
      aid.classList.toggle('compact',tiny);
      aid.classList.toggle('alert',rear.clearance<.79);
      const distance=rear.clearance<.42?'Stop':rear.clearance<4.3?precisionDistance(rear.clearance,options.metric):'Rear';
      uiText(aid.querySelector('span'),distance);
    }
    const focus=orbit?.focus?hypot(...cam.pos.map((v,i)=>v-cam.subject[i])):0;
    const quality=capture?2:options.quality<0?autoTier:options.quality;
    render(sim.scene(blend),cam,s.hour,sim.renderTime(blend),{quality,wet:s.wet,rain:s.rain,metric:options.metric,radar:$('radar'),
      exposure:pow(2,orbit?.ev||0),focus,reduceMotion:s.reduceMotion||!!view});
    dirty=false;
  }
  function frame(now){
    try{
      let elapsed=max(0,now-last)*.001,dt=min(.106,elapsed);
      last=now;
      if(!document.hidden&&!blurred&&!graphicsLost&&!gpuContext?.isContextLost()){
        input.gamepad(dt);
        if(!layer){
          // Step by a constant amount regardless of the refresh rate. Never
          // replay time accumulated while the tab was hidden or a menu open.
          accumulator+=dt*(s.slow?.25:1);
          const step=1/90;
          while(accumulator>=step){
            if(accumulator<step*2)sim.snapshot();
            sim.step(step);accumulator-=step;
          }
          renderFrame(dt);hud.instrument(now,input.device());autoResolution(elapsed);
          if(s.skill.dirty){driver.storeLog();s.skill.dirty=false}
          if(s.race?.done){driver.saveBest(s.race);show('results')}
        }else{
          if(layer==='garage'&&!s.reduceMotion&&now-lastLook>3000){
            orbit.yaw+=dt*.173;dirty=true;
          }
          if(dirty)renderFrame(0);
        }
      }
      if(now>=toastUntil)$('toast').classList.remove('show');
      mixAudio();requestAnimationFrame(frame);
    }catch(e){
      if(gpuContext?.isContextLost())requestAnimationFrame(frame);
      else failure(e);
    }
  }
  // The browser can reclaim a GPU context when switching apps. Keep the
  // current trip, clock and simulation intact and rebuild GPU objects only.
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();graphicsLost=true;input.clear();
    if(!layer)show('pause');
    $('loading').querySelector('span').textContent='Restoring graphics';
    $('loading').hidden=false;mixAudio();
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    try{
      render=renderer(canvas);
      graphicsLost=false;last=performance.now();accumulator=0;resize();
      renderFrame(0);$('loading').hidden=true;notify('Graphics restored');
    }catch(error){failure(error)}
  });
  $('loading').hidden=true;$('hud').hidden=false;
  if(firstStop)show('book');
  requestAnimationFrame(frame);
}
function failure(error){
  $('loading').hidden=false;$('loading').textContent=error.message;console.error(error);
}
try{start()}catch(error){failure(error)}
