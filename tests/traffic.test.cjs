'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {dt,step,load,game,worldData,range2D,signalState}=require('./simulation.cjs');
const {visibleSignal,turnSignal,updateSignal,cornerTime}=load('visibleSignal,turnSignal,updateSignal,cornerTime');
const city=worldData();
test('Indicators override route hints and self-cancel after the turn, hazards persist when parked',()=>{
  const sounds=[],sim=game(city,{indicator:on=>sounds.push(on)},()=>{}),c=sim.player(),s=sim.state;
  const left={distance:19,turn:'left'};
  assert.equal(visibleSignal(c,.15,true,left),-1);
  sim.action('Period');step(sim,.14);
  assert.equal(c.blink,1);assert.equal(visibleSignal(c,s.elapsed,true,left),1);
  step(sim,.32);assert.equal(c.blink,0);assert.deepEqual(sounds,[true,false]);
  c.yaw=.81;c.rack=.18;updateSignal(c,s,{});assert.equal(c.indicator,1);
  c.rack=0;updateSignal(c,s,{});assert.equal(c.indicator,0);
  c.yaw=0;sim.action('Comma');step(sim,.02);assert.equal(c.blink,-1);
  sim.action('Comma');step(sim,.02);assert.equal(c.blink,0);
  sim.action('KeyX');step(sim,.094);assert.equal(c.blink,2);
  sim.action('KeyF');assert(s.ped);assert.equal(visibleSignal(c,s.elapsed),2);
  step(sim,.74);sim.action('KeyF');sim.action('KeyX');step(sim,.056);
  assert.equal(c.blink,0);assert.equal(c.indicator,0);
  turnSignal(c,2,s.elapsed,true);c.speed=9.1;
  updateSignal(c,{elapsed:s.elapsed+4},{});assert.equal(c.indicator,0);
});
test('Equal simulated distance on a corner produces equal arc steps and tangent endpoints',()=>{
  const d=[];let prev={x:0,z:0};
  for(let i=1;i<=90;i++){
    const u=cornerTime(i/90),p={x:2*u-u*u,z:u*u};
    d.push(range2D(p,prev));prev=p;
  }
  assert.equal(cornerTime(0),0);assert.equal(cornerTime(1),1);
  assert(Math.max(...d)/Math.min(...d)<1.009);
  assert(Math.abs(d.reduce((a,b)=>a+b,0)-1.62322524)<.0001);
});
test('City traffic stays on its through lane, brakes smoothly and respects signal changes',()=>{
  const sim=game(city,{},()=>{}),s=sim.state,cars=s.roster.filter(c=>c.route);
  let through=0,stops=0,intersections=0;
  for(let i=0;i<90*55;i++){
    sim.step(dt);
    for(let c of cars){
      const r=c.route,d=r.inlet.l-r.along;
      if(!r.turn&&d<8&&d>-8){
        const across=(c.x-r.inlet.x)*r.inlet.dz-(c.z-r.inlet.z)*r.inlet.dx;
        assert(Math.abs(across)<1e-5);through++;
      }
      if(r.signal&&d<15.552&&d+dt*c.speed>=15.552){
        assert.notEqual(signalState(r.signal,s.elapsed),0);intersections++;
      }
      if(c._speed!==undefined){
        const acceleration=(c.speed-c._speed)/dt;
        assert(acceleration<4.4&&acceleration>=-10.56,'abrupt acceleration at '+s.elapsed+' s');
        if(c.speed<.07&&c._speed>=.07)stops++;
      }
      c._speed=c.speed;
    }
  }
  assert(through>250&&stops>22&&intersections>55);
});
