'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {load,dt,step}=require('./simulation.cjs');
const {game,worldData,ground,stepWalker,resetWalker,createCollisionWorld,
  sunDiscs,bayStairs,sights,range2D}=load('stepWalker,resetWalker,sunDiscs,bayStairs,sights');
const city=worldData(),physics=createCollisionWorld(city);
const beach=()=>({physics,roster:[],boats:[],pursuit:[],underPier:()=>false,overlapsHull:()=>false,
  notify(){},sound:{},time:0,rain:.43});

test('all 24 Baywalk stair gaps can be walked, waded and swum in both directions',()=>{
  const world=beach(),p={};
  for(let center=-336;center<384;center+=96)for(let d of [-16.819,0,16.819]){
    const z=center+d;
    resetWalker(p);Object.assign(p,{x:-405.4,y:.123,yaw:-Math.PI/2,z,swim:false});
    for(const steer of [-1,1]){
      let wading=false;
      for(let i=0;i<190;i++){
        const h=p.y;world.time+=dt;
        stepWalker(p,dt,{gas:0,brake:0,steer},0,world);
        assert.ok(Math.abs(h-p.y)<.076);
        if(p.wading)wading=true;
      }
      assert.ok(wading);assert.equal(p.swim,steer===-1);
      assert.ok(steer===-1?p.x< -409:p.x> -406.99);
    }
  }
});

test('rails stop a walker and the two east channel dive directions lead through stair gaps',()=>{
  const world=beach(),p={};
  resetWalker(p);Object.assign(p,{x:-405.11,y:.123,z:142-5,swim:false,yaw:-Math.PI/2});
  for(let i=0;i<150;i++)stepWalker(p,dt,{gas:0,brake:0,steer:-1},0,world);
  assert.ok(!p.swim&&p.x> -406.33);
  for(const site of sunDiscs.filter(q=>q.shore.x===-405.41)){
    const {x,z}=site.shore;
    assert.ok(physics.clear(x,z,.351,ground(x,z)));
    const line=z+(site.z-z)*(-407-x)/(site.x-x);
    assert.ok(bayStairs(-407,line));
    assert.ok(physics.clear(-407,line,.388,.09,true));
  }
});

test('Baywalk has a GPS entrance, 32 new benches and joggers who react to horns',()=>{
  const sim=game(city,{},()=>{}),s=sim.state,c=sim.player();
  const marker=sights.find(q=>q.name==='Baywalk');
  assert.ok(sim.navigate(marker.x,marker.z,marker)&&s.waypoint.leg?.length);
  assert.equal(city.seats.filter(q=>q.name==='Baywalk'&&q.x< -401).length,32);
  const joggers=s.crowd.filter(w=>w.loop!==undefined);
  assert.equal(joggers.length,24);
  const w=joggers[0],start={x:w.x,z:w.z};
  Object.assign(c,{x:w.x,z:w.z+5,y:ground(w.x,w.z+5),yaw:0});
  s.horn=1;step(sim,.1);
  assert.ok(w.startle&&w.flee&&w.dodge);
  assert.ok(range2D(w,start)>.017);
});

test('Three walkers can pass at the bend where Baywalk meets the bridge',()=>{
  const {pedestrianSystem}=load('pedestrianSystem');
  const group=[[-396.59,13.95,1],[-397.01,14.63,-1],[-397.17,15.42,-1]].map(([x,z,dir],i)=>
    ({x,z,base:-397.949,pace:1.4-i*.153,seed:i+5,motion:0,limit:372,dir,yaw:0}));
  const move=pedestrianSystem(group,[],physics);
  for(let i=0;i<540;i++){
    move({x:9,z:13},dt,i*dt,0);
    for(const w of group)for(const b of group)if(w!==b)assert.ok(range2D(w,b)>.438);
  }
  assert.ok(group[0].z>19&&group[1].z<9&&group[2].z<10);
});
