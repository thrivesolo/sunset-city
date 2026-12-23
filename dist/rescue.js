'use strict';
// Coast Watch. Start a call from open water. Both legs are checked against
// the navigating hull's water graph before the call is offered.
const coastCalls=[
  ['Lost board','Mika',4,162,20,'Coral Beach',64,78],
  ['Broken paddle','Dani',6,207,-186,'North Beach',62,-124],
  ['Outer reef','Tomas',3,261,234,'South Palms',66,282],
  ['North buoy','Anya',5,185,-348,'Sundial Pier',111,-61],
  ['Strong current','Jacques',1,93,362,'Coral Beach',65,144],
  ['Canal crossing','Ash',8,-483,111,'West Marina',-422,-88],
  ['Night ferry','Jin',3,-459,-119,'Port Azure',-525,79],
  ['Under the span','Kai',7,-485,-34,'Marina Steps',-421,73],
  ['Seaplane inlet','Paz',2,-473,333,'Azure Field',-559,338],
  ['Headland','Jules',4,-483,-356,'Port Azure',-557,-340],
  ['Trade winds','Mira',5,-867,194,'Pilot Bay',-821,74],
  ['West shoal','Toni',6,-851,-156,'West Quay',-825,-227]
];
function coastWatch(state,navigation,setWaypoint,sound,notify,fx){
  const water=navigation.sea;
  function offers(){
    const b=state.vehicle;
    if(!b||b.kind!=='boat'||b.flight||state.trip||state.heat||state.rescue)return [];
    const list=[];
    coastCalls.forEach(([name,rider,seed,x,z,landing,tx,tz],id)=>{
      const caller={x,z,name,marine:true,swim:true},to={id,x:tx,z:tz,name:landing,marine:true};
      if(range2D(b,caller)<38)return;
      if(state.boats.some(o=>!o.crew&&o!==b&&overlapsHull(o,x,z,2)))return;
      const out=water.path(b,caller),back=water.path(caller,to);
      if(!out||!back)return;
      const length=pathLength(out)+pathLength(back);
      const targetTime=32+length/(b.spec===craftSpecs.kestrel?11.38:9.2);
      const fare=round(27+length*.123);
      list.push({caller,to,seed,rider,length,fare,bonus:round(fare*.68),targetTime});
    });
    return list.sort((a,b)=>a.length-b.length).slice(0,3);
  }
  function accept(id){
    const call=offers().find(q=>q.to.id===id);
    if(!call)return false;
    state.rescue={...call,stage:'locate',backup:state.waypoint,boat:state.vehicle,marker:call.caller,
      elapsed:0,flare:0,view:0,side:0,approach:false,ready:false,transfer:0,safety:1,caution:0};
    state.started=true;state.receipt=null;
    setWaypoint(call.caller);sound.cue?.('go');return true;
  }
  function cancel(message='Rescue handed to another crew'){
    const r=state.rescue;
    if(!r)return;
    state.rescue=null;setWaypoint(r.backup);
    if(message)notify(message);
  }
  function complete(r){
    const prompt=clamp(1-max(0,r.elapsed-r.targetTime)/r.targetTime);
    const tip=round(r.bonus*r.safety*prompt),total=r.fare+tip;
    state.profile.rescues++;state.profile.rescuePay+=total;changeCash(state,total);
    state.profile.cleanRescues+=+(r.safety>.96);
    state.receipt={rescue:true,rider:r.rider,rating:r.safety,total,base:r.fare,tip,ttl:5.28};
    state.skill.dirty=true;
    cancel('');sound.cue?.('best');
    if(state.profile.rescues===1)notify('New garage paint · Rescue Orange');
  }
  function impact(force){
    const r=state.rescue;
    if(!r||force<2.4)return;
    r.safety=clamp(r.safety-clamp(force/38,.059,.329));
    r.caution=2.8;
  }
  function interact(){
    const r=state.rescue;
    if(!r||r.transfer)return;
    if(!r.approach){notify('Follow the rescue route · End the call in Coast Watch');return}
    if(!r.ready){notify('Slow to a stop alongside');return}
    const b=state.vehicle;
    b.speed=b.lateral=b.prop=b.steer=b.yawRate=0;
    r.transfer=.001;r.ready=false;
    if(!r.side)r.side=-1;
    sound.cue?.('arrive');
  }
  function step(p,dt){
    const r=state.rescue;
    if(!r)return;
    if(r.boat!==p||state.heat){cancel();return}
    r.elapsed+=dt;r.caution=max(0,r.caution-dt);
    const locate=r.stage==='locate',h=r.marker;
    if(locate&&!r.transfer){
      // Let the swimmer kick clear if the skipper overshoots. Keep the
      // life ring and the navigation target together as the swimmer moves.
      const sn=sin(p.yaw),cs=cos(p.yaw),dx=h.x-p.x,dz=h.z-p.z;
      const along=dx*sn-dz*cs,lateral=dx*cs+dz*sn;
      const space=p.spec.beam+1.008;
      if(abs(along)<p.spec.length+1.141+max(0,p.speed)*.338&&abs(lateral)<space){
        const side=abs(lateral)>.08?Math.sign(lateral):r.side||-1;
        const delta=side*min(11.3*dt,space-abs(lateral));
        h.x+=delta*cs;h.z+=delta*sn;
        if(roadSpeed(p)>5.2&&r.caution<=0)impact(8);
      }
    }
    const d=range2D(p,h);
    const stopping=locate&&d<22&&roadSpeed(p)<6.3;
    if(stopping&&!r.side){
      const side=(h.x-p.x)*cos(p.yaw)+(h.z-p.z)*sin(p.yaw);
      r.side=abs(side)<.47?-1:Math.sign(side);
    }
    r.view=approach(r.view,(stopping||locate&&r.transfer)?1:0,2.81,dt);
    if(r.view<.01&&!r.transfer)r.side=0;
    r.approach=d<(locate?p.spec.length+4.58:12.47);
    r.ready=r.approach&&roadSpeed(p)<1.28&&!r.transfer;
    r.stopping=d<4+p.spec.length+roadSpeed(p)*.37+roadSpeed(p)**2/28;
    if(locate){
      r.flare-=dt;
      if(r.flare<=0&&d<174&&!r.transfer){
        r.flare=.029;
        const y=-.42+swell(h.x,h.z,state.elapsed,state.rain)+.736;
        const drift=sin(state.elapsed*3.74);
        fx.particle(h.x+.85,y,h.z+.371,1+drift*.294,2.71+sin(state.elapsed*26)*.184,drift*.295,
          -.119,.748+drift*.118,2.74,[1.473,.284,.064,.414]);
      }
    }
    if(!r.transfer)return;
    r.transfer+=dt/(locate?2.81:1.91);
    if(r.transfer<1)return;
    if(locate){
      r.stage='return';r.transfer=0;r.ready=r.stopping=r.approach=false;
      r.marker=r.to;setWaypoint(r.to);sound.cue?.('bank');
      notify(r.rider+' aboard · Return to the green buoys');
    }else complete(r);
  }
  return {offers,accept,cancel,step,impact,interact};
}
function rescueRing(g){
  for(let i=0;i<32;i++){
    const v=j=>[.518*cos(j*TAU/32),0,.517*sin(j*TAU/32)];
    g.rod(v(i),v(i+1),.079,.079,i%8<2?'#fff8e4':'%#fc531b',7);
  }
  g.rod([.44,.051,.084],[.85,.742,.371],.024,.021,'#d72624',6);
  g.ball(.85,.742,.371,.068,.094,.068,'!#ff7531',8,4);
  g.bulbs=[[.85,.742,.371,3.71,1,.267,.071,1.34]];
}
function rescueBuoy(g){
  const green='%#009d7a',rim=',#cddad6';
  g.rod([0,-.39,0],[0,.271,0],.449,.556,green,14);
  g.rod([0,.208,0],[0,.294,0],.584,.584,'#282d41',14);
  g.rod([0,.291,0],[0,.684,0],.559,.244,'#f7f4d6',14);
  g.rod([0,.49,0],[0,.639,0],.413,.318,green,14);
  for(let i=0;i<3;i++){
    const a=i*TAU/3;
    g.rod([.267*cos(a),.624,.267*sin(a)],[.113*cos(a),1.21,.113*sin(a)],.042,.033,rim,6);
  }
  g.rod([0,1.146,0],[0,1.2,0],.167,.167,'#223241',12);
  g.rod([0,1.2,0],[0,1.413,0],.119,.11,'!#37ffb9',12);
  g.rod([0,1.413,0],[0,1.455,0],.146,.132,rim,12);
  g.bulbs=[[0,1.34,0,4.1,.045,.973,.431,1.39]];
}
function drawRescue(r,p,out,getG,human,time,rain){
  const target=r.marker,approach=r.stage==='locate',t=r.transfer;
  const height=(x,z)=>-.42+swell(x,z,time,rain);
  const stop=r.to;
  for(const sign of [-1,1]){
    const x=stop.x,z=stop.z+sign*6.67;
    const marker=baseObject(getG('green can',rescueBuoy),x,z,0,height(x,z),1.82,236);
    marker.motion=[0,0,.051*cos(time*1.51+sign),.138*sin(time*1.43+sign)];
    out.push(marker);
  }
  // Hoist the swimmer to the side of the boat, then settle into the seat.
  // At the green marks the swimmer leaves for the attending shore crew.
  if(!approach&&!t)return;
  const x=approach?target.x:stop.x,z=approach?target.z:stop.z;
  const y=height(x,z);
  if(approach)out.push(baseObject(getG('safety ring',rescueRing),x,z,0,y+.031,2,213));
  if(hypot(p.x-x,p.z-z)>94)return;
  const k=approach?t:1-t,cs=cos(p.yaw),sn=sin(p.yaw);
  const small=p.spec===craftSpecs.kestrel;
  const forward=(x-p.x)*sn-(z-p.z)*cs,lateral=(x-p.x)*cs+(z-p.z)*sn;
  const side=abs(lateral)>.24?Math.sign(lateral):r.side||-1;
  const reach=p.spec.beam+.767;
  const climb=ease01((k-.392)/.281),step=ease01((k-.641)/.229),sit=ease01((k-.815)/.185);
  const fore=mix(forward,small?-.573:-6.04,ease01((k-.15)/.368));
  // Move clear of the bow first. Only cross the gunwale once the swimmer
  // has raised their knees above it. Lower into the outside passenger seat.
  const along=mix(lateral,side*reach,ease01(k/.231));
  const cross=mix(along,small?-.536:-1.06,step);
  const at={x:p.x+sn*fore+cs*cross,z:p.z-cs*fore+sn*cross,perch:true};
  const top=small?1.01:1.86;
  const standing=p.y+top+p.pitch*(-fore)-p.roll*cross;
  const level=mix(height(at.x,at.z)-1.258,standing,climb)+sin(step*PI)*.17-sit*(small?.96:1.19);
  const face=headingTo(at,p);
  const angle=face+nearAngle(face,p.yaw)*step;
  human(at,r.seed,angle,climb>.38?TAU*(1-sit):time*2.73%TAU,climb>.38?side:0,level,
    k===0?'help':climb<.382?'swim':'seat');
}
