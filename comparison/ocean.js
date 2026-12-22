// Both bundled engines receive this exact sequence of inputs, at 90 Hz.
// Camera positions are independent of the player's follow camera.
const draw=renderer(view),city=worldData();
let sim,state,car,sedan,walker,sceneId,tick;
function reset(scene){
  sim=game(city,{},()=>{});
  state=sim.state;car=sim.player();sedan=state.roster[1];walker=state.crowd[0];
  sceneId=scene;tick=0;
  state.dayCycle=false;state.hour=17.61;
  if(scene!==4){
    state.roster.splice(scene===2?2:1);
    state.crowd.splice(scene===3?1:0);
  }
  if(scene===0){
    Object.assign(car,{x:3.3,z:53.6});
  }else if(scene===1){
    state.reduceMotion=true;sim.action('KeyF');state.reduceMotion=false;
    Object.assign(state.ped,{x:1,z:47,yaw:0});
    state.hour=16.3;
  }else if(scene===2){
    Object.assign(car,{x:-2.33,z:54.5,speed:28});
    Object.assign(sedan,{x:-.875,z:40.2,yaw:PI});
  }else if(scene===3){
    Object.assign(car,{x:0,z:61.64,speed:20});
    Object.assign(walker,{x:.15,z:56});
    state.hour=16.91;
  }else{
    state.hour=18.46;
  }
}
function advance(){
  sim.key.clear();
  if(sceneId===0&&(tick===315||tick===459))sim.action('KeyF');
  if(sceneId===1){
    if(tick>=159&&tick<495)sim.key.add('KeyW');
    if(tick>=234&&tick<439)sim.key.add('ShiftLeft');
    if(tick>=326&&tick<356)sim.key.add('Space');
  }
  if(sceneId===3&&tick>=34)sim.key.add('Space');
  sim.step(1/90);tick++;
}
function play(scene,seconds){
  const frame=Math.round(seconds*90);
  if(sceneId!==scene||tick>frame)reset(scene);
  while(tick<frame)advance();
  const t=tick/90,p=sim.player(),aspect=view.width/view.height;
  const ease=(a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
  let x=p.x,y=.9,z=p.z,angle,distance,lift,lens;
  if(scene===0){
    // A nose-to-tail orbit passes the driver's door during the exit and entry.
    const turn=ease(0,6.4);
    x=car.x;z=car.z;y=.646+.169*(ease(3,3.82)-ease(5.12,5.76));
    angle=2.685-2.283*turn;distance=5.83+.386*sin(PI*turn);
    lift=.873+.589*sin(PI*turn);lens=.639;
  }else if(scene===1){
    const pull=ease(.81,2.45);
    angle=2.879-2.376*ease(0,5.84);distance=1.671+2.568*pull;
    lift=.087+.281*pull;lens=.57+.159*pull;
    y=mix(1.496,.921,pull)+p.y*.65;
  }else if(scene===2){
    const hit=ease(0,.52),arc=ease(.33,2.89);
    x=mix(car.x,sedan.x,.42);z=mix(car.z,sedan.z,.328+.106*hit);
    angle=-.56-.803*hit-.731*arc;
    distance=11.93-3.611*hit+.973*arc;lift=2.438+.91*arc;lens=.819;
  }else if(scene===3){
    // Keep the character in view while each build computes its own trajectory.
    const down=ease(.46,1.09)-ease(1.82,2.72);
    x=walker.x;z=walker.z;
    angle=-1.409-.741*ease(.16,3.33);
    distance=5.364-1.525*ease(.29,1.69);
    y=.906-.526*down;lift=1.125+.608*down;lens=.793;
  }else if(t<3.8){
    // The beach entrance and the opposite hotel terrace at blue hour.
    x=15.27;y=3.13;z=32.46;angle=.278-.444*ease(0,3.8);
    lift=.97-1.335*ease(0,3.8);distance=16.3-3.3*ease(0,3.8);lens=.877;
  }else{
    const pan=ease(3.8,8);
    x=-14.94;y=1.771;z=21.61;angle=-1.984+.74*pan;
    lift=1.116-.681*pan;distance=12.34-1.69*pan;lens=.784;
  }
  // Preserve the same composition when a phone rotates into portrait mode.
  const horizontal=scene===1?.7:scene===3?1.02:1.54;
  lens=min(1.81,2*Math.atan(Math.tan(lens*.5)*max(1,horizontal/aspect)));
  distance*=max(1,.57/aspect);
  const cam=sim.camera(1/60,aspect,{yaw:angle,height:lift,distance,tilt:0,fov:lens});
  // Keep the near bumper and shoes clear of the controls along the bottom.
  const margin=[.073,.024*ease(.8,2),.057,.039,t<3.8?0:.052][scene]*min(1,aspect);
  Object.assign(cam,{pos:[x-sin(angle)*distance,y+lift,z+cos(angle)*distance],yaw:angle,
    pitch:atan2(-lift,distance)-margin,subject:[x,y,z],hideSubject:false});
  draw(sim.scene(),cam,state.hour,state.elapsed,{quality:1,wet:state.wet,rain:0,exposure:1,reduceMotion:true});
}
return play;
