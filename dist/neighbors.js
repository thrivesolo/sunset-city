'use strict';
// A voluntary second press pins the suggestion. Starting a conversation
// never replaces an existing destination or stops a walker in traffic.
const neighborhoodTips={
  boxing:['Coral Boxing','The coach on the sand runs free sessions. Look for the red punching bag just beyond the Ocean Drive arch.'],
  walk:['Ocean Drive','There’s an espresso counter under the striped awning at the Mirage. Try the iced mocha.'],
  grove:['Grove Deli','I grab a cooler at the Grove after a run. Go through the glass doors and head straight back.'],
  mirage:['Mirage Hotel','If you walk through the Mirage lobby, the lift on the right takes you straight up to the pool.'],
  kite:['Kite 9','There’s a little bike parked across from the beach gate. Go easy on the throttle.'],
  swift:['Board rentals','I learned on a Swift. Paddle early, then turn along the face once you’re up.'],
  tern:['Coral South','I take the helicopter home. Call it to the pad, hop in and pick a flight.'],
  star:['Starling diner','Get a stool at the Starling. I could live on those strawberry malts.'],
  petrel:['Seaplane beach','See those floats on the Petrel? You can land it right in the bay.'],
  catch:['Fishing rail','See the end of Sundial Pier? Cast just past the ripples. Give the line a little slack.'],
  arcade:['The Arcade','I lost my last ball at Riptide. Light all three lanes to build up the multiplier.'],
  wash:['Suds','My car came out of Suds with the dents gone too. Pull in between the yellow stripes.'],
  reef:['Launch reef','See the red dive flags? There’s a gold disc on the bottom by each one.'],
  light:['Gannet Point','All those stairs at Gannet are worth it. You can see the wheel in the binoculars.'],
  rescue:['Coast Watch','Coast Watch needs a hand. Take the little boat south of the pier and check the calls.'],
  azure:['Runway 36','The flight school will start you over the bay. Aim between the white blocks on 36.'],
  pool:['Mirage pool','The front desk at Mirage lets you up to the pool. I swim three lengths before work.'],
  wheel:['Sundial Pier','I like the wheel at dusk. Look back toward the hotels when the signs come on.'],
  key:['Pelican Key','Take the parkway south to the little island. The water’s shallow by the pavilion.'],
  bay:['Baywalk','I run the length of Baywalk. There are steps down to the water between the palms.']
};
const neighborNames=['Alba','Rio','Eli','Mica','Lou','Cass','Ari','Sam','Jo','Mar','Kit','Nico','Ash','Sasha','Cam','Val','Ray','Lee','Robin','Mel'];
function streetGreetings(state,city,world,navigate,sound,notify){
  const locals=city.guests;
  let near=null,chat=null,next=0,cooldown=0,turn=0;
  const recent=[];
  function available(){
    const p=state.ped;
    return p&&!p.swim&&!p.airborne&&!p.crouch&&!p.reaction&&!p.valveTime&&!p.strike&&!p.consume&&!p.gesture&&!p.salute&&!state.warning&&!state.rival&&!state.interaction&&!state.heat&&!state.call&&!state.trip&&
      !state.visit&&!state.fishing&&!state.ride&&!state.practice&&!state.rescue;
  }
  function free(w){
    return !w.coach&&!w.calling&&!w.threat&&!w.defending&&!w.watching&&!w.crossing&&!w.requestWalk&&!w.dodge&&!w.reaction&&!w.flee&&!w.startle&&
      (w.pose||w.walk||w.errand||w.loop!==undefined||w.column===0&&w.x>0||abs(w.z-round(w.z/N)*N)>11.42);
  }
  function visible(p,w,d){
    const dx=(w.x-p.x)/d,dz=(w.z-p.z)/d;
    const y=w.y??world.elevation(w.x,w.z);
    if(abs(p.y-y)>.661)return false;
    // Eye-level sight line, including shop walls, closed doors and vans.
    const eye=p.y+1.456;
    if(world.cameraDistance(p.x,eye,p.z,dx,(y-p.y)/d,dz,d-.24)<d-.25)return false;
    for(const car of state.roster){
      if(abs(car.x-p.x)>9||abs(car.z-p.z)>9||abs(car.y-p.y)>1.5)continue;
      const t=(car.x-p.x)*dx+(car.z-p.z)*dz;
      if(t< -2.4||t>d+2.4)continue;
      const u=sin(car.yaw),v=cos(car.yaw);
      for(let m=max(.15,t-2.4);m<min(t+2.4,d-.1);m+=.41){
        const x=p.x+dx*m-car.x,z=p.z+dz*m-car.z;
        if(abs(x*v+z*u)<roadSpec(car).width&&abs(x*u-z*v)<(car.kind==='bike'?1.04:2.27))return false;
      }
    }
    return true;
  }
  function choose(p,view){
    let best=null,cost=Infinity;
    for(const group of [state.crowd,locals])for(const w of group){
      if(group===locals&&w.pose!=='idle'||w.rising<1)continue;
      if(abs(w.x-p.x)>5.9||abs(w.z-p.z)>5.9||!free(w))continue;
      const d=range2D(w,p);
      if(d<.55||d>5.9)continue;
      const look=abs(nearAngle(view,headingTo(p,w)));
      if(look>1.276||d+2*look>=cost||!visible(p,w,d))continue;
      best=w;cost=d+2*look;
    }
    return best;
  }
  function suggestion(p,w){
    const choices=outings.map(q=>[q,outingPin(q)]).filter(([,pin])=>range2D(pin,p)>15);
    let best=null,score=-Infinity;
    const day=state.hour>=6.7&&state.hour<18.24;
    for(const [q,pin] of choices){
      const shelter=['star','arcade','wash','grove'].includes(q.id);
      const evening=['star','wheel','light','bay','arcade'].includes(q.id);
      const weight=state.rain>.45?(shelter?121:q.type==='Water'?-64:0):day?0:evening?62:0;
      const variety=93*sin(w.seed*7.41+q.id.charCodeAt(0)*.64+q.id.length*9.1);
      const priority=weight+variety-.61*range2D(pin,p)-(recent.includes(q.id)?345:0);
      if(priority>score){best=q;score=priority}
    }
    recent.push(best.id);if(recent.length>4)recent.shift();
    return best;
  }
  function close(){
    if(chat){
      chat.player.hello=0;
      if(!chat.actor.pose){chat.actor.hello=0;chat.actor.talking=false}
    }
    chat=null;near=null;next=0;
  }
  function ask(view,recognize){
    if(!available())return false;
    const p=state.ped;
    if(chat){
      if(chat.age<.46||chat.pinned)return false;
      const point=outingPin(chat.place);
      if(!navigate(point.x,point.z,point))return false;
      chat.pinned=true;chat.end=chat.age+1.47;
      sound.cue?.('arrive');return true;
    }
    if(cooldown>0)return false;
    const w=choose(p,view);
    if(!w){notify('Face someone nearby on the sidewalk');return false}
    // Let the same person respond to an earlier encounter before choosing
    // a destination. A refusal leaves the current route and tip pool alone.
    if(recognize?.(p,w)){near=null;cooldown=1.37;return true}
    const place=suggestion(p,w);
    chat={actor:w,player:p,age:0,end:8,place,pinned:false,
      name:neighborNames[(w.seed-1)%neighborNames.length],tip:neighborhoodTips[place.id],
      guest:w.pose?{...w,gait:0}:null};
    near=null;
    return true;
  }
  function step(view,dt){
    cooldown=max(0,cooldown-dt);
    if(!available()){turn=0;if(chat||near)close();return}
    // Ease into a view over the right shoulder only while standing still.
    // A manual look, movement, or the reduced motion option takes priority.
    let target=0;
    if(chat&&!state.reduceMotion&&state.looking<=0&&state.ped.speed<.35&&state.mode!==2){
      const angle=nearAngle(view,headingTo(state.ped,chat.actor));
      target=clamp(angle-.342,-.693,.693)*ease01((chat.end-chat.age)/.5);
    }
    turn=approach(turn,target,5.93,dt);
    const p=state.ped;
    if(!chat){
      next-=dt;
      if(next<=0){
        near=cooldown||p.speed>3.38?null:choose(p,view);
        next=.137;
      }
      return;
    }
    const w=chat.actor,d=range2D(w,p),t=chat.age+=dt;
    if(t>chat.end||chat.player!==p||d>7.9||!free(w)||p.speed>4.4||d>.3&&!visible(p,w,d)){
      close();cooldown=1.34;return;
    }
    if(t<1.76&&p.speed<.32)p.yaw=smoothTurn(p.yaw,headingTo(p,w),8,dt);
    const wave=a=>ease01(a/.291)*ease01((1.41-a)/.273);
    p.hello=wave(t);
    const who=chat.guest||w;
    who.hello=wave(t-.419);
    if(chat.guest){
      const goal=t<2.91?headingTo(w,p):w.yaw;
      who.yaw=smoothTurn(who.yaw,goal,6.2,dt);
    }else w.talking=t<2.76;
  }
  return {step,ask,close,get chat(){return chat},get near(){return near},get turn(){return turn}};
}
function greetingDisplay(greeter,touch,pad,ready,reduced){
  const el=$('greet'),chat=greeter.chat;
  el.hidden=!chat&&(!greeter.near||ready||reduced);
  if(el.hidden)return false;
  const tip=chat&&chat.age>.46;
  el.classList.toggle('speaking',!!tip);
  const key=el.querySelector('kbd');
  key.hidden=!!chat?.pinned;uiText(key,touch?'Tap':pad?'X':'H');
  el.querySelector('span').hidden=!tip;
  if(tip){
    uiText(el.querySelector('b'),chat.name);
    uiText(el.querySelector('q'),chat.tip[1]);
  }
  uiText(el.querySelector('strong'),tip?(chat.pinned?'Route set  ·  ':'Get route  ·  ')+chat.tip[0]:chat?'Hello!':'Ask a local');
  return !chat;
}
