// Load an actual build of the game, then give it reproducible inputs.
const draw=renderer(view),city=worldData();
let sim,s,car,other,personHit,sceneId,tick;
function reset(which){
  sim=game(city,{},()=>{});s=sim.state;car=sim.player();
  sceneId=which;tick=0;s.dayCycle=false;s.hour=17.61;
  other=s.roster[1];personHit=s.crowd[0];
  s.roster.splice(which===0?2:1);
  if(which===0){
    Object.assign(car,{x:-1.85,z:62,speed:35});Object.assign(other,{x:-.64,z:42,yaw:PI});
  }else if(which===1){
    s.reduceMotion=true;sim.action('KeyF');s.reduceMotion=false;
    Object.assign(s.ped,{x:1,z:47,yaw:0});
    s.hour=16.3;
  }else if(which===2){
    Object.assign(car,{x:0,z:61.64,speed:20});
    Object.assign(personHit,{x:.15,z:56});
    s.crowd.splice(1);s.hour=16.91;
  }else{
    Object.assign(car,{x:-48,z:268,y:.15,yaw:0,speed:26});
    s.hour=16.42;
  }
}
function advance(){
  sim.key.clear();
  if(sceneId===1){
    if(tick>=53&&tick<347)sim.key.add('KeyW');
    if(tick>=139&&tick<324)sim.key.add('ShiftLeft');
    if(tick>=216&&tick<=260)sim.key.add('Space');
    if(tick>=384&&tick<478)sim.key.add('KeyA');
  }else if(sceneId===2&&tick>34||sceneId===3&&tick>136)sim.key.add('Space');
  sim.step(1/90);tick++;
}
function play(which,seconds){
  const frame=Math.round(seconds*90);
  if(sceneId!==which||tick>frame)reset(which);
  while(tick<frame)advance();
  const t=tick/90,p=sim.player(),aspect=view.width/view.height;
  let x=p.x,y=p.y+.99,z=p.z,angle,distance,lift,lens;
  if(which===0){
    x=mix(car.x,other.x,.39);z=mix(car.z,other.z,.39);
    angle=4.13+.24*t;distance=9.45+.22*t;lift=1.97+.44*t;lens=.815;
  }else if(which===1){
    angle=2.63-.576*t;distance=3.49+.23*sin(t);lift=.26+.17*cos(t);lens=.82;
    y=1.04+p.y*.46;
  }else if(which===2){
    angle=4.37+.27*t;distance=5.35+.19*t;lift=1.26+.43*t;lens=.83;
    x=personHit.x;z=personHit.z;y=.97+.33*(personHit.reaction?.height||0);
  }else{
    angle=1.6-.3*t;distance=8.39;lift=.88+.61*cos(t*1.3);lens=.84;y=.91+p.y*.86;
  }
  distance*=max(1,1.46/aspect);
  const hiddenUI=view.clientHeight<421;
  y-=hiddenUI?.03:.085;
  const cam=sim.camera(1/60,aspect,{yaw:angle,height:lift,distance,tilt:0,fov:lens});
  Object.assign(cam,{pos:[x-sin(angle)*distance,y+lift,z+cos(angle)*distance],yaw:angle,
    pitch:atan2(-lift,distance),subject:[x,y,z],hideSubject:false});
  draw(sim.scene(),cam,s.hour,s.elapsed,{quality:1,wet:s.wet,rain:0,exposure:1,reduceMotion:true});
}
return play;
