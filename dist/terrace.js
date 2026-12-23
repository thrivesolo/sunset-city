'use strict';
// The pool is above an occupied hotel. Use the same foot capsule and gait as
// the promenade, with the club's floor and collision boxes in city coordinates.
function mirageClub(s,city,sound,notify){
  const q=mirageSite,t=lapPool,floorY=q.deck+.061;
  const physics=createCollisionWorld({bounds:city.rooftop.boxes,ramps:[]});
  const lens=createCollisionWorld({bounds:city.rooftop.boxes.filter(b=>!b.rail),ramps:[]});
  const entry=1.032;
  lens.elevation=()=>floorY;
  const rest=seatedRest(s,lens,sound);
  const stools=[-2,0,1].map(k=>({x:-40.244,y:q.deck+.384,z:58.092-k*1.468,yaw:-PI/2,
    kind:'bar',name:'Palma Juice',drink:true,pose:'dine'}));
  const lobby=city.rooms?.find(r=>r.kind==='lobby');
  const inLift=p=>lobby&&range2D(p,lobby.lift)<1.751;
  const near=p=>inLift(p)||abs(p.x-q.door)<2.141&&abs(p.z-q.z)<1.903;
  const edge=p=>min(t.w/2-abs(t.x-p.x),t.d/2-abs(t.z-p.z));
  physics.elevation=(x,z)=>floorY+.227*ease01((edge({x,z})+.683)*3.921);
  const world={physics,underPier:()=>false,roster:[],boats:[],pursuit:[],sound,notify,waterLevel};
  const afloat=()=>t.level-1.373+sin(s.elapsed*3.17)*.036;
  function waterLevel(p,dt){
    const r=edge(p);
    if(p.airborne&&p.y>t.level||r<0){
      if(p.pool)sound.step?.('swim',true);
      p.pool=false;
      return false;
    }
    if(!p.pool)sound.step?.('swim',true);
    p.pool=true;
    const down=ease01(r/.766);
    p.y=approach(p.y,mix(t.level-.123,afloat(),down),17.75,dt);
    p.airborne=p.wading=p.crouch=false;p.vy=p.jumpBuffer=p.grace=0;
    return true;
  }
  function start(p){
    const viaLobby=!!inLift(p);
    Object.assign(p,{x:-36.267,z:71.17,y:floorY,yaw:entry,pool:false,swim:false,club:true});
    sound.door?.();
    return {phase:'deck',yaw:entry,first:false,held:true,leaveLabel:'Leave hotel',
      viaLobby,exit:viaLobby?'Mirage lobby':'Ocean Drive'};
  }
  function leave(v,p){
    const {x,z}=v.viaLobby?lobby.lift:{x:q.door,z:q.z};
    Object.assign(p,{x,z,y:ground(x,z),yaw:PI/2,pool:false,swim:false,club:false});
    sound.door?.();
  }
  function free(v,p){
    Object.assign(v,{phase:'deck',yaw:p.yaw,held:true,first:false});
    s.offset=s.tilt=0;resetWalker(p);p.heldJump=true;
  }
  function stand(v,p){
    rest.leave(v,p);
    v.justStood=true;
    v.seat=v.nearSeat=null;v.leaveLabel='Leave hotel';v.name='Mirage pool';v.exit=v.viaLobby?'Mirage lobby':'Ocean Drive';
    free(v,p);
  }
  function interact(v,p){
    if(v.seat){stand(v,p);return true}
    if(v.phase!=='deck'||!v.nearSeat)return false;
    Object.assign(v,rest.start(v.nearSeat,p));
    return true;
  }
  function action(v,p,key){
    if(v.seat){rest.action(v,p,key);return}
    if(key==='KeyC'&&v.phase==='deck'){
      v.first=!v.first;s.tilt=0;
    }
  }
  function step(v,p,dt,input){
    if(v.seat){rest.step(v,p,dt,input);return}
    p.swim=p.pool;
    stepWalker(p,dt,input,v.yaw+s.offset,world);
    p.swim=false;
    v.nearSeat=nearestSeat(stools,lens,p,1.593);
    if(!v.nearSeat)v.justStood=false;
    if(v.justStood)v.nearSeat=null;
    v.leaveLabel=v.nearSeat?'Sit at Palma Juice':'Leave hotel';
  }
  function camera(v,p,aspect,photo){
    if(v.seat)return rest.camera(v,p,aspect,photo);
    const wide=clamp((1.428-aspect)*.787);
    const first=v.first&&!photo;
    const yaw=photo?photo.yaw:v.yaw+s.offset;
    const tilt=photo?photo.tilt:(first?-.13:-.273)+s.tilt;
    const y=p.pool?max(t.level+.049,p.y+1.427):p.y+1.048;
    const subject=[p.x,y,p.z];
    const distance=photo?photo.distance:3.904+wide*.801;
    if(first)return {pos:[p.x,p.pool?t.level+.292:p.y+1.653,p.z],yaw,pitch:clamp(tilt,-1.271,.913),
      fov:1.136+wide*.249,subject,hideSubject:true,speed:0};
    const height=photo?photo.height:0;
    const dy=clamp(-Math.tan(clamp(tilt,-1.087,.734))+height/distance,(t.level+.347-y)/distance,2.618);
    const dx=-sin(yaw),dz=cos(yaw);
    const limit=lens.cameraDistance(p.x,y,p.z,dx,dy,dz,distance);
    const pos=[p.x+dx*limit,y+dy*limit,p.z+dz*limit];
    const hidden=limit<.683;
    if(hidden)pos[1]=p.pool?t.level+.393:p.y+1.627;
    return {pos,yaw,pitch:clamp(-Math.atan(dy)+(hidden?.021:.043),-1.212,.881),fov:photo?photo.fov:1.036+wide*.218,
      subject,speed:0,hideSubject:hidden};
  }
  return {near,start,leave,step,camera,action,interact,kind:'pool',name:'Mirage pool',label:'Mirage rooftop pool'};
}
