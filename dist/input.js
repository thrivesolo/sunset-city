'use strict';
const controlGuide={
  keys:[
    ['Drive or move','W A S D'],['Taunt someone nearby','U'],['Apologize after a warning','H'],['Punch or chain punches','Tap J'],['Guard in a fight','Hold Space'],['Spar at Coral Boxing','H to start or finish'],['Parry before impact, then counter','Space, then J'],['Break away','Shift + move'],['Rob a person or a till','Hold R'],['Loot or search a parked car','Hold R'],['Buy food or a drink','F'],['Move or steer','Arrow keys'],['Brake, then reverse','S'],['Handbrake or jump','Space'],
    ['Cruise, follow parkway bends','Shift'],['Kite 9 wheelie','W + Space'],['Motorcycle rear brake','Space'],['Crouch or stand','X'],['Sprint or swim fast','Shift'],['Dive beneath water, release to surface','Hold Space'],['Rent a surfboard','F'],['Paddle or pump','Hold or tap Space'],['Carve, retry','A / D, X'],['Collect sun disc','F'],['Fish at Sundial Pier','F'],['Sit or stand','F'],['Starling jukebox or play Riptide','F'],['Pinball flippers','A / D'],['Launch or replay','Hold Space'],['Nudge table','X'],['Pass time while seated','Hold Space'],['Sip at a café','X'],['Mirage rooftop pool','F'],['Climb lighthouse','F then W'],['Skip to gallery','Space'],['Binoculars, aim','C, WASD'],['Hold to cast or reel','Space'],['Enter, exit or ride','F'],['Change camera','C'],['Look around','Drag'],
    ['Dive and recover','Z'],['Seaplane climb or descend','W / S'],['Bank left or right','A / D'],['Hold to land on water','Space'],['Seaplane boost','Shift'],['Tern rise, descend or auto-land','Shift / Shift + S / Space'],['Tern scenic flights','X'],['Wash and repair at Suds','F'],['Flight school','X or Y'],['Slow motion','N'],['Stunt practice','U'],
    ['Turn signals',',  /  .'],['Hazard lights','X'],['Look behind','V'],['Look left or right','Q / E'],['Horn or ask a local on foot','H'],['Pin the local tip','H again'],['Car radio','R'],
    ['Sound on or off','B'],['Time of day','L'],['Weather','G'],['City guide','Tab'],['City map','M'],
    ['Bay Rides','Y'],['Coast Watch at sea','X or Y'],['Garage','K'],['Driver log','I'],['Photo mode','O'],['Reset position','T'],
    ['Menu or resume','Esc / P'],['Controls','?']
  ],
  gamepad:[
    ['Steer or move','Left stick'],['Taunt someone nearby','D-pad down'],['Apologize after a warning','X'],['Punch on foot','RT'],['Guard in a fight','Hold A'],['Spar at Coral Boxing','X to start or finish'],['Parry, then counter','A, then RT'],['Break away','LB + move'],['Rob, loot or search a car','Hold LT'],['Buy an item','Y'],['Look around','Right stick'],['Accelerate','RT'],['Brake or reverse','LT'],
    ['Handbrake, jump or hold to dive','A'],['Kite 9 wheelie','RT + A'],['Crouch, hazards or Coast Watch','B'],['Cruise, sprint or swim fast','LB'],['Enter, exit or ride','Y'],['Surf, carve or retry','A / Stick / B'],['Fish, then cast or reel','Y  /  A'],['Pinball flippers','LT / RT'],['Launch or nudge','A / B'],['Horn or ask a local','X'],['Pin the local tip','X again'],
    ['Change camera','RB'],['Look behind','Right stick click'],['Radio','D-pad left'],['Weather','D-pad right'],
    ['Time of day','D-pad up'],['City map','View'],['Pause','Menu'],
    ['Seaplane climb or descend','RT / LT'],['Bank or boost','Left stick / LB'],['Land on water','Hold A'],['Tern lift, descend or auto-land','LB / LB + LT / A'],['Tern scenic flights','B'],['Sit, pass time or sip','Y / A / B'],['Flight school','B'],['Bay Rides and garage','Menu'],['Navigate menus','D-pad'],['Select or back','A / B']
  ],
  touch:[
    ['Steer or move','Left thumb stick'],['Accelerate','Up pedal'],['Brake or reverse','Down pedal'],
    ['Look around','Drag the scene'],['Provoke or make peace','Taunt / Apologize'],['Punch on foot','Punch'],['Block during a fight','Hold Guard'],['Coral Boxing','Spar / Finish'],['Parry, then counter','Guard, then Punch'],['Rob, loot or search a car','Hold the prompt'],['Buy an item','Buy'],['Handbrake','Slide'],['Enter, exit or ride','Tap the prompt'],['Fish at Sundial Pier','Cast / Reel'],
    ['Kite 9 wheelie','Drive + Lift'],['Surf or carve','Paddle / Stick'],['Riptide at The Arcade','Play'],['While seated','Wait / Sip'],['Cruise, sprint or swim fast','Cruise / Run / Fast'],['Change camera','Camera'],['Hazard lights','Hazards'],['Jump on foot','Jump'],['Dive on foot','Dive'],['Dive beneath water','Hold Dive'],['Crouch or stand','Crouch / Stand'],
    ['Seaplane climb or descend','Up / down pedal'],['Bank','Left stick'],['Land on water','Hold Land'],['Flight school','School'],['Tern lift and guided landing','Rise / Land'],['Tern scenic flights','Pads'],['Ask a local for directions','Ask a local'],['City guide','Explore'],['Route to a place','Map, then tap street'],['Clock and weather','Menu · Settings'],['Coast Watch at sea','Rescue'],['Rides and garage','Menu']
  ]
};
const padKeys={0:'Space',1:'KeyX',2:'KeyH',3:'KeyF',4:'ShiftLeft',5:'KeyC',8:'KeyM',9:'Escape',
  10:'KeyH',11:'KeyV',12:'KeyL',14:'KeyR',15:'KeyG'};
const continuousKeys=new Set(['Space','KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowRight','ArrowLeft',
  'ArrowDown','KeyQ','KeyE','KeyV','ShiftLeft','ShiftRight']);
const shortcutKeys=new Set(['Tab','Escape','KeyP','Slash','Comma','Period',...'FCHRTLGMBKOIYXZNUJ'.split('').map(k=>'Key'+k)]);
function analogAxes(rawX,rawY,dead=.15){
  const d=hypot(rawX,rawY);
  const scale=d>dead?clamp((d-dead)/(1-dead))/d:0;
  return {x:rawX*scale,y:rawY*scale};
}
function readController(pad,walking){
  if(!pad||pad.mapping!=='standard'||!pad.connected)return null;
  const axis=i=>clamp(pad.axes[i]||0,-1,1);
  const steer=analogAxes(axis(0),axis(1)),look=analogAxes(axis(2),axis(3),.18);
  const pressed=new Set();
  for(let i=0;i<pad.buttons.length;i++)if(pad.buttons[i].pressed)pressed.add(i);
  return {x:steer.x,y:walking?steer.y:0,look,pressed,
    throttle:walking?0:clamp(pad.buttons[7]?.value||0),brake:walking?0:clamp(pad.buttons[6]?.value||0)};
}

function bindInput(canvas,sim,handlers){
  const s=sim.state,{panel,action,unlock,photo,zoom,back}=handlers;
  const stick=$('stick'),knob=stick.querySelector('b');
  let touchId=null,touchAxis={x:0,y:0},drag=null;
  let lastPulse=null,lastPad=null,currentDevice=matchMedia('(pointer:coarse)').matches?'touch':'keys';
  const active=new Map();
  function hold(owner,code,isDown){
    if(isDown){
      active.set(owner,code);
      sim.key.add(code);
    }else{
      const held=active.get(owner);
      active.delete(owner);
      if(held&&![...active.values()].includes(held))sim.key.delete(held);
    }
  }
  function resetStick(){
    touchId=null;touchAxis.x=touchAxis.y=0;knob.style.transform='';
  }
  function clear(){
    sim.key.clear();active.clear();drag=null;s.dragging=false;resetStick();
    Object.assign(s.analog,{x:0,y:0,throttle:0,brake:0});
    for(const b of document.querySelectorAll('#touch .held,#pinTouch .held'))b.classList.remove('held');
  }
  function traverse(dir){
    const section=panel()==='photo'?$('photo'):$('overlay');
    const choices=[...section.querySelectorAll('button:enabled,input:enabled')].filter(b=>b.getClientRects().length);
    if(!choices.length)return;
    let i=choices.indexOf(document.activeElement);
    if(i<0)i=dir>0?-1:0;
    choices[(i+dir+choices.length)%choices.length].focus();
  }
  function menuKey(code){
    const layer=panel();
    if(!layer)return false;
    if(code==='Escape'||code==='KeyP'){back();return true}
    if(layer==='photo'){
      if(code==='KeyO'){action('KeyO');return true}
      if(code==='KeyU'){action('hide');return true}
      if(code==='KeyG'||code==='KeyL'){action(code);return true}
    }
    if(layer==='rides'&&code==='KeyY'||layer==='history'&&code==='KeyI'||layer==='map'&&code==='KeyM'||layer==='garage'&&code==='KeyK'||
       layer==='controls'&&code==='Slash'){
      action(code);return true;
    }
    if(layer==='pause'&&['Tab','KeyY','KeyI','KeyM','KeyK','KeyO','Slash','KeyT','KeyN','KeyU'].includes(code)){
      action(code);return true;
    }
    if(document.activeElement.tagName==='INPUT')return false;
    if(['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].includes(code)){
      traverse(code==='ArrowDown'||code==='ArrowRight'?1:-1);return true;
    }
    return false;
  }
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey)return;
    currentDevice='keys';
    const {code}=e;
    if(panel()){
      // Holding a shortcut should never toggle two panels or restart a run.
      if(e.repeat&&shortcutKeys.has(code)){e.preventDefault();return}
      if(menuKey(code))e.preventDefault();
      return;
    }
    if(!continuousKeys.has(code)&&!shortcutKeys.has(code))return;
    e.preventDefault();
    if(e.repeat)return;
    unlock();s.started=true;
    if(continuousKeys.has(code)||code==='KeyR'&&s.ped)hold('key'+code,code,true);
    else action(code);
  });
  window.addEventListener('keyup',e=>hold('key'+e.code,e.code,false));
  document.addEventListener('pointerdown',e=>{
    currentDevice=e.pointerType==='touch'?'touch':'keys';unlock();
  },{capture:true});
  function look(dx,dy){
    const a=photo();
    if(a){
      a.yaw-=dx;a.tilt=clamp(a.tilt+dy,-1.206,.348);handlers.changed();return;
    }
    if(panel())return;
    const tower=s.visit?.kind==='light',factor=tower&&s.visit.scope?.272:1;
    s.offset-=dx*factor;
    s.tilt=clamp(s.tilt+dy*factor,tower?-.811:-.666,tower?.961:.282);s.looking=1.19;
  }
  canvas.onpointerdown=e=>{
    if(drag||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    s.dragging=true;drag={id:e.pointerId,x:e.clientX,y:e.clientY,amount:0};
  };
  canvas.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    drag.amount+=abs(dx)+abs(dy);
    look(dx*.0064,dy*.0046);
    drag.x=e.clientX;drag.y=e.clientY;
  };
  canvas.onpointerup=e=>{
    if(drag&&drag.id===e.pointerId){
      if(!drag.amount&&panel()==='photo'&&$('photo').classList.contains('clean'))action('hide');
      drag=null;s.dragging=false;
    }
  };
  canvas.onlostpointercapture=canvas.onpointercancel=()=>{drag=null;s.dragging=false};
  canvas.addEventListener('wheel',e=>{
    if(photo()){e.preventDefault();zoom(clamp(e.deltaY,-173,173)*.0074)}
  },{passive:false});
  function steer(e){
    if(e.pointerId!==touchId)return;
    const b=stick.getBoundingClientRect(),r=b.width*.345;
    const x=(e.clientX-b.left-b.width/2)/r,y=(e.clientY-b.top-b.height/2)/r;
    touchAxis=analogAxes(x,s.vehicle?0:y,.075);
    knob.style.transform='translate('+touchAxis.x*r+'px,'+touchAxis.y*r+'px)';
    s.started=true;
  }
  stick.onpointerdown=e=>{
    if(touchId!==null)return;
    e.preventDefault();touchId=e.pointerId;stick.setPointerCapture(touchId);steer(e);
  };
  stick.onpointermove=steer;
  stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{
    if(e.pointerId===touchId)resetStick();
  };
  for(let b of document.querySelectorAll('[data-key]')){
    const k=b.dataset.key;
    b.onpointerdown=e=>{
      e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('held');
      s.started=true;hold('ptr'+e.pointerId,k,true);
    };
    b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{
      hold('ptr'+e.pointerId,k,false);b.classList.remove('held');
    };
  }
  for(let b of document.querySelectorAll('[data-action]'))b.onclick=()=>action(b.dataset.action);
  function gamepad(dt){
    let pad=null;
    try{
      const device=navigator.getGamepads&&[...navigator.getGamepads()].find(p=>p?.mapping==='standard'&&p.connected);
      pad=readController(device,!!s.ped&&s.visit?.kind!=='arcade');
      if(s.pulse!==lastPulse){
        lastPulse=s.pulse;
        const motor=device?.vibrationActuator;
        if(lastPulse&&motor?.playEffect&&currentDevice==='gamepad'&&!panel()&&!s.reduceMotion&&
            s.elapsed-lastPulse.time<.14){
          const f=lastPulse.strength;
          motor.playEffect('dual-rumble',{startDelay:0,duration:round(55+162*f),
            strongMagnitude:f,weakMagnitude:.64*f}).catch(()=>{});
        }
      }
    }catch(_){/* Some embedded pages disallow the Gamepad API. */}
    const out=s.analog;
    out.throttle=out.brake=0;out.x=touchAxis.x;out.y=touchAxis.y;
    if(!pad){
      if(lastPad){
        for(const i of lastPad.pressed)hold('pad'+i,padKeys[i],false);
        currentDevice='keys';lastPad=null;
      }
      return;
    }
    for(let i of lastPad?.pressed||[])if(!pad.pressed.has(i))hold('pad'+i,padKeys[i],false);
    const activeStick=abs(pad.x)+abs(pad.y)+abs(pad.look.x)+abs(pad.look.y)+pad.throttle+pad.brake>.005;
    if(activeStick||pad.pressed.size)currentDevice='gamepad';
    const layer=panel();
    for(let i of pad.pressed){
      if(lastPad?.pressed.has(i))continue;
      if(layer){
        if(i===1||i===9||i===8&&layer==='map'){back();break}
        if(i===0){
          if(document.activeElement.tagName==='BUTTON')document.activeElement.click();
          else traverse(1);
          break;
        }
        if((i===14||i===15)&&document.activeElement.tagName==='INPUT'){
          const el=document.activeElement;
          i===14?el.stepDown():el.stepUp();el.dispatchEvent(new Event('input'));
        }else if(i>=12&&i<=15)traverse(i===12||i===14?-1:1);
      }else if(i===13&&s.ped&&!s.visit&&!s.ride&&!s.fishing){
        unlock();s.started=true;action('KeyU');
      }else if(s.ped&&!s.visit&&!s.ride&&!s.fishing&&(i===6||i===7)){
        unlock();s.started=true;
        if(i===6)hold('pad'+i,'KeyR',true);
        else action('KeyJ');
      }else if(padKeys[i]){
        unlock();s.started=true;
        const code=padKeys[i];
        if(continuousKeys.has(code))hold('pad'+i,code,true);
        else{action(code);if(panel())break}
      }
    }
    if(!panel()&&activeStick){
      out.x=pad.x||touchAxis.x;out.y=pad.y||touchAxis.y;
      out.throttle=pad.throttle;out.brake=pad.brake;s.started=true;
    }
    if(pad.look.x||pad.look.y)look(-pad.look.x*dt*3.32,-pad.look.y*dt*1.99);
    lastPad=pad;
  }
  return {clear,gamepad,device:()=>currentDevice};
}
