// Damage and feedback regressions. Run with node test-damage.cjs.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(__dirname+'/dist/'+file,'utf8');
const files=[...read('index.html').matchAll(/<script src="(.*?)"/g)].map(m=>m[1]);
assert.equal(files.pop(),'ui.js');
const {roadEffects,createCollisionWorld,driveVehicle,worldData,game,runCatalog}=
  Function(files.map(read).join('\n;\n')+
    '\nreturn {roadEffects,createCollisionWorld,driveVehicle,worldData,game,runCatalog}')();
const dt=1/90,dry={wet:0};
const car=()=>({kind:'sport',color:'#ff4422',x:0,z:0,y:-.031,yaw:0,speed:0,lateral:0,
  roll:0,pitch:0,drift:0,steer:0,vy:0});
{
  const fx=roadEffects(),a=car(),b={...car(),z:-4.604};
  fx.hit(a,23,true);
  assert(!a.damage&&fx.sprites().length&&fx.sprites().every(s=>s[3]<0),'Landings only kick up dust');
  fx.hit(a,39,false,{x:-.77,z:-2.302,nx:0,nz:1,deltaA:23,deltaB:21},b);
  const front=a.damage.lamps,rear=b.damage.lamps;
  assert(front[0]<.2&&front[1]>.8&&rear[2]<.2&&rear[3]>.8,'Only left clusters break');
  assert(a.damage.crack[2]>.5&&!b.damage.crack&&!b.damage.engine);
  const saved=a.damage,panels=saved.panels.slice();
  fx.hit(a,15,false,{x:1,z:0,nx:-1,nz:0,scrape:21});
  assert.deepEqual(saved.panels,panels,'Later hits must preserve saved poses');
  assert(a.damage.panels[13]>.3&&a.damage.panels[14]>.3&&a.damage.panels[9]===panels[9]);
}
{
  const fx=roadEffects(),p=car(),collision=createCollisionWorld({bounds:[],ramps:[]});
  function accelerate(){
    const c={...p},input={gas:1,brake:0,steer:0,handbrake:false};
    for(let i=0;i<180;i++)driveVehicle(c,input,dt,{...dry,collision,impact:assert.fail});
    return c.speed;
  }
  const clean=accelerate();
  fx.hit(p,7);
  assert.equal(accelerate(),clean,'A small dent must leave the engine alone');
  fx.hit(p,30);
  const impaired=accelerate();
  assert(p.damage.engine>.8&&impaired>0&&impaired<clean*.8,'A deep front hit reduces power');
  fx.repair(p);
  assert.equal(p.damage,null);assert.equal(accelerate(),clean);
}
{
  const fx=roadEffects(),p=car();
  fx.hit(p,30);
  const mesh=fx.stamps[0].g;
  assert(mesh.dynamic&&mesh.n>0&&fx.sprites().some(s=>s[3]>0));
  for(let i=0;i<1000;i++){
    fx.hit(p,33,false,{x:.44,z:-2.3,nx:0,nz:1,scrape:27});
    fx.step(dt,p,dry,{});
    assert.equal(fx.stamps[0].g,mesh,'Reuse one fragment buffer');
    assert(mesh.n/9<=96*6&&mesh.data.every(Number.isFinite));
    const sprites=fx.sprites();
    assert(sprites.length<=145+96&&sprites.flat().every(Number.isFinite));
  }
  assert(p.damage.panels.every(v=>v>=0&&v<=1));
  fx.repair(p);
  for(let i=0;i<800;i++)fx.step(dt,p,dry,{});
  assert.equal(fx.stamps.length+fx.sprites().length,0,'Debris and vapour must expire');
}
{
  const fx=roadEffects(),walker={x:25,y:-.06,z:0,yaw:0,speed:1.4,pace:1};
  let steps=0;
  const sound={step(){steps++}},pi=Math.PI;
  for(const [phase,airborne,count] of [[0,false,1],[pi-.04,false,1],[pi,true,1],[pi+.05,false,2],[.01,false,3]]){
    fx.step(dt,{...walker,phase,airborne},dry,sound);
    assert.equal(steps,count,'Footfall timing');assert.equal(fx.stamps.length,count,'Sand prints');
  }
}
{
  const sim=game(worldData(),{impact(){},door(){},horn(){}},()=>{}),p=sim.player();
  Object.assign(p,{x:-6.88,z:54,speed:34}); // Parked sedan on Ocean Drive
  for(let i=0;i<70;i++)sim.step(dt);
  const saved=p.damage;
  assert(saved?.engine>0);
  for(let i=0;i<4;i++){
    const cam=sim.camera(dt,1.77);
    assert.equal(cam.damage,saved);
    if(cam.cockpit||cam.bonnet)assert(sim.scene().some(o=>o.cabin&&o.damage===saved));
    sim.action('KeyC');
  }
  sim.state.heat=0; // Allow the trial after a collision with traffic.
  assert(sim.startRun(runCatalog[0].id));assert.equal(p.damage,null);
  assert(sim.endRun());assert.equal(p.damage,saved,'Restore the original car after a trial');
  sim.action('KeyT');assert.equal(p.damage,null,'Reset repairs the car');
}
console.log('Damage, power loss, repair, debris, footfalls, cameras and trial restoration passed');
