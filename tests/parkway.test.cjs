'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {load,car,tick,dt,step,clamp,roadSurface,ground,game,worldData,cruiseControl,garageModels}=require('./simulation.cjs');
const {keyway:k,keyBanks,keyPace,keySteering,inWater,inChannel,waterGraph,sights,carContact}=
  load('keyway,keyBanks,keyPace,keySteering,inWater,inChannel,waterGraph,sights,carContact');
const city=worldData();
const start=()=>game(city,{},()=>{});
const close=(a,b,tolerance)=>assert(Math.abs(a-b)<tolerance,a+' differs from '+b);

test('The survey matches both traffic lanes, deck heights, curb barriers and two navigation channels',()=>{
  const {physics}=start(),sea=waterGraph();
  close(k.total,990,.1);
  for(let s=0;s<=k.total;s+=.72)for(let v of [-4.85,-2.43,0,2.43,4.85]){
    const {x,y,z,yaw}=k.point(s,v);
    assert.equal(roadSurface(x,z),'asphalt');
    close(y,ground(x,z),.009);
    assert(physics.footprints(x,z,yaw,1.023,y),'lane blocked at '+s+' / '+v);
  }
  for(const s of [74,184,435,619,822])for(const v of [-8.41,8.41]){
    const {x,y,z}=k.point(s,v);
    assert(!physics.clear(x,z,.28,y+.44));
  }
  for(const s of [117,156,194,524,555,667,767,848]){
    const {x,z}=k.point(s);
    assert(ground(x,z)>8.5&&inChannel(x,z)&&inWater(x,z,2.7));
    assert(sea.clear(k.point(s,-22),k.point(s,22)));
  }
  for(const {x,z} of keyBanks.columns)assert(!inWater(x,z));
  for(const s of [45,235,443,905])assert(!sea.clear(k.point(s,-22),k.point(s,22)));
});

test('The navigator uses the nearer entrance, follows the curved deck and recognizes a wrong-way approach',()=>{
  const sim=start(),p=sim.player(),site=sights.find(a=>a.parkway);
  for(const s of [0,5,49,173,457,810,k.total-4,k.total]){
    Object.assign(p,k.point(s,2.45));
    if(s>k.key)p.yaw+=Math.PI;
    assert(sim.navigate(site.x,site.z,site));
    const route=sim.state.route;
    assert.equal(route.turn,'finish');assert.equal(route.street,site.name);
    close(route.meters,Math.abs(k.key-s),.4);
    for(const {x,z} of route.path)assert.equal(roadSurface(x,z),'asphalt');
    p.yaw+=Math.PI;sim.navigate(site.x,site.z,site);
    assert.equal(sim.state.route.turn,'uturn');
  }
});

test('Hold-to-cruise takes every garage car across the parkway in either direction in rain',()=>{
  const {physics,network}=start(),empty={roster:[],crowd:[],elapsed:0};
  for(let kind of garageModels)for(let dir of [1,-1]){
    const p=car(kind,k.point(dir>0?0:k.total,dir*2.27));
    if(dir<0)p.yaw+=Math.PI;
    let worst=0;
    for(let t=0;t<75;t+=dt){
      const input={fast:true,steer:0,gas:0,brake:0};
      cruiseControl(p,input,empty,network,physics);
      tick(p,input,{collision:physics,wet:1,assist:1});empty.elapsed+=dt;
      const q=k.nearest(p.x,p.z,16);
      if(!q){if(t>1)break;continue}
      worst=Math.max(worst,Math.abs(q.v-2.47*dir));
    }
    assert(worst<.63,kind+' off by '+worst);
    const exit=k.point(dir>0?k.total:0,dir*2.47);
    close(p.z,exit.z,.23);close(p.x,exit.x,.18);
    Object.assign(p,k.point(475,2.28));
    const override={fast:true,steer:-.72,gas:0,brake:0};
    cruiseControl(p,override,empty,network,physics);
    assert.equal(override.steer,-.72);
  }
});
