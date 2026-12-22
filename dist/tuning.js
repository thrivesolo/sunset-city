'use strict';
// Three small integer slots per model. Only these indices enter the save.
// The road simulation always gets the complete, model-specific setup.
const tyreSets=[
  {name:'Road',dry:1,rain:1,loose:1,note:'Balanced grip on mixed surfaces.'},
  {name:'Sport',dry:1.104,rain:.818,loose:.827,note:'More dry grip. Longer stops in rain.'},
  {name:'Rain',dry:.938,rain:1.151,loose:.975,note:'More grip on wet roads. Less in the dry.'},
  {name:'Trail',dry:.895,rain:.942,loose:1.387,note:'Digs into sand and grass. Less grip on roads.'}
];
const finalDrives=[
  {name:'Stock',factor:1,note:'Original gearing.'},
  {name:'Short',factor:1.147,note:'More pull, earlier shifts and a lower top speed.'},
  {name:'Tall',factor:.906,note:'Lower revs at speed. Slower acceleration.'}
];
const shocks=[
  {name:'Stock',rate:1,lean:1,note:'Original ride and body roll.'},
  {name:'Soft',rate:.786,lean:1.186,note:'Smooths sharp bumps. The body moves more.'},
  {name:'Firm',rate:1.271,lean:.708,note:'Less body roll and dive. Harsher over curbs.'}
];
const setupSlots=[tyreSets,finalDrives,shocks];
function setupCode(value){
  return typeof value==='string'&&/^[0-3][0-2][0-2]$/.test(value)?value:'000';
}
function fitParts(c,value){
  const stock=roadVehicles[c.kind];
  if(!stock)return false;
  const code=setupCode(value);
  if(code==='000'){c.tune=null;c.top=stock.top;return true}
  const rubber=tyreSets[code[0]],ratio=finalDrives[code[1]].factor,spring=shocks[code[2]];
  // The final drive multiplies wheel torque and divides road speed for
  // the same engine rpm. Leave dimensions, weight and collision shape alone.
  c.tune={...stock,code,kind:c.kind,rubber,
    thrust:stock.thrust*ratio,top:stock.top/ratio,gears:stock.gears.map(v=>v/ratio),
    spring:stock.spring*spring.rate,lean:stock.lean*spring.lean};
  c.top=c.tune.top;
  return true;
}
// Use two fresh vehicles on a flat, empty stretch of asphalt. The same
// 90 Hz force solver, clutch, ABS and suspension used on the road measure
// full-throttle time and an independent pedal-to-stop braking distance.
function roadTest(kind,code,wet,metric=false,assist=1){
  const dt=1/90,target=metric?100/3.6:26.8224,context={
    wet,assist,collision:createCollisionWorld({bounds:[],ramps:[]}),impact(){}
  };
  const spawn=speed=>{
    const car={kind,x:1.6,z:300,y:-.031,yaw:0,steer:0,spin:0,drift:0,roll:0,pitch:0,speed,
      gear:0,rpm:876,slip:0,vy:0};
    resetDynamics(car);fitParts(car,code);
    return car;
  };
  const launch=spawn(0),brake=spawn(target);
  const input={gas:1,brake:0,steer:0,handbrake:false};
  let time=null;
  for(let i=0;i<1350;i++){
    const previous=launch.speed;
    driveVehicle(launch,input,dt,context);drivetrain(launch,dt);
    if(launch.speed>=target){
      time=(i+(target-previous)/(launch.speed-previous))*dt;
      break;
    }
  }
  input.gas=0;input.brake=1;
  for(let i=0;i<640&&brake.speed>.05;i++){
    driveVehicle(brake,input,dt,context);drivetrain(brake,dt);
  }
  return {time,metres:300-brake.z};
}
