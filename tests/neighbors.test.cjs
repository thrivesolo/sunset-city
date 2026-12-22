'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {load,step}=require('./simulation.cjs');
const {game,worldData,neighborhoodTips,streetGreetings,outings,outingPin}=load(
  'neighborhoodTips,streetGreetings,outings,outingPin');
const city=worldData();
function meet(){
  const sim=game(city,{},()=>{});
  sim.action('KeyF');
  Object.assign(sim.player(),{x:14.62,z:49.1,y:.08});
  step(sim,.79);
  return sim;
}
test('a wave keeps the old pin, then a second press routes to the local’s suggestion',()=>{
  const sim=meet(),guide=sim.neighbors,walker=guide.near;
  assert.ok(walker);
  sim.setWaypoint({name:'Keep me',x:26,z:-148});
  sim.action('KeyH');
  sim.action('KeyH');
  step(sim,.85);
  assert.equal(sim.state.waypoint.name,'Keep me');
  assert.equal(guide.chat.actor,walker);
  assert.equal(sim.player().hello,1);
  assert.equal(walker.hello,1);
  assert.ok(walker.talking);
  assert.ok(Math.abs(guide.turn)>.03);
  assert.equal(guide.chat.tip[0],'Board rentals');
  sim.camera(1/60,16/9);
  assert.ok(sim.scene(.7).length);
  sim.action('KeyH');
  assert.ok(guide.chat.pinned);
  assert.equal(sim.state.waypoint.name,'Board rentals');
  step(sim,2);
  assert.equal(guide.chat,null);
  assert.equal(walker.talking,false);
  assert.equal(walker.hello,0);
  assert.equal(sim.player().hello,0);
  assert.equal(sim.state.waypoint.name,'Board rentals');
});
test('every suggestion corresponds to a real city guide destination',()=>{
  assert.equal(outings.length,Object.keys(neighborhoodTips).length);
  for(const place of outings){
    const tip=neighborhoodTips[place.id],pin=outingPin(place);
    assert.ok(tip[0]&&tip[1]&&Number.isFinite(pin.x+pin.z));
    assert.equal(tip[0],pin.name);
  }
});
function mock(guest=false){
  const w={x:0,y:0,z:-3,seed:1,yaw:0,loop:0};
  if(guest)Object.freeze(Object.assign(w,{pose:'idle'}));
  const state={ped:{x:0,y:0,z:0,speed:0},roster:[],crowd:guest?[]:[w],rain:0,hour:16,looking:0};
  const world={cameraDistance(...args){return args.at(-1)}};
  const g=streetGreetings(state,{guests:guest?[w]:[]},world,()=>true,{},()=>{});
  return {g,w,state,world};
}
test('people cross safely and ignore calls through a wall, behind the camera or while fleeing',()=>{
  const {g,w,state,world}=mock();
  for(const flag of ['crossing','requestWalk','flee','startle','dodge']){
    w[flag]=true;assert.equal(g.ask(0),false);w[flag]=false;
  }
  assert.equal(g.ask(Math.PI),false);
  const clear=world.cameraDistance;
  world.cameraDistance=()=>1;
  assert.equal(g.ask(0),false);
  world.cameraDistance=clear;
  state.heat=1;assert.equal(g.ask(0),false);
  state.heat=0;assert.ok(g.ask(0));g.step(0,.5);assert.ok(w.talking);
  w.dodge=true;g.step(0,.01);
  assert.equal(g.chat,null);
  assert.equal(w.talking,false);
  assert.equal(state.ped.hello,0);
});
test('reduced motion keeps the camera steady and visitor poses stay local to the game',()=>{
  const {g,w,state}=mock(true);
  state.reduceMotion=true;
  assert.ok(g.ask(0));g.step(0,.9);
  assert.equal(g.turn,0);
  assert.equal(g.chat.guest.hello,1);
  assert.equal(w.hello,undefined);
  state.ped.speed=5;g.step(0,.1);
  assert.equal(g.chat,null);
});
