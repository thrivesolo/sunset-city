'use strict';
const $=id=>document.getElementById(id);
function uiText(element,value){
  const str=String(value);
  if(element.textContent!==str)element.textContent=str;
}
function uiIcon(el,name){
  const icon=el.querySelector('use');
  if(icon.getAttribute('href')!=='#'+name)icon.setAttribute('href','#'+name);
}
const compassWords=['N','NE','E','SE','S','SW','W','NW'];
const stationNames=['Radio off','93.7 Nightwave','106.2 Calypso FM'];
const direction=yaw=>compassWords[((round(yaw/(PI/4))%8)+8)%8];
function distanceLabel(meters,metric=true){
  if(metric)return meters<990?round(meters)+' m':(meters/1000).toFixed(2)+' km';
  const feet=meters*3.28084;
  return feet<860?round(feet/5)*5+' ft':(meters/1609.344).toFixed(2)+' mi';
}
function precisionDistance(m,metric){
  return (metric?m:m*3.28084).toFixed(1)+(metric?' m':' ft');
}
function localClock(hour){
  const mins=floor(hour*60);
  return (floor(mins/60)%12||12)+':'+String(mins%60).padStart(2,'0')+(mins<720?' AM':' PM');
}
// Custom, slanted tabular figures. All three positions share the same advance
// so the readout stays planted through every gear change.
function createCluster(canvas){
  const c=canvas.getContext('2d');
  const digits=[
    'M13 0H27Q40 0 40 13V49Q40 62 27 62H13Q0 62 0 49V13Q0 0 13 0ZM15 10Q11 10 11 15V47Q11 52 15 52H25Q29 52 29 47V15Q29 10 25 10Z',
    'M6 11L20 0H30V62H19V14L6 23Z',
    'M1 19V13Q1 0 14 0H27Q40 0 40 13V23Q40 30 33 35L14 48Q11 50 11 52H40V62H0V53Q0 45 8 40L26 27Q29 25 29 22V14Q29 10 25 10H16Q12 10 12 14V19Z',
    'M0 0H40V10L24 25H27Q40 25 40 38V49Q40 62 27 62H13Q0 62 0 49V44H11V48Q11 52 15 52H25Q29 52 29 48V39Q29 35 25 35H12V26L28 10H0Z',
    'M21 0H33L12 37H25V22H36V37H41V47H36V62H25V47H0V37Z',
    'M2 0H39V10H12L11 23Q13 21 19 21H27Q40 21 40 34V49Q40 62 27 62H13Q0 62 0 49V44H11V48Q11 52 15 52H25Q29 52 29 48V35Q29 31 25 31H16Q12 31 11 35H1Z',
    'M40 17H29V14Q29 10 25 10H15Q11 10 11 14V26Q14 23 19 23H27Q40 23 40 36V49Q40 62 27 62H13Q0 62 0 49V13Q0 0 13 0H27Q40 0 40 13ZM15 33Q11 33 11 37V48Q11 52 15 52H25Q29 52 29 48V37Q29 33 25 33Z',
    'M0 0H40V10L19 62H7L28 10H0Z',
    'M13 0H27Q40 0 40 13V21Q40 28 34 30Q40 33 40 39V49Q40 62 27 62H13Q0 62 0 49V39Q0 33 6 30Q0 28 0 21V13Q0 0 13 0ZM15 10Q11 10 11 14V21Q11 25 15 25H25Q29 25 29 21V14Q29 10 25 10ZM15 35Q11 35 11 39V48Q11 52 15 52H25Q29 52 29 48V39Q29 35 25 35Z',
    'M0 45H11V48Q11 52 15 52H25Q29 52 29 48V36Q26 39 21 39H13Q0 39 0 26V13Q0 0 13 0H27Q40 0 40 13V49Q40 62 27 62H13Q0 62 0 49ZM15 10Q11 10 11 14V25Q11 29 15 29H25Q29 29 29 25V14Q29 10 25 10Z'
  ].map(d=>new Path2D(d));
  let previous='';
  function text(x,y,word,size,colour,align='right',italic=false){
    c.fillStyle=colour;c.textAlign=align;c.font=(italic?'italic ':'')+'bold '+size+'px Arial,sans-serif';
    c.fillText(word,x,y);
  }
  return function draw(car,metric){
    const speed=round(roadSpeed(car)*(metric?3.6:2.23694)),boat=car.kind==='boat';
    const gear=car.flight&&car.airborne?'F':car.speed<-.13?'R':abs(car.speed)<.13?'N':boat?'D':String(max(1,car.gear||1));
    const rpm=boat?clamp(car.rpm/car.spec.redline):clamp((car.rpm||876)/7600);
    const damaged=!!car.damage?.engine;
    const status=car.kind==='bike'&&car.wheelRun>1?'Wheelie '+(metric?round(car.wheelRun)+'m':round(car.wheelRun*3.28084)+'ft'):car.rotor&&car.airborne?(car.flight.to?'Guided':speed<2?'Hover':'Air'):car.flight&&car.airborne?(car.flight.stalled?'Stall':car.flight.flaps>.41?'Flaps':'Air'):damaged?'Low power':car.cruise||(car.burnout>.21?'Burnout':
      car.absPulse>.5?'ABS':car.slip>.31?'Sliding':car.surface==='sand'?'Sand':car.surface==='grass'?'Grass':'');
    const key=[car.kind,speed,gear,round(rpm*64),metric,status,car.blink].join('-');
    if(previous===key)return;
    previous=key;
    c.setTransform(canvas.width/220,0,0,canvas.height/114,0,0);
    c.clearRect(0,0,220,114);
    c.save();c.transform(.984,0,-.183,.998,39,23);
    const s=String(speed).padStart(3,'0');
    for(let i=0;i<3;i++){
      c.fillStyle=(i===0&&speed<100||i===1&&speed<10)?'#f1f6fa44':'#fffdf8';
      c.fill(digits[+s[i]],'evenodd');c.translate(45.5,0);
    }
    c.restore();
    // Small gear tile is counter-slanted so its baseline reads with the speed.
    c.save();c.translate(182,24);c.transform(1,0,-.17,1,0,0);
    c.fillStyle='#ffc36a';c.beginPath();c.roundRect(0,0,32,32,4);c.fill();
    text(16,24,gear,22,'#16202a','center');c.restore();
    if(car.blink)for(const side of [-1,1]){
      if(car.blink!==2&&car.blink!==side)continue;
      c.save();c.translate(side===1?202:182,64);c.scale(side,1);
      c.fillStyle=car.blink===2?'#ffb548':'#62ffc8';
      c.beginPath();c.moveTo(8,0);c.lineTo(0,-6);c.lineTo(0,-2.5);c.lineTo(-7,-2.5);
      c.lineTo(-7,2.5);c.lineTo(0,2.5);c.lineTo(0,6);c.closePath();c.fill();c.restore();
    }
    text(206,84,metric?'KM/H':'MPH',12.5,'#ffffff','right',true);
    // Segment length follows engine speed. The tip and redline remain legible
    // even without colour, and the boat substitutes engine load for rpm.
    for(let i=0;i<48;i++){
      const t=i/48,lit=i+.5<=rpm*48;
      const x=28+i*3.96,y=14.5;
      const high=i>=41;
      const h=i%6===0||high?9:5;
      c.beginPath();c.moveTo(x,y);c.lineTo(x+2.5,y);c.lineTo(x+2.5+h*.23,y-h);c.lineTo(x+h*.23,y-h);c.closePath();
      c.fillStyle=high?lit?'#ff4737':'#ff604fab':lit?(i>=34?'#ffc65b':'#fff'):'#f6fbff63';c.fill();
    }
    text(204,108,vesselName(car).toUpperCase(),11.4,'#fff','right',true);
    if(status)text(26,108,status.toUpperCase(),11.4,car.cruise?'#80ffde':'#ffb452','left',true);
    else{c.fillStyle='#fff9';c.fillRect(26,103,car.kind==='boat'?93:101,1)}
    c.save();c.translate(15,103);c.transform(1,0,-.62,1,0,0);c.fillStyle='#ffbc60';c.fillRect(-.5,-3,3.5,7);c.fillRect(5,-3,3.5,7);c.restore();
    uiText($('velocity'),speed+(metric?' km/h':' mph')+', gear '+gear);
  };
}

function createDashboard(sim,atlas,options){
  const s=sim.state,draw=createCluster($('gauge')),root=$('hud');
  const hints=$('hints');
  const warning=$('wanted'),bars=warning.querySelector('div i');
  const tripCard=$('trip'),comfort=tripCard.querySelector('em');
  const skill=$('skill'),skillTitle=skill.querySelector('span'),skillUnits=skill.querySelector('small');
  const skillPoints=skill.querySelector('strong'),bonus=skill.querySelector('b'),timer=skill.querySelector('i');
  const alertDots=Array.from({length:5},()=>$('stars').appendChild(document.createElement('i')));
  const exit=document.querySelector('#quick [data-action="KeyF"]');
  const slide=document.querySelector('#quick [data-key="Space"]');
  const sprint=document.querySelector('#quick [data-key="ShiftLeft"]');
  const crouch=document.querySelector('#quick [data-action="KeyX"]');
  const globalHide=()=>root.classList.contains('lite');
  let prevVehicle=null,priorRide=null,priorMode='',previousDevice='',lastMap=-1000,hintTime=Infinity,lastClock=-1;
  const distance=m=>distanceLabel(m,options.metric);
  function instrument(now,device){
    const p=sim.player(),car=s.vehicle,boat=car?.kind==='boat';
    const mode=s.visit?.kind||(s.fishing?'fishing':s.ride?'ride':p.rotor?'rotor':p.flight?'plane':boat?'boat':car?'car':p.swim?'swim':'walk'),pad=device==='gamepad';
    const touch=options.touch===1||options.touch===0&&device==='touch';
    const reduced=options.lite;
    const intro=hintTime===Infinity;
    if(prevVehicle!==car||priorRide!==p.kind||mode!==priorMode||device!==previousDevice){
      root.classList.toggle('walk',!car);root.classList.toggle('riding',!!s.ride);root.classList.toggle('fishing',!!s.fishing);
      root.classList.toggle('visiting',!!s.visit);
      root.classList.toggle('pinning',mode==='arcade');
      const noun=p.flight?'Fly':boat?'Sail':car?'Drive':p.swim?'Swim':'Walk';
      uiText($('move'),noun);uiText($('moveKey'),pad?(car?'RT':'L'):'WASD');
      uiText($('brakeKey'),pad?(p.swim?'LB':'A'):p.swim?'Shift':'Space');
      uiText($('brake'),p.flight?'Land':boat?'Slow':car?'Handbrake':p.swim?'Swim fast':'Jump');
      uiText($('enterKey'),p.swim?pad?'A':'Space':pad?'Y':'F');
      uiText($('enter'),p.swim?'Dive':car?'Exit':'Enter');
      uiText(exit,car?'Exit':'Enter');uiText(slide,p.flight?'Land':boat?'Slow':car?'Slide':p.swim?'Dive':'Jump');
      uiText(sprint,p.rotor?'Rise':p.flight?'Boost':car?'Cruise':p.swim?'Fast':'Run');
      sprint.hidden=boat;slide.hidden=false;priorRide=p.kind;
      if(p.kind==='bike'){uiText($('brake'),'Rear brake');uiText(slide,'Lift')}
      $('rescueHint').hidden=!boat;uiText($('rescueHint').querySelector('kbd'),pad?'B':'X');
      $('duckHint').hidden=mode!=='walk';
      crouch.hidden=mode!=='walk'&&mode!=='car'&&!boat;
      if(boat){
        uiText(crouch,p.rotor?'Pads':p.flight?'School':'Rescue');
        uiText($('rescueHint').querySelector('span'),p.rotor?'Scenic flights':p.flight?'Flight school':'Coast Watch');
        $('pedals').children[0].setAttribute('aria-label',p.rotor?'Brake or reverse':p.flight?'Descend or reverse':'Brake or reverse');
        $('pedals').children[1].setAttribute('aria-label',p.rotor?'Forward or lift off':p.flight?'Climb or take off':'Accelerate');
      }else{
        $('pedals').children[0].setAttribute('aria-label','Brake or reverse');
        $('pedals').children[1].setAttribute('aria-label','Accelerate');
      }
      if(mode==='car')uiText(crouch,'Hazards');
      uiText($('duckHint').querySelector('kbd'),pad?'B':'X');
      $('speed').hidden=!car;prevVehicle=car;priorMode=mode;previousDevice=device;
      if(!intro||s.started)hintTime=now+3700;
      lastMap=-1000;
    }
    sprint.hidden=boat&&!p.flight||!!car&&(!!s.practice||!!s.heat);
    $('jabHint').hidden=mode!=='walk';
    uiText($('jabHint').querySelector('kbd'),pad?'RT':'J');
    $('strike').hidden=mode!=='walk';
    $('diveHint').hidden=mode!=='walk'||pad;
    $('dive').hidden=mode!=='walk';
    $('stuntHint').hidden=mode!=='car'||pad||!!s.practice||!!s.heat||!!s.trip||p.kind==='bike';
    $('paceLabel').hidden=!s.practice&&!s.slow&&!p.overturned;
    uiText($('paceLabel'),[s.slow?'¼ SPEED':'',s.practice?(touch?'STUNT PRACTICE  ·  MENU TO RETURN':'STUNT PRACTICE  ·  T RETRY  ·  U EXIT'):
      p.overturned?'T  ·  RECOVER':''].filter(Boolean).join('  /  '));
    if(mode==='walk'){
      uiText($('enter'),s.inside?'Interact':'Enter');
      uiText(crouch,p.crouch?'Stand':'Crouch');
      uiText($('duckHint').querySelector('span'),p.crouch?'Stand':'Crouch');
    }
    if(s.started&&hintTime===Infinity)hintTime=now+2900;
    root.classList.toggle('touch',touch);root.classList.toggle('lite',!!reduced);
    $('speed').hidden=!car||!!s.camera.cockpit&&innerWidth>670&&innerHeight>418;
    if(car&&!globalHide()&&!$('speed').hidden)draw(car,options.metric);
    exit.hidden=false;
    const ticket=s.trip,receipt=s.receipt,rescue=s.rescue;
    const alert=!!(s.heat||s.call);
    if(boat)uiText(exit,rescue?rescue.stage==='locate'?'Help':'Land':'Exit');
    tripCard.hidden=alert||!ticket&&!receipt&&!rescue&&!p.flight;
    if(p.flight&&p.airborne)exit.hidden=true;
    root.classList.toggle('onTrip',!tripCard.hidden);
    if(!tripCard.hidden){
      if(p.rotor){
        const f=p.flight,stop=f.to||closestPad(p),d=range2D(p,stop);
        const key=touch?'Pads':pad?'B':'X',land=touch?'Land':pad?'A':'Space',up=touch?'Rise':pad?'LB':'Shift';
        const alt=round(max(0,p.y)*(options.metric?1:3.28084))+(options.metric?' m':' ft');
        uiText($('tripPhase'),f.to?'Tern Air  /  Guided':p.airborne?'Tern 4  /  Manual':'Tern 4');
        uiText($('tripPay'),p.airborne?alt:'H'+(1+helipads.indexOf(f.pad)));
        uiText($('tripName'),stop.name+(p.airborne?'  ·  '+distance(d):''));
        uiText($('tripHint'),f.to?f.caution+'  ·  Steer to fly':p.airborne?
          f.caution==='Climbing over obstacle'?f.caution:land+' to land   ·   '+up+' to rise':up+' to lift   ·   '+key+' for flights');
        comfort.style.transform='scaleX('+clamp(f.to?1-d/max(f.leg,1):p.y/167)+')';
      }else if(p.flight){
        const f=p.flight;
        const altitude=h=>round(max(0,h)*(options.metric?1:3.28084))+(options.metric?' m':' ft');
        const rate=p.vy*(options.metric?1:3.28084);
        const key=touch?'Land':pad?'A':'Space';
        const note=p.airborne?key+' to land on water':(touch?'Up pedal':pad?'RT':'W')+' to take off';
        const glyph=rate<-.7?'↓ ':rate>.7?'↑ ':'→ ';
        const inbound=f.approach||f.practice;
        uiText($('tripPhase'),inbound?'Runway 36':vesselName(p));
        uiText($('tripPay'),p.airborne?glyph+abs(rate).toFixed(1)+(options.metric?' m/s':' ft/s'):f.paved?'On wheels':'On water');
        uiText($('tripName'),p.airborne?altitude(p.y+.42):f.paved?'Azure Airfield':'Seaplane');
        const hint=f.practice&&!f.approach&&p.z>272?'Hold '+key+' to line up':f.caution||note;
        uiText($('tripHint'),hint);
        comfort.style.transform='scaleX('+clamp((p.y+.42)/136)+')';
      }else if(rescue){
        const pickup=rescue.stage==='locate',k=rescue.transfer;
        const key=pad?'Y':touch?'Tap':'F';
        const help=pickup?'Help swimmer':'Bring ashore';
        uiText($('tripPhase'),(pickup?'Rescue':'Aboard')+'  /  '+rescue.rider);
        uiText($('tripPay'),'$'+rescue.fare);
        uiText($('tripName'),pickup?rescue.caller.name:rescue.to.name);
        const seconds=Math.ceil(rescue.targetTime-rescue.elapsed);
        const note=k?(pickup?'Helping aboard':'Going ashore'):rescue.ready?key+'  ·  '+help:
          rescue.approach||rescue.stopping?'Slow to a stop':rescue.caution?'Watch the hull':
          (seconds>0?seconds+'s  ·  ':'')+(pickup?'Find the orange flare':'Stop by the green buoys');
        uiText($('tripHint'),note);
        comfort.style.transform='scaleX('+clamp(k||rescue.safety)+')';
      }else if(ticket){
        const pickup=ticket.stage==='pickup',drive=ticket.stage==='driving';
        const stage=pickup?'Pickup':drive?'Drop-off':ticket.stage==='boarding'?'Boarding':'Arriving';
        uiText($('tripPhase'),stage+'  /  '+ticket.rider);
        uiText($('tripPay'),'$'+ticket.fare);
        uiText($('tripName'),s.waypoint?.name||'Bay Rides');
        const park=touch?'Slide':pad?'A':'Space';
        const left=Math.ceil(ticket.targetTime-ticket.rideTime);
        const msg=sim.dispatch.transferring()?'Please wait':ticket.inZone?'Hold '+park+' to stop':ticket.nearby?
          'Stop in the ring':pickup?'Follow the green line':ticket.delay>0?ticket.caution:
          (left>0?left+'s':'')+(left>0?'  ·  ':'')+round(ticket.comfort*100)+'% comfort';
        uiText($('tripHint'),msg);
        comfort.style.transform='scaleX('+clamp(ticket.pending>0?ticket.pending/.316:ticket.comfort)+')';
      }else{
        uiText($('tripPhase'),receipt.rescue?'Rescue complete':'Trip complete');
        uiText($('tripPay'),'+ $'+receipt.total);
        uiText($('tripName'),receipt.rider+'  ·  '+round(receipt.rating*100)+'%');
        uiText($('tripHint'),'$'+receipt.base+(receipt.rescue?' call  ·  $':' fare  ·  $')+receipt.tip+(receipt.rescue?' bonus':' tip'));
        comfort.style.transform='scaleX('+clamp(receipt.ttl/5)+')';
      }
    }
    const f=s.skill;
    const practice=s.practice?.run;
    skill.hidden=!tripCard.hidden||alert||!f.show&&!practice||!!reduced;
    root.classList.toggle('scoring',!skill.hidden||alert);
    $('wordmark').hidden=alert||!skill.hidden||!tripCard.hidden;
    if(!skill.hidden&&practice){
      const speed=round(practice.speed*(options.metric?3.6:2.23694))+(options.metric?' km/h':' mph');
      uiText(skillTitle,practice.done||(practice.at?'Airborne':'To ramp'));
      uiText(skillUnits,practice.at?speed:'');
      uiText(skillPoints,practice.at?round(practice.degrees)+'°':precisionDistance(practice.meters,options.metric));
      uiText(bonus,practice.at?precisionDistance(practice.meters,options.metric):'');
      skill.classList.toggle('best',practice.done==='Full roll');
      timer.style.transform='scaleX('+clamp(practice.at?practice.degrees/360:p.speed/24.8)+')';
    }else if(!skill.hidden){
      uiText(skillTitle,f.label);
      uiText(skillUnits,f.meters>0?precisionDistance(f.meters,options.metric):'');
      uiText(skillPoints,f.score?f.score.toLocaleString('en-US'):f.label==='In flight'?'AIR':'');
      uiText(bonus,f.combo>1&&f.score?'× '+f.combo:'');
      skill.classList.toggle('best',f.record);
      timer.style.transform='scaleX('+f.fill+')';
    }
    if(now-lastMap<45)return;
    lastMap=now;
    atlas.radar();
    if(floor(s.hour*60)!==lastClock){
      lastClock=floor(s.hour*60);uiText($('time').querySelector('span'),localClock(s.hour));
    }
    uiIcon($('time'),s.rain?'rain':periodOf(s.hour)>=3?'moon':'sun');
    uiIcon($('audio'),s.enabled?'sound':'mute');
    $('audio').setAttribute('aria-pressed',String(s.enabled));
    $('radioLine').hidden=!s.station||!car||!s.enabled;
    if(!$('radioLine').hidden)uiText($('radioLine').querySelector('span'),stationNames[s.station]);
    let district=zone(p.x,p.z),road=s.inside?.title||street(p.x,p.z);
    if(district===road)district=district==='Ocean Drive'?'Coral Beach':'Coral Bay';
    uiText($('district'),district);uiText($('street'),road);
    uiText($('heading'),direction(car?p.yaw:s.camera.yaw));
    const edge=s.boundary,boundary=$('boundary');
    boundary.hidden=!edge;
    if(edge){
      uiIcon(boundary,edge.side<0?'left':'right');
      uiText(boundary.querySelector('b'),edge.name);
      uiText(boundary.querySelector('span'),edge.meters>8?distance(edge.meters):'Turning');
    }
    const guide=$('guide'),route=s.route;
    guide.classList.toggle('trip',!!ticket||!!rescue);
    guide.hidden=!route;$('distance').hidden=!route;
    if(route){
      const turn=route.turn;
      const onRoad=car&&!boat;
      const corner=onRoad&&(turn==='left'||turn==='right')&&p.speed>(route.curve?route.pace:11)&&
        route.distance<13+approachDistance(p,s.wet,route.curve?route.pace:9.5);
      const slowDown=onRoad&&(ticket||turn==='park')&&
        (turn==='finish'||turn==='park')&&p.speed>3&&route.distance<approachDistance(p,s.wet)+1;
      const crest=onRoad&&p.speed>crestSpeed(p,s.wet,.48);
      const braking=corner||slowDown||crest||!!(rescue?.stopping&&!rescue.ready&&!rescue.transfer);
      guide.classList.toggle('braking',braking);
      const park=turn==='park';
      uiIcon(guide,turn==='finish'?'pin':park?'walk':turn);
      uiText($('turnDistance'),park?(abs(p.speed)>4?'Park here':touch?'Exit to walk':pad?'Y · Exit':'F · Exit'):crest?'Brake · Crest':braking?'Brake · '+distance(route.distance):turn==='uturn'?'U-turn':distance(route.distance));
      uiText($('turnName'),turn==='uturn'?'When safe':route.street);
      uiText($('distance'),distance(route.meters));
    }
    warning.hidden=!alert;
    const phone=!s.heat&&s.call;
    warning.classList.toggle('calling',!!phone);
    warning.classList.toggle('lost',!!s.heat&&!s.seen);
    if(phone){
      uiText($('dispatchLabel'),phone.title);
      uiText($('warning'),phone.note.name);
      bars.style.transform='scaleX('+clamp(phone.elapsed/phone.duration)+')';
    }else if(s.heat){
      uiText($('dispatchLabel'),s.charge||'Patrol');
      alertDots.forEach((b,j)=>b.classList.toggle('lit',j<s.heat));
      uiText($('warning'),s.pinned>.4?'Move to evade  ·  '+Math.ceil(4.5-s.pinned):s.seen?'Police pursuit':s.report?.source==='witness'&&s.elapsed-s.report.when<2.14?'Call received':'Searching  ·  '+Math.ceil(s.heatTime/(s.heatDecay||1.55))+' s');
      bars.style.transform='scaleX('+clamp(s.pinned>.4?s.pinned/4.5:s.heatTime/(16+3*s.heat))+')';
    }
    const ride=s.ride||sim.rideAvailable(),destination=sim.visits.near();
    $('pinGame').hidden=mode!=='arcade';
    if(mode==='arcade')pinDisplay(s.visit,touch,pad);
    root.classList.toggle('onDeck',mode==='pool'&&s.visit.phase==='deck'||mode==='seat'||mode==='surf');
    $('station').hidden=mode!=='light'&&mode!=='pool'&&mode!=='seat'&&mode!=='surf';$('scope').hidden=!s.visit?.scope;
    if(s.visit?.seat){
      exit.hidden=true;
      seatedDisplay(s.visit,touch,pad,slide,crouch,sprint,s.hour);
    }else if(mode==='surf'){
      exit.hidden=true;
      surfDisplay(s.visit,touch,pad,slide,crouch,sprint,options.metric);
    }else if(mode==='pool'){
      exit.hidden=true;
      swimDisplay(s.visit,p,touch,pad,slide,crouch,sprint);
    }
    if(mode==='light'){
      exit.hidden=true;
      watchDisplay(s.visit,options.metric,touch,pad,slide,crouch,sprint);
    }
    const fishing=s.fishing||sim.fishing.available(s.ped);
    const angling=$('fishing');angling.hidden=!s.fishing;
    if(s.fishing){
      fishingDisplay(s.fishing,angling,options.metric,touch,pad,slide);
      sprint.hidden=true;
    }
    const valve=sim.fixtures.valve(s.ped);
    const disc=sim.dive.nearest(s.ped);
    const breath=$('breath');
    breath.hidden=!p.swim||!!s.heat||p.wading||(!disc&&p.dive<.2);
    if(!breath.hidden){
      const dive=touch?'Dive':pad?'A':'Space';
      const depth=p.dive*(options.metric?1:3.28084);
      uiText(breath.querySelector('b'),p.dive>.26?depth.toFixed(1)+(options.metric?' m':' ft')+' deep':'Hold '+dive+' to dive');
      uiText(breath.querySelector('span'),p.breath<.995?Math.ceil(p.breath*100)+'% air':'');
      const note=p.tired?'Release '+dive+' to recover':p.breath<.267?'Release '+dive+' to surface':
        disc&&disc.range<68?disc.site.name+'  ·  '+distance(disc.range)+'  '+direction(headingTo(p,disc.site)):
        p.dive>.26?'Release '+dive+' to surface':'Look for red flags';
      uiText(breath.querySelector('small'),note);
      breath.classList.toggle('low',p.breath<.267);breath.querySelector('em').style.transform='scaleX('+p.breath+')';
    }
    if(p.swim)uiText(exit,disc?.ready?'Take':'Board');
    if(p.swim)exit.hidden=!disc?.ready&&!sim.closest();
    if(mode==='walk'||mode==='fishing'){
      uiText(exit,destination?.kind==='surf'?'Rent':destination?.kind==='helipad'?'Call':destination?.kind==='seat'?'Sit':destination?.kind==='arcade'?'Play':destination?.kind==='jukebox'?'Record':destination?'Visit':s.fishing?'Leave':fishing?'Fish':ride?'Ride':valve?'Close':'Enter');
      exit.hidden=!!s.fishing||!!s.inside&&!destination;
    }
    const ready=s.visit||destination||disc?.ready||rescue?.ready||valve||fishing||ride||sim.closest();
    $('feet').hidden=!ready;
    if(ready){
      uiText($('feet').querySelector('kbd'),pad?'Y':touch?'Tap':'F');
      uiText($('feet').querySelector('span'),s.visit?s.visit.leaveLabel||'Leave tower':destination?destination.label:disc?.ready?'Collect sun disc':rescue?.ready?(rescue.stage==='locate'?'Help swimmer':'Bring ashore'):valve?'Shut off water':fishing?s.fishing?'Leave rail':'Fish from pier':ride?s.ride?'Leave wheel':'Ride Sundial Wheel':
        (ready.kind==='boat'?'Board ':ready.kind==='bike'?(ready.tip?'Lift ':'Ride '):'Enter ')+vesselName(ready));
    }
    const wash=sim.wash.offer();
    if(wash||s.service){
      const service=s.service,ready=wash==='Wash & repair';
      $('feet').hidden=false;
      const label=service?service.stage+'  ·  Finish early':wash;
      uiText($('feet').querySelector('kbd'),service?(touch?'Skip':pad?'A':'Space'):ready?(pad?'Y':touch?'Tap':'F'):'Suds');
      uiText($('feet').querySelector('span'),label);
      uiText(exit,service?'Cancel':ready?'Wash':'Exit');
      if(service){uiText(slide,'Skip');sprint.hidden=crouch.hidden=true}
    }else if(mode==='car'&&!s.trip){
      uiText(exit,'Exit');uiText(slide,p.kind==='bike'?'Lift':'Slide');crouch.hidden=false;
    }
    if(mode==='walk'){
      uiText(slide,s.rival?'Guard':'Jump');
      uiText($('brake'),s.rival?'Guard':'Jump');
    }
    const choices=streetDisplay(s,sim.neighbors,mode,touch,pad,reduced);
    if(choices)$('feet').hidden=true;
    const greeting=greetingDisplay(sim.neighbors,touch,pad,ready||choices,reduced);
    hints.classList.toggle('out',choices||greeting||!!sim.neighbors.chat||!!s.service||!!wash||!!s.practice||!!s.camera.rear||!!ready||now>hintTime||abs(p.speed)>5.7&&!p.flight);
  }
  return {instrument,refresh(){lastMap=-1000}};
}

function fishingDisplay(f,box,metric,touch,pad,button){
  const fighting=f.phase==='play',reel=fighting||['bite','drift','flight'].includes(f.phase);
  const key=touch?reel?'Reel':'Cast':pad?'A':'Space',lean=touch?'Stick':pad?'Left stick':'A / D';
  const distance=k=>metric?k.toFixed(1)+' m':round(k*3.28084)+' ft';
  const waiting=f.phase==='aim'||f.phase==='draw';
  const alert=fighting&&(f.tension>.79||f.tension<.154);
  const bite=f.phase==='bite';
  let phase='Pier fishing',measure='',cue='',tip='',fill=0;
  uiText(button,reel?'Reel':'Cast');button.hidden=f.phase==='land'||f.phase==='lost';
  if(waiting){
    phase=f.phase==='aim'?'Sundial Pier':'Cast power';
    measure=distance(7.87+13.867*f.power);
    cue=f.held?f.phase==='aim'?'Release '+key:'Release to cast':'Hold '+key+' to cast';
    tip=lean+' to aim  ·  '+(f.power>.611?'Long cast':'Short cast');
    fill=f.power;
  }else if(f.phase==='flight'||f.phase==='drift'){
    phase=f.phase==='flight'?'Casting':'Line out';measure=distance(f.range);
    cue=f.held?'Release '+key:'Watch the float';
    tip='Press '+key+' when a fish bites';
    fill=f.phase==='flight'?clamp(f.time/f.travel):.15+f.tug*.31;
  }else if(bite){
    phase='Bite!';measure=distance(f.range);
    cue=f.held?'Release, then press '+key:'Press '+key+' now';
    tip='Set the hook';fill=clamp(1-f.time/2.211);
  }else if(fighting){
    phase='Line tension';measure=distance(f.length)+' left';
    cue=f.tension>.71?'Release '+key+' to ease':f.tension<.372?'Hold '+key+' to reel':'Keep tension in the green';
    tip=abs(f.turn)>.61?(f.braced>.4?'Good leverage':(f.turn>0?'Lean left':'Lean right')+' for leverage'):'Hold to reel  ·  Release to ease';
    fill=f.tension;
  }else if(f.phase==='land'){
    phase=f.fish.name;measure=fishLength(f.size,metric);
    cue=f.time>3.887?'Released':f.first?'New species':f.record?'Personal best':'Landed';
    tip='Sundial Pier  ·  Catch & release';fill=clamp(1-f.time/4.636);
  }else{
    phase='Fish got away';cue=f.note;
    tip=f.note==='Line snapped'?'Release earlier to ease tension':f.note==='Line went slack'?'Reel sooner to keep tension':'Try another cast';
  }
  uiText($('fishPhase'),phase);uiText($('fishMeasure'),measure);
  uiText($('fishCue'),cue);uiText($('fishHint'),tip);
  box.classList.toggle('tight',alert);box.classList.toggle('bite',bite);
  box.classList.toggle('playing',fighting);
  box.querySelector('em').style.transform='scaleX('+fill+')';
  box.querySelector('u').style.left=(fill*100)+'%';
}

function watchDisplay(v,metric,touch,pad,slide,crouch,sprint){
  const gallery=v.phase==='gallery',zoom=v.scope;
  const skip=touch?'Top':pad?'A':'Space',focus=touch?'View':pad?'A':'C';
  const move=touch?'Stick':pad?'Left stick':'W / S',around=touch||pad?move:'A / D';
  let name='Gannet Point',count='',cue='',help='',ratio=0;
  if(!gallery){
    count=v.step+' / '+gannet.steps;
    cue=v.returning?'Returning to the entrance':v.phase==='entry'?'Entering the light station':move+' to climb or descend';
    const height=metric?round(v.height)+' m':round(v.height*3.28084)+' ft';
    help=height+' up  ·  '+skip+' to skip the climb';
    ratio=v.step/gannet.steps;
  }else{
    name='Keeper’s log';count=v.scanned+' / '+lookouts.length;
    const target=v.target;
    if(v.returning){cue='Walking to the stairs';help='Leave to return at once'}
    else if(target){
      const horizontal=abs(v.delta)>.061,vertical=abs(v.pitchDelta)>.047;
      const x=v.delta<0?'left':'right',y=v.pitchDelta>0?'up':'down';
      const aim=(horizontal?x:'')+(horizontal&&vertical?' and ':'')+(vertical?y:'');
      const travel=v.turn<0?'left':'right';
      cue=target.name;
      if(zoom){
        if(abs(v.turn)>1.346)help=focus+' to close  ·  Walk '+travel;
        else if(v.aim<.066)help='Hold steady to log';
        else help=(touch?'Drag':pad?'Stick':'WASD')+' to aim '+(aim||'at the mark');
        ratio=clamp(v.focus);
      }else{
        help=abs(v.turn)>.239?around+'  ·  Walk '+travel+' around the rail':focus+' for binoculars';
        ratio=v.scanned/lookouts.length;
      }
    }else{
      cue='All sightings logged';
      help=zoom?focus+' to close binoculars':around+' to walk around the gallery';ratio=1;
    }
  }
  uiText($('watchName'),name);uiText($('watchCount'),count);
  uiText($('watchCue'),cue);uiText($('watchHelp'),help);
  $('station').querySelector('em').style.transform='scaleX('+ratio+')';
  const scope=$('scope');
  if(zoom){
    scope.classList.toggle('onMark',!!v.target&&v.aim<.066);
    const angle=atan2(-v.pitchDelta,v.delta);
    const pointer=scope.querySelector('b');
    pointer.hidden=!v.target||v.aim<.066;
    pointer.style.transform='rotate('+angle+'rad)';
    uiText(scope.querySelector('span'),v.target?round(hypot(v.delta,v.pitchDelta)*180/PI)+'°':'5×');
  }
  slide.hidden=false;uiText(slide,gallery?zoom?'Close':'View':'Top');
  crouch.hidden=!gallery&&!v.returning;uiText(crouch,v.returning?'Stop':'Stairs');
  sprint.hidden=gallery;uiText(sprint,'Fast');
}

function swimDisplay(v,p,touch,pad,slide,crouch,sprint){
  uiText($('watchName'),'Mirage pool');uiText($('watchCount'),'Rooftop');
  uiText($('watchCue'),p.pool?(touch?'Fast':pad?'LB':'Shift')+' to swim faster':'Walk into the water');
  uiText($('watchHelp'),v.nearSeat?v.leaveLabel:'Palma Juice  ·  West deck');
  $('station').querySelector('em').style.transform='scaleX(0)';
  slide.hidden=!!p.pool;uiText(slide,'Jump');
  crouch.hidden=true;sprint.hidden=false;uiText(sprint,p.pool?'Fast':'Run');
}

function seatedDisplay(v,touch,pad,slide,crouch,sprint,hour){
  const time=touch?'Wait':pad?'A':'Space',sip=touch?'Sip':pad?'B':'X',look=touch?'Camera':pad?'RB':'C';
  const drink=v.seat.drink;
  uiText($('watchName'),v.seat.name);
  uiText($('watchCount'),v.skip?'Time lapse':v.sip?(v.seat.inside==='diner'?'Strawberry malt':'Fresh citrus'):v.first?'First person':'Seated');
  uiText($('watchCue'),'Hold '+time+' to pass time');
  uiText($('watchHelp'),drink?sip+' to sip  ·  '+look+' for view':look+' for view  ·  '+(touch?'Drag':pad?'Stick':'A / D')+' to look');
  $('station').querySelector('em').style.transform='scaleX('+(v.sip||hour/24)+')';
  slide.hidden=false;uiText(slide,'Wait');
  crouch.hidden=!drink;uiText(crouch,'Sip');
  sprint.hidden=true;
}

function pinDisplay(v,touch,pad){
  const q=v.board,box=$('pinGame'),ready=q.stage==='ready',over=q.stage==='over';
  const launch=touch?'Launch':pad?'A':'Space',nudge=touch?'Nudge':pad?'B':'X';
  const flippers=touch?'Left / Right':pad?'LT / RT':'A / D';
  uiText($('pinCount'),over?'Final':'Ball '+q.ball+' / 3');
  uiText($('pinBest'),'Best '+max(v.record,q.score).toLocaleString('en-US'));
  uiText($('pinMulti'),'×'+q.multiplier);
  uiText($('pinScore').querySelector('strong'),q.score.toLocaleString('en-US'));
  uiText($('pinExit'),(touch?'':pad?'Y  ·  ':'F  ·  ')+'Leave');
  box.classList.toggle('pulling',ready||over);
  uiText($('pinCue'),over?(q.score>v.record?'New record!':'Game over'):
    ready?(q.drawback?'Release to fire':'Hold '+launch+' to fire'):
    q.tilt?'Tilt  ·  Locked':q.flash?q.cue:q.save>0?'Ball save  '+Math.ceil(q.save)+'s':
    q.targets?'Hit all four gold targets':'Light the three top lanes');
  uiText($('pinTip'),over?launch+' to play again':touch?'Tap each side to flip':flippers+' flippers  ·  '+nudge+' to nudge');
  box.querySelector('em').style.transform='scaleX('+(ready?q.drawback:q.save/5.8)+')';
  uiText($('pinTouch').querySelector('[data-key="Space"]'),over?'Again':'Launch');
}

function surfDisplay(v,touch,pad,slide,crouch,sprint,metric){
  const done=v.phase==='end',riding=v.phase==='ride',paddling=v.phase==='paddle';
  const paddle=touch?'Paddle':pad?'A':'Space',retry=touch?'Retry':pad?'B':'X';
  const distance=(v.distance*(metric?1:3.28084)).toFixed(1)+(metric?' m':' ft');
  let name=v.beach.name,score=v.completed+'/5 breaks',cue='Hold '+paddle+' to paddle';
  let hint=(touch?'Steer':pad?'Stick':'A / D')+' to carve  ·  '+retry+' to reset',fill=0;
  if(paddling){
    const clean=v.offset>=-3.72&&v.offset<-.96;
    cue=v.clip?'Ready to pop up':clean?'Tap '+paddle+' for a boost':'Keep paddling';
    hint='Hold for an automatic takeoff';score='Swift 74';fill=clamp(1+(v.offset+2.24)/7.2);
  }else if(riding){
    score=Math.round(v.score)+' pts';name=distance+'  ·  '+v.chain+(v.chain===1?' carve':' carves');
    cue=v.fade?v.tip:v.offset> -1.118?'Turn toward shore':v.offset< -3.839?'Steer along the wave':'Stay on the face';
    hint=(touch?'Steer':pad?'Stick':'A / D')+' to carve  ·  Tap '+(touch?'Pump':paddle)+' for speed';fill=v.balance;
  }else if(done){
    name=v.finish;score=v.score+' pts';
    cue=distance+'  ·  '+(v.record?'Personal best':'Best '+v.best);
    hint=retry+' to ride again  ·  '+v.completed+'/5 breaks';fill=v.success?1:0;
  }
  uiText($('watchName'),name);uiText($('watchCount'),score);
  uiText($('watchCue'),cue);uiText($('watchHelp'),hint);
  $('station').querySelector('em').style.transform='scaleX('+fill+')';
  slide.hidden=done;uiText(slide,riding?'Pump':'Paddle');
  sprint.hidden=true;crouch.hidden=false;uiText(crouch,'Retry');
}

function streetDisplay(s,neighbors,mode,touch,pad,reduced){
  const walk=mode==='walk',wallet=$('wallet'),delta=$('cashDelta');
  const flow=s.walletFlow,paid=flow&&s.elapsed<flow.until;
  wallet.hidden=!!reduced||(!walk&&!paid)||!!s.visit;
  if(!wallet.hidden){
    uiText($('balance'),'$'+s.profile.cash.toLocaleString('en-US'));
    delta.hidden=!paid;
    if(paid){
      delta.classList.toggle('debit',flow.amount<0);
      uiText(delta,(flow.amount<0?'−$':'+$')+abs(flow.amount));
    }
    $('healthLine').hidden=s.health>=100;
    if(s.health<100){
      $('healthLine').querySelector('em').style.transform='scaleX('+clamp(s.health/100)+')';
      $('healthLine').setAttribute('aria-label','Health '+s.health+'%');
    }
  }
  const remark=$('remark'),exchange=$('exchange');
  const rival=walk&&s.rival,warning=walk&&s.warning;
  const calm=!!warning||rival?.defending?.peace;
  const passing=warning&&!rival&&(range2D(s.ped,warning)>3.2||
    abs(nearAngle(s.ped.yaw,headingTo(s.ped,warning)))>1.52||s.ped.speed>3.65);
  remark.hidden=!walk||!s.remark||!!neighbors.chat;
  if(!remark.hidden){
    const line=s.remark;
    uiText(remark.querySelector('b'),line.name);
    uiText(remark.querySelector('span'),line.text);
    remark.classList.toggle('angry',['last','angry','resist'].includes(line.kind));
    remark.style.opacity=s.reduceMotion?'1':String(ease01((line.until-s.elapsed)/.201));
  }
  exchange.hidden=!walk||!s.exchange||reduced;
  if(!exchange.hidden){
    exchange.dataset.ink=s.exchange.color;uiText(exchange,s.exchange.text);
  }
  const q=s.interaction||s.focus;
  const actions=$('streetActions');
  const gym=s.coachNear||s.sparring,bag=s.bagNear&&(!q||q.target?.coach);
  actions.hidden=!walk||(!q&&!rival&&!warning&&!gym&&!bag)||!!neighbors.chat||!!s.ped?.reaction&&!rival;
  if(actions.hidden)return false;
  const active=!!s.interaction;
  const label=(id,key)=>uiText($(id).querySelector('kbd'),key);
  if(!touch){
    label('jab',pad?'RT':'J');label('sayHi',pad?'X':'H');label('buy',pad?'Y':'F');
    label('take',pad?'LT':'R');label('taunt',pad?'↓':'U');label('block',pad?'A':'Space');
  }
  const person=q?.kind==='mug';
  $('sayHi').hidden=active||!gym&&!calm&&(!person||!neighbors.near||s.heat>0||!!rival);
  uiText($('sayHi').querySelector('span'),s.sparring?'Finish':s.coachNear?'Spar':calm?'Apologize':'Chat');
  $('taunt').hidden=active||!!passing||!!gym||!!rival||!warning&&(!person||q.target.calling||q.target.flee>0||q.target.crossing||q.target.indoor);
  $('block').hidden=!rival;
  $('block').classList.toggle('up',s.guarding);
  uiText($('block').querySelector('span'),s.guarding?'Guard up':'Hold guard');
  $('buy').hidden=!!rival||active||!q?.deal&&q?.kind!=='search';
  if(!$('buy').hidden)uiText($('buy').querySelector('span'),q.deal||'Enter');
  $('jab').hidden=touch&&!bag||active||!!passing&&!person||!bag&&(!person&&!rival&&!warning||!!s.coachNear);
  uiText($('jab').querySelector('span'),bag?'Hit bag':'Punch');
  $('take').hidden=!!rival||!q||q.hold===0||!!gym&&q.target?.coach;
  if(!$('take').hidden){
    uiText($('take').querySelector('span'),active?q.label:'Hold to '+q.label.toLowerCase());
    $('take').querySelector('i').style.transform='scaleX('+clamp(q.progress||0)+')';
  }
  actions.classList.toggle('holding',active);
  actions.classList.toggle('pickup',q?.kind==='take'||q?.kind==='loot');
  return true;
}
