'use strict';

// Cash is owned by the local player profile. Identities, incidents, items
// on the pavement and character reactions live only in this visit to town.
function changeCash(s,n,stolen=false){
  const balance=s.profile.cash||0;
  const next=clamp(balance+round(n),0,99999999);
  const amount=next-balance;
  if(!amount)return 0;
  s.profile.cash=next;
  if(stolen&&amount>0){
    s.profile.taken+=amount;
    s.atRisk=(s.atRisk||0)+amount;
    s.riskUntil=s.elapsed+26;
  }
  s.atRisk=min(s.atRisk||0,next);
  s.walletFlow={amount,until:s.elapsed+3.14};
  s.skill.dirty=true;
  return amount;
}
function streetEncounters(s,physics,witnesses,neighbors,walkers,sound,notify,kick,random,visitors,cabins,onlookers,boxing){
  s.sparring=null;s.coachNear=s.bagNear=false;
  const loose=s.drops=[],people=new WeakMap();
  let intent=null,punch=null,side=-1,buffer=0,lastHit=-5,waitForRelease=false;
  let check=0,hitPause=0,winded=0;
  s.focus=s.interaction=null;s.health=100;s.atRisk=0;
  function free(p){
    return p&&p===s.ped&&!p.reaction&&!p.swim&&!p.airborne&&!s.ride&&
      !s.fishing&&!s.visit&&!p.valveTime&&!s.practice&&!s.boarding&&!p.consume;
  }
  function details(w){
    if(!people.has(w)){
      const r=w.coach?.959:random();
      people.set(w,{cash:5+floor(random()*39)+(r>.93?27:0),nerve:r,drained:false,hit:-10});
    }
    return people.get(w);
  }
  function actors(fn){
    for(const w of s.crowd)fn(w);
    for(const w of s.guests)if(w.pose==='idle'||w.pose==='rest')fn(w);
    for(const w of s.staff)fn(w);
    for(const c of s.pursuit)if(c.walker?.exit===1)fn(c.walker);
  }
  function personInReach(p,w,radius){
    if(abs(w.x-p.x)>radius||abs(w.z-p.z)>radius||w.swim)return false;
    if(abs(personY(w)-p.y)>.98||range2D(w,p)>radius)return false;
    return streetSight(physics,s,p,w);
  }
  function angleTo(p,w,view){
    const yaw=headingTo(p,w);
    return min(abs(nearAngle(view,yaw)),abs(nearAngle(p.yaw,yaw))+.31);
  }
  function candidate(p,view,fight,social=false){
    const radius=social?3.22:fight?2.04:2.54;
    let best=null,score=Infinity;
    actors(w=>{
      if(abs(p.x-w.x)>radius||abs(p.z-w.z)>radius)return;
      const officer=w.exit!==undefined;
      if(!fight&&(w.staff||officer||w.defending&&w.defending.phase!=='warning'))return;
      if(social&&(w.reaction||w.calling||w.flee>0||w.crossing||w.indoor))return;
      if(fight&&w.reaction?.doll)return;
      if(!fight&&w.reaction&&!w.reaction.doll)return;
      const down=!!w.reaction?.doll;
      if(down&&w.reaction.t<.344)return;
      const a=angleTo(p,w,view),d=range2D(w,p);
      if(a>(down?2.08:fight?1.175:1.328)||d<.124||d>(down?2.32:radius))return;
      const bias=d+a*.76-(down||w.defending?.56:0);
      if(bias>=score||!personInReach(p,w,radius))return;
      if(!fight&&!social&&details(w).drained)return;
      best=w;score=bias;
    });
    return best;
  }
  function focus(p,view){
    if(!free(p)||punch||s.rival)return null;
    let item=null,dist=2.164;
    for(const drop of loose){
      const d=range2D(p,drop);
      if(d>=dist||abs(drop.y-p.y)>1.254||!streetSight(physics,s,p,drop))continue;
      item=drop;dist=d;
    }
    if(item)return {kind:'take',label:item.parcel?'Loot parcel':item.bag?'Take cash bag':'Pick up wallet',
      target:item,spot:item,hold:item.parcel?.747:.396,range:2.39};
    const shop=s.market?.offer(p,view);
    if(shop)return shop;
    const target=candidate(p,view,false);
    if(!target)return cabins?.near(p,view)||null;
    const down=!!target.reaction?.doll;
    return {kind:down?'loot':'mug',label:down?'Loot':'Rob',target,spot:target,
      hold:down?.67:1.57,range:down?2.52:2.82};
  }
  function moveGuest(w){
    const i=s.guests.indexOf(w);
    if(i<0||visitors?.wake(w,s.ped))return;
    // The same visitor gets up or steps out of a conversation. Never
    // render a static copy of a person who has joined the crowd.
    s.guests.splice(i,1);
    w.pose=null;w.base=w.x;w.pace=1.249;w.dir=random()<.5?1:-1;
    w.motion=0;w.limit=w.x< -500?279:389;
    if(abs(w.x)>22||w.z>383)w.loop=w.z;
    walkers.add(w);
  }
  function flee(w,duration=4.95){
    if(!w||w.staff||w.exit!==undefined)return;
    w.wait=0;w.talking=false;w.hello=0;
    if(!w.crossing&&s.ped)w.dir=w.z>=s.ped.z?1:-1;
    w.flee=duration;
  }
  function dropCash(where,amount,bag=false){
    if(amount<1)return;
    // Cash comes to rest on the accessible side of the counter or body.
    const {x,z}=where;
    const counter=!!where.counter;
    const item={x,z,y:counter?where.y:physics.elevation(x,z)+.016,amount,bag,counter,
      created:s.elapsed,yaw:counter?where.a:random()*PI,until:s.elapsed+94};
    loose.push(item);
    if(loose.length>38)loose.shift();
    return item;
  }
  function deliver(w,amount,fall=false){
    // Set a delivery on the floor between the courier's hands. Look
    // for another clear spot if someone interrupted them by a wall.
    const offsets=[0,.72,-.72,1.54,-1.54,PI];
    let x=w.x,z=w.z;
    for(const k of offsets){
      const a=w.yaw+k;
      const spot={x:w.x+.685*sin(a),z:w.z-.685*cos(a)};
      if(physics.clear(spot.x,spot.z,.264,personY(w)+.107)&&
          !s.roster.some(c=>bodyContact(spot,c,.244))){
        x=spot.x;z=spot.z;break;
      }
    }
    const q=dropCash({x,z},amount);
    q.parcel=true;q.yaw=-w.yaw;q.until=s.elapsed+76;
    if(!fall)q.created-=.52;
  }
  function pocket(amount,subject){
    const cash=changeCash(s,amount,true);
    if(cash)notify(subject+'  ·  +$'+cash);
    sound.pocket?.();s.profile.loots++;
  }
  function stop(failed=false){
    if(!intent)return;
    const {kind,target,started}=intent;
    if(target?.threat===intent){
      target.threat=null;
      if(started&&kind==='mug')flee(target);
    }
    if(started&&kind==='search')cabins.stop(target);
    if(failed&&started&&intent.shop)s.market.abort(intent);
    intent=s.interaction=null;s.focus=null;check=0;
  }
  const temper=streetTemper(s,physics,{
    details,moveGuest,flee,reach:personInReach,neighbors,sound,notify,kick,random,onlookers,
    interrupt:clearActions,winded:()=>{winded=2.41}
  });
  function provoke(view){
    const p=s.ped;
    if(!free(p)||punch||intent)return;
    const w=s.warning&&angleTo(p,s.warning,view)<1.62&&range2D(p,s.warning)<3.21?
      s.warning:neighbors.chat?.actor||candidate(p,view,false,true);
    temper.taunt(p,w);
  }
  function spar(view){
    if(s.sparring){clearActions();temper.stopLesson();return true}
    const p=s.ped;
    if(punch||intent||!free(p)||!boxing.available(p,view))return false;
    neighbors.close();s.focus=null;check=0;s.coachNear=false;
    return temper.lesson(boxing.coach);
  }
  function bagTarget(p,view,target){
    if(!boxing.range(p,view))return false;
    if(target?.coach&&!target.defending&&abs(nearAngle(view,headingTo(p,boxing.bag)))<.74)return true;
    return !target||range2D(p,boxing.bag)+angleTo(p,boxing.bag,view)*.863<
      range2D(p,target)+angleTo(p,target,view)*.863;
  }
  function hit(p,a,view){
    // Consent is specific to this exchange. A swing that started during
    // practice can never become a street hit if the partner steps out.
    if(a.lesson&&s.sparring!==a.lesson)return;
    const w=a.lesson?.coach||a.target||candidate(p,view,true);
    if(w===boxing.bag){
      if(!boxing.range(p,p.yaw,1.419))return;
      const nx=sin(p.yaw),nz=-cos(p.yaw);
      boxing.strike(nx,nz,a.sprint?1.34:.929,a.side*.365);
      kick(-nx,-nz,.144,.83);hitPause=s.reduceMotion?0:.027;lastHit=s.elapsed;
      return;
    }
    if(!w||w.reaction?.doll||!personInReach(p,w,1.375)||
       abs(nearAngle(p.yaw,headingTo(p,w)))>.88)return;
    if(a.lesson){
      temper.touchGloves(p,w,a);
      hitPause=s.reduceMotion?0:.028;lastHit=s.elapsed;return;
    }
    moveGuest(w);
    const stats=details(w),officer=w.exit!==undefined;
    const close=s.elapsed-stats.hit<1.74;
    const heading=headingTo(p,w),nx=sin(heading),nz=-cos(heading);
    stats.hurtUntil=s.elapsed+43;
    witnesses.record('assault',p,w);
    if(temper.guarded(p,w,a)){
      hitPause=s.reduceMotion?0:.029;lastHit=s.elapsed;return;
    }
    const heavy=a.sprint||close||temper.opening(w)||w.counter&&w.counter.t<w.counter.contact;
    stats.hit=s.elapsed;
    w.threat=null;w.talking=false;w.hello=w.startle=w.dodge=0;
    if(heavy&&!w.staff){
      w.pace=w.pace||1.32;
      beginFall(w,null,{nx,nz,closing:5.12,u:a.side,lift:a.sprint?.831:.421});
      if(w.defending)temper.leave(w);
      s.afterHit={actor:w,until:s.elapsed+1.772};
      onlookers.fall(w);
      s.exchange=null;
      if(s.remark?.who===w)s.remark=null;
      w.reaction.duration=officer?3.31:5.43+1.4*random();
      if(!officer&&!stats.drained&&random()<.42){
        dropCash({x:w.x-.087*nx,z:w.z-.087*nz},stats.cash);
        stats.drained=true;
      }
    }else{
      w.counter=null;
      strikeWalker(w,p,{closing:w.staff?1.53:2.49,nx,nz,u:a.side});
      w.reaction.duration=.49;
      if(!officer&&!w.staff)temper.hit(w);
    }
    s.profile.hits++;s.skill.dirty=true;
    sound.impact?.(heavy?.742:.516,'body',a.side*.66);
    kick(-nx,-nz,heavy?.287:.166,1.08);
    hitPause=s.reduceMotion?0:heavy?.052:.027;lastHit=s.elapsed;
  }
  function strike(view){
    const p=s.ped;
    if(!free(p))return false;
    if(punch){
      if(punch.t>.123)buffer=.439;
      return true;
    }
    neighbors.close();stop(true);
    p.salute=p.gesture=p.stance=null;s.guarding=false;
    let target=s.sparring?.coach||(s.rival&&personInReach(p,s.rival,1.979)?s.rival:candidate(p,view,true));
    if(!s.sparring&&!s.rival&&bagTarget(p,view,target))target=boxing.bag;
    const sprint=p.speed>6.35;
    const follow=s.elapsed-lastHit<1.38;
    side=-side;
    punch={t:0,target,sprint,side,lesson:s.sparring,duration:sprint?.641:follow?.528:.473,
      contact:sprint?.245:follow?.221:.172,aim:target?headingTo(p,target):view};
    p.strike=punch;p.crouch=false;p.low=0;
    p.vx=p.vz=p.speed=0;
    sound.swing?.(sprint?1:.81);
    s.focus=null;return true;
  }
  function throwing(p,dt,view){
    const a=punch;
    if(hitPause>0){hitPause-=dt;return}
    a.t+=dt;
    if(a.t<a.contact){
      if(a.target&&range2D(p,a.target)<2.12)a.aim=headingTo(p,a.target);
      p.yaw=smoothTurn(p.yaw,a.aim,24,dt);
      const gap=a.target?range2D(p,a.target):1.164;
      const length=clamp(gap-1.072,-dt*1.86,dt*(a.sprint?5.26:a.target?4.52:.755));
      if(abs(length)>.0001){
        const dx=sin(p.yaw)*length,dz=-cos(p.yaw)*length;
        const point={x:p.x+dx,z:p.z+dz};
        if(!s.roster.some(c=>bodyContact(point,c,.313))&&
            !s.pursuit.some(c=>bodyContact(point,c,.313))&&abs(physics.elevation(point.x,point.z)-p.y)<.239){
          physics.translate(p,dx,dz,.323);p.y=physics.elevation(p.x,p.z);
        }
      }
    }else if(!a.resolved){
      a.resolved=true;hit(p,a,view);
    }
    if(a.t>=a.duration){
      p.strike=punch=null;
      if(buffer>0){buffer=0;strike(view)}
    }
    buffer=max(0,buffer-dt);
  }
  function begin(q){
    neighbors.close();s.focus=q;
    intent=s.interaction={...q,t:0,started:false,progress:0};
  }
  function handle(p,dt,held){
    const a=intent,w=a.target,point=a.spot;
    const search=a.kind==='search';
    if(!held||(search?!cabins.ready(a,p):range2D(p,point)>a.range||!streetSight(physics,s,p,point))||
      a.kind==='mug'&&(w.reaction||w.defending&&w.defending.phase!=='warning')||a.kind==='loot'&&!w.reaction?.doll||
      a.kind==='take'&&!loose.includes(w)){
      stop(true);waitForRelease=held;return;
    }
    a.t+=dt;a.progress=clamp(a.t/a.hold);
    if(search)cabins.turn(a,p,dt);
    else p.yaw=smoothTurn(p.yaw,headingTo(p,point),13.2,dt);
    if(!search&&a.progress<.62){
      const reach=a.kind==='mug'?1.17:a.kind==='till'?1.196:a.kind==='shelf'?.433:w.counter?.669:.774;
      const stride=min(3.87*dt,range2D(point,p)-reach);
      if(stride>0&&abs(nearAngle(p.yaw,headingTo(p,point)))<.46){
        const dx=stride*sin(p.yaw),dz=-stride*cos(p.yaw),spot={x:p.x+dx,z:p.z+dz};
        if(!s.roster.some(c=>bodyContact(spot,c,.318))&&!s.pursuit.some(c=>bodyContact(spot,c,.318))&&
           abs(physics.elevation(spot.x,spot.z)-p.y)<.24){
          physics.translate(p,dx,dz,.323);p.y=physics.elevation(p.x,p.z);
        }
      }
    }
    if(!a.started&&a.t>=min(.216,a.hold*.361)){
      a.started=true;
      if(a.kind==='mug'){
        moveGuest(w);
        if(w.defending)temper.leave(w);
        w.threat=a;w.hello=w.wait=w.flee=w.dodge=0;w.talking=false;
        details(w).hurtUntil=s.elapsed+51;
        witnesses.record('mug',p,w);
      }
      if(search)cabins.start(a,p);
      if(a.shop)s.market.start(a,p);
    }
    if(a.kind==='mug'&&a.started){
      w.yaw=smoothTurn(w.yaw,headingTo(w,p),9,dt);
      const stats=details(w);
      if(!a.decided&&a.t>.768){
        a.decided=true;
        if(temper.resist(w)&&s.elapsed-stats.hit>1.35){
          stop();temper.challenge(w,'resist');waitForRelease=true;return;
        }
      }
    }
    if(search&&a.started)cabins.during(a,p);
    if(a.progress<1)return;
    if(a.kind==='take'){
      if(w.parcel)witnesses.record('parcel',p);
      loose.splice(loose.indexOf(w),1);pocket(w.amount,w.parcel?'Parcel':w.bag?'Cash bag':'Wallet');
    }else if(search)cabins.finish(a,pocket);
    else if(a.shop)s.market.finish(a,p,dropCash,consume);
    else{
      const stats=details(w);
      if(!stats.drained){
        const looting=a.kind==='loot';
        stats.hurtUntil=s.elapsed+51;stats.lostWallet=true;
        stats.drained=true;pocket(stats.cash,looting?'Wallet':'Handed over');
        if(looting)witnesses.record('mug',p);
      }
    }
    stop();waitForRelease=true;
  }
  function consume(p,icon,healing){
    s.health=min(100,s.health+healing);
    p.consume={t:0,duration:1.283,icon};
    p.vx=p.vz=p.speed=0;
    neighbors.close();s.focus=null;
    sound.drink?.();
  }
  function buy(){
    if(intent||punch||!free(s.ped))return false;
    return !!(s.focus?.deal&&s.market?.buy(s.focus,s.ped,consume));
  }
  function clearActions(){
    stop(true);
    if(s.ped){s.ped.strike=s.ped.salute=s.ped.gesture=s.ped.stance=s.ped.consume=null}
    punch=null;s.focus=null;check=buffer=hitPause=0;waitForRelease=true;
  }
  function step(p,dt,view,held,control){
    if(s.afterHit&&(s.elapsed>s.afterHit.until||control.fast||hypot(control.steer,control.gas-control.brake)>.274||
       s.looking>0||s.dragging||s.rival||!s.afterHit.actor.reaction?.doll))s.afterHit=null;
    for(let i=loose.length-1;i>=0;i--)if(s.elapsed>loose[i].until)loose.splice(i,1);
    if(!s.heat&&!witnesses.pending&&s.elapsed>s.riskUntil)s.atRisk=0;
    if(!held)waitForRelease=false;
    if(winded>0){
      winded-=dt;
      if(winded<=0){s.health=54;notify('Back on your feet  ·  Food restores health')}
    }
    temper.step(s.ped,dt,control,!!(punch||intent));
    // An interruption ends the whole agreed combination. A buffered
    // follow-up must never be retargeted as a fresh street attack.
    if(punch?.lesson&&punch.lesson!==s.sparring)clearActions();
    const byGym=free(p)&&abs(p.x-boxingClub.x)<7&&abs(p.z-boxingClub.z)<8;
    s.coachNear=!!(byGym&&boxing.available(p,view));
    s.bagNear=!!(byGym&&boxing.range(p,view)&&bagTarget(p,view,candidate(p,view,true)));
    if(!free(p)){
      if(punch||intent)clearActions();
      s.focus=null;
      if(p.consume){
        p.consume.t+=dt;
        if(p.consume.t>=p.consume.duration||p.reaction)p.consume=null;
      }
      return;
    }
    if(punch)throwing(p,dt,view);
    else if(s.sparring){s.focus=null;if(held)waitForRelease=true}
    else if(intent)handle(p,dt,held);
    else{
      check-=dt;
      if(check<=0||held){
        s.focus=focus(p,view);
        check=.082;
      }
      if(held&&!waitForRelease){
        if(s.focus?.hold)begin(s.focus);
        else if(s.focus?.hold===0){
          notify('Register empty');waitForRelease=true;
        }else if(!s.focus&&p.speed<1.17){
          notify('Stand close and face a person, item or till');waitForRelease=true;
        }
      }
    }
    if(punch||intent){
      const grip=punch?0:intent.kind==='mug'?.24:.06;
      control.gas*=grip;control.brake*=grip;control.steer*=grip;
      control.handbrake=control.fast=false;
    }
  }
  function caught(){
    const amount=min(s.profile.cash,s.atRisk||0);
    if(amount)changeCash(s,-amount);
    s.atRisk=0;s.health=100;winded=0;
    clearActions();
    return amount;
  }
  function clear(){
    clearActions();temper.release();onlookers.clear();
    s.afterHit=null;s.coachNear=s.bagNear=false;
  }
  return {step,strike,buy,consume,clear,dropCash,deliver,focus,details,caught,
    provoke,spar,apologize:temper.apologize,bump:temper.bump,
    recognize:(p,w)=>temper.recognize(p,w,people.get(w)),
    get busy(){return !!(punch||intent||s.ped?.consume)}};
}

function streetDrops(s,p,out,getG,time){
  function make(g,bag){
    if(!bag){
      g.box(0,.027,0,.234,.048,.146,'#472c25');
      g.box(0,.052,0,.226,.021,.138,'#995632');
      g.box(.057,.065,.024,.149,.008,.108,'#acd89c',.36);
      g.box(.04,.073,.022,.138,.008,.094,'#daf3ca',.12);
      g.box(0,.081,0,.044,.018,.15,'#4d3026');
      g.rod([0,.087,.042],[0,.097,.042],.014,.014,',#ebc068',8);
      return;
    }
    // Canvas deposit satchel with a brass zip and two rolled handles.
    g.box(0,.127,0,.531,.244,.293,'#172937');
    g.box(0,.23,0,.483,.105,.268,'#1d675d');
    g.box(0,.282,0,.478,.019,.024,',#eed38a');
    for(const k of [-1,1]){
      g.box(k*.167,.124,0,.057,.252,.302,'#b59858');
      g.box(k*.167,.269,0,.057,.031,.27,'#b59858');
      g.rod([k*.158,.278,0],[k*.078,.386,0],.014,.015,'#91482a',8);
    }
    g.rod([-.088,.386,0],[.088,.386,0],.017,.017,'#643723',8);
    g.box(0,.139,.151,.124,.076,.008,'#ffdd91');
  }
  const transfer=s.interaction;
  const model=bag=>getG(bag?'satchel':'wallet',g=>make(g,bag));
  if(transfer?.started&&transfer.kind==='till'&&transfer.progress>.538){
    const {shop,progress}=transfer,spot=shop.transfer;
    const lifted=ease01((progress-.538)/.176),slide=ease01((progress-.684)/.264);
    const depth=(1-slide)*(shop.room?.974:.262);
    const y=spot.y-.455*(1-lifted)+.066*sin(PI*slide);
    const x=spot.x-depth*shop.sn-.094*shop.cs*(1-lifted);
    const z=spot.z-depth*shop.cs+.094*shop.sn*(1-lifted);
    out.push(baseObject(model(true),x,z,spot.a+.184*(1-slide),y,1,72));
  }
  if(transfer?.started&&transfer.kind==='mug'&&transfer.progress>.564){
    const {target:w,progress}=transfer;
    const t=ease01((progress-.564)/.391);
    const x=mix(w.x,p.x,.165+.646*t),z=mix(w.z,p.z,.165+.646*t);
    const y=personY(w)+.918+.262*sin(t*PI);
    out.push(baseObject(model(false),x,z,-p.yaw+.132*t,y,.37,24));
  }
  if(transfer?.kind==='search'&&transfer.progress>.727){
    const u=ease01((transfer.progress-.727)/.273),spot=transfer.spot;
    const x=mix(spot.x,p.x,u*.797),z=mix(spot.z,p.z,u*.797);
    if(transfer.found)out.push(baseObject(model(false),x,z,-p.yaw,p.y+.863+.22*sin(u*PI),.42,21));
  }
  for(const q of s.drops){
    const d=range2D(p,q);if(d>66)continue;
    const age=time-q.created,t=clamp(age/.52);
    const bounce=q.counter?0:sin(PI*t)*.138+(1-t)*(q.parcel?.927:q.bag?.769:.43);
    const grab=transfer?.target===q?ease01((transfer.progress-.355)/.645):0;
    const x=mix(q.x,p.x,grab*.64),z=mix(q.z,p.z,grab*.64);
    const y=q.y+bounce+grab*(q.counter?.143:.677);
    const mesh=q.parcel?getG('delivery box',g=>parcelBox(g)):model(q.bag);
    out.push(baseObject(mesh,x,z,q.yaw+(q.counter||q.parcel?0:t*.391),y,1,72));
    if(!grab&&d<21&&s.ped&&age>.239){
      const icon=getG('pickUp',g=>{
        for(const k of [-1,1]){
          g.rod([0,0,0],[.094*k,.077,0],.019,.019,'!#9ff6c2',5);
          g.rod([0,.073,0],[.094*k,.15,0],.019,.019,'!#f8e8ae',5);
        }
      });
      const y=q.y+(q.bag||q.parcel?.55:.302)+(s.reduceMotion?0:.061*sin(time*4.81));
      out.push(baseObject(icon,q.x,q.z,-(s.camera.yaw||0),y,.577,24));
    }
  }
}
