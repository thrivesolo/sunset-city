'use strict';
// Create a list of usable seats from the same transforms as the furniture.
// Benches keep the exact fixture reference. A bench that gets knocked over
// is no longer offered until the city is reset.
function citySeats(objects,props,guests){
  const bases=new Map(props.filter(b=>b.fixture==='bench').map(b=>[b.index,b]));
  const seats=[];
  function place(o,u,v,y,angle,kind,name,pose,extra={}){
    const x=o.x+cos(o.a)*u+sin(o.a)*v,z=o.z+cos(o.a)*v-sin(o.a)*u;
    const q={x,z,y:o.y+y,yaw:angle-o.a,kind,name,pose,...extra};
    if(!guests.some(c=>abs(c.y-q.y)<1&&range2D(c,q)<.536))seats.push(q);
    return q;
  }
  let shops=0;
  for(const [id,o] of objects.entries()){
    if(bases.has(id)){
      const b=bases.get(id);
      const area=abs(o.z-144)<21&&abs(o.x+144)<21?'Lagoon Park':o.x>18?'Promenade':street(o.x,o.z);
      place(o,0,.046,.081,PI,'bench',area,'observe',{fixture:b});
    }else if(o.g.room){
      const r=o.g.room;
      const meal=r.kind==='diner';
      for(const q of r.seats)place(o,q.x,q.z,q.y,q.yaw,q.kind,r.title,
        meal?'dine':'observe',{side:q.side,drink:meal,inside:r.kind});
    }else if(o.g.parasol){
      for(const s of [-1,1])place(o,s*1.03,.017,.04,PI,'lounge','Coral Beach','rest');
    }else if(o.g.dining){
      const ocean=o.g.dining==='terrace';
      const lot=objects.find(k=>k.g.front&&range2D(k,o)<22&&k.g.front.style==='shop');
      const name=ocean?'Ocean Drive':lot?.g.front.name||'Sidewalk café';
      const chosen=++shops%2?1:-1;
      for(const s of [-1,1]){
        const q=place(o,ocean?0:s*.977,ocean?.825*s:0,ocean?0:.081,ocean?(s===1?0:PI):-s*PI/2,
          'cafe',name,'dine',{side:s,drink:true});
        if(!ocean&&shops%3===1&&s===chosen&&seats.at(-1)===q){
          seats.pop();
          guests.push({...q,seed:13+shops%9,perch:true});
        }
      }
    }
  }
  return seats;
}

function nearestSeat(seats,physics,p,radius=1.703){
  if(!p||p.airborne||p.pool||p.swim)return;
  let best;
  for(const q of seats){
    if(abs(p.x-q.x)>radius||abs(p.z-q.z)>radius||abs(p.y-q.y)>1.01)continue;
    if(q.fixture&&!physics.active(q.fixture))continue;
    if(q.inside&&!physics.inside?.(p,q.inside))continue;
    const d=range2D(p,q);
    if(d<radius){radius=d;best=q}
  }
  return best;
}

// A shared seated camera and interaction are used at the rooftop bar,
// outside cafés, on the promenade and by the park fountains.
function seatedRest(s,physics,sound){
  function start(seat,p){
    const origin={x:p.x,y:p.y,z:p.z,yaw:p.yaw};
    const {x,y,z,yaw}=seat;
    resetWalker(p);Object.assign(p,{x,y,z,yaw,perch:seat});
    s.offset=s.tilt=0;
    const angle=seat.kind==='bar'?(seat.z<58?-1.043:1.117):seat.drink?1.325*seat.side:seat.pose==='rest'?.918:.167;
    return {seat,origin,angle,leaveLabel:'Stand up',wait:true,first:false,sip:0,skip:false,
      lock:true,age:0,exit:seat.name,name:seat.name};
  }
  function action(v,p,key){
    if(key==='KeyC'){s.offset=s.tilt=0;v.first=!v.first}
    if(key==='KeyX'&&!v.sip&&v.seat.drink){
      v.sip=.001;v.first=false;sound.drink?.('glass');
    }
  }
  function step(v,p,dt,input){
    const q=v.seat;
    if(q.fixture&&!physics.active(q.fixture)){v.leave=true;return}
    const {handbrake,gas,brake,steer}=input;
    v.age+=dt;
    if(!handbrake)v.lock=false;
    v.skip=handbrake&&!v.lock;
    if(v.skip)s.hour=(s.hour+dt*1.314)%24;
    if(!v.wait){
      s.offset+=steer*dt*1.34;
      s.tilt=clamp(s.tilt+(gas-brake)*dt*.71,-.733,.82);
    }else if(abs(steer)+abs(gas-brake)<.12)v.wait=false;
    if(v.sip){
      const old=v.sip;v.sip+=dt/2.786;
      if(old<.416&&v.sip>=.416)sound.drink?.('sip');
      if(v.sip>=1){sound.drink?.('glass');v.sip=0}
    }
  }
  function leave(v,p){
    const q=v.seat;
    const clear=(x,z)=>{
      if(!physics.clear(x,z,.326,v.origin.y))return false;
      for(const c of s.roster.concat(s.pursuit)){
        if(abs(c.y-p.y)<2.12&&bodyContact({x,z},c,.371))return false;
      }
      return true;
    };
    let {x,z}=v.origin;
    // After sliding off a high stool the resting heel can be a few
    // millimetres inside the standing clearance. Back up into the aisle.
    if(q.inside&&!clear(x,z)){
      const angle=atan2(x-q.x,z-q.z);
      for(let i=1;i<=5;i++){
        const u=x+sin(angle)*.064*i,w=z+cos(angle)*.064*i;
        if(clear(u,w)){x=u;z=w;break}
      }
    }
    if(!clear(x,z))search:for(let d of [1.13,1.61,2.381,3.454,4.953]){
      for(let j=0;j<16;j++){
        const a=q.yaw+TAU*j/16,u=q.x+d*sin(a),w=q.z-d*cos(a);
        if(clear(u,w)){x=u;z=w;break search}
      }
    }
    p.x=x;p.z=z;p.y=physics.elevation(x,z);p.yaw=q.yaw;p.perch=null;
    s.offset=s.tilt=0;
  }
  function camera(v,p,aspect,photo){
    const seat=v.seat,short=seat.pose==='rest',first=v.first&&!photo;
    const yaw=photo?photo.yaw:p.yaw+(first?0:v.angle)+s.offset;
    const tilt=photo?photo.tilt:s.tilt-(first?.078:.139);
    const wide=clamp(1.421-aspect),height=p.y+(short?.64:.906);
    const subject=[p.x,height,p.z];
    const n=photo?photo.distance:seat.drink?2.23+wide*.541:3.24+wide*.426;
    const dy=clamp(-Math.tan(clamp(tilt,-1.05,.811))+(photo?photo.height/n:.079),(.49+p.y-height)/n,1.574);
    const dx=-sin(yaw),dz=cos(yaw);
    // Ignore the chair's own back and the lip of a café table.
    const rise=short?.376:seat.kind==='bar'?.484:seat.drink?.279:.139;
    const d=first?0:physics.cameraDistance(p.x,height+rise,p.z,dx,dy-rise/n,dz,n);
    const eyeHeight=p.y+(short?.978:1.297);
    if(d<.561)return {pos:[p.x,eyeHeight,p.z],yaw:first||photo?yaw:p.yaw+s.offset,pitch:clamp(tilt,-1.097,.89),subject,fov:1.215,
      hideSubject:true,speed:0};
    return {pos:[p.x+d*dx,height+d*dy,p.z+d*dz],yaw,pitch:-Math.atan(dy),subject,
      fov:photo?photo.fov:.976+wide*.232,hideSubject:false,speed:0};
  }
  return {start,action,step,leave,camera};
}

function takeSeat(s,city,physics,sound,vehicle){
  const service=seatedRest(s,physics,sound);
  let seat;
  function near(p){
    seat=nearestSeat(city.seats,physics,p,s.inside?.kind==='diner'?2.049:1.703);
    if(!seat||vehicle())return false;
    destination.label=seat.kind==='sofa'?'Sit in lounge':seat.kind==='counter'?'Take a stool':seat.kind==='booth'?'Take a booth':seat.drink?'Sit at table':seat.pose==='rest'?'Use lounger':'Sit on bench';
    return true;
  }
  const destination={...service,near,kind:'seat',start:p=>service.start(seat,p)};
  return destination;
}
function seatedModel(v,p,human,time){
  const pose=v.sip?(v.seat.inside==='diner'?'malt':'sip'):v.seat.pose;
  const phase=v.sip?v.sip*TAU:pose==='rest'?0:time*.831;
  if(v.age<.587&&!v.sip&&pose!=='rest'){
    const k=ease01(v.age/.587),a=v.origin;
    const actor=Object.create(p);
    actor.x=mix(a.x,p.x,k);actor.z=mix(a.z,p.z,k);
    actor.settling=ease01((k-.08)/.92);
    const yaw=a.yaw+nearAngle(a.yaw,p.yaw)*ease01(k*1.67);
    human(actor,0,yaw,phase,0,mix(a.y,p.y,k)+.046*sin(k*PI),pose);
  }else human(p,0,p.yaw,phase,0,p.y,pose);
}
