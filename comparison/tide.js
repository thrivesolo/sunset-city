// Each version consumes the same camera paths and fixed 90 Hz input tape.
// Keeping the two engines independent lets a pause, seek or split compare
// their results on the very same tick, without reading a saved garage.
const draw=renderer(view),city=worldData();
const panoramas=[
  [[7.56,2.051,68.83,-.254,-.191,1.04],[5.438,3.759,71.437,-.193,-.316,1.023],17.61,0],
  null,null,
  [[23,3.2,-51,1.185,.205,1.066],[53,8.69,-32,.615,.094,1.054],14.19,1],
  [[-77.91,1.968,94,.536,.204,.94],[-57.4,2.21,94.83,-.394,.181,.904],18.734,0],
  [[136,6,-293,-1.123,.191,.863],[110,4.74,-355,-2.299,.258,.935],15.41,1],
  [[151,62,66,-1.126,-.204,.934],[148,116,-99,-1.811,-.472,.932],15.71,1],
  [[-74,13.45,549,-.749,-.074,.839],[-182,40.4,551,-.842,-.399,.816],14.55,1]
];
const shots=[7.5,3.7,7.2,6.5,6,6.7,7.7,7.4];
let sim,state,car,tick,id,stop;
function reset(scene){
  id=scene;sim=game(city,{},()=>{});state=sim.state;car=sim.player();
  state.dayCycle=false;state.enabled=false;state.started=true;
  state.hour=panoramas[id]?.[2]??(scene===1?15.83:16.24);
  sim.changeWeather(panoramas[id]?.[3]??(scene===1?2:1));
  tick=0;stop=null;
  if(scene===1||scene===2){
    state.roster.splice(1);state.crowd.length=0;
    if(scene===1)Object.assign(car,{x:1.6,z:300,y:-.031,yaw:0,speed:26.8224});
    else Object.assign(car,{x:-396,z:2.37,y:-.031,yaw:-PI/2,speed:23.6});
  }
}
function advance(){
  sim.key.clear();
  if(id===1&&stop===null)sim.key.add('KeyS');
  if(id===2&&car.speed<23.6)sim.key.add('KeyW');
  sim.step(1/90);tick++;
  if(id===1&&stop===null&&car.speed<=.05)stop={dist:300-car.z,time:tick/90};
}
return function play(scene,seconds){
  const frame=round(seconds*90);
  if(id!==scene||tick>frame)reset(scene);
  if(id===1||id===2)while(tick<frame)advance();
  else{
    // A fixed observation point keeps the structures in registration.
    // Only the shader clock, water, wheel and incidental animations run.
    state.elapsed=state.worldTime=frame/90;
  }
  const t=frame/90,aspect=view.width/view.height;
  const progress=clamp(t/shots[id]),u=.5-.5*cos(PI*progress);
  let x,y,z,yaw,pitch,lens,report='';
  if(id===1){
    // Pan with each car. The readout uses the distance from the common
    // start mark, including the initial build-up of pedal pressure.
    x=12.034;y=5.093;z=car.z+2.96;
    yaw=-1.289;pitch=-.358;lens=.721;
    report=stop?stop.dist.toFixed(2)+' m  ·  '+stop.time.toFixed(2)+' s':
      round(max(0,car.speed)*2.23694)+' mph  ·  '+(300-car.z).toFixed(1)+' m';
  }else if(id===2){
    x=car.x+7.6;y=6.26+car.y;z=car.z+14.33;
    yaw=-.552;pitch=-.306;lens=.831;
    report=(car.y+.031).toFixed(1)+' m above road level';
  }else{
    const [from,to]=panoramas[id];
    [x,y,z,yaw,pitch,lens]=from.map((a,i)=>mix(a,to[i],u));
    if(id!==0){
      car.x=x-26*sin(yaw);car.z=z+26*cos(yaw);car.y=0;
    }
  }
  lens=min(1.695,2*Math.atan(Math.tan(lens*.5)*max(1,1.317/aspect)));
  const cam=sim.camera(1/60,aspect,{yaw,height:2,distance:7,tilt:0,fov:lens});
  const subject=id===1||id===2?[car.x,car.y+.84,car.z]:[x+8*sin(yaw),y+8*sin(pitch),z-8*cos(yaw)];
  Object.assign(cam,{pos:[x,y,z],yaw,pitch,fov:lens,subject,roll:0,submerged:0,speed:0,hideSubject:false});
  draw(sim.scene(1),cam,state.hour,state.elapsed,{quality:1,wet:state.wet,rain:state.rain,exposure:1,reduceMotion:true});
  return report;
};
