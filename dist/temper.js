'use strict';

// Each person keeps their own patience. Only a real hit or theft enters
// the witness system. A warning, a retreat or a raised guard does not.
function streetTemper(s,world,tools){
  const {details,moveGuest,flee,reach,neighbors,sound,notify,kick,random,interrupt,winded}=tools;
  const involved=new Set();
  let lastTaunt=-10,held=0,lastGuard=-10,guardLatch=false,opening=null;
  s.rival=s.warning=s.remark=s.exchange=null;
  s.guarding=false;
  const voices={
    nudge:['Hey, watch it.','Easy there.','Little room, please.','You all right?'],
    warn:['Keep walking.','Can I help you?','Give me some space.','Hey, what’s your deal?'],
    last:['I said back off.','That’s enough.','You want trouble?','Last warning, pal.'],
    angry:['All right. You asked for it.','That’s it!','You picked the wrong day.','You want to go?'],
    decline:['I’m out of here.','Leave me alone!','Stay away from me.','Get lost.'],
    wary:['You again? Keep moving.','We’re done talking.','I remember you. Back off.','Leave me alone this time.'],
    robbed:['You took my money!','You’ve got my wallet. Go.','Haven’t you taken enough?','Don’t come near me again.'],
    familiar:['We already went over this.','You again?','I thought we were done.','Still looking for trouble?'],
    resist:['Get away from me!','Hands off!','You’re not taking it.','Back off!'],
    truce:['All right. We’re good.','Just watch it next time.','Forget it.','Fine. Take it easy.'],
    leave:['Yeah, keep walking.','I’m done here.','We’re done.','That’s enough of that.']
  };
  function speak(w,kind){
    const lines=voices[kind];
    const i=(w.seed+floor(details(w).temper||0)+floor(s.elapsed/8))%lines.length;
    s.remark={who:w,name:neighborNames[(w.seed-1)%neighborNames.length]||'Local',
      text:lines[i]||lines[0],kind,start:s.elapsed,until:s.elapsed+1.99};
  }
  function patience(w,amount){
    const m=details(w);
    const age=s.elapsed-(m.last??-100);
    m.temper=max(0,(m.temper||0)-max(0,age-3.74)*.46)+amount;
    m.last=s.elapsed;
    return m;
  }
  function leave(w,run=false){
    involved.delete(w);
    if(s.sparring?.coach===w){
      s.sparring=null;run=false;s.guarding=false;
      if(s.ped)s.ped.stance=null;
    }
    w.counter=w.defending=null;w.moving=false;
    if(s.warning===w)s.warning=null;
    if(s.rival===w)s.rival=null;
    if(opening===w)opening=null;
    if(run&&!w.reaction?.doll)flee(w,3.13);
  }
  function release(){
    for(const w of involved)leave(w);
    held=0;guardLatch=false;opening=null;
    s.exchange=s.remark=s.warning=s.rival=null;s.guarding=false;
    if(s.ped){s.ped.salute=s.ped.gesture=s.ped.stance=null}
  }
  function local(w){
    return w&&!w.staff&&w.exit===undefined&&!w.swim&&!w.shallows&&!w.indoor&&
      !w.calling&&!w.reaction?.doll&&!w.crossing&&!w.requestWalk;
  }
  function prepare(w,phase){
    moveGuest(w);
    w.flee=w.wait=w.hello=w.dodge=w.startle=w.look=0;
    w.talking=false;w.counter=null;
    w.defending={phase,age:0,steps:0,attacks:0,ready:.59,side:w.seed%2?1:-1,
      remaining:3.46,blind:0,brace:0,gait:0};
    involved.add(w);
    return w.defending;
  }
  function challenge(w,why){
    if(!local(w)){if(w)leave(w,true);return false}
    const prior=w.defending;
    if(prior?.phase==='fight'){
      prior.remaining=max(prior.remaining,3.54);
      prior.peace=false;prior.ready=max(prior.ready,.137);return true;
    }
    // Keep a single exchange readable on a busy sidewalk. Do not enroll
    // somebody just because they happen to be standing with the victim.
    for(const other of involved)if(other!==w&&other.defending?.phase==='fight'){
      leave(w,true);return false;
    }
    const m=details(w),d=prepare(w,'fight');
    // A personal grudge lasts through a short trip around the block.
    // It is never shared by two people who happen to wear the same outfit.
    if(why==='angry')m.rowUntil=s.elapsed+26;
    d.peace=why==='angry'&&!(m.hurtUntil>s.elapsed);
    d.ready=(d.peace?.84:why==='resist'?.562:.42)+.21*(1-m.nerve)+.107*random();
    d.remaining=5.7+m.nerve*1.76;d.max=m.nerve>.73?4:3;
    d.sideStep=w.seed%2?1:-1;
    d.blockedAt=-9;d.fromX=w.x;d.fromZ=w.z;
    if(why){speak(w,why);tools.onlookers.react(w,true)}
    if(s.warning===w)s.warning=null;
    return true;
  }
  function coachLine(w,text){
    s.remark={who:w,name:'Coach',kind:'practice',text,start:s.elapsed,until:s.elapsed+2.54};
  }
  function lesson(w){
    if(w.reaction||w.defending||!challenge(w,''))return false;
    const d=w.defending;
    d.friendly=true;d.max=10;d.remaining=24;d.ready=1.695;
    w.training=null;s.sparring={coach:w,parries:0,touches:0};s.rival=w;
    s.ped.crouch=false;s.ped.gesture=null;
    sound.gymBell?.();
    coachLine(w,'Hands up. Block just before I land.');
    return true;
  }
  function stopLesson(){
    const q=s.sparring;
    if(!q)return;
    const w=q.coach;
    leave(w);s.exchange=null;
    if(!w.reaction&&!s.heat&&!s.call&&!s.ped?.reaction){
      sound.gymBell?.(true);
      const parries=q.parries===1?'1 parry':q.parries+' parries';
      const touches=q.touches===1?'1 touch':q.touches+' touches';
      coachLine(w,q.touches||q.parries?parries+' and '+touches+'. Nice work!':'Anytime you want to try again.');
    }else if(s.remark?.who===w)s.remark=null;
  }
  function touchGloves(p,w,a){
    const d=w.defending;
    if(!d?.friendly||w!==s.sparring?.coach)return;
    if(guarded(p,w,a)){
      coachLine(w,'Wait for me to commit. Then counter.');
      return;
    }
    const timed=opening===w;
    opening=null;
    s.sparring.touches++;
    w.counter=null;d.brace=.244;d.ready=.945;d.open=.246;
    d.blockedAt=-9;
    kick(-sin(p.yaw),cos(p.yaw),.128,.713);sound.guard?.(a.side*.357,true);
    feedback(timed?'Clean counter':'Touch','mint');
    coachLine(w,timed?'That’s the timing. Again!':'Good. Keep your hands up.');
  }
  function warning(w,kind){
    if(!local(w))return;
    const d=prepare(w,'warning');
    d.remaining=kind==='nudge'?2.71:3.63;d.kind=kind;
    s.warning=w;speak(w,kind);
    if(kind!=='nudge')tools.onlookers.react(w,false);
  }
  function recognize(p,w,m){
    if(!m||!local(w)||!reach(p,w,5.9))return false;
    if(m.hurtUntil>s.elapsed){
      speak(w,m.lostWallet?'robbed':'wary');
      if(!w.pose)flee(w,1.96);
      return true;
    }
    if(m.rowUntil>s.elapsed&&reach(p,w,3.42)){
      // They recognize the player and pause to hear an apology, but
      // coming back in peace cannot restart a fight by itself.
      warning(w,'familiar');return true;
    }
    return false;
  }
  function annoy(w,amount,nudge){
    const m=patience(w,amount);
    if(!nudge&&(m.hurtUntil>s.elapsed||m.rowUntil>s.elapsed))m.temper=max(m.temper,2.03);
    if(w.defending?.phase==='fight')return;
    for(const prev of involved)if(prev!==w&&prev.defending?.phase!=='fight')leave(prev);
    if(m.temper>=1.77&&m.nerve<.18){
      leave(w,true);speak(w,'decline');return;
    }
    if(m.temper>=(m.nerve>=.63?1.93:2.79)){
      challenge(w,'angry');return;
    }
    warning(w,m.temper>1.42?'last':nudge?'nudge':'warn');
  }
  function bump(w,force){
    if(force<2.43||!local(w)||w.threat||w.reaction||s.interaction||s.ped?.strike||s.rival)return;
    // Contact is evaluated every physics tick. Count one push, then wait
    // for separation. The pressure of a crowd never builds up into hits.
    const m=details(w),last=m.touch??-10;
    m.touch=s.elapsed;
    if(s.elapsed-last<.68||!streetSight(world,s,s.ped,w))return;
    annoy(w,force>4.05?1.13:.762,true);
  }
  function taunt(p,w){
    if(s.elapsed-lastTaunt<.572||p.speed>3.65||s.rival)return;
    if(!local(w)||w.reaction||w.threat||w.flee>0&&!w.defending||!reach(p,w,3.22)){
      notify('Face someone close by');return;
    }
    neighbors.close();lastTaunt=s.elapsed;
    p.gesture={action:'taunt',target:w,t:0,duration:.746};
    p.crouch=false;
    annoy(w,1,false);
  }
  function apologize(p){
    const w=s.rival||s.warning;
    const d=w?.defending;
    if(!p||!d||p.reaction||p.strike||p.consume||s.interaction)return false;
    if(d.phase!=='warning'&&!d.peace)return false;
    const brushed=d.kind==='nudge';
    if(!reach(p,w,brushed?6.52:3.77))return false;
    const angle=nearAngle(p.yaw,headingTo(p,w));
    // A raised palm over the shoulder is enough if the player is already
    // passing. Never spin the runner or redirect a held stick for this.
    if(p.speed>1.09||abs(angle)>1.52){
      p.salute={t:0,side:angle<0?-1:1};
      p.gesture=null;
    }else p.gesture={action:'peace',target:w,t:0,duration:.941};
    const m=details(w);
    m.temper=0;m.last=s.elapsed;m.rowUntil=0;
    w.counter=null;d.phase='truce';d.age=0;d.remaining=1.48;d.peace=false;
    s.warning=s.rival=null;s.guarding=false;p.stance=null;speak(w,'truce');
    return true;
  }
  function feedback(text,color='gold',span=.63){
    s.exchange={text,color,until:s.elapsed+span};
  }
  function guarded(p,w,a){
    const d=w.defending;
    if(d?.phase!=='fight'||w.reaction||a.sprint||w.counter||d.open>0||s.elapsed-d.blockedAt<1.18)return false;
    if(abs(nearAngle(w.yaw,headingTo(w,p)))>1.03||d.age<.09||d.ready<.02)return false;
    const m=details(w);
    if(m.nerve<.474&&d.attacks===0)return false;
    d.brace=.269;d.blockedAt=s.elapsed;d.ready=.184;d.peace=false;
    w.motion=0;
    sound.guard?.(-a.side*.43,false);kick(-sin(p.yaw),cos(p.yaw),.118,.71);
    feedback('Guarded','gold');
    return true;
  }
  function hit(w){
    const d=w.defending,m=patience(w,2.14);
    if(d?.phase==='fight'||m.nerve>.531||m.nerve>.195&&m.temper>=2.97){
      if(challenge(w,'resist')){
        w.reaction.duration=.34+.052*(1-m.nerve);
        return;
      }
    }
    leave(w,true);
  }
  function resist(w){
    const m=patience(w,1.37);
    return m.nerve>.758||m.nerve>.363&&m.temper>2.12;
  }
  function land(p,w,a){
    const d=w.defending,gap=range2D(p,w);
    const facing=abs(nearAngle(a.aim,headingTo(w,p)));
    const front=abs(nearAngle(p.yaw,headingTo(p,w)))<1.36;
    const offLine=abs(sin(facing)*gap);
    if(p.reaction||p.airborne||p.immune>0||gap>1.34||facing>.74||offLine>(a.hook?.531:.347)||!reach(p,w,1.38)){
      d.open=.606;
      if(!p.reaction&&gap<2.42)feedback('Missed','mint',.47);
      return;
    }
    const nx=sin(a.aim),nz=-cos(a.aim);
    if(s.guarding&&front){
      const timed=held>=.034&&held<=.241&&s.elapsed-lastGuard>.61;
      lastGuard=s.elapsed;
      d.open=timed?.854:.29;
      d.ready=timed?.984:.63;
      if(timed)opening=w;
      if(d.friendly){
        if(timed)s.sparring.parries++;
        coachLine(w,timed?'Now! Counter while I’m open.':'Good block. A little later next time.');
      }else s.health=max(1,s.health-(timed?0:2));
      if(p.stance)p.stance.brace=.226;
      kick(nx,nz,timed?.183:.231,.83);
      sound.guard?.(a.side*.47,timed);
      feedback(timed?'Parry  ·  Counter now':'Blocked',timed?'mint':'gold',timed?.791:.563);
      return;
    }
    if(d.friendly){
      feedback('Touch','gold');coachLine(w,a.hook?'Watch the shoulder on that hook.':'Try stepping back as I swing.');
      d.open=.42;d.ready=.866;
      kick(nx,nz,.128,.666);sound.guard?.(a.side*.31,false);
      if(p.stance)p.stance.brace=.226;
      return;
    }
    const hurt=p.crouch?5:11+floor(random()*6)+(a.hook?3:0);
    s.health=max(0,s.health-hurt);
    interrupt();kick(nx,nz,.377,1.68);sound.impact?.(a.hook?.65:.557,'body',a.side*.54);
    if(!s.health){
      beginFall(p,null,{closing:4.7,nx,nz,u:a.side,lift:.369});
      winded();notify('Knocked down');
    }else{
      strikeWalker(p,w,{closing:a.hook?4.16:3.41,nx,nz,u:a.side});
      p.reaction.duration=a.hook?.594:.455;
      feedback(p.crouch?'Glancing blow':'−'+hurt+' health','coral',.76);
    }
  }
  // Step, plant, then rotate the shoulders. Once the fist is in flight,
  // freeze the aim so a side step or retreat can genuinely avoid contact.
  function footwork(w,p,d,dt,forward,lateral){
    const sn=sin(w.yaw),cs=cos(w.yaw);
    const dx=(sn*forward+cs*lateral)*dt,dz=(-cs*forward+sn*lateral)*dt;
    const x=w.x,z=w.z,point={x:x+dx,z:z+dz};
    if(abs(world.elevation(point.x,point.z)-personY(w))>.258)return;
    for(const list of [s.roster,s.pursuit])for(const c of list){
      if(abs(c.x-x)<3.2&&abs(c.z-z)<3.2&&bodyContact(point,c,.329))return;
    }
    for(const q of s.crowd){
      if(q===w||abs(q.x-x)>.75||abs(q.z-z)>.75||q.reaction?.doll)continue;
      if(range2D(point,q)<.538&&range2D(point,q)<range2D(w,q))return;
    }
    world.translate(w,dx,dz,.304);
    const moved=hypot(w.x-x,w.z-z);
    if(moved>.0001){
      w.y=world.elevation(w.x,w.z);d.steps=(d.steps+moved*TAU/1.238)%TAU;
      d.direction=abs(forward)>abs(lateral)?Math.sign(forward):2*Math.sign(lateral);
      d.gait=approach(d.gait,clamp(moved/dt/.918),18,dt);
      if(d.steps<PI&&d.plant||d.steps>=PI&&!d.plant){
        d.plant=!d.plant;sound.scuff?.(w.x-p.x,w.z-p.z,p.yaw);
      }
    }
  }
  function advance(p,w,dt){
    const d=w.defending;
    if(!p||p.swim||p.consume||s.visit||s.ride||s.fishing||w.reaction?.doll||!s.crowd.includes(w)){
      leave(w);return;
    }
    const fight=d.phase==='fight',gap=range2D(w,p);
    if(d.friendly&&(gap>3.982||s.heat||s.call||p.reaction||w.reaction||s.boarding||
       range2D(p,boxingClub)>5.79||d.attacks>=d.max||d.remaining<=0)){
      stopLesson();return;
    }
    if(gap>(fight?5.82:d.kind==='nudge'?6.52:4.76)||abs(p.y-personY(w))>1.017||
      fight&&(hypot(w.x-d.fromX,w.z-d.fromZ)>5.51||p.reaction?.doll)){
      leave(w,fight);return;
    }
    if(w.reaction||w.rising<1)return;
    w.flee=0;w.immune=max(0,(w.immune||0)-dt);
    d.age+=dt;d.remaining-=dt;d.gait=approach(d.gait,0,7.37,dt);
    if(!streetSight(world,s,w,p)){
      d.blind+=dt;w.counter=null;
      if(d.blind>.318)leave(w,fight);
      return;
    }
    d.blind=0;
    if(!w.counter)w.yaw=smoothTurn(w.yaw,headingTo(w,p),11.3,dt);
    if(!fight){
      if(gap<.984&&d.age<.41)footwork(w,p,d,dt,-.804,0);
      if(d.remaining<=0||gap>(d.kind==='nudge'?6.52:3.77))leave(w);
      return;
    }
    d.brace=max(0,d.brace-dt);
    d.open=max(0,(d.open||0)-dt);
    if(!d.open&&opening===w)opening=null;
    if(w.counter){
      const a=w.counter;
      a.t+=dt;
      if(a.t<a.contact*.35){
        w.yaw=smoothTurn(w.yaw,headingTo(w,p),6,dt);a.aim=w.yaw;
      }
      if(a.t>=a.contact&&!a.hit){
        a.hit=true;land(p,w,a);
      }
      if(a.t>=a.duration){
        w.counter=null;d.attacks++;d.sideStep=-d.sideStep;
        d.ready=max(d.ready,.431+random()*.349+(a.hook?.23:.03));
      }
      return;
    }
    if(d.remaining<0||d.attacks>=d.max||s.pursuit.some(c=>c.walker&&range2D(c.walker,w)<4.81)){
      if(gap<3.61&&!s.call)speak(w,'leave');
      leave(w,true);return;
    }
    d.ready=max(0,d.ready-dt);
    if(d.brace>0||d.open>.24)return;
    if(gap>1.189){
      const speed=min((gap-1.124)/dt,1.185+details(w).nerve*.849+clamp(gap-1.33)*.768);
      const forward=speed*clamp(1-abs(nearAngle(w.yaw,headingTo(w,p)))*.88);
      footwork(w,p,d,dt,forward,d.sideStep*.153);
    }else if(d.ready<=0&&!p.reaction&&abs(nearAngle(w.yaw,headingTo(w,p)))<.46){
      const hook=d.attacks%2===1;
      const contact=(hook?.393:.335)+.049*random()+(d.friendly?.06:0);
      d.peace=false;
      w.counter={t:0,aim:w.yaw,side:d.side*(hook?-1:1),hook,contact,duration:contact+(hook?.44:.334)};
      sound.swing?.(hook?.903:.672);
    }else if(d.attacks&&d.ready>.18&&!p.reaction){
      footwork(w,p,d,dt,gap<.994?-.46:.067,d.sideStep*.613);
    }
  }
  function step(p,dt,control,busy){
    if(s.remark&&(s.elapsed>s.remark.until||!p||range2D(s.remark.who,p)>(s.remark.kind==='truce'?13:7)))s.remark=null;
    if(s.exchange&&s.elapsed>s.exchange.until)s.exchange=null;
    const wasGuardOffered=!!s.rival;
    s.rival=s.warning=null;
    for(const w of involved){
      const d=w.defending;
      if(d.blind>0||!p||!streetSight(world,s,w,p))continue;
      if(d.phase==='fight')s.rival=w;
      if(d.phase==='warning')s.warning=w;
    }
    const fleeing=control.fast&&hypot(control.gas-control.brake,control.steer)>.14;
    const fight=s.rival&&p&&!p.reaction&&!p.swim&&!p.airborne&&!fleeing&&!busy&&range2D(p,s.rival)<4.48;
    if(!control.handbrake)guardLatch=false;
    // The player may press the visible Guard button on the very tick a
    // wall breaks sight. Never reinterpret a held block as a new jump.
    if((fight||wasGuardOffered)&&control.handbrake)guardLatch=true;
    s.guarding=!!(fight&&control.handbrake);
    if(s.guarding&&p)p.gesture=null;
    held=s.guarding?held+dt:0;
    if(guardLatch)control.handbrake=false;
    if(p){
      if(p.salute){
        p.salute.t+=dt;
        if(p.salute.t>.864||busy||p.gesture||fight||p.reaction||p.airborne||p.swim)p.salute=null;
      }
      if(p.gesture){
        const g=p.gesture;
        g.t+=dt;
        if(g.t>=g.duration||busy||p.speed>2.21||p.reaction||p.airborne||p.swim||fight&&!s.rival.defending.peace)p.gesture=null;
        else p.yaw=smoothTurn(p.yaw,headingTo(p,g.target),12,dt);
      }
      if(fight){
        const w=s.rival,heading=headingTo(p,w);
        const front=control.gas-control.brake,side=control.steer;
        const a=p.stance??={steps:0,gait:0,brace:0,cover:0};
        a.cover=approach(a.cover,s.guarding?1:0,22,dt);
        a.brace=max(0,a.brace-dt);
        a.gait=approach(a.gait,clamp(p.speed/1.02),16,dt);
        a.steps=(a.steps+p.speed*dt*TAU/1.238)%TAU;
        if(abs(front)+abs(side)>.15)a.direction=abs(front)>abs(side)?Math.sign(front):2*Math.sign(side);
        if(s.guarding)p.crouch=false;
        const grip=s.guarding?.459:.779;
        control.fast=false;
        control.gas*=grip*clamp((range2D(p,w)-.86)*4.1);
        control.brake*=grip;control.steer*=grip;
        control.facing=heading;
      }else p.stance=null;
    }
    for(const w of involved)advance(p,w,dt);
    if(!s.rival||fleeing||s.rival.defending?.blind>0){
      s.rival=null;s.guarding=false;
      if(p)p.stance=null;
    }
  }
  return {step,release,bump,leave,apologize,taunt,hit,guarded,resist,challenge,recognize,
    lesson,stopLesson,touchGloves,
    opening:w=>w!=null&&opening===w};
}
