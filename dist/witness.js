'use strict';

// Eye-height visibility is shared by dispatch, the street interactions and
// the little witness marker. A phone call never contains a moving target.
function personY(p){return p.y??ground(p.x,p.z)}
function vehicleWitness(p){return !!(p.kind&&roadVehicles[p.kind])}
function eyeLevel(p){
  return personY(p)+(vehicleWitness(p)?1.215:p.pose==='dine'||p.pose==='observe'?1.19:1.54-.651*(p.low||0));
}
function streetSight(physics,s,from,to,ignore=null){
  const d=range2D(from,to);
  if(d<.154)return abs(eyeLevel(from)-eyeLevel(to))<1.86;
  const dx=(to.x-from.x)/d,dz=(to.z-from.z)/d;
  const y=eyeLevel(from),dy=(eyeLevel(to)-y)/d;
  // Use a finer spacing than the thinnest shop partition plus the
  // radius of the eye ray. Includes low walls, stairs and bridge decks.
  for(let k=.184;k<d-.102;k+=.216){
    const x=from.x+dx*k,z=from.z+dz*k,h=y+k*dy;
    if(ground(x,z)>h+.02||!physics.clear(x,z,.074,h,true))return false;
  }
  // The roof of a car is an oriented rectangle. Test the interval where
  // the ray passes through it. Looking over a bonnet is still possible.
  for(const list of [s.roster,s.pursuit])if(list)for(const c of list){
    if(c===from||c===to||c===ignore||c.kind==='bike'||!c.kind||c.kind==='boat')continue;
    const a=c.x-from.x,b=c.z-from.z;
    if(abs(a)>d+2.4||abs(b)>d+2.4||abs(a*dz-b*dx)>2.54)continue;
    const t=a*dx+b*dz;
    if(t< -2.3||t>d+2.3)continue;
    const sn=sin(c.yaw),cs=cos(c.yaw);
    const height=vehicleRoof(c);
    const floorY=personY(c);
    for(let k=max(.111,t-2.421);k<min(d-.121,t+2.43);k+=.24){
      const rx=dx*k-a,rz=dz*k-b;
      if(abs(rx*cs+rz*sn)>.91)continue;
      const l=rx*sn-rz*cs;
      if(abs(l)>2.11)continue;
      const h=y+dy*k-floorY;
      if(h>.083&&h<(abs(l+.13)<1.276||c.kind==='van'&&l<0?height:hoodHeight(c)))return false;
    }
  }
  return true;
}
function observesCrime(physics,s,watcher,target,police=false,ignore=null){
  if(!watcher||watcher.reaction||watcher.overturned||watcher.swim||watcher.dodge>0||target.swim)return false;
  const d=range2D(watcher,target),car=vehicleWitness(watcher);
  const night=s.hour<6||s.hour>19;
  const radius=(police?56:car?23:18)*(night?.69:1)*(1-s.rain*.29)
    *(target.kind?1.23:target.low>.56?.64:1);
  if(d>radius||abs(eyeLevel(watcher)-eyeLevel(target))>min(8,2.3+d*.41))return false;
  const face=watcher.yaw+(watcher.look||0);
  const cone=(police?1.098:car?.953:1.263)+clamp(1-d/6)*.391;
  if(d>.44&&abs(nearAngle(face,headingTo(watcher,target)))>cone)return false;
  return streetSight(physics,s,watcher,target,ignore);
}

const incidentTypes={
  collision:{name:'Hit and run',value:1},
  hit:{name:'Pedestrian struck',value:1},
  theft:{name:'Vehicle taken',value:1},
  breakin:{name:'Car break-in',value:1},
  assault:{name:'Assault',value:1},
  mug:{name:'Street robbery',value:1},
  shoplift:{name:'Shoplifting',value:1},
  parcel:{name:'Parcel stolen',value:1},
  till:{name:'Store robbery',value:2}
};
function witnessSystem(s,physics,patrol,random,sound,notify){
  const waiting=[],known=new WeakMap();
  let cooldown=-1;
  s.call=null;
  const isDriver=vehicleWitness;
  const mobile=w=>!isDriver(w)&&!w.staff&&!w.pose;
  function release(call){
    if(!call)return;
    const w=call.witness;
    if(w.calling===call){
      w.calling=null;
      if(mobile(w)&&!w.reaction){
        w.flee=max(2.71,w.flee||0);w.wait=0;
        if(!w.crossing)w.dir=w.z>=call.note.z?1:-1;
      }
    }
    if(s.call===call)s.call=null;
  }
  function clear(){
    release(s.call);waiting.length=0;
  }
  function start(call){
    const w=call.witness;
    s.call=w.calling=call;
    if(mobile(w)){w.wait=w.flee=w.dodge=0;w.hello=0;w.talking=false}
  }
  function available(w){
    return !w.reaction&&!w.threat&&!w.defending&&!w.overturned&&!w.dodge&&!w.swim&&
      (isDriver(w)?w.route&&s.roster.includes(w):
        s.crowd.includes(w)||s.guests.includes(w)||s.staff.includes(w));
  }
  function react(w,p,kind){
    if(w.reaction||w.calling||w.threat||w.defending||w.staff)return;
    w.startle=1.38+random()*1.18;
    if(!mobile(w))return;
    w.talking=false;w.hello=0;w.wait=0;
    if(!w.crossing&&!w.requestWalk)w.dir=w.z>p.z?1:-1;
    if(!w.crossing&&kind!=='hit'&&range2D(w,p)<3.4&&random()<.58){
      const heading=headingTo(p,w);
      w.escapeX=sin(heading);w.escapeZ=-cos(heading);w.dodge=.55;
    }
    w.flee=max(w.flee||0,2.31+random()*3.51);
  }
  function policeWitness(p,victim){
    let unit=null,best=Infinity;
    for(const list of [s.roster,s.pursuit])for(const car of list){
      if(!car.bar||car.overturned)continue;
      const w=car.walker||car,d=range2D(p,w);
      if(d>=best)continue;
      if(car===victim||w===victim||observesCrime(physics,s,w,p,true)){
        best=d;unit=car;
      }
    }
    return unit;
  }
  function record(kind,p,victim=null){
    if(s.practice||s.ride||!incidentTypes[kind])return;
    const type=incidentTypes[kind];
    const unit=policeWitness(p,victim);
    // Coalesce a pile-up or two hits in one combo. A second witness can
    // still see the next blow even if the first was completely hidden.
    const repeated=s.elapsed<cooldown&&kind===s.incident?.kind;
    const note={x:p.x,z:p.z,y:personY(p),yaw:p.yaw,foot:!p.kind,
      vehicle:p.kind?p:null,kind,name:type.name,value:type.value,time:s.elapsed};
    s.incident={kind,time:s.elapsed,observed:!!unit};
    cooldown=s.elapsed+.93;
    if(unit){
      clear();patrol.dispatch(note,unit,repeated);
    }
    const options=[];
    function consider(w,own=false){
      if(w===p||w.bar||w.swim||w.pose==='rest'||w.pose==='swim')return;
      if(!own&&!observesCrime(physics,s,w,p,false))return;
      // The person hit by a car may be unconscious and facing away.
      // A victim is only an eyewitness if they could identify the act.
      if(own&&kind==='hit')return;
      s.incident.observed=true;
      if(w.calling){
        if(note.value>=w.calling.note.value)w.calling.note=note;
        return;
      }
      if(!unit&&!w.defending&&(!w.reaction||own)&&!w.crossing&&(!isDriver(w)||w.route)){
        // Stable disposition per session. The distance and the seriousness
        // of the offence both influence the choice to call rather than run.
        if(!known.has(w))known.set(w,random());
        const resolve=known.get(w),d=range2D(w,p);
        const chance=w.staff||own&&kind!=='assault'?1:
          .83+.12*(type.value-1)-min(.49,.017*d)-(isDriver(w)?.163:0)-(own?.23:0);
        if(resolve<chance){
          const wait=own?kind==='till'?2.36:kind==='mug'?1.41:.86:0;
          const duration=(isDriver(w)?4.27:w.staff?2.73:3.12)+random()*1.39;
          const score=(own?5:0)+(isDriver(w)?7:0)+resolve*3+d*.32;
          options.push({witness:w,note,duration,score,after:s.elapsed+wait,elapsed:0,
            title:w.staff?'Clerk calling':isDriver(w)?'Driver calling':'Witness calling'});
          return;
        }
      }
      if(!isDriver(w)&&!own)react(w,p,kind);
    }
    for(const group of [s.crowd,s.guests,s.staff,s.roster])for(const w of group){
      if(w===victim||abs(w.x-p.x)>33||abs(w.z-p.z)>33)continue;
      if(isDriver(w)&&!w.route)continue;
      consider(w);
    }
    if(victim&&!victim.bar&&(!isDriver(victim)||victim.route))consider(victim,true);
    if(unit)return;
    options.sort((a,b)=>a.score-b.score);
    for(const call of options){
      const w=call.witness;
      if(waiting.some(q=>q.witness===w))continue;
      if(!s.call&&call.after<=s.elapsed&&available(w))start(call);
      else{
        if(waiting.length<3)waiting.push(call);
        if(w!==victim&&!isDriver(w))react(w,p,kind);
      }
    }
  }
  function step(dt){
    if(!s.call&&!waiting.length)return;
    const call=s.call;
    if(call){
      const w=call.witness;
      if(!available(w))release(call);
      else{
        call.elapsed+=dt;
        if(mobile(w)){
          w.yaw=smoothTurn(w.yaw,headingTo(w,call.note),3.3,dt);
          w.look=0;
        }
        if(call.elapsed>=call.duration){
          clear();patrol.dispatch(call.note,null,false);
        }
        return;
      }
    }
    // An alternate caller has to have seen the same incident. Nobody
    // outside the original view can inherit an interrupted report.
    for(let i=0;i<waiting.length;i++){
      const q=waiting[i],w=q.witness;
      if(s.elapsed-q.note.time>9||w.reaction?.action==='impact'){
        waiting.splice(i--,1);continue;
      }
      if(s.elapsed<q.after||!available(w)||w.crossing)continue;
      waiting.splice(i,1);start(q);break;
    }
  }
  return {record,step,clear,get pending(){return !!s.call||!!waiting.length}};
}

// Small amber handset above the actual caller. Drawn in the normal depth
// pass, so a wall can conceal it just as it conceals the person.
function phoneBeacon(g){
  const gold='!#ffc04e',ink='#132332';
  g.rod([0,0,-.026],[0,0,.01],.186,.186,gold,24);
  g.rod([0,0,.01],[0,0,.018],.153,.153,ink,24);
  const a=[[-.085,.082],[-.067,.014],[-.014,-.045],[.062,-.089]];
  for(let i=1;i<a.length;i++)g.rod([...a[i-1],.034],[...a[i],.034],.021,.021,gold,6);
  g.box(-.068,.061,.035,.073,.071,.044,gold);
  g.box(.067,-.066,.035,.069,.071,.044,gold);
  for(const d of [.061,.107])for(let j=0;j<6;j++){
    const p=k=>[d*cos(k*.2618),d*sin(k*.2618),.03];
    g.rod(p(j),p(j+1),.009,.009,gold,4);
  }
}
