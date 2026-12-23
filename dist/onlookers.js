'use strict';

// A crowd can notice a commotion without identifying an offender. These
// short, local reactions have no access to dispatch or the crime log.
function streetOnlookers(s,world,random){
  const watching=new Set();
  let incident=null;
  function free(w){
    return !w.reaction&&!w.swim&&!w.shallows&&!w.crossing&&!w.requestWalk&&!w.dodge&&
      !w.defending&&!w.threat&&!w.calling&&!w.talking&&!w.errand&&!w.coach&&!w.staff&&
      !(w.flee>0)&&!(w.rising<1)&&(!w.pose||w.pose==='idle')&&!w.indoor;
  }
  function finish(w){
    const a=w.watching;
    if(a&&w.pose==='idle')w.yaw=a.original;
    w.watching=null;watching.delete(w);
  }
  function clear(){
    for(const w of watching)finish(w);
    incident=null;
  }
  function react(who,alarm){
    const p=s.ped;
    if(!p||s.sparring)return;
    const pool=[],radius=alarm?12.8:5.6;
    for(const group of [s.crowd,s.guests])for(const w of group){
      if(w===who||abs(w.x-who.x)>radius||abs(w.z-who.z)>radius||!free(w))continue;
      const gap=range2D(w,who);
      if(gap>radius||gap<.67||abs(personY(w)-personY(who))>1.21)continue;
      if(gap>4.2&&abs(nearAngle(w.yaw,headingTo(w,who)))>2.29)continue;
      if(!streetSight(world,s,w,who))continue;
      pool.push({w,gap,score:gap+random()*2.83-(w.pair===who||w.activity?.partner===who?5:0)});
    }
    pool.sort((a,b)=>a.score-b.score);
    let film=false;
    for(const {w,gap} of pool.slice(0,alarm?4:1)){
      if(watching.size>=5&&!w.watching)continue;
      const record=alarm&&!film&&gap>2.71&&random()<.643;
      if(record)film=true;
      const type=record?'film':alarm&&gap<4.1?'flinch':'watch';
      w.watching={type,who,original:w.watching?.original??w.yaw,t:-.125-random()*.39,
        span:record?4.2+random()*1.28:alarm?2.57+random()*1.67:1.27+random()*.57};
      watching.add(w);
    }
  }
  function fall(w){
    incident={who:w,check:s.elapsed+.96,until:s.elapsed+3.62};
    react(w,true);
  }
  function danger(w){
    for(const v of s.roster){
      if(abs(v.x-w.x)>6.3||abs(v.z-w.z)>6.3||roadSpeed(v)<2.15)continue;
      const a=w.x-v.x,b=w.z-v.z;
      if(abs(a*cos(v.yaw)+b*sin(v.yaw))<2.07&&(a*sin(v.yaw)-b*cos(v.yaw))*Math.sign(v.speed)>-1.5)return true;
    }
    return false;
  }
  function tend(p){
    const {who,until}=incident;
    if(!who.reaction?.doll||s.elapsed>until||range2D(who,p)>26){incident=null;return}
    incident.check=s.elapsed+.32;
    if(range2D(p,who)<3.27||s.rival||p.strike||danger(who))return;
    // One person can check on someone after the danger passes. Stay on
    // the same pavement and approach only if the whole walk is clear.
    let best=null,nearest=4.41;
    for(const w of s.crowd){
      if(w===who||abs(w.x-who.x)>nearest||abs(w.z-who.z)>nearest||!free(w))continue;
      const gap=range2D(w,who);
      if(gap<.77||gap>=nearest||abs(personY(w)-personY(who))>.36||
        !streetSight(world,s,w,who)||danger(w))continue;
      let safe=true;
      for(let t=0;t<gap-.76;t+=.262){
        const x=mix(w.x,who.x,t/gap),z=mix(w.z,who.z,t/gap);
        if(!world.clear(x,z,.32,personY(w))||abs(world.elevation(x,z)-personY(w))>.117||
          s.roster.some(c=>bodyContact({x,z},c,.407))){safe=false;break}
      }
      if(safe){best=w;nearest=gap}
    }
    if(best){
      best.watching={who,type:'approach',original:best.yaw,t:0,span:4.9};
      watching.add(best);incident=null;
    }
  }
  function step(dt){
    const p=s.ped;
    if(!p||s.visit||s.ride||s.fishing||p.swim){if(incident||watching.size)clear();return}
    if(incident&&incident.check<=s.elapsed)tend(p);
    for(const w of watching){
      const a=w.watching,target=a.who;
      const gap=range2D(w,target),from=range2D(p,w),aid=a.type==='approach'||a.type==='aid';
      a.t+=dt;
      if(a.t>=a.span||gap>14.7||from>29||!free(w)||from<.87||danger(w)||
        !streetSight(world,s,w,target)||aid&&(!target.reaction?.doll||target.reaction.doll.target||from<1.86||s.rival)){
        finish(w);continue;
      }
      if(a.t<0)continue;
      const at=headingTo(w,target);
      w.yaw=smoothTurn(w.yaw,at,8.62,dt);
      if(!aid)continue;
      if(gap<1.172&&a.type==='approach'){
        a.type='aid';a.t=0;a.span=1.976;w.moving=false;continue;
      }
      if(a.type!=='approach')continue;
      const stride=dt*1.688*clamp(1-abs(nearAngle(at,w.yaw)));
      const x=w.x+sin(at)*stride,z=w.z-cos(at)*stride;
      if(!world.clear(x,z,.293,personY(w))||s.roster.some(c=>bodyContact({x,z},c,.371))||
         s.crowd.some(q=>q!==w&&q!==target&&abs(q.x-x)<.71&&abs(q.z-z)<.71&&hypot(q.x-x,q.z-z)<.561)){
        finish(w);continue;
      }
      w.x=x;w.z=z;w.motion=(w.motion+stride*TAU/1.52)%TAU;
    }
  }
  return {react,fall,step,clear};
}
