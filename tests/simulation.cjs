'use strict';
// Load the exact browser scripts in their real order, stopping before the DOM.
// No game saves or browser profile are read or modified by these tests.
const fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'../dist',file),'utf8');
const scripts=[...read('index.html').matchAll(/<script src="([a-z]+\.js)"/g)].map(m=>m[1]);
if(scripts.pop()!=='ui.js')throw Error('Unexpected order of scripts');
const source=scripts.map(read).join('\n;\n');
function load(extra=''){
  return Function(source+'\nreturn {game,worldData,chassis,ground,land,createCollisionWorld,driveVehicle,'+
    'drivetrain,roadSurface,approachDistance,roadGrip,resetDynamics,cruiseControl,makeRoadNetwork,signalState,'+
    'driverHistory,nearAngle,headingTo,clamp,runCatalog,garageModels,tyreTracks,range2D,'+extra+'};')();
}
const api=load(),dt=1/90;
const street=api.createCollisionWorld({bounds:[],ramps:[]});
const coast={steer:0,gas:0,brake:0,handbrake:false,fast:false};
function car(kind='sport',fields={}){
  const c={x:1.6,z:300,kind,yaw:0,steer:0,speed:0,gear:0,spin:0,slip:0,
    roll:0,pitch:0,rpm:876,drift:0,vy:0};
  api.resetDynamics(c);Object.assign(c,fields);c.y=fields.y??api.ground(c.x,c.z);
  return c;
}
function tick(p,input={},options={}){
  api.driveVehicle(p,{...coast,...input},dt,{collision:street,impact(){},wet:0,...options});
  api.drivetrain(p,dt);
}
function advance(p,ticks,input,options){
  for(let i=0;i<ticks;i++)tick(p,input,options);
}
function step(sim,seconds,...keys){
  for(const k of keys)sim.key.add(k);
  for(let i=0;i<Math.round(seconds/dt);i++)sim.step(dt);
  for(const k of keys)sim.key.delete(k);
}
module.exports={...api,load,dt,street,coast,car,tick,advance,step};
